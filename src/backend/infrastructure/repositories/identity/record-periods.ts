import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { PeriodCourseKey } from '../../../application/contracts/reporting.js'
import type { PeriodArchive, PeriodFile, PeriodVersion } from '../../../application/ports/reporting.js'
import { DomainError } from '../../../domain/shared/domain-error.js'

const metadata = `f.id,f.patient_id AS "patientId",f.course_id AS "courseId",f.recovery_epoch AS epoch,
  to_char(f.start_day,'YYYY-MM-DD') AS "start",to_char(f.end_day,'YYYY-MM-DD') AS "end",f.status,f.policy_version AS "periodVersion",
  f.board_revision::text AS revision,f.content_id AS "contentId",
  jsonb_build_object('version',p.version,'basis',p.basis,'days',p.days) AS policy`
const source = `FROM record_period_files f JOIN record_period_policy_versions p ON p.version=f.policy_version
  LEFT JOIN record_period_saves s ON s.file_id=f.id`

export class PgRecordPeriods implements PeriodArchive {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async reconciledEpochs(tx: Tx, epoch: string) {
    // Follow only locally released restorations of this dataset. Never infer a
    // relationship from timestamps or from the presence of an old export.
    const { rows } = await this.resolve(tx).query<{ epoch: string; origin: boolean }>(
      `
      WITH RECURSIVE lineage(epoch,dataset) AS (
        SELECT recovery_epoch,dataset_id FROM clinic_operational_state s
        WHERE id=1 AND recovery_epoch=$1 AND NOT recovery_review_required
          AND (restored_as_of IS NULL OR (recovery_reviewed_at IS NOT NULL AND EXISTS (
            SELECT FROM audit_logs r WHERE r.entity_type='recovery' AND r.entity_id=s.recovery_epoch::text
              AND r.action_code='RECOVERY_RELEASED' AND r.actor_user_id=s.recovery_reviewed_by_user_id
          )))
        UNION
        SELECT (a.after_state->>'previousEpoch')::uuid,l.dataset FROM lineage l
        JOIN audit_logs a ON a.entity_type='recovery' AND a.entity_id=l.epoch::text
          AND a.action_code='RECOVERY_STARTED' AND a.actor_kind='SYSTEM'
          AND a.after_state->>'datasetId'=l.dataset::text AND a.after_state->>'epoch'=l.epoch::text
        JOIN audit_logs r ON r.entity_type='recovery' AND r.entity_id=a.entity_id
          AND r.action_code='RECOVERY_RELEASED' AND r.actor_user_id IS NOT NULL
        WHERE pg_input_is_valid(a.after_state->>'previousEpoch','uuid')
      )
      SELECT epoch,NOT EXISTS (
        SELECT FROM audit_logs m WHERE m.entity_type='recovery' AND m.entity_id=l.epoch::text
          AND m.action_code IN ('RECOVERY_STARTED','RECOVERY_RELEASED')
      ) AS origin FROM lineage l`,
      [epoch]
    )
    // A chain ending at a restored epoch is incomplete, even if its newest link is valid.
    if (rows.filter((row) => row.origin).length !== 1) throw new DomainError('RECOVERY_REQUIRED')
    return rows.map((row) => row.epoch)
  }
  async history(
    tx: Tx,
    key: PeriodCourseKey,
    epochs: readonly string[],
    viewer?: Pick<PeriodFile, 'actor' | 'sessionId' | 'epoch'>
  ) {
    // Only the issuing session can see a predecessor. Repeated downloads or historic
    // duplicate issues of the same content must not displace the previous version.
    const { rows } = await this.resolve(tx).query<
      PeriodVersion & { saved: boolean; own: boolean; older: boolean; sequence_no: string }
    >(
      `WITH versions AS (
        SELECT ${metadata}, f.actor_id AS actor, f.session_id AS "sessionId",
          f.sequence_no, s.file_id IS NOT NULL AS saved,
          (f.actor_id=$4 AND f.session_id=$5 AND f.recovery_epoch=$6) IS TRUE AS own
        ${source}
        WHERE f.course_id=$1 AND f.recovery_epoch=ANY($2::uuid[]) AND f.patient_id=$3
      ), ranked AS (
        SELECT *, own AND "contentId" <> first_value("contentId") OVER (
          PARTITION BY "start", own ORDER BY sequence_no DESC
        ) AS older FROM versions
      )
      SELECT DISTINCT ON ("start",saved,own,older) * FROM ranked
      ORDER BY "start",saved,own,older,sequence_no DESC`,
      [key.courseId, epochs, key.patientId, viewer?.actor ?? null, viewer?.sessionId ?? null, viewer?.epoch ?? null]
    )
    const ranked = rows.map(({ saved, own, older, sequence_no, ...row }) => ({
      saved,
      own,
      older,
      sequence: BigInt(sequence_no),
      row
    }))
    const results = new Map<
      string,
      { latest: PeriodVersion; confirmed: PeriodVersion | null; own?: PeriodVersion; previous?: PeriodVersion }
    >()
    for (const { saved, own, older, row } of ranked.sort((a, b) => Number(b.sequence - a.sequence))) {
      let entry = results.get(row.start)
      if (!entry) {
        entry = { latest: row, confirmed: null }
        results.set(row.start, entry)
      }
      if (saved) entry.confirmed ??= row
      if (own && older) entry.previous ??= row
      else if (own) entry.own ??= row
    }
    return [...results.values()]
  }
  private async find(tx: Tx, where: string, params: string[]) {
    const { rows } = await this.resolve(tx).query<PeriodFile>(
      `SELECT ${metadata},
      f.actor_id AS actor,f.session_id AS "sessionId",f.request_id AS "requestId",f.sha256,
      f.payload AS bytes,s.file_id IS NOT NULL AS saved ${source} WHERE ${where}`,
      params
    )
    return rows[0] ?? null
  }
  issued(tx: Tx, id: string) {
    return this.find(tx, 'f.id=$1', [id])
  }
  byRequest(tx: Tx, actor: string, requestId: string) {
    return this.find(tx, 'f.actor_id=$1 AND f.request_id=$2', [actor, requestId])
  }
  async insert(tx: Tx, file: PeriodFile) {
    if (file.saved || file.policy.version !== file.periodVersion) throw new DomainError('STALE_REVISION')
    const inserted = await this.resolve(tx).query(
      `INSERT INTO record_period_files
      (id,patient_id,course_id,recovery_epoch,actor_id,session_id,request_id,start_day,end_day,
       status,policy_version,board_revision,content_id,sha256,payload)
      SELECT $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,version,$12,$13,$14,$15
      FROM record_period_policy_versions WHERE version=$11 AND days=$16 AND basis=$17`,
      [
        file.id,
        file.patientId,
        file.courseId,
        file.epoch,
        file.actor,
        file.sessionId,
        file.requestId,
        file.start,
        file.end,
        file.status,
        file.periodVersion,
        file.revision,
        file.contentId,
        file.sha256,
        Buffer.from(file.bytes),
        file.policy.days,
        file.policy.basis
      ]
    )
    if (inserted.rowCount !== 1) throw new DomainError('STALE_REVISION')
  }
  async confirm(tx: Tx, id: string) {
    await this.resolve(tx).query('INSERT INTO record_period_saves(file_id) VALUES($1)', [id])
  }
}
