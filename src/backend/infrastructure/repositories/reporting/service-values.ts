import type { Resolver } from './service-ledger.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { ServiceRecord } from '../../../application/ports/reporting.js'
import type { ValueAdjustmentStore, ValuePeriod } from '../../../application/use-cases/reporting/service-adjustments.js'
import type { PriceChangeRow, issueServiceReport } from '../../../application/use-cases/reporting/service-report.js'
import type { ServicePrice } from '../../../application/contracts/resources.js'
import { DomainError } from '../../../domain/shared/domain-error.js'

import { randomUUID } from 'node:crypto'

const columns = `coalesce(e.revised_basis,e.basis) AS basis,e.held_price_start AS held,e.revision, p.id, p.version,
ceil(extract(epoch from lower(p.effective))*1000)::float8 AS "from",
ceil(extract(epoch from upper(p.effective))*1000)::float8 AS "until", e.amount_vnd::text AS "amountVnd"`
type RecordRow = {
  held: Date | null
  basis: ServiceRecord
  revision: number
  id: string | null
  version: number
  from: number
  until: number | null
  amountVnd: string
}
function record(r: RecordRow): ServiceRecord {
  const { basis, revision, id, version, from, until, amountVnd } = r
  return {
    ...basis,
    ...(r.held ? { heldPriceStart: r.held.getTime() } : {}),
    version: revision,
    price: id ? { ...basis.key, id, version, from, until, amountVnd } : null
  }
}
function changed(count: number | null) {
  if (count !== 1) throw new DomainError('STALE_REVISION')
}
export class PgServiceValues implements ValueAdjustmentStore {
  constructor(
    private db: Resolver,
    private limit: number
  ) {}

