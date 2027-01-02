import { DomainError } from '../shared/domain-error.js'
import { available, claims, mergeBusy, withinHours } from './availability.js'
import { placements, type SearchBudget } from './generate.js'
import {
  cohort,
  insertedStep,
  minute,
  onlineEnd,
  type Demand,
  type Hold,
  type Placement,
  type Result,
  type Schedule,
  type Score,
  type Snapshot
} from './model.js'
import { invalidPlacement } from './validate.js'

export function score(s: Snapshot, schedule: Schedule, horizon: number): Score {
  let waitingCost = 0,
    cohesion = 0
  const prior = new Set<string>(),
    primary = new Set<string>()
  for (const v of cohort(s)) {
    const plan = schedule.find((p) => p.visit === v.id)
    waitingCost += Math.max(0, Math.min(horizon, plan?.start ?? horizon) - v.queued)
    if (!plan) continue
    const staff = plan.parts.filter((p) => p.kind !== 'MOVE' && p.kind !== 'EXAM').map((p) => p.employee)
    if (staff.some((id) => v.prior.includes(id))) prior.add(v.patient)
    if (v.previousPrimary && v.previousPrimary === staff[0]) primary.add(v.patient)
    cohesion += staff.length - new Set(staff).size
    for (const [i, p] of plan.parts.entries()) {
      if (p.kind === 'CLOSEOUT' && p.employee === plan.parts[i - 2]?.employee) cohesion++
    }
  }
  const busy = [...s.holds, ...schedule.flatMap(claims)].filter((h) => h.kind === 'STAFF_DIRECT')
  const loadVector = s.employees
    .map(
      (e) =>
        mergeBusy(
          busy.filter((h) => h.id === e.id),
          s.asOf,
          horizon
        ) / minute
    )
    .sort((a, b) => b - a)
  const key = JSON.stringify(
    schedule.map((p) => [
      p.visit,
      p.start,
      p.bed,
      p.parts.map((t) => [
        t.item,
        t.employee,
        s.machines.find((m) => m.id === t.equipment)?.mobility ?? '',
        t.equipment
      ])
    ])
  )
  return {
    completedWithinH: schedule.filter((p) => p.treatmentEnd <= horizon).length,
    waitingCost,
    priorServiceMatches: prior.size,
    previousPrimaryMatches: primary.size,
    cohesion,
    loadVector,
    key
  }
}

// Keep the explanation shown by dispatch identical to the comparison used by the solver.
export function staffing(plan: Placement) {
  const work = plan.parts.filter((p) => p.kind !== 'MOVE' && p.kind !== 'EXAM')
  const index = insertedStep(work)
  const run = work[index - 2],
    direct = work[index]
  const nested = run?.kind === 'MACHINE_RUN' && direct?.kind === 'DIRECT' && direct.start < run.end
  const shared = nested && run.employee === direct.employee
  const whole = work.length > 0 && work.every((p) => p.employee === work[0]!.employee)
  let changes = 0
  for (let i = 1; i < work.length; i++) {
    const prev = work[i - 1]!,
      current = work[i]!
    if (prev.item !== current.item && prev.employee !== current.employee) changes++
  }
  return { whole, changes, nested, shared }
}

export function staffingSummary(s: Snapshot, schedule: Schedule) {
  return {
    preference: s.policy.tieBreakMode,
    assignments: schedule.map((plan) => ({ visit: plan.visit, ...staffing(plan) }))
  }
}

function rank(s: Snapshot, result: Result) {
  const x = result.score
  let nested = 0,
    shared = 0,
    wholeVisits = 0,
    changes = 0
  for (const plan of result.schedule) {
    const item = staffing(plan)
    if (item.nested) nested++
    if (item.shared) shared++
    if (item.whole) wholeVisits++
    changes += item.changes
  }
  const continuity = [-x.priorServiceMatches, -x.previousPrimaryMatches, -x.cohesion]
  return [
    -x.completedWithinH,
    x.waitingCost,
    -nested,
    -shared,
    -wholeVisits,
    changes,
    ...(s.policy.tieBreakMode === 'BALANCE_LOAD' ? [...x.loadVector, ...continuity] : [...continuity, ...x.loadVector])
  ]
}

