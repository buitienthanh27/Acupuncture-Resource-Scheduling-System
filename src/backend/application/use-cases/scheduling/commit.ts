import { DomainError } from '../../../domain/shared/domain-error.js'
import type { DispatchControls } from '../../contracts/resources.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { cohort, onlineEnd, type Placement, type Snapshot } from '../../../domain/scheduling/model.js'
import { validateSchedule } from '../../../domain/scheduling/validate.js'
import { requireFact } from '../../../domain/clinical/intake.js'
import type { AllocationPort, Selection } from '../../ports/clinical/scheduling.js'
import type { Identity } from '../../ports/clinical/intake.js'
import { ReplanUnstartedSteps } from './replan.js'
import { readInputs, type ReadDependencies } from './inputs.js'

export interface WriteDependencies extends ReadDependencies {
  allocations: AllocationPort
  controls: DispatchControls<Tx>
}
type Control = { revision: string; windowKey: string } & (
  | { operation: 'MODE'; mode: Snapshot['mode'] }
  | { operation: 'RESUME_AUTO' }
  | { operation: 'REPLACE'; session: string; visit: string; version: number; departed: string; verifiedUnused: true }
  | { operation: 'WAIT'; visit: string; until: number; version: number }
)
export type DispatchCommand = Control | (Selection & { operation: 'COMMIT' })

function immediate(p: Placement, asOf: number, now: number) {
  requireFact(p.start === asOf && asOf <= now, 'NOT_IMMEDIATE')
  const delta = now - asOf
  return {
    ...p,
    start: now,
    treatmentEnd: p.treatmentEnd + delta,
    release: p.release + delta,
    parts: p.parts.map((x) => ({ ...x, start: x.start + delta, end: x.end + delta, busyUntil: x.busyUntil + delta }))
  }
}

export async function allocateGroup(
  d: WriteDependencies,
  tx: Tx,
  input: Selection,
  s: Snapshot,
  actor: string | null,
  reason: string
) {
  const { orders } = d
  const queue = cohort(s)
  requireFact(
    s.mode === input.mode &&
      input.revision === s.revision &&
      input.windowKey === s.windowKey &&
      queue.length === input.expected.length &&
      queue.every((v, i) => {
        const x = input.expected[i]
        return (
          x &&
          v.id === x.visit &&
          v.version === x.version &&
          v.courseVersion === x.courseVersion &&
          v.orderId === x.orderId &&
          v.orderVersion === x.orderVersion
        )
      }),
    'STALE_REVISION'
  )
  requireFact(
    actor !== null || (s.mode === 'AUTO_ASSIGN' && !s.autoResumeRequired && !input.exceptions.length),
    'AUTO_SUSPENDED'
  )
  const group = input.schedule.map((p) => immediate(p, input.asOf, s.asOf))
  requireFact(group.length && group.every((p) => queue.some((v) => v.id === p.visit)), 'NOT_IMMEDIATE')
  requireFact(!group.some((p) => s.beds.some((b) => b.id === p.bed && b.state === 'CLEANING')), 'BED_AWAITING_CLEANUP')
  const present = new Set(group.map((p) => p.visit))
  const previous = (id: string) =>
    queue
      .slice(
        0,
        queue.findIndex((v) => v.id === id)
      )
      .filter((v) => !present.has(v.id) && v.orderId && v.guard !== 'MISSING')
  for (const x of input.exceptions) {
    requireFact(
      present.has(x.later) && previous(x.later).some((v) => v.id === x.earlier) && x.reason.trim(),
      'INVALID_BYPASS'
    )
  }
  // An exception can waive priority only for the named pair. All other constraints remain mandatory.
  const waived = queue.filter(
    (v) =>
      !present.has(v.id) &&
      group.every(
        (p) => !previous(p.visit).includes(v) || input.exceptions.some((x) => x.earlier === v.id && x.later === p.visit)
      )
  )
  const validation = { ...s, queue: queue.filter((v) => !waived.includes(v)) }
  const problem = validateSchedule(validation, group, onlineEnd(s))
  if (problem) throw new DomainError(problem)
  const assigned = []
  for (const p of group) {
    const demand = queue.find((v) => v.id === p.visit)!
    for (const item of demand.items)
      requireFact(await orders.resources.procedurePair(tx, item.procedureId, item.versionId, true), 'STALE_REVISION')
    const bypasses = previous(p.visit).map((v) => ({
      earlier: v.id,
      reason:
        input.exceptions.find((x) => x.earlier === v.id && x.later === p.visit)?.reason ??
        (v.guard === 'ELIGIBLE' ? 'NO_IMMEDIATE_SLOT' : v.guard)
    }))
    const bed = s.beds.find((b) => b.id === p.bed)!
    await orders.resources.applyBedState(tx, bed.id, bed.version, 'RESERVED')
    const sessionId = await d.allocations.reserve(tx, {
      demand,
      plan: p,
      policy: s.policy,
      reviewed: { revision: s.revision, configVersion: s.configVersion, epoch: s.epoch },
      source: actor ? input.source : 'AUTO_ASSIGN',
      actor,
      reason,
      bypasses
    })
    assigned.push({ sessionId, visitId: p.visit, bedId: p.bed, bypasses })
  }
  return { assigned, policyVersion: s.policy.version, source: actor ? input.source : 'AUTO_ASSIGN' }
}

