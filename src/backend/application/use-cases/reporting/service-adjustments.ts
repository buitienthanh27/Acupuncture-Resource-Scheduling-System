import type { ServicePrice } from '../../contracts/resources.js'
import type { ReportDependencies, SaveAttestation, ServiceRecord } from '../../ports/reporting.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import { dayNumber } from '../../../domain/shared/clinic-date.js'
import { distribute, priceAt, vnd } from '../../../domain/reporting/valuation.js'
import { checkRecord } from './service-basis.js'

export type Adjustment = {
  sourceId?: string | undefined
  type: 'FILL' | 'CORRECT'
  priceId: string
  version: number
  from: number
  until: number
  amountVnd: string
}
export type ValuePeriod = {
  id: string
  from: string
  to: string
  revision: string
}
interface ValueReceipt {
  allocation?: boolean
  actor: string
  sessionId: string
  epoch: string
  sha256: string
  periodId: string
  revision: string
  complete: boolean
  saved: boolean
}
interface Change {
  id: string
  kind: 'EXAM' | 'PROCEDURE'
  version: number
  day: string
  started: number
  before: string | null
  after: string
  unassignedVnd: string
  shares: { employeeId: string; amountVnd: string }[]
}
type Impact = ValuePeriod & { count: number; deltaVnd: string }
export interface ValueAdjustmentStore {
  // Fetch through the catalogue and reporting owners. Hold the same catalogue range lock as creation for a write.
  select(
    tx: Tx,
    query: Adjustment,
    lock: boolean
  ): Promise<{
    price: ServicePrice
    rows: readonly ServiceRecord[]
    periods: readonly ValuePeriod[]
  }>
  change(
    tx: Tx,
    request: {
      actor: string
      sessionId: string
      at: number
      query: Adjustment
      changes: Change[]
      reason: string | null
    }
  ): Promise<void>
  mark(tx: Tx, impacts: Impact[]): Promise<void>
  receipt(tx: Tx, id: string): Promise<ValueReceipt | null>
  clear(tx: Tx, exportId: string, periodId: string, revision: string): Promise<boolean>
}
type Dependencies = Pick<ReportDependencies, 'access' | 'state' | 'read' | 'uow' | 'sha256' | 'trusted'> & {
  values: ValueAdjustmentStore
  // Check the catalog owner's management right on both preview and commit.
  canManagePrices(tx: Tx, actor: string, lock: boolean): Promise<boolean>
  enabled(tx: Tx, lock: boolean): Promise<boolean | { revision: string; allocation: boolean }>
}

function stale(): never {
  throw new DomainError('STALE_REVISION')
}
async function authorize(d: Dependencies, tx: Tx, actor: string, lock: boolean) {
  const state = await d.state(tx, lock)
  const { sessionId } = await d.access(tx, actor, 'reports:service-values:read', lock)
  const settings = await d.enabled(tx, lock)
  if (!settings) throw new DomainError('FORBIDDEN')
  const { epoch, now } = state
  return { sessionId, epoch, now, settings: settings === true ? undefined : settings }
}