export function compare(s: Snapshot, a: Result, b: Result, gapScore?: (plan: Schedule) => number) {
  // Protect the earliest opportunity of the earlier patient across parallel alternatives.
  for (const v of cohort(s)) {
    const left = a.schedule.find((p) => p.visit === v.id)?.start
    const right = b.schedule.find((p) => p.visit === v.id)?.start
    if (left !== right) return (left ?? Infinity) - (right ?? Infinity)
  }
  const left = rank(s, a),
    right = rank(s, b)
  for (const [i, n] of left.entries()) if (n !== right[i]) return n - (right[i] ?? 0)
  if (gapScore) {
    const gap = gapScore(b.schedule) - gapScore(a.schedule)
    if (gap) return gap
  }
  return a.score.key === b.score.key ? 0 : a.score.key < b.score.key ? -1 : 1
}

export function warning(s: Snapshot, visit: Demand) {
  const due = visit.queued + s.policy.waitAlertMinutes * minute
  return {
    visit: visit.id,
    due,
    bypasses: visit.bypasses,
    alert: s.asOf >= due || visit.bypasses >= s.policy.waitAlertBypasses
  }
}

function assertInputs(s: Snapshot, horizon: number) {
  const p = s.policy
  if (
    ![p.between, p.cleanup, p.move, p.horizon, p.exam, p.candidates, p.budgetMs].every(
      (x) => Number.isSafeInteger(x) && x > 0
    ) ||
    !Number.isSafeInteger(p.transition) ||
    p.transition < 0 ||
    !Number.isSafeInteger(horizon) ||
    horizon > s.shiftEnd ||
    horizon <= s.asOf ||
    s.holds.some(
      (h) =>
        !Number.isSafeInteger(h.start) ||
        (h.end === null ? h.phase !== 'ACTUAL' : !Number.isSafeInteger(h.end) || h.end <= h.start)
    ) ||
    [s.employees, s.beds, s.machines, s.queue].some((xs) => new Set(xs.map((x) => x.id)).size !== xs.length)
  )
    throw new DomainError('INVALID_SNAPSHOT')
}

function directItem(v: Demand | undefined) {
  if (
    !v ||
    v.guard !== 'ELIGIBLE' ||
    !v.orderId ||
    v.orderVersion < 1 ||
    v.waitUntil !== null ||
    v.manual ||
    v.needsExam ||
    v.runWithDirect ||
    v.prior.length ||
    v.previousPrimary ||
    v.items.length !== 1
  )
    return
  const item = v.items[0]!
  if (
    !item.device &&
    !item.dependsOn.length &&
    item.steps.length === 1 &&
    item.steps[0]?.stepKind === 'DIRECT' &&
    !item.steps[0].requiresDoctor
  )
    return item
}

// Search order only. Never hold a resource or delay the head of the queue for this hint.
function soleDirectOperator(s: Snapshot, next: Demand | undefined, holds: readonly Hold[]) {
  const item = directItem(next)
  if (!item || next?.windowKey !== s.windowKey || s.beds.length < 2 || s.employees.length < 2) return
  const end = s.asOf + item.steps[0]!.durationMinutes * minute
  const busyUntil = end + Math.max(s.policy.cleanup, s.policy.transition) * minute
  if (busyUntil > s.shiftEnd) return
  let sole: string | undefined
  for (const e of s.employees) {
    const part = {
      item: item.id,
      kind: 'DIRECT' as const,
      start: s.asOf,
      end,
      busyUntil,
      equipment: null,
      employee: e.id
    }
    if (!withinHours(s, e, part) || !available(e, part, item.procedureId, holds)) continue
    if (sole !== undefined) return
    sole = e.id
  }
  return sole
}

