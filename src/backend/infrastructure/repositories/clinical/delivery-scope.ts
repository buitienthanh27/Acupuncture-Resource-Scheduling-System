import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { PeriodCourseKey } from '../../../application/contracts/reporting.js'

// Corrections can belong to an earlier visit in this course. Scope follows
// the current desk assignment, never the previous recipient or an order draft.
export class PgDeliveryScope {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async assigned(tx: Tx, account: string, key: PeriodCourseKey, lock: boolean) {
    const { rows } = await this.resolve(tx).query<{ recipient_id: string }>(
      `
      SELECT a.recipient_id FROM visits v
      JOIN visit_work_assignments a ON a.visit_id=v.id AND a.position='RECORDS'
        AND a.ended_at IS NULL
      WHERE v.patient_id=$1 AND v.course_id=$2 AND NOT v.is_retroactive_backfill
        AND (SELECT dedicated_record_desk FROM clinic_operational_state WHERE id=1)
      ORDER BY a.id LIMIT 2 ${lock ? 'FOR SHARE OF a' : ''}`,
      [key.patientId, key.courseId]
    )
    return rows.length === 1 && rows[0]!.recipient_id === account
  }
}