async function prepare(d: Dependencies, tx: Tx, actor: string, query: Adjustment, lock: boolean) {
  const { sessionId, epoch, now, settings } = await authorize(d, tx, actor, lock)
  if (!(await d.canManagePrices(tx, actor, lock))) throw new DomainError('FORBIDDEN')
  const { priceId, version, from, until, amountVnd, type } = query
  if (
    !['CORRECT', 'FILL'].includes(type) ||
    !Number.isSafeInteger(from) ||
    !Number.isSafeInteger(until) ||
    from >= until
  )
    throw new DomainError('INVALID_REPORT_SOURCE')
  const amount = vnd(amountVnd)
  const { price, rows, periods } = await d.values.select(tx, query, lock)
  if (
    price.id !== priceId ||
    price.version !== version ||
    from < price.from ||
    (price.until !== null && until > price.until)
  )
    stale()
  if (type === 'FILL' && amountVnd !== price.amountVnd) stale()
  if (
    query.sourceId &&
    (type !== 'CORRECT' || amountVnd !== price.amountVnd || until !== from + 1 || rows.length !== 1)
  )
    stale()
  let before = 0n,
    after = 0n
  const changes: Change[] = []
  const seen = new Set<string>()
  const days = new Map<string, { count: number; delta: bigint }>()
  for (const row of rows) {
    checkRecord(row)
    const { source, key } = row
    const start = source.actualStart
    if (start === null || start < from || start >= until || !priceAt(key, start, [price])) continue
    if (query.sourceId) {
      if (row.heldPriceStart === undefined || source.id !== query.sourceId || source.kind !== 'PROCEDURE' || !row.price)
        stale()
    } else if (type === 'FILL' ? row.price !== null : row.price?.id !== priceId || row.price.version !== version)
      continue
    if (!query.sourceId && row.price?.amountVnd === amountVnd) continue
    const token = key.kind + '/' + source.id
    if (seen.has(token)) stale()
    seen.add(token)
    const old = row.price === null ? 0n : vnd(row.price.amountVnd)
    const day = days.get(row.day) ?? { count: 0, delta: 0n }
    day.count++
    day.delta += amount - old
    days.set(row.day, day)
    before += old
    after += amount
    const parts = distribute(amountVnd, row.recipients)
    changes.push({
      id: source.id,
      kind: key.kind,
      version: row.version,
      day: row.day,
      started: start,
      before: row.price?.amountVnd ?? null,
      after: amountVnd,
      shares: parts.shares,
      unassignedVnd: parts.unassignedVnd!
    })
  }
  changes.sort((a, b) => a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id))
  const affected: Impact[] = []
  const periodIds = new Set<string>()
  for (const p of periods) {
    if (dayNumber(p.from) > dayNumber(p.to) || periodIds.has(p.id)) stale()
    periodIds.add(p.id)
    let count = 0,
      delta = 0n
    for (const [day, total] of days)
      if (day >= p.from && day <= p.to) {
        count += total.count
        delta += total.delta
      }
    if (count) affected.push({ id: p.id, from: p.from, to: p.to, revision: p.revision, count, deltaVnd: String(delta) })
  }
  affected.sort((a, b) => a.id.localeCompare(b.id))
  const token = d.sha256(
    Buffer.from(
      JSON.stringify([
        actor,
        sessionId,
        epoch,
        settings?.revision,
        type,
        query.sourceId,
        priceId,
        version,
        from,
        until,
        amountVnd,
        changes,
        affected
      ])
    )
  )
  const preview = {
    token,
    count: changes.length,
    beforeVnd: String(before),
    afterVnd: String(after),
    deltaVnd: String(after - before),
    affected
  }
  return { preview, changes, sessionId, now }
}

export function serviceAdjustments(d: Dependencies) {
  return {
    preview(actor: string, query: Adjustment) {
      return d.read(async (tx) => (await prepare(d, tx, actor, query, false)).preview)
    },
    confirm(actor: string, query: Adjustment, token: string, reason?: string) {
      return d.uow.run(async (tx) => {
        const { preview, changes, sessionId, now } = await prepare(d, tx, actor, query, true)
        if (!changes.length || token !== preview.token) stale()
        const explanation = query.type === 'CORRECT' ? reason?.trim() : null
        if (query.type === 'CORRECT' && !explanation) throw new DomainError('REASON_REQUIRED')
        await d.values.change(tx, { actor, sessionId, at: now, query, changes, reason: explanation ?? null })
        if (preview.affected.length) await d.values.mark(tx, preview.affected)
        return preview
      })
    },
    confirmSave(actor: string, attestation: SaveAttestation) {
      return d.uow.run(async (tx) => {
        const { sessionId, epoch, settings } = await authorize(d, tx, actor, true)
        const issued = await d.values.receipt(tx, attestation.exportId)
        if (
          !issued ||
          issued.actor !== actor ||
          (settings && issued.allocation !== settings.allocation) ||
          issued.epoch !== epoch ||
          issued.sessionId !== sessionId ||
          issued.sha256 !== attestation.sha256 ||
          !d.trusted(attestation)
        )
          throw new DomainError('FORBIDDEN')
        if (!issued.complete) throw new DomainError('INCOMPLETE_EXPORT')
        if (!issued.saved && !(await d.values.clear(tx, attestation.exportId, issued.periodId, issued.revision)))
          stale()
      })
    }
  }
}
