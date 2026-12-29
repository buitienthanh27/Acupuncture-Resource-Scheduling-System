import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { FlowVisit } from '../../../application/ports/clinical/flow.js'
import type {
  OrderVerificationStore,
  PendingVerification
} from '../../../application/ports/clinical/order-verification.js'
import { DomainError } from '../../../domain/shared/domain-error.js'

const fields = `q.id,q.visit_id AS "visitId",q.kind,q.source,q.version,q.requested_by AS "requestedBy",
  floor(extract(epoch FROM q.requested_at)*1000)::float8 AS "requestedAt"`
function changed(n: number | null) {
  if (n !== 1) throw new DomainError('STALE_REVISION')
}
export class PgOrderVerification implements OrderVerificationStore {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async current(tx: Tx, visitId: string) {
    const { rows } = await this.resolve(tx).query<PendingVerification>(
      `SELECT ${fields} FROM visit_order_verifications q
      WHERE q.visit_id=$1 AND q.outcome IS NULL`,
      [visitId]
    )
    return rows[0] ?? null
  }
  async get(tx: Tx, id: string) {
    const { rows } = await this.resolve(tx).query<PendingVerification>(
      `SELECT ${fields} FROM visit_order_verifications q
      WHERE q.id=$1 AND q.outcome IS NULL`,
      [id]
    )
    return rows[0] ?? null
  }
  async pending(tx: Tx) {
    return (
      await this.resolve(tx).query<PendingVerification & { patientName: string; patientCode: string }>(`
      SELECT ${fields},p.display_name AS "patientName",p.internal_code AS "patientCode"
      FROM visit_order_verifications q JOIN visits v ON v.id=q.visit_id JOIN patients p ON p.id=v.patient_id
      WHERE q.outcome IS NULL AND v.status='PENDING_EXTERNAL' AND p.status='ACTIVE'
      ORDER BY q.requested_at,q.id`)
    ).rows
  }
  async open(tx: Tx, v: FlowVisit, r: PendingVerification) {
    const db = this.resolve(tx)
    if (v.examId) {
      changed(
        (
          await db.query(
            `UPDATE initial_examinations SET examiner_employee_id=NULL,exam_desk_id=NULL,
        planned_range=NULL,version=version+1 WHERE id=$1 AND status='WAITING' AND actual_started_at IS NULL`,
            [v.examId]
          )
        ).rowCount
      )
      await db.query(
        `UPDATE resource_reservations SET status='RELEASED' WHERE initial_exam_id=$1
        AND reservation_phase='PLANNED' AND status='ACTIVE'`,
        [v.examId]
      )
    }
    changed(
      (
        await db.query(
          `UPDATE visits SET status='PENDING_EXTERNAL',version=version+1,updated_at=$3
      WHERE id=$1 AND version=$2 AND status IN ('WAITING_INITIAL_EXAM','PENDING_ORDER_DETAILS')`,
          [v.visitId, v.version, new Date(r.requestedAt)]
        )
      ).rowCount
    )
    await db.query(
      `INSERT INTO visit_order_verifications(id,visit_id,kind,source,requested_by,requested_at)
      VALUES($1,$2,$3,$4,$5,$6)`,
      [r.id, r.visitId, r.kind, r.source, r.requestedBy, new Date(r.requestedAt)]
    )
  }
  async requireExam(tx: Tx, v: FlowVisit, examId: string) {
    const db = this.resolve(tx)
    if (!v.examId)
      await db.query(
        `INSERT INTO initial_examinations(id,visit_id,course_id,is_initial)
      SELECT $1,$2,$3,NOT EXISTS(SELECT FROM initial_examinations e
        WHERE e.course_id=$3 AND e.is_initial AND e.status<>'CANCELLED')`,
        [examId, v.visitId, v.courseId]
      )
    changed(
      (
        await db.query(
          `UPDATE visits SET status='WAITING_INITIAL_EXAM',requires_initial_exam=true,
      version=version+1,updated_at=clock_timestamp() WHERE id=$1 AND version=$2 AND status='PENDING_EXTERNAL'`,
          [v.visitId, v.version]
        )
      ).rowCount
    )
  }
  async releaseUnusedExam(tx: Tx, v: FlowVisit) {
    const db = this.resolve(tx)
    if (v.examId)
      changed(
        (
          await db.query(
            `UPDATE initial_examinations SET status='CANCELLED',version=version+1
      WHERE id=$1 AND status='WAITING' AND actual_started_at IS NULL`,
            [v.examId]
          )
        ).rowCount
      )
    await db.query('UPDATE visits SET requires_initial_exam=false WHERE id=$1', [v.visitId])
  }
  async finish(
    tx: Tx,
    r: PendingVerification,
    actor: string,
    outcome: 'REUSE' | 'SIGN' | 'EXAM' | 'CANCELLED',
    reason: string,
    at: number
  ) {
    changed(
      (
        await this.resolve(tx).query(
          `UPDATE visit_order_verifications SET version=version+1,outcome=$3,
      resolved_by=$4,resolved_at=$5,reason=$6 WHERE id=$1 AND version=$2 AND outcome IS NULL`,
          [r.id, r.version, outcome, actor, new Date(at), reason]
        )
      ).rowCount
    )
  }
}
