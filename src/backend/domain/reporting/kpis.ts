import { DomainError } from '../shared/domain-error.js'

const minute = 60000
interface Interval {
  id: string
  start: number
  end: number | null
}
export interface MeasurementWindow {
  from: number
  to: number
  asOf: number
}
export interface SessionFact {
  id: string
  end: number | null
  outcome: 'NORMAL' | 'INTERRUPTED_COUNTED' | 'INTERRUPTED_PRESERVED' | null
  packageId: string
  complete: boolean
}
export interface MethodFact {
  execution: string
  methodId: string
  end: number | null
  completed: boolean
}
export interface QueueFact {
  visit: string
  queued: number | null
  started: number | null
  absences: { start: number; end: number | null }[]
  left: null | { at: number; examined: boolean; reason: string }
}
export interface WorkFacts {
  sessions: SessionFact[]
  methods: MethodFact[]
  steps: { session: string; end: number | null; due: number }[]
  bedWork: Interval[]
  direct: Interval[]
  exams: Interval[]
  cleaning: Interval[]
  waitingForCleaner: Interval[]
  queue: QueueFact[]
}
export interface Availability {
  beds: Interval[] | null
  staff: Interval[] | null
  ready: Interval[] | null
}
export interface Assumptions {
  // Durations include buffers exactly once. A null duration means no proven minimum.
  bed: null | { kind: 'HOMOGENEOUS' | 'FIXED_MIX'; minutes: number }
  staff: null | { minutes: number }
  toleranceMinutes: number | null
}
export interface SimulationRun {
  // Fingerprint covers arrivals, seed, horizon, solver, policy and mix, excluding the added resource.
  fingerprint: string
  resources: string[]
  status: 'BEST_FOUND' | 'TIMEOUT' | 'INFEASIBLE'
  validated: boolean
  completedWithinH: number
  waitingCost: number
}
export interface KpiInput {
  window: MeasurementWindow
  actual: WorkFacts
  history: { sessions: SessionFact[]; methods: MethodFact[] }
  availability: Availability
  assumptions: Assumptions
  conflicts: { requestId: string; at: number }[] | null
  simulation?: { base: SimulationRun; extra: SimulationRun }
}

// Merge per resource after clipping. A break between two shifts cannot be used
// to complete a cycle. Missing history is distinct from a measured empty list.
function union(rows: Interval[], w: MeasurementWindow) {
  const spans: { id: string; start: number; end: number }[] = []
  const ordered = rows.slice().sort((a, b) => a.id.localeCompare(b.id) || a.start - b.start)
  for (const item of ordered) {
    const start = Math.max(item.start, w.from),
      end = Math.min(item.end ?? w.asOf, w.to, w.asOf)
    if (start >= end) continue
    const last = spans.at(-1)
    if (last?.id === item.id && start <= last.end) last.end = Math.max(last.end, end)
    else spans.push({ id: item.id, start, end })
  }
  return spans
}
const minutes = (spans: { start: number; end: number }[]) =>
  spans.reduce((sum, x) => sum + (x.end - x.start), 0) / minute
function usage(rows: Interval[], available: number | null, w: MeasurementWindow) {
  const numerator = minutes(union(rows, w))
  return {
    numerator,
    denominator: available,
    percent: available ? (numerator * 100) / available : null,
    ongoing: rows.some((x) => x.end === null && x.start < Math.min(w.to, w.asOf) && w.asOf < w.to)
  }
}
function counts(keys: string[]) {
  const result = new Map<string, number>()
  for (const key of keys) result.set(key, (result.get(key) ?? 0) + 1)
  return Object.fromEntries(result)
}
function throughput(facts: { sessions: SessionFact[]; methods: MethodFact[] }, inside: (t: number | null) => boolean) {
  const sessions = [...new Map(facts.sessions.filter((s) => inside(s.end)).map((s) => [s.id, s])).values()]
  const normal = sessions.filter((s) => s.outcome === 'NORMAL' && s.complete)
  const methods = new Map(
    facts.methods.filter((m) => m.completed && inside(m.end)).map((m) => [m.execution, m.methodId])
  )
  return {
    normal: normal.length,
    interruptedCounted: sessions.filter((s) => s.outcome === 'INTERRUPTED_COUNTED').length,
    interruptedPreserved: sessions.filter((s) => s.outcome === 'INTERRUPTED_PRESERVED').length,
    packages: counts(normal.map((s) => s.packageId)),
    methods: counts([...methods.values()])
  }
}
function marginal(pair: KpiInput['simulation']) {
  if (!pair) return null
  const { base, extra } = pair
  const resources = new Set(extra.resources)
  const comparable =
    base.fingerprint !== '' &&
    base.fingerprint === extra.fingerprint &&
    new Set(base.resources).size === base.resources.length &&
    resources.size === extra.resources.length &&
    resources.size === base.resources.length + 1 &&
    base.resources.every((r) => resources.has(r)) &&
    [base, extra].every((r) => r.validated && r.status !== 'INFEASIBLE')
  return {
    base: base.status,
    extra: extra.status,
    comparable,
    completedDelta: comparable ? extra.completedWithinH - base.completedWithinH : null,
    waitingDelta: comparable ? extra.waitingCost - base.waitingCost : null
  }
}

