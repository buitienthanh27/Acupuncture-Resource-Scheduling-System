import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
export class ClinicalRecoveryReader {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async inspect(tx: Tx) {
    const db = this.resolve(tx)
    const holds = (
      await db.query<{ id: string; kind: string; phase: string }>(`SELECT resource_id AS id,resource_kind AS kind,
      reservation_phase AS phase FROM resource_reservations WHERE status='ACTIVE' AND
      (upper_inf(occupied_range) OR upper(occupied_range)>clock_timestamp()) ORDER BY resource_id,id`)
    ).rows
    const pending = (
      await db.query<{ id: string; code: string }>(`SELECT id,internal_code AS code FROM patients
      WHERE history_review_required ORDER BY internal_code`)
    ).rows
    const counts = (
      await db.query<{ sessions: number; steps: number }>(`SELECT
      (SELECT count(*)::int FROM treatment_sessions) AS sessions,
      (SELECT count(*)::int FROM treatment_session_steps) AS steps`)
    ).rows[0]!
    return { holds, pending, ...counts }
  }
}
