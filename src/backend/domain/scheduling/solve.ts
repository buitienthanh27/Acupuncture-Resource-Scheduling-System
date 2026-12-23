import { DomainError } from '../shared/domain-error.js'
import { claims, mergeBusy } from './availability.js'
import { placements, type SearchBudget } from './generate.js'
import { cohort, minute, onlineEnd, type Demand, type Hold, type Placement, type Result,
  type Schedule, type Score, type Snapshot } from './model.js'
import { invalidPlacement } from './validate.js'

export function score(s: Snapshot, schedule: Schedule, horizon: number): Score {
  let waitingCost = 0, priorServiceMatches = 0, previousPrimaryMatches = 0, cohesion = 0
  const prior = new Set<string>(), primary = new Set<string>()
  for (const v of cohort(s)) {
    const plan = schedule.find(p => p.visit === v.id)
    waitingCost += Math.max(0, Math.min(horizon, plan?.start ?? horizon) - v.queued)
    if (!plan) continue
    const staff = plan.parts.filter(p => p.kind !== 'MOVE' && p.kind !== 'EXAM').map(p => p.employee)
    if (staff.some(id => v.prior.includes(id))) prior.add(v.patient)
    if (v.previousPrimary && v.previousPrimary === staff[0]) primary.add(v.patient)
    cohesion += staff.length - new Set(staff).size
    for (const [i, p] of plan.parts.entries()) {
      if (p.kind === 'CLOSEOUT' && p.employee === plan.parts[i-2]?.employee) cohesion++
    }
  }
  priorServiceMatches = prior.size
  previousPrimaryMatches = primary.size
  const busy = [...s.holds, ...schedule.flatMap(claims)].filter(h => h.kind === 'STAFF_DIRECT')
  const loadVector = s.employees.map(e => mergeBusy(busy.filter(h => h.id === e.id), s.asOf, horizon) / minute)
    .sort((a, b) => b - a)
  const key = JSON.stringify(schedule.map(p => [p.visit, p.start, p.bed, p.parts.map(t => [t.item, t.employee,
    s.machines.find(m => m.id === t.equipment)?.mobility ?? '', t.equipment])]))
  return { completedWithinH: schedule.filter(p => p.treatmentEnd <= horizon).length,
    waitingCost, priorServiceMatches, previousPrimaryMatches, cohesion, loadVector, key }
}

// Keep the explanation shown by dispatch identical to the comparison used by the solver.
export function staffing(plan:Placement){
  const work=plan.parts.filter(p=>p.kind!=='MOVE'&&p.kind!=='EXAM')
  const [,run,,direct]=work
  const nested=run?.kind==='MACHINE_RUN'&&direct?.kind==='DIRECT'&&direct.start<run.end
  const shared=nested&&run.employee===direct.employee
  const whole=work.length>0&&work.every(p=>p.employee===work[0]!.employee)
  let changes=0
  for(let i=1;i<work.length;i++){
    const prev=work[i-1]!,current=work[i]!
    if(prev.item!==current.item&&prev.employee!==current.employee)changes++
  }
  return {whole,changes,nested,shared}
}

export function staffingSummary(s:Snapshot,schedule:Schedule){
  return {preference:s.policy.tieBreakMode,
    assignments:schedule.map(plan=>({visit:plan.visit,...staffing(plan)}))}
}

function rank(s: Snapshot, result: Result) {
  const x = result.score
  let nested = 0, shared = 0, wholeVisits = 0, changes = 0
  for (const plan of result.schedule) {
    const item=staffing(plan)
    if(item.nested)nested++
    if(item.shared)shared++
    if(item.whole)wholeVisits++
    changes+=item.changes
  }
  const continuity = [-x.priorServiceMatches, -x.previousPrimaryMatches, -x.cohesion]
  return [-x.completedWithinH, x.waitingCost, -nested, -shared, -wholeVisits, changes, ...s.policy.tieBreakMode === 'BALANCE_LOAD'
    ? [...x.loadVector, ...continuity] : [...continuity, ...x.loadVector]]
}

