import { claims, qualified, requiresMove, staffWindow } from './availability.js'
import { byId, minute, type Program, type Schedule, type Snapshot, type Hold } from './model.js'

type Window = {
  start: number
  end: number
  employee: string
  bed: string
  machine: string | null
  packageId: string
  packageVersion: number
  requiredMinutes: number
}

function timing(s: Snapshot, program: Program) {
  const treatmentMinutes = program.items.reduce(
    (total, item) => total + item.steps.reduce((n, step) => n + step.durationMinutes, 0),
    0
  )
  const bufferMinutes =
    Math.max(0, program.items.length - 1) * s.policy.between + Math.max(s.policy.cleanup, s.policy.transition)
  return { treatmentMinutes, bufferMinutes, requiredMinutes: treatmentMinutes + bufferMinutes }
}

export function requiredMinutes(s: Snapshot, program: Program) {
  return timing(s, program).requiredMinutes
}

// A lower bound for a sequential visit. Resource conflicts can only delay its start.
export function shiftShortfall(s: Snapshot, program: Program) {
  const needed = timing(s, program)
  const available = (s.shiftEnd - s.asOf) / minute
  const minimumMissingMinutes = Math.ceil(needed.requiredMinutes - available)
  if (minimumMissingMinutes <= 0) return null
  return { ...needed, remainingMinutes: Math.max(0, Math.floor(available)), minimumMissingMinutes }
}

// A conservative opportunity, never a reservation. Require the same ready bed, a single
// qualified worker and (if needed) one device, including its move, for the whole interval.
function* free(w: Window, holds: readonly Hold[]) {
  let start = w.start
  for (const h of holds) {
    if (h.start >= w.end) break
    if (
      h.kind === 'BED'
        ? h.id !== w.bed
        : h.kind === 'MACHINE'
          ? h.id !== w.machine
          : h.kind === 'EXAM_DESK' || h.id !== w.employee
    )
      continue
    if (h.start - start >= w.requiredMinutes * minute) yield { ...w, start, end: h.start }
    start = Math.max(start, h.end ?? Infinity)
    if (start >= w.end) return
  }
  if (w.end - start >= w.requiredMinutes * minute) yield { ...w, start }
}

export function gapFinder(s: Snapshot, programs: readonly Program[], targetMinutes = 30) {
  const windows: Window[] = []
  const held = [...s.holds].sort((a, b) => a.start - b.start)
  const beds = s.beds
    .filter((b) => b.kind === 'TREATMENT_BED' && b.admin === 'ACTIVE' && b.state === 'READY')
    .sort(byId)
  const machines = s.machines
    .filter((m) => m.admin === 'ACTIVE')
    .sort((a, b) => Number(a.mobility === 'PORTABLE_POOL') - Number(b.mobility === 'PORTABLE_POOL') || byId(a, b))
  const atBed = new Map<string, string>()
  for (const m of machines) {
    if (m.mobility === 'PORTABLE_POOL' && m.location && !requiresMove(m, m.location, held)) atBed.set(m.id, m.location)
  }
  for (const program of [...programs].sort((a, b) => byId({ id: a.packageId }, { id: b.packageId }))) {
    const devices = new Set(program.items.flatMap((item) => (item.device ? [item.device] : [])))
    const needed = requiredMinutes(s, program)
    if (!program.items.length || devices.size > 1 || s.asOf + needed * minute > s.shiftEnd) continue
    for (const e of [...s.employees].sort(byId)) {
      if (
        !e.canTreat ||
        e.employment !== 'ACTIVE' ||
        e.duty !== 'ON_DUTY' ||
        e.pending ||
        (devices.size && !(e.monitorLimit && e.monitorLimit > 0))
      )
        continue
      const window = staffWindow(s, e)
      if (window.end - window.start < needed * minute) continue
      const boundaries = new Set([window.start, window.end])
      for (const q of e.qualifications)
        for (const at of [q.start, q.end]) if (at !== null && at > window.start && at < window.end) boundaries.add(at)
      const points = [...boundaries].sort((x, y) => x - y)
      let from: number | undefined
      for (let i = 1; i < points.length; i++) {
        const start = points[i - 1]!,
          end = points[i]!
        const valid = program.items.every(
          (item) =>
            item.steps.length &&
            item.steps.every(
              (step) =>
                (!step.requiresDoctor || e.canExamine) && qualified(e, item.procedureId, step.stepKind, { start, end })
            )
        )
        if (valid) from ??= start
        if (from === undefined || (valid && end !== window.end)) continue
        for (const bed of beds) {
          const options = devices.size
            ? machines.filter((m) => (m.mobility === 'PORTABLE_POOL' || m.location === bed.id) && devices.has(m.device))
            : [null]
          for (const m of options)
            windows.push(
              ...free(
                {
                  start: from,
                  end: valid ? end : start,
                  employee: e.id,
                  bed: bed.id,
                  machine: m?.id ?? null,
                  packageId: program.packageId,
                  packageVersion: program.packageVersion,
                  requiredMinutes: needed + (m && requiresMove(m, bed.id, held) ? s.policy.move : 0)
                },
                held
              )
            )
        }
        from = undefined
      }
    }
  }
  function find(schedule: Schedule, details = false) {
    const slots: Window[] = []
    const planned = schedule.flatMap(claims).sort((a, b) => a.start - b.start)
    let best: Window | null = null,
      durationMinutes = 0
    // A newly planned use invalidates the initial location, even if the
    // remaining gap is later. Never add the move twice or mutate cached windows.
    const relocated = new Map<string, string>()
    for (const h of planned) {
      const location = h.kind === 'MACHINE' && atBed.get(h.id)
      if (location) relocated.set(h.id, location)
    }
    for (const w of windows) {
      const move = w.machine && relocated.get(w.machine) === w.bed
      for (const slot of free(move ? { ...w, requiredMinutes: w.requiredMinutes + s.policy.move } : w, planned)) {
        const duration = Math.floor((slot.end - slot.start) / minute)
        if (details) slots.push(slot)
        if (duration > durationMinutes || (best && duration === durationMinutes && slot.start < best.start)) {
          best = slot
          durationMinutes = duration
        }
      }
    }
    return {
      ...(details ? { slots } : {}),
      slot: best,
      durationMinutes,
      targetMinutes,
      targetReached: durationMinutes >= targetMinutes,
      intakeOpen: s.accepting && !s.recovery && s.asOf < s.effectiveCutoff
    }
  }
  const scores = new WeakMap<Schedule, number>()
  function score(schedule: Schedule) {
    let n = scores.get(schedule)
    if (n === undefined) {
      n = Math.min(targetMinutes, find(schedule).durationMinutes)
      scores.set(schedule, n)
    }
    return n
  }
  // The solver can exchange parallel visits only if the tie-breaker ignores
  // visit identities and looks exclusively at resource occupancy.
  return { find, score: Object.assign(score, { occupancyOnly: true as const }) }
}
