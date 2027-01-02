import { requireFact as check } from './intake.js'
import { minute, type Skill, type Placement } from '../scheduling/model.js'

export type SegmentKind = 'DIRECT' | 'MACHINE_RUN' | 'MONITOR' | 'PAUSE' | 'MONITOR_GAP'
export interface Segment {
  id: string
  kind: SegmentKind
  actorId: string
  source: string
  start: number
  end: number | null
  employeeId?: string
  machineId?: string
  recordedAt: number
}
export interface Step {
  id: string
  item: string
  execution: string
  procedure: string
  versionId: string
  name: string
  kind: Skill
  employee: string | null
  machine: string | null
  planned: number
  due: number
  device: string | null
  status: 'PLANNED' | 'IN_PROGRESS' | 'PAUSED' | 'COMPLETED' | 'SKIPPED' | 'INTERRUPTED'
  start: number | null
  end: number | null
  segments: Segment[]
  confirmer: string | null
  cycleStart: number | null
  allowHandoff: boolean
}
export interface BedSegment {
  id: string
  bed: string
  held: number
  contact: number | null
  vacated: number | null
  cleaning: number | null
  cleaner: string | null
  minimum: number | null
  pausedMs: number
  pausedAt: number | null
  confirmed: number | null
}
export interface Approval {
  id: string
  actor: string
  employee: string
  source: string
  at: number
}
export interface Correction {
  segmentId: string
  employeeId: string
  start: number
  end: number
}
export interface Notices {
  amendment?: { at: number; actor: string; employee: string; source: string; version: number }
  awaitingPlan?: boolean
  remainderHold?: {
    proposal: string
    plan: Placement
    cleaner: string
    heldAt: number
    expiresAt: number
    startedAt?: number
    rangeIds: string[]
    actor: string
    reason: string
  }
  replans?: {
    actor: string
    at: number
    version: number
    from: string
    to: string
    cleaner: string | null
    reason: string
  }[]
  effective?: Record<string, Correction>
  correctedPrimary?: string
  correctedEnd?: number
  stepEnds?: Record<string, number>
  verified?: { id: string; at: number; actor: string; version: number }
  acknowledged?: string[]
  resume?: Approval
  transfer?: Approval & { target: string; version: number }
  incidents?: { id: string; kind: string; at: number; resource: string }[]
  review?: { at: number; actor: string }
  cleanupHolds?: Record<string, string>
  priorBeds?: Record<string, { end: number; employee: string | null }>
}
export interface Treatment {
  id: string
  visit: string
  patient: string
  course: string
  version: number
  bed: string
  primary: string
  order: string
  orderVersion: number
  window: string
  review: boolean
  pendingReview?: { reason: string; steps?: string[] } | null
  status: 'RESERVED' | 'IN_PROGRESS' | 'AWAITING_CLEANUP' | 'COMPLETED' | 'INTERRUPTED'
  outcome: 'NORMAL' | 'INTERRUPTED_COUNTED' | 'INTERRUPTED_PRESERVED' | null
  start: number | null
  end: number | null
  counted: boolean | null
  countedAt: number | null
  steps: Step[]
  beds: BedSegment[]
  notes: Notices
}
// An overrun invalidates the plan, never the actual work. Only the next
// sequential procedure may request a fresh, locked check from the workstation.
export function mayRecheckOverrun(t: Treatment, s: Step) {
  const review = t.pendingReview
  return (
    t.review &&
    t.status === 'IN_PROGRESS' &&
    !t.notes.awaitingPlan &&
    review?.reason === 'ACTUAL_OVERRUN' &&
    Array.isArray(review.steps) &&
    review.steps.includes(s.id) &&
    s.status === 'PLANNED' &&
    t.steps.find((x) => x.status !== 'COMPLETED' && x.status !== 'SKIPPED') === s &&
    t.steps.some((x) => x.status === 'COMPLETED') &&
    !t.steps.some((x) => running(x) || (x.execution === s.execution && x.start !== null))
  )
}
export interface Tick {
  at: number
  now: number
  actor: string
  uid(): string
}
export function effectiveTime(at: number | undefined, now: number, reason: string) {
  check(
    Number.isSafeInteger(now) &&
      now > 0 &&
      (at === undefined || (Number.isSafeInteger(at) && at > 0 && at <= now && reason.trim())),
    'INVALID_ACTUAL_TIME'
  )
  return at ?? now
}
export function occupied(t: Treatment, id?: string) {
  const bed = t.beds.find((b) => (id ? b.id === id : b.bed === t.bed && b.confirmed === null))
  check(bed && bed.confirmed === null, 'STALE_REVISION')
  return bed
}
export function contact(t: Treatment, b: BedSegment, at: number) {
  check(t.status === 'RESERVED' && b.bed === t.bed && b.contact === null && at >= b.held, 'BED_USE_UNVERIFIED')
  b.contact = at
}
export function running(s: Step) {
  return s.status === 'IN_PROGRESS' || s.status === 'PAUSED'
}
export function actual(s: Step, k: SegmentKind, clock: Tick, employee?: string) {
  const entry: Segment = {
    kind: k,
    id: clock.uid(),
    start: clock.at,
    end: null,
    actorId: clock.actor,
    recordedAt: clock.now,
    source: 'DESK'
  }
  if (employee) entry.employeeId = employee
  if (s.machine) entry.machineId = s.machine
  s.segments.push(entry)
  return entry
}
export function stop(s: Step, at: number, ...kinds: SegmentKind[]) {
  const open = s.segments.filter((r) => r.end === null && (!kinds.length || kinds.includes(r.kind)))
  check(open.length && open.every((r) => at > r.start), 'INVALID_ACTUAL_TIME')
  for (const r of open) r.end = at
}
export function lastDirect(steps: readonly Step[]) {
  return steps
    .filter((p) => p.start !== null && p.kind !== 'MACHINE_RUN')
    .sort((a, b) => a.start! - b.start!)
    .at(-1)
}