function sameDirect(a: Demand, b: Demand | undefined) {
  const x = directItem(a),
    y = directItem(b)
  return (
    !!x &&
    !!y &&
    x.procedureId === y.procedureId &&
    x.versionId === y.versionId &&
    x.steps[0]!.durationMinutes === y.steps[0]!.durationMinutes
  )
}

// Every pair at the earliest start is legal. If N beds and N employees can
// serve the next N interchangeable visits, priority forces all N to start
// together. Every permutation leaves identical holds, load and gap scores.
// Only the first differing (bed, employee) in the final JSON key matters.
function parallelChoice(queue: readonly Demand[], index: number, options: Placement[]) {
  const visit = queue[index]!
  if (options.length < 4 || !directItem(visit)) return
  const count = Math.sqrt(options.length)
  if (!Number.isInteger(count) || queue.length - index < count) return
  for (let j = 1; j < count; j++) {
    if (!sameDirect(visit, queue[index + j])) return
  }
  const beds = new Set<string>(),
    employees = new Set<string>(),
    pairs = new Set<string>()
  let first: Placement | undefined,
    firstKey = ''
  for (const plan of options) {
    const employee = plan.parts[0]!.employee
    beds.add(plan.bed)
    employees.add(employee)
    const key = JSON.stringify([plan.bed, employee])
    pairs.add(key)
    if (!first || key < firstKey) {
      first = plan
      firstKey = key
    }
  }
  if (beds.size === count && employees.size === count && pairs.size === options.length) return first
}

// With only direct work left, a swap of two beds preserves every future
// placement if their occupancy and fixed-device availability are identical.
// Keep employees distinct: their skills, hours and workloads can still differ.
function bedClasses(s: Snapshot) {
  const fixed = new Map<string, string[]>()
  for (const m of s.machines) {
    if (!m.location || m.admin !== 'ACTIVE' || m.mobility !== 'FIXED_TO_STATION') continue
    const busy = s.holds.filter((h) => h.kind === 'MACHINE' && h.id === m.id).map((h) => [h.start, h.end])
    const devices = fixed.get(m.location) ?? []
    devices.push(JSON.stringify([m.device, busy]))
    fixed.set(m.location, devices)
  }
  return (options: Placement[], holds: readonly Hold[]) => {
    const keys = new Map<string, string>()
    const keep = new Map<string, Placement>()
    for (const p of options) {
      let key = keys.get(p.bed)
      if (!key) {
        const busy = holds.filter((h) => h.kind === 'BED' && h.id === p.bed).map((h) => [h.start, h.end])
        key = JSON.stringify([fixed.get(p.bed) ?? [], busy])
        keys.set(p.bed, key)
      }
      const pair = key + p.parts[0]!.employee
      const best = keep.get(pair)
      if (!best || JSON.stringify(p.bed) < JSON.stringify(best.bed)) keep.set(pair, p)
    }
    return keep.values()
  }
}

