import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { ServiceKey, ServiceRatePort } from '../../../application/contracts/resources.js'

type Rates = Awaited<ReturnType<ServiceRatePort<Tx>['rates']>>

// No fallback to live configuration: the caller supplies the complete policy history at the actual start.
export class PgServiceRates implements ServiceRatePort<Tx> {
  constructor(
    private readonly db: (tx: Tx) => PoolClient,
    private readonly policies: (tx: Tx, start: number) => Promise<Rates['policies']>
  ) {}
  async rates(tx: Tx, key: ServiceKey, start: number): Promise<Rates> {
    const target = key.kind === 'PROCEDURE' ? key.procedureId : null
    // The instant is an integral millisecond. Ceil both bounds, so [a,b) projected to ms
    // selects precisely the same instants as PostgreSQL even at a fractional boundary.
    const { rows } = await this.db(tx).query<{
      id: string
      version: number
      amount: string
      lo: string
      hi: string | null
    }>(
      `
     SELECT id,version,amount_vnd::text AS amount,
            ceil(extract(epoch from lower(effective))*1000)::bigint::text AS lo,
            ceil(extract(epoch from upper(effective))*1000)::bigint::text AS hi
     FROM service_prices WHERE kind=$1
       AND coalesce(procedure_id,machine_id,'00000000-0000-0000-0000-000000000000'::uuid)
           =coalesce($2::uuid,'00000000-0000-0000-0000-000000000000'::uuid)
       AND procedure_id IS NOT DISTINCT FROM $2::uuid AND effective @> $3::timestamptz
     FOR SHARE`,
      [key.kind, target, new Date(start)]
    )
    return {
      prices: rows.map((p) => ({
        ...key,
        id: p.id,
        version: p.version,
        amountVnd: p.amount,
        from: Number(p.lo),
        until: p.hi === null ? null : Number(p.hi)
      })),
      policies: key.kind === 'EXAM' ? [] : await this.policies(tx, start)
    }
  }
}
