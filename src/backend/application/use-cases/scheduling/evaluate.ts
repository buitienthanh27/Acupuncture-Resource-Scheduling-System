import { DomainError } from '../../../domain/shared/domain-error.js'
import { cohort, onlineEnd, type ManualChoice, type Snapshot } from '../../../domain/scheduling/model.js'
import { staffingSummary, warning } from '../../../domain/scheduling/solve.js'
import type { Profile } from '../../../domain/scheduling/forecast.js'
import type { SchedulingDeps } from '../../ports/clinical/scheduling.js'

export const solverVersion = 'queue-first/2'

function stamp(s: Snapshot) {
  return {
    epoch: s.epoch,
    revision: s.revision,
    configVersion: s.configVersion,
    windowKey: s.windowKey,
    asOf: s.asOf,
    mode: s.mode,
    autoResumeRequired: s.autoResumeRequired
  }
}

async function snapshot(d: SchedulingDeps, signal: AbortSignal) {
  signal.throwIfAborted()
  const input = await d.reader.runner.run((ctx) => d.reader.read(ctx))
  signal.throwIfAborted()
  if (input.snapshot.recovery) throw new DomainError('RECOVERY_REQUIRED')
  return input
}

export class EvaluateDispatch {
  constructor(private readonly d: SchedulingDeps) {}
  async execute(actor: string, signal: AbortSignal, manual?: ManualChoice) {
    await this.d.require(actor, 'dispatch:evaluate')
    const { snapshot: s, programs } = await snapshot(this.d, signal)
    const job = { type: 'evaluate' as const, snapshot: s, ...(manual ? { manual } : { programs }) }
    const out = await this.d.executor.run(job, signal)
    signal.throwIfAborted()
    if (out.type !== 'evaluate' || out.result.horizon !== onlineEnd(s)) throw new DomainError('INVALID_RESULT')
    const queue = cohort(s)
    return {
      ...stamp(s),
      ...out.result,
      ...staffingSummary(s, out.result.schedule),
      earlier: out.earlier ?? [],
      solverVersion,
      inputHash: this.d.digest(JSON.stringify(job)),
      alerts: queue.map((v) => warning(s, v)),
      expected: queue.map((v) => ({
        visit: v.id,
        version: v.version,
        courseVersion: v.courseVersion,
        orderId: v.orderId,
        orderVersion: v.orderVersion
      }))
    }
  }
}

export class ForecastRemainingShiftCapacity {
  constructor(private readonly d: SchedulingDeps) {}
  async execute(actor: string, profile: Profile | null, signal: AbortSignal) {
    await this.d.require(actor, 'capacity:forecast')
    const inputs = await snapshot(this.d, signal)
    const job = { type: 'forecast' as const, ...inputs, profile }
    const out = await this.d.executor.run(job, signal)
    signal.throwIfAborted()
    if (out.type !== 'forecast') throw new DomainError('INVALID_RESULT')
    return { ...out.result, solverVersion, inputHash: this.d.digest(JSON.stringify(job)) }
  }
}
