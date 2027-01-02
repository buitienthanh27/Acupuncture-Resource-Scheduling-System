import type { ServiceRecord, ReportDependencies } from '../../ports/reporting.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import { clinicDate, dayNumber } from '../../../domain/shared/clinic-date.js'
import { distribute, vnd } from '../../../domain/reporting/valuation.js'
import { checkRecord } from './service-basis.js'
import type { machineValueLines } from './machine-values.js'
import { workflowAccess } from '../../../domain/identity/workflow.js'

export interface PriceChangeRow {
  day: string
  service: string
  beforeVnd: string | null
  afterVnd: string
  actor: string
  reason: string | null
}
interface Totals {
  count: number
  priced: number
  missing: number
  knownVnd: string
}
interface Share {
  employeeId: string
  examVnd: string
  procedureVnd: string
  totalVnd: string
}
export interface ValueReport {
  from: string
  to: string
  totals: Totals
  byKind: Record<'EXAM' | 'PROCEDURE' | 'MACHINE', Totals>
  days: { day: string; totals: Totals }[]
  methods: { service: string; totals: Totals }[]
  people?: Share[]
  unassignedVnd?: string
  details: {
    day: string
    service: string
    id: string
    amountVnd: string | null
    people?: string[]
    held?: { priceStart: number; start: number; procedureId: string }
    recipients?: string[]
  }[]
  changes: PriceChangeRow[]
}

type Source = Pick<ReportDependencies, 'access' | 'limit'> & {
  settings(tx: Tx, lock: boolean): Promise<Parameters<typeof workflowAccess>[0] & { revision: string }>
  load(
    tx: Tx,
    from: string,
    to: string,
    limit: number
  ): Promise<{
    records: readonly ServiceRecord[]
    names?: {
      employees: ReadonlyMap<string, string>
      procedures: ReadonlyMap<string, string>
      machines: ReadonlyMap<string, string>
    }
    machines: Readonly<Awaited<ReturnType<typeof machineValueLines>>>
    changes: readonly PriceChangeRow[]
  }>
}
const empty = (): Totals => ({ count: 0, priced: 0, missing: 0, knownVnd: '0' })
function add(t: Totals, value: string | null) {
  t.count++
  if (value === null) t.missing++
  else {
    t.priced++
    t.knownVnd = String(BigInt(t.knownVnd) + vnd(value))
  }
}

async function viewer(d: Source, tx: Tx, actor: string, lock: boolean) {
  const { sessionId } = await d.access(tx, actor, 'reports:service-values:read', lock)
  const settings = await d.settings(tx, lock)
  const flags = workflowAccess(settings)
  if (!flags.viewServices) throw new DomainError('FORBIDDEN')
  return { sessionId, allocation: flags.viewAllocation, revision: settings.revision }
}
async function snapshot(d: Source, tx: Tx, actor: string, from: string, to: string) {
  const access = await viewer(d, tx, actor, false)
  const report = await aggregate(d, tx, from, to, access.allocation)
  return { access, report }
}

export async function serviceReport(d: Source, tx: Tx, actor: string, from: string, to: string): Promise<ValueReport> {
  return (await snapshot(d, tx, actor, from, to)).report
}

// Bind the download to this period and its visible contents. Unrelated bed moves before the click are harmless.
export async function serviceView(
  d: Source & Pick<ReportDependencies, 'sha256'>,
  tx: Tx,
  actor: string,
  from: string,
  to: string
) {
  const { access, report } = await snapshot(d, tx, actor, from, to)
  const snapshotId = d.sha256(Buffer.from(JSON.stringify([access.revision, report])))
  return { report, snapshotId, access }
}

type ExportSource = Source &
  Pick<ReportDependencies, 'uow' | 'state' | 'read' | 'sha256' | 'id'> & {
    write(report: ValueReport, signal: AbortSignal): Promise<Uint8Array>
    // Persist the issue receipt and audit only. Save proof is handled separately.
    issue(
      tx: Tx,
      entry: {
        actor: string
        sessionId: string
        exportId: string
        sha256: string
        at: number
        epoch: string
        revision: string
        settingsRevision: string
        snapshotId: string
        from: string
        to: string
        allocation: boolean
        complete: boolean
      }
    ): Promise<void>
  }

export async function issueServiceReport(
  d: ExportSource,
  actor: string,
  from: string,
  to: string,
  signal: AbortSignal,
  expectedSnapshot?: string
) {
  signal.throwIfAborted()
  const snapshot = await d.read(async (tx) => {
    const state = await d.state(tx, false)
    return { state, ...(await serviceView(d, tx, actor, from, to)) }
  })
  if (expectedSnapshot !== undefined && snapshot.snapshotId !== expectedSnapshot)
    throw new DomainError('STALE_REVISION')
  signal.throwIfAborted()
  const bytes = await d.write(snapshot.report, signal)
  signal.throwIfAborted()
  const exportId = d.id(),
    sha256 = d.sha256(bytes)
  await d.uow.run(async (tx) => {
    const { epoch, now, revision } = await d.state(tx, true)
    const current = await viewer(d, tx, actor, true)
    if (current.sessionId !== snapshot.access.sessionId || epoch !== snapshot.state.epoch)
      throw new DomainError('UNAUTHENTICATED')
    if (current.allocation !== snapshot.access.allocation) throw new DomainError('FORBIDDEN')
    if (current.revision !== snapshot.access.revision || revision !== snapshot.state.revision)
      throw new DomainError('STALE_REVISION')
    signal.throwIfAborted()
    await d.issue(tx, {
      actor,
      sessionId: current.sessionId,
      exportId,
      sha256,
      at: now,
      epoch,
      revision,
      settingsRevision: current.revision,
      snapshotId: snapshot.snapshotId,
      from,
      to,
      allocation: current.allocation,
      complete: snapshot.report.totals.missing === 0 && !snapshot.report.details.some((d) => d.held)
    })
    signal.throwIfAborted()
  })
  signal.throwIfAborted()
  return { bytes, exportId, revision: snapshot.state.revision, snapshotId: snapshot.snapshotId }
}

