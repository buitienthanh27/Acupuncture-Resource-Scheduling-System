import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { PriceAction } from '../../../application/contracts/resources.js'
export class PgPriceBook {
  constructor(private resolve: (tx: Tx) => PoolClient) {}
  async read(tx: Tx) {
    const db = this.resolve(tx)
    const targets = (
      await db.query(`SELECT 'EXAM' AS kind,NULL::uuid AS id,'Công khám' AS name
      UNION ALL SELECT 'PROCEDURE',id,code||' · '||display_name FROM procedures
      UNION ALL SELECT 'MACHINE',id,code||' · '||display_name FROM machines ORDER BY kind,name`)
    ).rows
    const rates = (
      await db.query(`SELECT id,kind,coalesce(procedure_id,machine_id) AS target,version,amount_vnd::text AS "amountVnd",
      ceil(extract(epoch FROM lower(effective))*1000)::float8 AS "from",ceil(extract(epoch FROM upper(effective))*1000)::float8 AS "until"
      FROM service_prices ORDER BY lower(effective) DESC, version DESC,id`)
    ).rows
    const policy = (
      await db.query(
        `SELECT version,mode,phases,changed_at AS "changedAt" FROM service_share_policies ORDER BY version DESC LIMIT 1`
      )
    ).rows[0]
    return { targets, rates, policy: policy ?? { mode: 'A', version: 0, phases: {}, changedAt: null } }
  }
  async write(tx: Tx, actor: string, at: number, c: PriceAction) {
    const db = this.resolve(tx)
    if (c.type === 'POLICY') {
      await db.query(
        'INSERT INTO service_share_policies(version,mode,phases,changed_at,actor) VALUES ($1,$2,$3,$4,$5)',
        [c.version + 1, c.mode, c.phases, new Date(at), actor]
      )
    } else {
      const prev = await db.query(
        `SELECT id,version,lower(effective) AS start, upper(effective) AS stop FROM service_prices
       WHERE kind=$1 AND coalesce(procedure_id,machine_id) IS NOT DISTINCT FROM $2::uuid ORDER BY version DESC LIMIT 1 FOR UPDATE`,
        [c.kind, c.target]
      )
      const last = prev.rows[0]
      if (
        (last?.version ?? 0) !== c.version ||
        (last && (last.start.getTime() >= c.from || (last.stop && last.stop.getTime() > c.from)))
      )
        throw new DomainError('STALE_REVISION')
      if (last && !last.stop)
        await db.query("UPDATE service_prices SET effective=tstzrange(lower(effective),$1,'[)') WHERE id=$2", [
          new Date(c.from),
          last.id
        ])
      await db.query(
        `INSERT INTO service_prices(id,kind,procedure_id,machine_id,version,amount_vnd,effective,created_by)
      VALUES(gen_random_uuid(),$1,$2,$3,$4,$5,tstzrange($6,NULL,'[)'),$7)`,
        [
          c.kind,
          c.kind === 'PROCEDURE' ? c.target : null,
          c.kind === 'MACHINE' ? c.target : null,
          c.version + 1,
          c.amountVnd,
          new Date(c.from),
          actor
        ]
      )
    }
    await db.query('UPDATE clinic_operational_state SET board_revision=board_revision+1 WHERE id=1')
  }
}