export function compare(s: Snapshot, a: Result, b: Result, gapScore?: (plan:Schedule)=>number) {
  // Protect the earliest opportunity of the earlier patient across parallel alternatives.
  for (const v of cohort(s)) {
    const left = a.schedule.find(p => p.visit === v.id)?.start
    const right = b.schedule.find(p => p.visit === v.id)?.start
    if (left !== right) return (left ?? Infinity) - (right ?? Infinity)
  }
  const left = rank(s, a), right = rank(s, b)
  for (const [i, n] of left.entries()) if (n !== right[i]) return n - (right[i] ?? 0)
  if (gapScore) {
    const gap = gapScore(b.schedule) - gapScore(a.schedule)
    if (gap) return gap
  }
  return a.score.key === b.score.key ? 0 : a.score.key < b.score.key ? -1 : 1
}

export function warning(s: Snapshot, visit: Demand) {
  const due = visit.queued + s.policy.waitAlertMinutes * minute
  return { visit: visit.id, due, bypasses: visit.bypasses,
    alert: s.asOf >= due || visit.bypasses >= s.policy.waitAlertBypasses }
}

function assertInputs(s: Snapshot, horizon: number) {
  const p = s.policy
  if (![p.between, p.cleanup, p.move, p.horizon, p.exam, p.candidates, p.budgetMs].every(x =>
    Number.isSafeInteger(x) && x > 0) || !Number.isSafeInteger(p.transition) || p.transition < 0 ||
    !Number.isSafeInteger(horizon) || horizon > s.shiftEnd || horizon <= s.asOf ||
    s.holds.some(h => !Number.isSafeInteger(h.start) || (h.end === null ? h.phase !== 'ACTUAL' :
      !Number.isSafeInteger(h.end) || h.end <= h.start)) ||
    [s.employees, s.beds, s.machines, s.queue].some(xs => new Set(xs.map(x => x.id)).size !== xs.length))
    throw new DomainError('INVALID_SNAPSHOT')
}

export function solve(s: Snapshot, horizon = onlineEnd(s), onBest?: (result: Result) => void,
  stopWhenAllFit = false, gapScore?: (plan:Schedule)=>number): Result {
  assertInputs(s, horizon)
  const budget: SearchBudget = { left: s.policy.candidates, limited: false }
  let best: Result | undefined
  const queue = cohort(s)
  const skipped: Result['skipped'] = []
  const schedule: Placement[] = []
  function finish() {
    const candidate: Result = { schedule: [...schedule], score: score(s, schedule, horizon), horizon,
      termination: 'BEST_FOUND', exploredCount: s.policy.candidates - budget.left, skipped: [...skipped] }
    if (!best || compare(s, candidate, best, gapScore) < 0) {
      best = candidate
      onBest?.(candidate)
    }
  }
  function search(i: number, holds: readonly Hold[]) {
    const v = queue[i]
    if (!v) { finish(); return }
    if (budget.limited) return
    const options: Placement[] = []
    let earliest = horizon
    const waiting = v.waitUntil !== null && v.waitUntil > s.asOf
    const check = waiting ? { ...v, waitUntil: null } : v
    for (const plan of placements(s, check, holds, horizon, budget)) {
      if (invalidPlacement(s, check, plan, holds)) continue
      if (plan.start < earliest) { earliest = plan.start; options.length = 0 }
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
      if (waiting && options.length) finish()
      else search(i + 1, holds)
      skipped.pop()
      return
    }
    for (const option of options) {
      schedule.push(option)
      search(i + 1, [...holds, ...claims(option)])
      schedule.pop()
      if (budget.limited || (stopWhenAllFit && best?.schedule.length === queue.length)) return
    }
  }
  search(0, s.holds)
  const exploredCount = s.policy.candidates - budget.left
  if (!best) return { schedule: [], skipped: [], horizon, score: score(s, [], horizon), exploredCount,
    termination: 'NO_FEASIBLE_PLAN_WITHIN_BUDGET' }
  return { ...best, exploredCount, termination: budget.limited ? 'CANDIDATE_LIMIT' : 'BEST_FOUND' }
}
