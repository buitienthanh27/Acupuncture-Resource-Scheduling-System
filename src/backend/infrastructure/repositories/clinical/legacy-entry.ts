import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { clinicDate } from '../../../domain/shared/clinic-date.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'
import type {
  EntryReceipt,
  LegacyAccess,
  LegacySource,
  LegacyTarget
} from '../../../application/ports/clinical/legacy-entry.js'
import type { PgRecordFacts } from './record-facts.js'

type Codes = (tx: Tx, ids: string[]) => Promise<Map<string, string>>
const time = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
})

export class PgLegacyEntries {
  constructor(
    private readonly resolve: (tx: Tx) => PoolClient,
    private readonly facts: PgRecordFacts,
    private readonly codes: Codes
  ) {}

  async source(tx: Tx, target: LegacyTarget, lock: boolean, access: LegacyAccess): Promise<LegacySource | null> {
    const db = this.resolve(tx)
    const { patientId, courseId, visitId, day } = target
    const visit = await db.query(
      `SELECT id FROM visits WHERE patient_id=$1 AND course_id=$2 AND id=$3
      AND cancel_or_stop_reason IS DISTINCT FROM 'WRONG_PATIENT_AT_RECEPTION' ${lock ? 'FOR UPDATE' : ''}`,
      [patientId, courseId, visitId]
    )
    if (!visit.rowCount) return null
    const { methods, byExecution } = await this.facts.treatments(tx, target, [visitId])
    const selected = [...methods.values()].filter(
      (rows) => rows[0]!.executionStatus === 'COMPLETED' && clinicDate(rows[0]!.finishedAt) === day
    )
    const codes =
      access.readable.includes('employee') && selected.length
        ? await this.codes(tx, [...new Set(selected.flat().map((row) => row.employeeId))])
        : null
    const names = new Map<string, string>()
    if (access.readable.includes('method') && selected.length) {
      const { rows } = await db.query(
        `SELECT DISTINCT ON (s.procedure_execution_id) s.procedure_execution_id,
          coalesce(s.method_snapshot->>'name',s.method_snapshot->>'code') AS method
        FROM treatment_sessions t JOIN treatment_session_steps s ON s.session_id=t.id
        WHERE t.visit_id=$1 AND t.status<>'CANCELLED' AND s.status='COMPLETED'
        ORDER BY s.procedure_execution_id,s.sequence_no`,
        [visitId]
      )
      for (const row of rows) names.set(row.procedure_execution_id, row.method)
    }
    const items: LegacySource['items'][number][] = []
    const withdrawn: { sourceId: string; revision: string }[] = []
    for (const [sourceId, history] of byExecution) {
      const moved = history.findLast((edit) => edit.from === day && edit.to !== day)
      if (moved && clinicDate(methods.get(sourceId)![0]!.finishedAt) !== day)
        withdrawn.push({ sourceId, revision: 'removed-' + moved.version })
    }
    for (const rows of selected) {
      const sourceId = rows[0]!.procedureExecutionId
      const history = byExecution.get(sourceId) ?? []
      // Use immutable occurrence and event versions, never the board revision or copied text.
      const moved = history.findLast((edit) => edit.from !== edit.to)?.version ?? 1
      if (access.readable.includes('method')) {
        const value = names.get(sourceId)
        check(value, 'HISTORY_REVIEW')
        items.push({ sourceId, field: 'method', value, revision: String(moved) })
      }
      if (codes) {
        const value = rows
          .map((row) => {
            const code = codes.get(row.employeeId)
            check(code, 'HISTORY_REVIEW')
            return code
          })
          .join(', ')
        const version = history.findLast((edit) => edit.employeeChanged)?.version ?? 1
        items.push({ sourceId, field: 'employee', value, revision: String(Math.max(moved, version)) })
      }
      if (access.readable.includes('time')) {
        // Preserve the association before sorting. A technician may return after a handover.
        const intervals = rows
          .flatMap((row) =>
            row.parts.map(({ start, end }) => ({
              start,
              end,
              ...(codes ? { employee: codes.get(row.employeeId)! } : {})
            }))
          )
          .sort((a, b) => a.start - b.start || a.end - b.end)
        const value = [
          ...new Set(intervals.map((part) => time.format(part.start) + ' – ' + time.format(part.end)))
        ].join(', ')
        const version = history.findLast((edit) => edit.timeChanged)?.version ?? 1
        items.push({
          sourceId,
          field: 'time',
          value,
          revision: String(Math.max(moved, version)),
          ...(intervals.length > 1 ||
          intervals.some((part) => clinicDate(part.start) !== day || clinicDate(part.end) !== day)
            ? { intervals }
            : {})
        })
      }
    }
    return { ...target, items, withdrawn }
  }

  async latest(tx: Tx, target: LegacyTarget, epoch: string) {
    return (
      await this.resolve(tx).query<EntryReceipt>(
        `
      SELECT DISTINCT ON (source_id,field_code) patient_id AS "patientId",course_id AS "courseId",
        visit_id AS "visitId",clinic_day::text AS day,recovery_epoch AS epoch,source_id AS "sourceId",
        field_code AS field,source_revision AS revision,actor_id AS "actorId",active_position AS position,
        floor(extract(epoch FROM recorded_at)*1000)::float8 AS "recordedAt"
      FROM legacy_entry_receipts WHERE visit_id=$1 AND clinic_day=$2 AND recovery_epoch=$3
        AND patient_id=$4 AND course_id=$5
      ORDER BY source_id,field_code,sequence_no DESC`,
        [target.visitId, target.day, epoch, target.patientId, target.courseId]
      )
    ).rows
  }

  async append(tx: Tx, row: EntryReceipt) {
    await this.resolve(tx).query(
      `INSERT INTO legacy_entry_receipts
      (patient_id,course_id,visit_id,clinic_day,recovery_epoch,source_id,field_code,source_revision,
       actor_id,active_position,recorded_at)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        row.patientId,
        row.courseId,
        row.visitId,
        row.day,
        row.epoch,
        row.sourceId,
        row.field,
        row.revision,
        row.actorId,
        row.position,
        new Date(row.recordedAt)
      ]
    )
  }
}
