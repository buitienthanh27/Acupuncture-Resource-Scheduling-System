import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { DraftStore, DraftRevision } from '../../../application/ports/clinical/order-drafts.js'

export class PgOrderDrafts implements DraftStore {
  constructor(private readonly db: (tx: Tx) => PoolClient) {}
  async pendingCount(tx: Tx) {
    const result = await this.db(tx).query<{ count: number }>(`SELECT count(*)::int AS count
      FROM visit_order_drafts d JOIN visits v ON v.id=d.visit_id
      JOIN initial_examinations e ON e.id=d.exam_id AND e.visit_id=v.id
      WHERE d.current_version AND d.status='REQUESTED' AND NOT v.is_retroactive_backfill
        AND v.status IN ('IN_INITIAL_EXAM','PENDING_ORDER_DETAILS')`)
    return result.rows[0]!.count
  }
  async current(tx: Tx, id: string) {
    const result = await this.db(tx).query<NonNullable<Awaited<ReturnType<DraftStore['current']>>>>(
      `
      SELECT d.visit_id AS "visitId",d.exam_id AS "examId",d.version,d.status,
        CASE WHEN s.config_version <@ s.draft_switch_versions
          AND (d.content->>'configVersion')::int <@ s.draft_switch_versions
          THEN jsonb_set(d.content,'{configVersion}',to_jsonb(s.config_version))
          ELSE d.content END AS content,
        d.doctor_id AS "doctorId",d.recipient_id AS "recipientId",d.actor_id AS "actorId",
        p.display_name AS doctor,r.display_name AS recipient,extract(epoch FROM d.recorded_at)::float8*1000 AS at
      FROM visit_order_drafts d JOIN users p ON p.id=d.doctor_id JOIN users r ON r.id=d.recipient_id
      JOIN clinic_operational_state s ON s.id=1
      WHERE d.visit_id=$1 AND d.current_version`,
      [id]
    )
    return result.rows[0] ?? null
  }
  async append(tx: Tx, d: DraftRevision) {
    const db = this.db(tx)
    if (
      d.version > 1 &&
      (
        await db.query(
          `UPDATE visit_order_drafts SET current_version=false
      WHERE visit_id=$1 AND version=$2 AND current_version`,
          [d.visitId, d.version - 1]
        )
      ).rowCount !== 1
    )
      throw new DomainError('STALE_REVISION')
    const inserted = await db.query(
      `INSERT INTO visit_order_drafts(visit_id,exam_id,version,doctor_id,recipient_id,actor_id,status,content)
      SELECT visit_id,id,$3,$4,$5,$6,$7,$8 FROM initial_examinations WHERE visit_id=$1 AND id=$2`,
      [d.visitId, d.examId, d.version, d.doctorId, d.recipientId, d.actorId, d.status, d.content]
    )
    if (inserted.rowCount !== 1) throw new DomainError('STALE_REVISION')
  }
  async pending(tx: Tx, recipient: string) {
    return (
      await this.db(tx).query<Awaited<ReturnType<DraftStore['pending']>>[number]>(
        `
      SELECT v.id AS "visitId",v.version AS "visitVersion",d.version,
        p.display_name AS "patientName",p.internal_code AS "patientCode"
      FROM visit_order_drafts d JOIN visits v ON d.visit_id=v.id JOIN patients p ON p.id=v.patient_id
      JOIN initial_examinations e ON e.id=d.exam_id AND e.visit_id=v.id
      WHERE d.recipient_id=$1 AND d.current_version AND d.status='REQUESTED'
        AND v.status IN ('IN_INITIAL_EXAM','PENDING_ORDER_DETAILS') AND NOT v.is_retroactive_backfill
      ORDER BY d.recorded_at,v.id`,
        [recipient]
      )
    ).rows
  }
}
