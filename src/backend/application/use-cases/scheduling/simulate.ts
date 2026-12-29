import { DomainError } from '../../../domain/shared/domain-error.js'
import type { Snapshot } from '../../../domain/scheduling/model.js'
import type { SchedulingDeps } from '../../ports/clinical/scheduling.js'
import { solverVersion } from './evaluate.js'
import { staffingSummary } from '../../../domain/scheduling/solve.js'

type Dependencies = Pick<SchedulingDeps, 'require' | 'executor' | 'digest'>
export interface Scenario {
  dataset: 'SYNTHETIC'
  seed: string
  snapshot: Snapshot
  horizon: number
}
export class RunCapacitySimulation {
  constructor(private readonly d: Dependencies) {}
  async execute(actor: string, scenario: Scenario, signal: AbortSignal) {
    await this.d.require(actor, 'simulations:run')
    const { dataset, seed, snapshot: s, horizon } = scenario
    if (dataset !== 'SYNTHETIC' || !seed.trim()) throw new DomainError('INVALID_SCENARIO')
    signal.throwIfAborted()
    const out = await this.d.executor.run({ type: 'simulate', snapshot: s, horizon }, signal)
    signal.throwIfAborted()
    if (out.type !== 'simulate') throw new DomainError('INVALID_RESULT')
    const manifest = {
      ...scenario,
      solverVersion,
      inputHash: this.d.digest(JSON.stringify(scenario)),
      budget: { candidates: s.policy.candidates, budgetMs: s.policy.budgetMs },
      exploredCount: out.result.exploredCount,
      termination: out.result.termination
    }
    return {
      manifest,
      metrics: out.metrics,
      schedule: out.result.schedule,
      score: out.result.score,
      ...staffingSummary(s, out.result.schedule),
      skipped: out.result.skipped
    }
  }
}

type Run = Awaited<ReturnType<RunCapacitySimulation['execute']>>
export class ReadSimulationComparison {
  execute(before: Run, after: Run) {
    const a = before.manifest,
      b = after.manifest
    const { beds, employees, machines, ...rest } = a.snapshot
    const { beds: b2, employees: e2, machines: m2, ...next } = b.snapshot
    const same = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y)
    const extended = <T extends { id: string }>(x: readonly T[], y: readonly T[]) =>
      x.every((r) => y.some((t) => t.id === r.id && same(r, t)))
    const addition =
      same(rest, next) &&
      extended(beds, b2) &&
      extended(employees, e2) &&
      extended(machines, m2) &&
      b2.length + e2.length + m2.length === beds.length + employees.length + machines.length + 1
    // SIM-05-S5 permits a second, mutually exclusive comparison with identical resources.
    const preference =
      same(beds, b2) &&
      same(employees, e2) &&
      same(machines, m2) &&
      rest.policy.tieBreakMode !== next.policy.tieBreakMode &&
      same(next, {
        ...rest,
        configVersion: rest.configVersion + 1,
        policy: { ...rest.policy, tieBreakMode: next.policy.tieBreakMode }
      })
    if (
      a.seed !== b.seed ||
      a.horizon !== b.horizon ||
      a.solverVersion !== b.solverVersion ||
      !(addition || preference)
    )
      throw new DomainError('UNPAIRED_SCENARIOS')
    return {
      completedDelta: after.metrics.completedWithinH - before.metrics.completedWithinH,
      waitingDelta: after.metrics.waitingCost - before.metrics.waitingCost,
      stops: [a.termination, b.termination]
    }
  }
}
