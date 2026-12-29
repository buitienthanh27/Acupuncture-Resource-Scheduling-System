import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { MachinePriceRequest, PriceVersionPort } from '../../../application/contracts/resources.js'

// One indexed lookup batch, including when multiple uses refer to the same price.
// Keep [start,end) in PostgreSQL so sub-millisecond boundaries are never rounded.
export class PgMachinePrices implements PriceVersionPort<Tx> {
  constructor(private readonly db: (tx: Tx) => PoolClient) {}
  async machinePrices(tx: Tx, requests: readonly MachinePriceRequest[]) {
    if (!requests.length) return []
    const result = await this.db(tx).query<{ ordinal: number; amount: string }>(
      `
      SELECT r.n::int AS ordinal,p.amount_vnd::text AS amount
      FROM unnest($1::uuid[],$2::uuid[],$3::integer[],$4::timestamptz[])
        WITH ORDINALITY AS r(price_id,machine_id,version,started_at,n)
      JOIN service_prices p ON p.id=r.price_id AND p.kind='MACHINE'
        AND p.machine_id=r.machine_id AND p.version=r.version AND p.effective @> r.started_at
      ORDER BY r.n`,
      [
        requests.map((r) => r.priceId),
        requests.map((r) => r.machineId),
        requests.map((r) => r.version),
        requests.map((r) => new Date(r.actualStart))
      ]
    )
    return result.rows.map((row) => ({ ...requests[row.ordinal - 1]!, amountVnd: row.amount }))
  }
}