export interface RunWithDirect {
  items: readonly [string, string]
  allowSameEmployee: boolean
}
// After an insertion, the last item in prescription order can finish before closeout.
export function previousStep(previous: readonly Step[]) {
  const last = previous.at(-1)
  if (last?.status !== 'COMPLETED' || last.end === null) return last
  return previous.reduce(
    (latest, step) => (step.status === 'COMPLETED' && step.end !== null && step.end > latest.end! ? step : latest),
    last
  )
}

// The same upper bound drives both the start guard and the operator's countdown.
export function latestInsertion(run: Step, direct: Step, between: number, transition: number) {
  return run.start === null
    ? null
    : run.start + (run.due - run.planned) - (direct.due - direct.planned) - Math.max(between, transition) * minute
}

export function checkStepSequence(
  t: Treatment,
  s: Step,
  c: Pick<Tick, 'now' | 'at'>,
  between: number,
  approval?: RunWithDirect,
  transition = 0
): asserts s is Step & { employee: string } {
  const previous = t.steps.slice(0, t.steps.indexOf(s)).filter((x) => x.status !== 'SKIPPED')
  const [setup, run, close] = previous.slice(-3)
  const monitors = run?.segments.filter((x) => x.kind === 'MONITOR')
  const parallel =
    s.kind === 'DIRECT' &&
    previous.slice(0, -3).every((p) => p.status === 'COMPLETED') &&
    setup?.kind === 'SETUP_DIRECT' &&
    setup.status === 'COMPLETED' &&
    setup.end !== null &&
    run?.kind === 'MACHINE_RUN' &&
    setup.execution === run.execution &&
    run.status === 'IN_PROGRESS' &&
    run.start !== null &&
    run.employee &&
    monitors?.length === 1 &&
    monitors[0]?.employeeId === run.employee &&
    monitors[0].end === null &&
    !run.segments.some((x) => x.kind === 'PAUSE' || x.kind === 'MONITOR_GAP') &&
    run.segments.some((x) => x.kind === 'MACHINE_RUN' && x.end === null && x.machineId === run.machine) &&
    close?.kind === 'CLOSEOUT' &&
    close.status === 'PLANNED' &&
    close.execution === run.execution &&
    approval?.items[0] === run.item &&
    approval.items[1] === s.item &&
    (approval.allowSameEmployee || run.employee !== s.employee) &&
    (setup.employee !== s.employee || c.at >= setup.end + transition * minute) &&
    s.planned >= run.planned &&
    s.due + Math.max(between, transition) * minute <= run.due &&
    c.at >= run.start &&
    Math.max(c.at, c.now) <= latestInsertion(run, s, between, transition)!
  check(
    t.steps.includes(s) &&
      s.status === 'PLANNED' &&
      s.employee &&
      (t.status === 'RESERVED' || t.status === 'IN_PROGRESS') &&
      (parallel || previous.every((p) => p.status === 'COMPLETED')),
    'INVALID_STEP'
  )
  const last = previousStep(previous)
  check(
    parallel ||
      !last ||
      (last.end !== null && c.at >= last.end + (last.execution === s.execution ? 0 : between * minute)),
    'INVALID_ACTUAL_TIME'
  )
}