  async pending(tx: Tx) {
    return (
      await this.db(tx).query<ValuePeriod & { count: number; deltaVnd: string }>(
        `SELECT id,first_day::text AS "from",last_day::text AS "to",revision,pending_count AS count,delta::text AS "deltaVnd" FROM service_value_periods WHERE pending_count>0 ORDER BY last_day DESC,first_day DESC`
      )
    ).rows
  }
  async load(tx: Tx, from: string, to: string, limit: number) {
    const db = this.db(tx)
    const records = (
      await db.query<RecordRow>(
        `SELECT ${columns} FROM service_value_entries e
      LEFT JOIN service_prices p ON e.current_price=p.id WHERE e.completed_day BETWEEN $1 AND $2
      ORDER BY e.completed_day,e.kind,e.source_id LIMIT $3`,
        [from, to, limit]
      )
    ).rows.map(record)
    const machines = records.flatMap(({ source: s }) =>
      (s.machines ?? []).map((m) => ({
        kind: 'MACHINE' as const,
        machineId: m.machineId,
        executionId: s.id,
        useId: m.stepId + '-' + m.machineId,
        completedAt: s.completedAt!,
        pricing: { kind: 'SEPARATE' as const, priceId: m.priceId, version: m.version },
        amountVnd: m.amountVnd
      }))
    )
    const adjustments = (
      await db.query<Omit<PriceChangeRow, 'service'> & { procedureId: string | null }>(
        `SELECT e.completed_day::text AS day,
      e.service_id AS "procedureId",c.before_vnd::text AS "beforeVnd",c.after_vnd::text AS "afterVnd",
      u.display_name AS actor,c.reason FROM service_value_entries e JOIN service_value_changes c USING(kind,source_id)
      JOIN users u ON u.id=c.actor
      WHERE e.completed_day BETWEEN $1 AND $2 ORDER BY c.recorded_at DESC,c.source_id,c.kind,c.revision DESC LIMIT $3`,
        [from, to, limit]
      )
    ).rows
    // UUID uniqueness is local to a table. Do not mix labels across catalogs.
    const employees = new Set<string>(),
      procedures = new Set<string>(),
      machinesUsed = new Set<string>()
    for (const change of adjustments) if (change.procedureId) procedures.add(change.procedureId)
    for (const { source } of records) {
      if (source.kind === 'PROCEDURE') procedures.add(source.procedureId)
      for (const work of source.work) employees.add(work.employeeId)
      for (const m of source.machines ?? []) machinesUsed.add(m.machineId)
    }
    const names = {
      employees: new Map<string, string>(),
      procedures: new Map<string, string>(),
      machines: new Map<string, string>()
    }
    if (records.length || procedures.size) {
      const { rows } = await db.query<{ kind: keyof typeof names; id: string; name: string }>(
        `SELECT 'employees' AS kind,id,code||' · '||full_name AS name FROM employees WHERE id=ANY($1::uuid[])
      UNION ALL SELECT 'procedures',id,
        CASE WHEN count(*) OVER (PARTITION BY lower(btrim(display_name)))>1 OR btrim(display_name)='Công khám'
          THEN code||' · '||display_name ELSE display_name END
        FROM procedures WHERE id=ANY($2::uuid[])
      UNION ALL SELECT 'machines',id,code FROM machines WHERE id=ANY($3::uuid[])`,
        [[...employees], [...procedures], [...machinesUsed]]
      )
      for (const row of rows) names[row.kind].set(row.id, row.name)
    }
    const changes = adjustments.map(({ procedureId, ...change }) => ({
      ...change,
      service: procedureId ? (names.procedures.get(procedureId) ?? procedureId) : 'Công khám'
    }))
    return { records, machines, changes, names }
  }
  async select(tx: Tx, q: Parameters<ValueAdjustmentStore['select']>[1], lock: boolean) {
    const db = this.db(tx)
    const {
      rows: [price]
    } = await db.query<ServicePrice>(
      `SELECT id,version,kind,procedure_id AS "procedureId",amount_vnd::text AS "amountVnd",
     ceil(extract(epoch FROM lower(effective))*1000)::float8 AS "from",ceil(extract(epoch FROM upper(effective))*1000)::float8 AS "until"
     FROM service_prices WHERE id=$1 AND kind IN ('EXAM','PROCEDURE')` + (lock ? ' FOR UPDATE' : ''),
      [q.priceId]
    )
    if (!price) throw new DomainError('STALE_REVISION')
    const target = price.kind === 'EXAM' ? null : price.procedureId
    const { rows } = await db.query<RecordRow>(
      `SELECT ${columns} FROM service_value_entries e
     LEFT JOIN service_prices p ON e.current_price=p.id
     WHERE e.kind=$1 AND e.service_id ${target ? '=$2::uuid' : 'IS NULL AND $2::uuid IS NULL'}
       AND e.started_at >= $3 AND e.started_at<$4 AND ${q.type === 'FILL' ? 'e.current_price IS NULL' : q.sourceId ? 'e.source_id=$6 AND e.held_price_start IS NOT NULL' : 'e.current_price=$6 AND e.held_price_start IS NULL'}
       ORDER BY e.started_at,e.source_id LIMIT $5` + (lock ? ' FOR UPDATE OF e' : ''),
      [
        price.kind,
        target,
        new Date(q.from),
        new Date(q.until),
        this.limit + 1,
        ...(q.type === 'FILL' ? [] : [q.sourceId ?? price.id])
      ]
    )
    if (rows.length > this.limit) throw new DomainError('EXPORT_LIMIT_EXCEEDED')
    const periods = (
      await db.query<ValuePeriod>(
        `SELECT id,first_day::text AS "from",last_day::text AS "to",revision FROM service_value_periods ORDER BY id` +
          (lock ? ' FOR UPDATE' : '')
      )
    ).rows
    return { price, rows: rows.map(record), periods }
  }
  async change(tx: Tx, r: Parameters<ValueAdjustmentStore['change']>[1]) {
    const rows = r.changes.map((c) => ({ ...c, parts: { shares: c.shares, unassignedVnd: c.unassignedVnd } }))
    const { rowCount } = await this.db(tx).query(
      `WITH batch AS (
       SELECT * FROM jsonb_to_recordset($1::jsonb) AS b(id uuid,kind text,version int,before bigint,after bigint,parts jsonb)
      ), written AS (
       UPDATE service_value_entries e SET amount_vnd=b.after,allocation=b.parts,held_price_start=NULL,current_price=$2,revision=e.revision+1
       FROM batch b WHERE e.source_id=b.id AND e.kind=b.kind AND e.revision=b.version AND e.amount_vnd IS NOT DISTINCT FROM b.before
       RETURNING e.kind,e.source_id,e.revision,b.before,e.amount_vnd,e.allocation
      ) INSERT INTO service_value_changes(kind,source_id,revision,actor,recorded_at,operation,reason,before_vnd,after_vnd,price_id,allocation)
       SELECT kind,source_id,revision,$3,$4,$5,$6,before,amount_vnd,$2,allocation FROM written`,
      [JSON.stringify(rows), r.query.priceId, r.actor, new Date(r.at), r.query.type, r.reason]
    )
    if (rowCount !== rows.length) throw new DomainError('STALE_REVISION')
    await this.db(tx).query('UPDATE clinic_operational_state SET board_revision=board_revision+1 WHERE id=1')
  }
  async mark(tx: Tx, impacts: Parameters<ValueAdjustmentStore['mark']>[1]) {
    const { rowCount } = await this.db(tx).query(
      `UPDATE service_value_periods p SET revision=gen_random_uuid(),
     pending_count=p.pending_count+b.count,delta=p.delta+b."deltaVnd" FROM
     jsonb_to_recordset($1::jsonb) AS b(id uuid,revision uuid,count int,"deltaVnd" numeric)
     WHERE p.id=b.id AND p.revision=b.revision`,
      [JSON.stringify(impacts)]
    )
    if (rowCount !== impacts.length) throw new DomainError('STALE_REVISION')
  }
  async issue(tx: Tx, entry: Parameters<Parameters<typeof issueServiceReport>[0]['issue']>[1]) {
    const db = this.db(tx)
    await db.query(
      `INSERT INTO service_value_periods(id,first_day,last_day) VALUES($1,$2,$3) ON CONFLICT(first_day,last_day) DO NOTHING`,
      [randomUUID(), entry.from, entry.to]
    )
    changed(
      (
        await db.query(
          `INSERT INTO service_value_exports(id,period_id,revision,actor,session_id,epoch,sha256,issued_at,complete,allocation)
    SELECT $1,id,revision,$2,$3,$4,$5,$6,$7,$8 FROM service_value_periods WHERE first_day=$9 AND last_day=$10`,
          [
            entry.exportId,
            entry.actor,
            entry.sessionId,
            entry.epoch,
            entry.sha256,
            new Date(entry.at),
            entry.complete,
            entry.allocation,
            entry.from,
            entry.to
          ]
        )
      ).rowCount
    )
  }
  async receipt(tx: Tx, id: string) {
    return (
      (
        await this.db(tx).query(
          `SELECT actor,session_id AS "sessionId",epoch,sha256,period_id AS "periodId",revision,complete,allocation,
      saved_at IS NOT NULL AS saved FROM service_value_exports WHERE id=$1 FOR UPDATE`,
          [id]
        )
      ).rows[0] ?? null
    )
  }
  async clear(tx: Tx, id: string, periodId: string, revision: string) {
    const db = this.db(tx)
    const cleared = await db.query(
      'UPDATE service_value_periods SET pending_count=0,delta=0 WHERE id=$1 AND revision=$2',
      [periodId, revision]
    )
    if (!cleared.rowCount) return false
    changed(
      (
        await db.query(
          'UPDATE service_value_exports SET saved_at=clock_timestamp() WHERE id=$1 AND period_id=$2 AND revision=$3 AND complete AND saved_at IS NULL',
          [id, periodId, revision]
        )
      ).rowCount
    )
    return true
  }
}
