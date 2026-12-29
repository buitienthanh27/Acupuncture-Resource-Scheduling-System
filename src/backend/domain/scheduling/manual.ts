import { DomainError } from '../shared/domain-error.js'
import { cohort, type ManualChoice, type Snapshot } from './model.js'
import { placements } from './generate.js'
import { invalidPlacement } from './validate.js'
import { solve } from './solve.js'

// A preview narrows the generator, never the commit validator. Independently prove
// which earlier visits need a Leader exception with the full resource pool.
export function previewManual(s: Snapshot, choice: ManualChoice) {
  const queue = cohort(s)
  const target = queue.find((v) => v.id === choice.visit)
  if (!target || target.guard !== 'ELIGIBLE' || (target.waitUntil ?? 0) > s.asOf) throw new DomainError('NOT_ELIGIBLE')
  const result = solve({ ...s, queue: [{ ...target, manual: choice }] })
  const plan = result.schedule[0]
  if (
    !plan ||
    plan.start !== s.asOf ||
    invalidPlacement(s, target, plan, s.holds) ||
    (choice.machine && !plan.parts.some((p) => p.equipment === choice.machine)) ||
    (choice.mover && !plan.parts.some((p) => p.kind === 'MOVE' && p.employee === choice.mover))
  )
    throw new DomainError(result.termination === 'BEST_FOUND' ? 'RESOURCE_CONFLICT' : 'NO_FEASIBLE_PLAN_WITHIN_BUDGET')
  const earlier: string[] = []
  const budget = { left: s.policy.candidates - result.exploredCount, limited: false }
  for (const v of queue.slice(0, queue.indexOf(target))) {
    const check = { ...v, waitUntil: null }
    for (const p of placements(s, check, s.holds, s.asOf + 1, budget)) {
      if (!invalidPlacement(s, check, p, s.holds)) {
        earlier.push(v.id)
        break
      }
    }
    if (budget.limited) throw new DomainError('UNPROVEN_PRIORITY')
  }
  return { result, earlier }
}