export async function lockQueue(d: WriteDependencies, tx: Tx, input: DispatchCommand) {
  if (input.operation === 'COMMIT' || input.operation === 'WAIT') {
    const rows = await d.clinical.waiting(tx, input.windowKey)
    await d.allocations.lock(tx, rows)
  }
  if (input.operation === 'REPLACE') {
    const rows = await d.clinical.waiting(tx, input.windowKey, input.visit)
    requireFact(rows.length === 1, 'STALE_REVISION')
    await d.allocations.lock(tx, rows)
    const { plan } = await d.allocations.reserved(tx, input.session, input.version, input.visit)
    const roster = await d.orders.resources.roster(tx)
    await d.orders.resources.lockAndRead(tx, {
      beds: [plan.bed],
      employees: roster.employees.map((x) => x.id).sort(),
      machines: [...new Set(plan.parts.flatMap((p) => (p.equipment ? [p.equipment] : [])))].sort()
    })
  }
  if (input.operation === 'COMMIT') {
    const parts = input.schedule.flatMap((p) => p.parts)
    await d.orders.resources.lockAndRead(tx, {
      beds: [...new Set(input.schedule.map((p) => p.bed))].sort(),
      employees: [...new Set(parts.map((p) => p.employee))].sort(),
      machines: [...new Set(parts.flatMap((p) => (p.equipment ? [p.equipment] : [])))].sort()
    })
  }
  return d.orders.windows.current(tx, true)
}

export class CommitDispatch {
  constructor(private readonly d: WriteDependencies) {}

  async execute(user: Identity, input: DispatchCommand) {
    requireFact(user.actor && user.reason.trim() && user.key, 'INVALID_COMMAND')
    const { orders: o } = this.d
    const operation = 'DISPATCH_' + input.operation
    const permission =
      input.operation === 'WAIT'
        ? 'queue:wait'
        : input.operation === 'COMMIT' || input.operation === 'REPLACE'
          ? 'dispatch:commit'
          : 'dispatch:mode'
    const action = { ...user, operation, payload: input }
    for (let retry = 0; ; retry++) {
      try {
        const result = await o.uow.run(async (tx) => {
          await o.security.require(tx, user.actor, permission)
          const before = await o.windows.current(tx, false)
          requireFact(!before.recovery && before.epoch === user.epoch, 'RECOVERY_REQUIRED')
          const replay = await o.security.claim(tx, action)
          if (replay) return { receipt: replay, changed: false }
          const state = await lockQueue(this.d, tx, input)
          requireFact(!state.recovery && state.epoch === user.epoch, 'RECOVERY_REQUIRED')
          requireFact(
            state.windowKey === input.windowKey && state.configVersion === user.expectedConfigVersion,
            'STALE_REVISION'
          )
          await o.security.require(tx, user.actor, permission)
          const { snapshot: s } = await readInputs(this.d, tx)
          requireFact(s.revision === input.revision, 'STALE_REVISION')
          const value = await this.apply(tx, user, input, s)
          const receipt = {
            value,
            pending: false,
            ...(await o.revisions.advance(tx, user.actor, input.operation === 'MODE'))
          }
          await o.security.record(tx, {
            event: operation,
            actor: user.actor,
            at: s.asOf,
            reason: user.reason,
            entityType: 'dispatch',
            entity: s.windowKey,
            before: { mode: s.mode, windowKey: s.windowKey },
            after: value
          })
          await o.security.remember(tx, action, receipt)
          return { receipt, changed: true }
        })
        if (result.changed) {
          try {
            o.publish({ operation, epoch: user.epoch, revision: result.receipt.revision })
          } catch {
            o.notifyFailure()
          }
        }
        return result.receipt
      } catch (e) {
        const code = (e as { code?: string }).code ?? ''
        if (['23P01', '23505'].includes(code)) throw new DomainError('RESOURCE_CONFLICT')
        if (!['40001', '40P01', 'RETRY_REQUIRED'].includes(code)) throw e
        if (retry >= 2) throw new DomainError('RETRY_REQUIRED')
      }
    }
  }

  private async apply(tx: Tx, user: Identity, input: DispatchCommand, s: Snapshot) {
    switch (input.operation) {
      case 'MODE':
        await this.d.controls.setMode(tx, input.mode)
        return { mode: input.mode }
      case 'RESUME_AUTO':
        requireFact(s.autoResumeRequired && s.mode === 'AUTO_ASSIGN', 'STALE_REVISION')
        await this.d.controls.resume(tx)
        return { resume: true }
      case 'REPLACE': {
        const group = await this.d.allocations.reserved(tx, input.session, input.version, input.visit)
        const { snapshot } = await readInputs(this.d, tx, {
          visit: input.visit,
          session: input.session,
          start: group.plan.start
        })
        requireFact(snapshot.revision === s.revision && snapshot.configVersion === s.configVersion, 'STALE_REVISION')
        const { plan, replacement } = new ReplanUnstartedSteps().execute(
          snapshot,
          group,
          input.departed,
          input.verifiedUnused
        )
        await this.d.allocations.replace(
          tx,
          plan,
          input.session,
          input.departed,
          replacement,
          user.actor,
          user.reason,
          snapshot.asOf
        )
        return {
          sessionId: input.session,
          visitId: input.visit,
          bedId: plan.bed,
          departed: input.departed,
          replacement,
          verifiedUnused: true,
          start: plan.start
        }
      }
      case 'WAIT': {
        const v = s.queue.find((v) => v.id === input.visit)
        requireFact(
          v &&
            v.version === input.version &&
            input.until > s.asOf &&
            input.until < s.shiftEnd &&
            user.reason.length <= 255,
          'INVALID_WAIT'
        )
        await this.d.allocations.wait(tx, v.id, input.until, user.actor, user.reason)
        return { visitId: v.id, until: input.until }
      }
      case 'COMMIT':
        if (input.exceptions.length) await this.d.orders.security.require(tx, user.actor, 'dispatch:approve-bypass')
        return allocateGroup(this.d, tx, input, s, user.actor, user.reason)
    }
  }
}