export function solve(
  s: Snapshot,
  horizon = onlineEnd(s),
  onBest?: (result: Result) => void,
  stopWhenAllFit = false,
  gapScore?: (plan: Schedule) => number
): Result {
  assertInputs(s, horizon)
  const budget: SearchBudget = { left: s.policy.candidates, limited: false }
  let best: Result | undefined
  const queue = cohort(s)
  const skipped: Result['skipped'] = []
  const schedule: Placement[] = []
  const canExchange = !stopWhenAllFit && (!gapScore || ('occupancyOnly' in gapScore && gapScore.occupancyOnly === true))
  const distinctBeds = canExchange && queue.every((v) => v.guard !== 'ELIGIBLE' || directItem(v)) ? bedClasses(s) : null
  function finish() {
    const candidate: Result = {
      schedule: [...schedule],
      score: score(s, schedule, horizon),
      horizon,
      termination: 'BEST_FOUND',
      exploredCount: s.policy.candidates - budget.left,
      skipped: [...skipped]
    }
    if (!best || compare(s, candidate, best, gapScore) < 0) {
      best = candidate
      onBest?.(candidate)
    }
  }
  function search(i: number, holds: readonly Hold[]) {
    const v = queue[i]
    if (!v) {
      finish()
      return
    }
    if (budget.limited) return
    const options: Placement[] = []
    let earliest = horizon
    const waiting = v.waitUntil !== null && v.waitUntil > s.asOf
    const check = waiting ? { ...v, waitUntil: null } : v
    const immediateFirst = !check.needsExam && (check.items.length > 1 || check.items.some((item) => item.device))
    function explore(option: Placement) {
      schedule.push(option)
      search(i + 1, [...holds, ...claims(option)])
      schedule.pop()
      return budget.limited || (stopWhenAllFit && best?.schedule.length === queue.length)
    }
    // A busy bed must not consume the budget enumerating future handoffs
    // before a free bed has even been tried. Start at the proven lower bound.
    // Descend once before enumerating permutations of that same first visit.
    if (immediateFirst) {
      let started = false
      const spare =
        !waiting && !check.manual && !check.previousPrimary && !check.prior.length
          ? soleDirectOperator(s, queue[i + 1], holds)
          : undefined
      for (const plan of placements(s, check, holds, horizon, budget, 'now', spare)) {
        if (invalidPlacement(s, check, plan, holds)) continue
        if (waiting) {
          skipped.push({ visit: v.id, reason: 'WAIT_REVIEW' })
          finish()
          skipped.pop()
          return
        }
        if (started) options.push(plan)
        else {
          started = true
          if (explore(plan)) return
        }
      }
      if (started) {
        for (const option of options) if (explore(option)) return
        return
      }
    }
    for (const plan of placements(s, check, holds, horizon, budget, immediateFirst ? 'later' : 'all')) {
      if (invalidPlacement(s, check, plan, holds)) continue
      if (plan.start < earliest) {
        earliest = plan.start
        options.length = 0
      }
      if (plan.start === earliest) options.push(plan)
    }
    if (budget.limited) {
      // Incomplete enumeration cannot establish a bypass. Keep only a proven immediate prefix.
      if (!waiting && earliest === s.asOf && options[0]) schedule.push(options[0])
      if (schedule.length) finish()
      if (!waiting && earliest === s.asOf && options[0]) schedule.pop()
      return
    }
    if (!options.length || waiting) {
      skipped.push({ visit: v.id, reason: waiting ? 'WAIT_REVIEW' : v.guard === 'ELIGIBLE' ? 'NO_SLOT' : v.guard })
      let next = i + 1
      // Only reuse a complete negative search, with exactly the same holds.
      // Never carry it past a different order, guard, wait or manual request.
      while (!options.length && sameDirect(v, queue[next])) {
        skipped.push({ visit: queue[next]!.id, reason: 'NO_SLOT' })
        next++
      }
      if (waiting && options.length) finish()
      else search(next, holds)
      skipped.length -= next - i
      return
    }
    const first = canExchange && parallelChoice(queue, i, options)
    const choices = first ? [first] : distinctBeds && options.length > 1 ? distinctBeds(options, holds) : options
    for (const option of choices) if (explore(option)) return
  }
  search(0, s.holds)
  const exploredCount = s.policy.candidates - budget.left
  if (!best)
    return {
      schedule: [],
      skipped: [],
      horizon,
      score: score(s, [], horizon),
      exploredCount,
      termination: 'NO_FEASIBLE_PLAN_WITHIN_BUDGET'
    }
  return { ...best, exploredCount, termination: budget.limited ? 'CANDIDATE_LIMIT' : 'BEST_FOUND' }
}
