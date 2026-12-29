import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { BedInfo, CapacityHistoryReader } from '../../../application/contracts/resources.js'

export class PgCapacityHistory implements CapacityHistoryReader<Tx> {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async capacityHistory(tx: Tx, from: number, to: number) {
    const db = this.resolve(tx)
    const end = new Date(to)
    const beds = await db.query<Pick<BedInfo, 'id' | 'admin' | 'state'> & { inPeriod: boolean }>(
      `SELECT id,admin_status AS admin,operational_status AS state,created_at<$1 AS "inPeriod"
       FROM beds WHERE station_kind='TREATMENT_BED'`,
      [end]
    )
    const employees = await db.query<{ id: string }>('SELECT id FROM employees WHERE created_at<$1', [end])
    const qualified = await db.query<{ id: string; start: number; end: number | null }>(
      `
      SELECT employee_id AS id,floor(extract(epoch FROM greatest(valid_from,approved_at))*1000)::float8 AS start,
        floor(extract(epoch FROM valid_to)*1000)::float8 AS "end"
      FROM employee_qualifications WHERE greatest(valid_from,approved_at)<$2 AND (valid_to IS NULL OR valid_to>$1)
        AND (can_perform_direct OR can_perform_setup OR can_perform_closeout)`,
      [new Date(from), end]
    )
    return {
      currentBeds: beds.rows,
      beds: beds.rows.filter((b) => b.inPeriod).map((b) => b.id),
      employees: employees.rows.map((e) => e.id),
      qualified: qualified.rows
    }
  }
}
