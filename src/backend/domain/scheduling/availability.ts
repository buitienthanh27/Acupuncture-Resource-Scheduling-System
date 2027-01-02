import {
  type Employee,
  type Hold,
  type Interval,
  type Machine,
  type Part,
  type Placement,
  type Skill,
  type Snapshot
} from './model.js'

export const overlaps = (a: Interval, b: Interval) => a.start < (b.end ?? Infinity) && b.start < (a.end ?? Infinity)

export function requiresMove(machine: Machine, bed: string, holds: readonly Hold[]) {
  return (
    machine.mobility === 'PORTABLE_POOL' &&
    (machine.location !== bed || holds.some((h) => h.kind === 'MACHINE' && h.id === machine.id))
  )
}

export function qualified(e: Employee, procedure: string, skill: Skill, interval: Interval) {
  let through = interval.start
  for (const period of [...e.qualifications].sort((a, b) => a.start - b.start)) {
    if (period.procedureId !== procedure || !period.skills.includes(skill) || period.start > through) continue
    through = Math.max(through, period.end ?? Infinity)
    if (through >= (interval.end ?? Infinity)) return true
  }
  return false
}

export function monitorPeak(holds: readonly Hold[], employee: string, interval: Interval) {
  // A real run supersedes the projection of that same step, even across a handoff.
  const active = new Set(holds.filter((h) => h.kind === 'MONITOR' && h.phase === 'ACTUAL').map((h) => h.stepId))
  const events: [number, number][] = []
  for (const h of holds) {
    if (h.kind !== 'MONITOR' || h.id !== employee || !overlaps(h, interval)) continue
    if (h.phase === 'PLANNED' && active.has(h.stepId)) continue
    events.push([Math.max(h.start, interval.start), 1], [Math.min(h.end ?? Infinity, interval.end ?? Infinity), -1])
  }
  let count = 0,
    max = 0
  for (const [, change] of events.sort(([a, x], [b, y]) => a - b || x - y)) {
    count += change
    max = Math.max(max, count)
  }
  return max
}

// Personal hours cover the whole busy interval. Without them overtime is never implied.
export function staffWindow(s: Snapshot, e: Employee) {
  return {
    start: Math.max(s.asOf, e.hours?.start ?? s.asOf),
    end: Math.min(s.shiftEnd, e.hours?.end ?? s.originalEnd ?? s.shiftEnd)
  }
}
export function withinHours(s: Snapshot, e: Employee, p: Part) {
  const w = staffWindow(s, e)
  return p.start >= w.start && p.busyUntil <= w.end
}

export function available(e: Employee, part: Part, procedure: string, holds: readonly Hold[]) {
  if (e.employment !== 'ACTIVE' || e.duty !== 'ON_DUTY' || e.pending !== null) return false
  if (part.kind === 'EXAM') {
    if (
      !e.canExamine ||
      e.acceptsExam === false ||
      monitorPeak(holds, e.id, { start: part.start, end: part.busyUntil })
    )
      return false
  } else {
    if (!e.canTreat) return false
    if (part.kind !== 'MOVE' && !qualified(e, procedure, part.kind, part)) return false
  }
  if (part.kind === 'MACHINE_RUN') {
    if (holds.some((h) => (h.examination || h.transfer) && h.id === e.id && overlaps(h, part))) return false
    return monitorPeak(holds, e.id, part) < (e.monitorLimit ?? 0)
  }
  return !holds.some(
    (h) => h.kind === 'STAFF_DIRECT' && h.id === e.id && overlaps(h, { start: part.start, end: part.busyUntil })
  )
}

export function claims(p: Placement): Hold[] {
  const result: Hold[] = []
  function add(kind: Hold['kind'], id: string, start: number, end: number, step: number) {
    const examination = kind === 'STAFF_DIRECT' && p.parts[step]?.kind === 'EXAM'
    result.push({
      kind,
      id,
      start,
      end,
      stepId: p.visit + '/' + step,
      phase: 'PLANNED',
      ...(examination ? { examination } : {})
    })
  }
  add('BED', p.bed, p.start, p.release, -1)
  for (const [i, part] of p.parts.entries()) {
    add(part.kind === 'MACHINE_RUN' ? 'MONITOR' : 'STAFF_DIRECT', part.employee, part.start, part.busyUntil, i)
    if (part.equipment)
      add(part.kind === 'EXAM' ? 'EXAM_DESK' : 'MACHINE', part.equipment, part.start, part.deskUntil ?? part.end, i)
  }
  return result
}

export function selectable(s: Snapshot, id: string, exam: boolean) {
  return s.beds.some(
    (b) =>
      b.id === id && b.admin === 'ACTIVE' && b.state === 'READY' && b.kind === (exam ? 'EXAM_DESK' : 'TREATMENT_BED')
  )
}

export function mergeBusy(intervals: readonly Interval[], start: number, end: number) {
  let cursor = start,
    total = 0
  for (const row of [...intervals].sort((a, b) => a.start - b.start)) {
    const stop = Math.min(end, row.end ?? end)
    total += Math.max(0, stop - Math.max(cursor, row.start))
    cursor = Math.max(stop, cursor)
  }
  return total
}
