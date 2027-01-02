import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { PeriodCourseKey } from '../../../application/contracts/reporting.js'

// Corrections can belong to an earlier visit in this course. Scope follows
// the current assignment, including W5. The caller gates the active RECORDS
// session and explicit per-field/period grants independently of the clinical desk.
export class PgDeliveryScope {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  // Match assigned() at course level, including earlier visits. A competing
  // assignment (even to a different account) disqualifies the entire course.
  async assignedVisits(tx: Tx, account: string) {
    return (
      await this.resolve(tx).query<PeriodCourseKey & { recordId: string; visitId: string }>(
        `SELECT a.id AS "recordId",v.patient_id AS "patientId",v.course_id AS "courseId",x.id AS "visitId"
       FROM visit_work_assignments a
       JOIN visits v ON v.id=a.visit_id AND NOT v.is_retroactive_backfill
       JOIN treatment_courses c ON c.id=v.course_id AND c.patient_id=v.patient_id AND c.status<>'CANCELLED'
       JOIN visits x ON x.course_id=c.id AND x.patient_id=c.patient_id AND x.arrived_at<=CURRENT_TIMESTAMP
       WHERE a.position='RECORDS' AND a.ended_at IS NULL AND a.recipient_id=$1
         AND x.cancel_or_stop_reason IS DISTINCT FROM 'WRONG_PATIENT_AT_RECEPTION'
         AND NOT EXISTS (SELECT FROM visits y JOIN visit_work_assignments b ON b.visit_id=y.id
           WHERE y.course_id=v.course_id AND y.patient_id=v.patient_id AND NOT y.is_retroactive_backfill
             AND b.position='RECORDS' AND b.ended_at IS NULL AND b.id<>a.id)
       ORDER BY a.id,x.arrived_at,x.id`,
        [account]
      )
    ).rows
  }
  async assigned(tx: Tx, account: string, key: PeriodCourseKey, lock: boolean) {
    const { rows } = await this.resolve(tx).query<{ recipient_id: string }>(
      `
      SELECT a.recipient_id FROM visits v
      JOIN visit_work_assignments a ON a.visit_id=v.id AND a.position='RECORDS'
        AND a.ended_at IS NULL
      WHERE v.patient_id=$1 AND v.course_id=$2 AND NOT v.is_retroactive_backfill
      ORDER BY a.id LIMIT 2 ${lock ? 'FOR SHARE OF a' : ''}`,
      [key.patientId, key.courseId]
    )
    return rows.length === 1 && rows[0]!.recipient_id === account
  }
}
