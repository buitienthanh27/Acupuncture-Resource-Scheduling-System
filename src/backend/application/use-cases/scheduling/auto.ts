import { DomainError } from '../../../domain/shared/domain-error.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { warning } from '../../../domain/scheduling/solve.js'
import { cohort, type Snapshot } from '../../../domain/scheduling/model.js'
import type { Inputs, SchedulingDeps } from '../../ports/clinical/scheduling.js'
import { allocateGroup, lockQueue, type DispatchCommand, type WriteDependencies } from './commit.js'
import { readInputs } from './inputs.js'

interface SystemPorts {
  project?(tx: Tx, inputs: Inputs): Promise<Inputs>
  verify?(): Promise<void>
  audit(tx: Tx, key: string, value: unknown, action?: 'DISPATCH_AUTO' | 'DISPATCH_REPLAN'): Promise<void>
  advance(tx: Tx): Promise<string>
}

export function mayAuto(s: Snapshot) {
  return s.mode === 'AUTO_ASSIGN' && !s.recovery && !s.autoResumeRequired && s.asOf < s.shiftEnd
}

// Only the running local host invokes this use case. No session or identity is inherited from HTTP.
export class AutoDispatch {
  constructor(
    private readonly d: WriteDependencies,
    private readonly read: Pick<SchedulingDeps, 'reader' | 'executor'>,
    private readonly system: SystemPorts
  ) {}

  private async invalidateOverrun(s: Snapshot, signal: AbortSignal) {
    const { orders, allocations } = this.d
    const revision = await orders.uow.run(async (tx) => {
      signal.throwIfAborted()
      if (this.system.project) await orders.windows.current(tx, true)
      const rows = await allocations.lockOverdue(tx, s.asOf)
      if (!rows.length) return null
      const keys = (values: string[]) => [...new Set(values)].sort()
      await orders.resources.lockAndRead(tx, {
        beds: keys(rows.map((r) => r.bed)),
        employees: keys(rows.flatMap((r) => r.employees)),
        machines: keys(rows.flatMap((r) => r.machines))
      })
      const state = await orders.windows.current(tx, true)
      if (
        state.recovery ||
        state.autoResumeRequired ||
        state.epoch !== s.epoch ||
        state.windowKey !== s.windowKey ||
        state.configVersion !== s.configVersion
      )
        throw new DomainError('STALE_REVISION')
      await this.system.verify?.()
      signal.throwIfAborted()
      // Unknown ACTUAL end means no safe replacement ETA. Preserve all claims.
      for (const row of rows) await allocations.invalidate(tx, row.session, row.steps, state.now)
      const next = await this.system.advance(tx)
      await this.system.audit(
        tx,
        s.windowKey,
        { revision: next, epoch: s.epoch, affected: rows.map(({ session, steps }) => ({ session, steps })) },
        'DISPATCH_REPLAN'
      )
      await this.system.verify?.()
      return next
    })
    if (revision)
      try {
        orders.publish({ operation: 'DISPATCH_REPLAN', epoch: s.epoch, revision })
      } catch {
        orders.notifyFailure()
      }
  }

  async execute(signal: AbortSignal, timerDue = false) {
    signal.throwIfAborted()
    const read = () => this.read.reader.runner.run((ctx) => this.read.reader.read(ctx))
    let { snapshot: s, reviewAt, programs } = await read()
    if (reviewAt != null && reviewAt <= s.asOf && !s.recovery && !s.autoResumeRequired) {
      await this.invalidateOverrun(s, signal)
      // Never reuse an earlier queue or ETA after a locked re-evaluation.
      const current = await read()
      programs = current.programs
      s = current.snapshot
      reviewAt = current.reviewAt
    }
    signal.throwIfAborted()
    const wake = cohort(s)
      .flatMap((v) => [v.waitUntil, warning(s, v).due])
      .filter((t): t is number => t !== null && t > s.asOf && t < s.shiftEnd)
    if (reviewAt != null && reviewAt > s.asOf) wake.push(reviewAt)
    if (timerDue && !s.recovery && !s.autoResumeRequired && s.asOf < s.shiftEnd) {
      try {
        this.d.orders.publish({ operation: 'DISPATCH_REVIEW', epoch: s.epoch, revision: s.revision })
      } catch {
        this.d.orders.notifyFailure()
      }
    }
    if (!mayAuto(s) || !s.queue.length) return wake
    signal.throwIfAborted()
    const out = await this.read.executor.run(
      { type: 'evaluate', snapshot: s, ...(this.system.project ? { programs } : {}) },
      signal
    )
    signal.throwIfAborted()
    if (
      out.type !== 'evaluate' ||
      !['BEST_FOUND', 'CANDIDATE_LIMIT', 'BEST_FOUND_TIME_LIMIT'].includes(out.result.termination)
    )
      return wake
    const schedule = out.result.schedule.filter((p) => p.start === s.asOf)
    for (const plan of out.result.schedule) if (plan.start > s.asOf) wake.push(plan.start)
    if (!schedule.length) return wake
    const input: DispatchCommand = {
      operation: 'COMMIT',
      source: 'RECOMMENDED_APPROVED',
      exceptions: [],
      revision: s.revision,
      mode: s.mode,
      asOf: s.asOf,
      windowKey: s.windowKey,
      schedule,
      expected: cohort(s).map((v) => ({
        visit: v.id,
        version: v.version,
        courseVersion: v.courseVersion,
        orderId: v.orderId,
        orderVersion: v.orderVersion
      }))
    }
    const o = this.d.orders
    const revision = await o.uow.run(async (tx) => {
      // Match the state → queue → resources order of the web commands.
      if (this.system.project) await o.windows.current(tx, true)
      const state = await lockQueue(this.d, tx, input)
      if (
        state.recovery ||
        state.autoResumeRequired ||
        state.configVersion !== s.configVersion ||
        state.epoch !== s.epoch ||
        state.windowKey !== s.windowKey
      )
        throw new DomainError('STALE_REVISION')
      const inputs = await readInputs(this.d, tx)
      const { snapshot } = this.system.project ? await this.system.project(tx, inputs) : inputs
      await this.system.verify?.()
      signal.throwIfAborted()
      const value = await allocateGroup(this.d, tx, input, snapshot, null, out.result.termination)
      // Singleton revision + the unique live session guard make repeated triggers idempotent.
      const revision = await this.system.advance(tx)
      await this.system.audit(tx, s.windowKey, {
        ...value,
        revision,
        epoch: s.epoch,
        configVersion: s.configVersion,
        termination: out.result.termination,
        exploredCount: out.result.exploredCount
      })
      // Drain an in-flight write on clean shutdown. Losing the database lease still rolls it back.
      await this.system.verify?.()
      return revision
    })
    try {
      o.publish({ operation: 'DISPATCH_AUTO', epoch: s.epoch, revision })
    } catch {
      o.notifyFailure()
    }
    return wake
  }
}
