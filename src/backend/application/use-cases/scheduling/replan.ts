import { requireFact } from '../../../domain/clinical/intake.js'
import { invalidPlacement } from '../../../domain/scheduling/validate.js'
import { compare, score } from '../../../domain/scheduling/solve.js'
import type { Placement, Result, Snapshot } from '../../../domain/scheduling/model.js'
import type { ReservedGroup } from '../../ports/clinical/scheduling.js'

// The caller holds the session, its open bed, steps, roster and policy. Only the
// projection omits this session's own claims, no actual hold is released.
export class ReplanUnstartedSteps {
  execute(s: Snapshot, group: ReservedGroup, departed: string, verifiedUnused: boolean) {
    const { plan } = group
    const v = s.queue[0]
    const bed = s.beds.find((b) => b.id === plan.bed)
    const employee = s.employees.find((e) => e.id === departed)
    requireFact(
      s.mode === 'AUTO_ASSIGN' &&
        !s.autoResumeRequired &&
        !s.recovery &&
        group.source === 'AUTO_ASSIGN' &&
        group.unstarted &&
        group.noContact &&
        verifiedUnused &&
        v &&
        s.queue.length === 1 &&
        plan.visit === v.id &&
        v.orderId === group.orderId &&
        v.orderVersion === group.orderVersion &&
        bed?.state === 'RESERVED' &&
        bed.admin === 'ACTIVE' &&
        s.policy.id === group.policyId,
      'RECHECK_REQUIRED'
    )
    requireFact(
      employee &&
        (employee.duty !== 'ON_DUTY' || employee.pending || employee.employment !== 'ACTIVE') &&
        plan.parts.some((p) => p.employee === departed),
      'RECHECK_REQUIRED'
    )
    // Reserved is not started. Keep the original planned clock, verify the full
    // duration again from now as well, never backdate an actual action.
    const delta = Math.max(0, s.asOf - plan.start)
    requireFact(plan.parts[0] && s.asOf < plan.parts[0].end, 'RECHECK_REQUIRED')
    const check: Snapshot = { ...s, asOf: Math.min(s.asOf, plan.start), beds: [{ ...bed, state: 'READY' }] }
    let best: Result | undefined
    let replacement = ''
    for (const other of s.employees) {
      if (other.id === departed) continue
      const candidate: Placement = {
        ...plan,
        parts: plan.parts.map((p) => (p.employee === departed ? { ...p, employee: other.id } : p))
      }
      if (invalidPlacement(check, v, candidate, s.holds)) continue
      if (
        delta &&
        invalidPlacement(
          { ...check, asOf: s.asOf },
          v,
          {
            ...candidate,
            start: s.asOf,
            treatmentEnd: plan.treatmentEnd + delta,
            release: plan.release + delta,
            parts: candidate.parts.map((p) => ({
              ...p,
              start: p.start + delta,
              end: p.end + delta,
              busyUntil: p.busyUntil + delta
            }))
          },
          s.holds
        )
      )
        continue
      const schedule = [candidate]
      const result: Result = {
        schedule,
        score: score(check, schedule, s.shiftEnd),
        horizon: s.shiftEnd,
        skipped: [],
        exploredCount: 1,
        termination: 'BEST_FOUND'
      }
      if (!best || compare(check, result, best) < 0) {
        best = result
        replacement = other.id
      }
    }
    requireFact(best && replacement, 'RECHECK_REQUIRED')
    return { plan: best.schedule[0]!, replacement }
  }
}