async function aggregate(d: Source, tx: Tx, from: string, to: string, allocation: boolean): Promise<ValueReport> {
  if (dayNumber(from) > dayNumber(to)) throw new DomainError('INVALID_DATE')
  const { records, changes, machines, names } = await d.load(tx, from, to, d.limit + 1)
  const employeeLabel = (id: string) => names?.employees.get(id) ?? id
  const procedureLabel = (id: string) => names?.procedures.get(id) ?? id
  if (records.length + machines.length > d.limit || changes.length > d.limit)
    throw new DomainError('EXPORT_LIMIT_EXCEEDED')
  const days = new Map<string, Totals>()
  const methods = new Map<string, Totals>()
  const staff = new Map<string, Share>()
  const details: ValueReport['details'] = []
  const totals = empty()
  const byKind = { EXAM: empty(), PROCEDURE: empty(), MACHINE: empty() }
  const seen = new Set<string>()
  let unassigned = 0n
  for (const record of records) {
    const { source, day, recipients, key, price } = record
    const people = checkRecord(record)
    const token = source.kind + '/' + source.id
    if (seen.has(token) || day < from || day > to) throw new DomainError('INVALID_REPORT_SOURCE')
    seen.add(token)
    const service = key.kind === 'EXAM' ? 'Công khám' : key.procedureId
    const amountVnd = price?.amountVnd ?? null
    add(totals, amountVnd)
    add(byKind[key.kind], amountVnd)
    const date = days.get(day) ?? empty()
    add(date, amountVnd)
    days.set(day, date)
    if (key.kind === 'PROCEDURE') {
      const group = methods.get(service) ?? empty()
      add(group, amountVnd)
      methods.set(service, group)
    }
    const entry = {
      day,
      service: key.kind === 'PROCEDURE' ? procedureLabel(service) : service,
      id: source.id,
      amountVnd,
      ...(record.heldPriceStart !== undefined && source.kind === 'PROCEDURE'
        ? { held: { priceStart: record.heldPriceStart, start: source.actualStart!, procedureId: source.procedureId } }
        : {})
    }
    if (!allocation) {
      details.push(entry)
      continue
    }
    const parts = distribute(amountVnd, recipients)
    details.push({ ...entry, people, recipients: [...recipients] })
    unassigned += BigInt(parts.unassignedVnd ?? '0')
    for (const { employeeId, amountVnd: amount } of parts.shares) {
      const line = staff.get(employeeId) ?? { employeeId, examVnd: '0', procedureVnd: '0', totalVnd: '0' }
      const field = key.kind === 'EXAM' ? 'examVnd' : 'procedureVnd'
      line[field] = String(BigInt(line[field]) + BigInt(amount))
      line.totalVnd = String(BigInt(line.examVnd) + BigInt(line.procedureVnd))
      staff.set(employeeId, line)
    }
  }
  // The machine price is a separate line. Never multiply by the number of staff
  // or attribute its value to the doctor or technician.
  for (const machine of machines) {
    const token = 'MACHINE/' + machine.useId
    const day = clinicDate(machine.completedAt)
    if (
      seen.has(token) ||
      day < from ||
      day > to ||
      machine.pricing.kind === 'INCLUDED' ||
      (machine.pricing.kind === 'MISSING') !== (machine.amountVnd === null)
    )
      throw new DomainError('INVALID_REPORT_SOURCE')
    seen.add(token)
    const date = days.get(day) ?? empty()
    add(date, machine.amountVnd)
    days.set(day, date)
    add(byKind.MACHINE, machine.amountVnd)
    add(totals, machine.amountVnd)
    unassigned += BigInt(machine.amountVnd ?? '0')
    details.push({
      day,
      id: machine.useId,
      service: 'Máy · ' + (names?.machines.get(machine.machineId) ?? machine.machineId),
      amountVnd: machine.amountVnd,
      ...(allocation ? { people: [], recipients: [] } : {})
    })
  }
  const people = [...staff.values()].sort((a, b) => a.employeeId.localeCompare(b.employeeId))
  if (allocation && people.reduce((n, row) => n + BigInt(row.totalVnd), unassigned) !== BigInt(totals.knownVnd))
    throw new DomainError('INVALID_REPORT_SOURCE')
  return {
    from,
    to,
    totals,
    byKind,
    details: details
      .map((row) => ({
        ...row,
        ...(row.people
          ? {
              people: row.people.map(employeeLabel),
              recipients: row.recipients!.map(employeeLabel)
            }
          : {})
      }))
      .sort((a, b) => a.day.localeCompare(b.day) || a.id.localeCompare(b.id)),
    days: [...days.keys()].sort().map((day) => ({ day, totals: days.get(day)! })),
    methods: [...methods.keys()]
      .sort()
      .map((service) => ({ service: procedureLabel(service), totals: methods.get(service)! })),
    ...(allocation
      ? {
          people: people.map((p) => ({ ...p, employeeId: employeeLabel(p.employeeId) })),
          unassignedVnd: String(unassigned)
        }
      : {}),
    changes: changes.map(({ day, service, beforeVnd, afterVnd, actor, reason }) => {
      if (day < from || day > to) throw new DomainError('INVALID_REPORT_SOURCE')
      if (beforeVnd !== null) vnd(beforeVnd)
      vnd(afterVnd)
      return { day, service, beforeVnd, afterVnd, actor, reason }
    })
  }
}