export class KpiCalculator {
  calculate(input: KpiInput) {
    const { window: w, actual: a, availability, assumptions: assume } = input
    if (![w.from, w.to, w.asOf].every(Number.isFinite) || w.from >= w.to) throw new DomainError('INVALID_DATA')
    const inside = (at: number | null) => at !== null && at >= w.from && at < w.to && at <= w.asOf
    const beds = availability.beds && union(availability.beds, w)
    const bedMinutes = beds && minutes(beds)
    const staffMinutes = availability.staff && minutes(union(availability.staff, w))
    const examMinutes = minutes(union(a.exams, w))
    const cycle = assume.bed?.minutes
    const bedBound =
      !beds || !cycle || cycle <= 0
        ? null
        : assume.bed?.kind === 'HOMOGENEOUS'
          ? beds.reduce((n, b) => n + Math.floor((b.end - b.start) / (minute * cycle)), 0)
          : Math.floor(minutes(beds) / cycle)
    const staffBound =
      staffMinutes === null || !assume.staff || assume.staff.minutes <= 0 || staffMinutes < examMinutes
        ? null
        : Math.floor((staffMinutes - examMinutes) / assume.staff.minutes)
    const waits: number[] = [],
      pending: number[] = [],
      left = new Map<string, { examined: boolean; reason: string }>()
    let absentMinutes = 0,
      missing = 0
    for (const q of a.queue) {
      if (q.left && inside(q.left.at)) left.set(q.visit, q.left)
      const started = inside(q.started)
      const cutoff = Math.min(w.to, w.asOf)
      if (
        !started &&
        ((q.started !== null && (q.started < cutoff || inside(q.started))) ||
          (q.left && (q.left.at < cutoff || inside(q.left.at))))
      )
        continue
      const end = started ? q.started! : cutoff
      if (q.queued === null || q.queued > end) {
        if (started) missing++
        continue
      }
      if (!started && q.queued >= cutoff) continue
      const samples = started ? waits : pending
      samples.push((end - q.queued) / minute)
      absentMinutes += minutes(
        union(
          q.absences.map((x) => ({ ...x, id: q.visit })),
          { ...w, from: q.queued, to: end }
        )
      )
    }
    const sum = waits.reduce((n, x) => n + x, 0)
    const tolerance = assume.toleranceMinutes
    const late =
      tolerance === null
        ? null
        : new Set(a.steps.filter((s) => inside(s.end) && s.end! > s.due + tolerance * minute).map((s) => s.session))
            .size
    return {
      window: w,
      assumptions: assume,
      actual: throughput(a, inside),
      history: throughput(input.history, inside),
      bounds: { kind: 'UPPER_BOUND', bedBound, staffBound, bedMinutes, staffMinutes, examMinutes },
      bedUse: usage(a.bedWork, bedMinutes, w),
      directUse: usage([...a.direct, ...a.exams], staffMinutes, w),
      wait: {
        sample: waits.length,
        mean: waits.length ? sum / waits.length : null,
        sum,
        absentMinutes,
        missing,
        pending
      },
      bedMinutes: {
        ready: availability.ready && minutes(union(availability.ready, w)),
        cleaning: minutes(union(a.cleaning, w)),
        waitingForCleaner: minutes(union(a.waitingForCleaner, w))
      },
      late,
      conflicts: input.conflicts && new Set(input.conflicts.filter((c) => inside(c.at)).map((c) => c.requestId)).size,
      departures: counts([...left.values()].map((x) => (x.examined ? 'AFTER_EXAM' : 'BEFORE_EXAM') + ':' + x.reason)),
      simulation: marginal(input.simulation)
    }
  }
}
