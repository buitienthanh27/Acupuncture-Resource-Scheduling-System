import { DomainError } from '../../../domain/shared/domain-error.js'
import { bedOverview, visitOverview } from '../../../domain/reporting/overview.js'
import { KpiCalculator, type KpiInput, type QueueFact } from '../../../domain/reporting/kpis.js'
import type { ReportPeriod, VisitMetric, WorkSpan } from '../../contracts/reporting.js'
import type { CapacityEvent, MetricsDependencies, VisitEvent } from '../../ports/reporting.js'

function intervals(ids: string[], events: CapacityEvent[], w: ReportPeriod, work: WorkSpan[], skills?: WorkSpan[]) {
  const active: WorkSpan[] = []
  const groups = new Map<string, CapacityEvent[]>()
  for (const event of events) {
    const rows = groups.get(event.id) ?? []
    rows.push(event)
    groups.set(event.id, rows)
  }
  for (const id of ids) {
    const rows = groups.get(id)
    const first = rows?.[0]
    if (!rows || !first || (!first.initial && first.at > w.from)) return null
    for (const [i, e] of rows.entries()) {
      const start = Math.max(e.at, w.from),
        end = Math.min(rows[i + 1]?.at ?? w.to, w.to, w.asOf)
      if (end <= start) continue
      if (skills) {
        if (!e.duty || e.active == null || e.canTreat == null || e.canExamine == null) return null
        if (!e.active || e.duty !== 'ON_DUTY') continue
        if (e.canExamine) {
          active.push({ id, start, end })
          continue
        }
        if (!e.canTreat) continue
      } else {
        if (!e.admin) return null
        if (e.admin === 'ACTIVE') {
          active.push({ id, start, end })
          continue
        }
        if (e.admin !== 'DRAINING') continue
      }
      for (const x of skills ?? work) {
        if (x.id !== id) continue
        const a = Math.max(start, x.start),
          b = Math.min(end, x.end ?? end)
        if (b > a) active.push({ id, start: a, end: b })
      }
    }
  }
  return active
}

function queue(visits: VisitMetric[], events: VisitEvent[]) {
  const byVisit = new Map<string, QueueFact>()
  for (const v of visits)
    byVisit.set(v.visit, { visit: v.visit, queued: v.queued, started: v.started, absences: [], left: null })
  for (const e of events) {
    const q = byVisit.get(e.visit)
    if (!q) continue
    const last = q.absences.at(-1)
    if (e.action.endsWith('_ABSENT')) q.absences.push({ start: e.at, end: null })
    else {
      if (last?.end === null) last.end = e.at
      if (e.action !== 'WAITING_RETURN')
        q.left = {
          at: e.at,
          examined: false,
          reason: e.action.endsWith('DEFER') ? 'SHIFT_CAPACITY_DEFERRED' : 'CANCELLED'
        }
    }
  }
  let missingExits = 0
  for (const v of visits) {
    const q = byVisit.get(v.visit)!
    if (q.left && v.left && v.deferred === (q.left.reason === 'SHIFT_CAPACITY_DEFERRED')) q.left.examined = v.examined
    else if (v.left || q.left) {
      missingExits++
      byVisit.delete(v.visit)
    }
  }
  return { rows: [...byVisit.values()], missingExits }
}

// Only internally verified manifests can contribute assumptions or a simulation pair.
// No browser-supplied capacity, attendance or solver results are accepted.
export class GetOperationalKpis {
  constructor(private readonly d: MetricsDependencies) {}
  async execute(actor: string, range: Pick<ReportPeriod, 'from' | 'to'>, signal: AbortSignal) {
    return (await this.snapshot(actor, range, signal)).data
  }
  snapshot(actor: string, range: Pick<ReportPeriod, 'from' | 'to'>, signal: AbortSignal) {
    const { from, to } = range
    if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from >= to) throw new DomainError('INVALID_DATA')
    return this.d.read(async (tx) => {
      signal.throwIfAborted()
      const { sessionId } = await this.d.access(tx, actor, 'reports:read', false)
      const { revision, epoch, now, snapshot, windowKey } = await this.d.state(tx, false)
      const window = { from, to, asOf: now }
      const facts = await this.d.metrics.read(tx, window, windowKey ?? null)
      signal.throwIfAborted()
      const resources = await this.d.capacity.capacityHistory(tx, from, Math.min(to, now))
      const timeline = await this.d.timeline.timeline(
        tx,
        window,
        facts.visits.map((v) => v.visit)
      )
      const waits = queue(facts.visits, timeline.visits)
      const availability = {
        beds: intervals(resources.beds, timeline.beds, window, facts.bedWork),
        staff: intervals(resources.employees, timeline.employees, window, [], resources.qualified),
        // An active bed is not necessarily READY. Allocation timestamps alone cannot prove that state.
        ready: null
      }
      const verified = await this.d.manifest?.(tx, window)
      const input: KpiInput = {
        window,
        availability,
        actual: {
          ...facts.actual,
          bedWork: facts.bedWork,
          direct: facts.direct,
          steps: facts.steps,
          exams: facts.exams,
          cleaning: facts.cleaning,
          waitingForCleaner: facts.waitingForCleaner,
          queue: waits.rows
        },
        history: facts.history,
        conflicts: timeline.conflicts,
        assumptions: verified?.assumptions ?? { bed: null, staff: null, toleranceMinutes: null },
        ...(verified?.simulation ? { simulation: verified.simulation } : {})
      }
      const report = new KpiCalculator().calculate(input)
      signal.throwIfAborted()
      const catalog = await this.d.resources.historyOptions(tx)
      const labels = Object.fromEntries(
        [...catalog.packages, ...catalog.methods]
          .filter((x) => [report.actual, report.history].some((v) => v.packages[x.id] || v.methods[x.id]))
          .map((x) => [x.id, x.name + ' · ' + x.code + ' · v' + x.version])
      )
      const currentShift =
        snapshot && snapshot.start <= now && now < snapshot.end ? { from: snapshot.start, to: snapshot.end } : null
      const { arrivals, patients, waiting, admission } = visitOverview(facts.attendance, window)
      // A visit can be in guidance and still waiting for a bed. Never add the two totals.
      const guiding = (await this.d.guidanceAssignments(tx))?.filter((a) => a.status === 'IN_PROGRESS')
      const guidance = guiding
        ? {
            visits: new Set(guiding.map((a) => a.visitId)).size,
            guides: new Set(guiding.map((a) => a.recipientId)).size
          }
        : null
      const live = { asOf: now, waiting, guidance, beds: bedOverview(resources.currentBeds) }
      return {
        sessionId,
        data: {
          ...report,
          arrivals,
          admission,
          patients,
          live,
          labels,
          currentShift,
          generatedAt: now,
          revision,
          recoveryEpoch: epoch,
          timezone: 'Asia/Ho_Chi_Minh',
          sources: {
            actual: 'CLINICAL_EXECUTION',
            history: 'RETROACTIVE',
            simulation: verified?.simulation ? 'PAIRED_RUNS' : null
          },
          missing: {
            bedTimeline: availability.beds === null,
            staffTimeline: availability.staff === null,
            readyTimeline: availability.ready === null,
            exits: waits.missingExits,
            conflicts: timeline.conflicts === null,
            bedCycle: !input.assumptions.bed,
            staffDemand: !input.assumptions.staff,
            tolerance: input.assumptions.toleranceMinutes === null
          }
        }
      }
    })
  }
}