export function startStep(t: Treatment, s: Step, c: Tick, between: number, approval?: RunWithDirect, transition = 0) {
  checkStepSequence(t, s, c, between, approval, transition)
  const last = t.steps.slice(0, t.steps.indexOf(s)).findLast((x) => x.status !== 'SKIPPED')
  const bed = occupied(t)
  if (bed.contact === null) contact(t, bed, c.at)
  delete t.notes.verified
  check(bed.contact !== null && bed.contact <= c.at && bed.vacated === null, 'BED_USE_UNVERIFIED')
  if (s.kind === 'CLOSEOUT' || s.kind === 'MACHINE_RUN') {
    check(
      last?.kind === (s.kind === 'CLOSEOUT' ? 'MACHINE_RUN' : 'SETUP_DIRECT') &&
        last.execution === s.execution &&
        last.machine === s.machine,
      'INVALID_STEP'
    )
    if (s.kind === 'CLOSEOUT' && !s.allowHandoff)
      check(
        t.steps.find((p) => p.execution === s.execution && p.kind === 'SETUP_DIRECT')?.employee === s.employee,
        'INVALID_HANDOFF'
      )
  }
  t.start ??= c.at
  t.status = 'IN_PROGRESS'
  s.start = c.at
  s.status = 'IN_PROGRESS'
  s.confirmer = c.actor
  if (s.kind === 'MACHINE_RUN') {
    actual(s, 'MACHINE_RUN', c)
    actual(s, 'MONITOR', c, s.employee)
  } else actual(s, 'DIRECT', c, s.employee)
}
export function completeStep(t: Treatment, s: Step, c: Tick) {
  check(t.status === 'IN_PROGRESS' && s.status === 'IN_PROGRESS' && s.start !== null && s.employee, 'INVALID_STEP')
  stop(s, c.at)
  s.status = 'COMPLETED'
  s.end = c.at
  s.confirmer = c.actor
}
export function finish(t: Treatment, c: Tick, interrupted?: 'COUNT' | 'PRESERVE') {
  const used = occupied(t)
  check(
    used.contact !== null &&
      c.at >= used.contact &&
      (t.status === 'IN_PROGRESS' || t.status === 'RESERVED') &&
      t.end === null,
    'BED_USE_UNVERIFIED'
  )
  check(
    t.steps.every((s) => s.end === null || s.end <= c.at),
    'INVALID_ACTUAL_TIME'
  )
  if (interrupted) {
    delete t.notes.awaitingPlan
    check(interrupted === 'PRESERVE' || t.start !== null, 'NO_TREATMENT')
    for (const s of t.steps) {
      if (s.status === 'PLANNED') s.status = 'SKIPPED'
      else if (running(s)) {
        stop(s, c.at)
        s.status = 'INTERRUPTED'
        s.end = c.at
        s.confirmer = c.actor
      }
    }
  } else
    check(
      !t.notes.awaitingPlan &&
        t.start !== null &&
        t.steps.length &&
        t.steps.every((s) => s.status === 'COMPLETED' || s.status === 'SKIPPED') &&
        t.steps.some((s) => s.status === 'COMPLETED'),
      'INCOMPLETE_ORDER'
    )
  t.outcome = !interrupted ? 'NORMAL' : interrupted === 'COUNT' ? 'INTERRUPTED_COUNTED' : 'INTERRUPTED_PRESERVED'
  t.status = 'AWAITING_CLEANUP'
  t.end = c.at
  t.counted = interrupted !== 'PRESERVE'
}
export function vacate(t: Treatment, b: BedSegment, at: number) {
  const end = b.bed === t.bed ? t.end : t.notes.priorBeds?.[b.id]?.end
  check(b.contact !== null && end != null && b.vacated === null && at >= end && at >= b.contact, 'INVALID_ACTUAL_TIME')
  b.vacated = at
}
export function startCleanup(b: BedSegment, employee: string, at: number, min: number) {
  check(b.vacated !== null && at >= b.vacated && b.cleaning === null && min > 0, 'INVALID_CLEANUP')
  b.cleaning = at
  b.cleaner = employee
  b.minimum = min
}
// Only the final bed segment closes the visit. The count is guarded again in SQL.
export function confirmCleanup(t: Treatment, b: BedSegment, at: number, final: boolean) {
  check(
    b.confirmed === null &&
      b.cleaning !== null &&
      b.minimum !== null &&
      b.cleaner &&
      b.pausedAt === null &&
      at - b.cleaning - b.pausedMs >= b.minimum * minute,
    'BED_AWAITING_CLEANUP'
  )
  check(
    final
      ? b.bed === t.bed && t.status === 'AWAITING_CLEANUP' && t.outcome && t.countedAt === null
      : b.bed !== t.bed && t.notes.priorBeds?.[b.id],
    'INVALID_CLEANUP'
  )
  b.confirmed = at
  if (!final) return false
  t.status = t.outcome === 'NORMAL' ? 'COMPLETED' : 'INTERRUPTED'
  if (t.counted) t.countedAt = at
  return !!t.counted
}
export function alarm(s: Step, now: number) {
  if (!running(s) || s.start === null) return null
  const deadline = s.start + s.due - s.planned
  return now < deadline
    ? null
    : {
        id: s.id + '/' + deadline,
        deadline,
        kind: s.kind === 'MACHINE_RUN' ? 'OVERDUE_CLOSEOUT' : 'OVERDUE_STEP',
        lateMs: now - deadline
      }
}
