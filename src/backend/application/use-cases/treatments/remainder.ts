import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'
import { occupied, startCleanup, vacate } from '../../../domain/clinical/execution.js'
import { remainder } from '../../../domain/scheduling/remainder.js'
import type { WorkflowChange } from '../../contracts/clinical-flow.js'
import type { ExecutionStore, RecordOfCare } from '../../ports/clinical/execution.js'
import type { FlowVisit, WebClinic } from '../../ports/clinical/flow.js'
import type { WriteDependencies } from '../scheduling/commit.js'
import { readInputs } from '../scheduling/inputs.js'
import { webInputs } from '../scheduling/web-plan.js'
import { lockedOrder } from './review-order.js'
import { installPlan } from './amend-execution.js'

type Confirmation = Extract<WorkflowChange, { action: 'ASSIGN_REMAINDER' }>

// A planned range must have a finite upper bound in PostgreSQL. While moving,
// use the end of the supported calendar, never the estimated arrival time.
const untilReconciled = Date.UTC(9999, 11, 31)
function releaseTransfer(t: RecordOfCare) {
  const held = t.notes.remainderHold
  if (!held) return
  for (const range of t.ranges) if (held.rangeIds.includes(range.id)) range.released = true
  delete t.notes.remainderHold
}

export class PlanRemainder {
  constructor(
    private readonly d: WriteDependencies,
    private readonly web: WebClinic
  ) {}

  async preview(tx: Tx, v: FlowVisit, t: RecordOfCare) {
    const transfer = t.notes.remainderHold
    const state = await this.d.orders.windows.current(tx, false)
    if (transfer && (transfer.startedAt || state.now < transfer.expiresAt)) {
      const { plan, proposal, cleaner, expiresAt, startedAt } = transfer
      return {
        status: 'READY',
        plan,
        proposal,
        cleaner,
        from: t.bed,
        transfer: { expiresAt, startedAt, now: state.now, reason: transfer.reason }
      }
    }
    const result = await this.calculate(tx, v, t)
    if (!('plan' in result)) return result
    const { status, plan, cleaner, proposal, from } = result
    return { status, plan, cleaner, proposal, from, holdMinutes: state.transferHoldMinutes }
  }

  private async calculate(tx: Tx, v: FlowVisit, t: RecordOfCare, held?: RecordOfCare['notes']['remainderHold']) {
    const o = this.d.orders
    check(t.notes.awaitingPlan && t.status === 'IN_PROGRESS' && t.visit === v.visitId, 'INVALID_STEP')
    const order = await o.orders.readOrder(tx, t.visit, false)
    check(order && order.id === t.order && order.version === t.orderVersion, 'STALE_REVISION')
    const pending = order.items.filter((i) => !order.started.includes(i.orderItemId))
    const waiting = (status: string) => ({ status, count: pending.length })
    if (t.review || !v.measured || (await this.web.store.awaitingGuidance(tx, [t.visit])).length)
      return waiting('WAIT_REVIEW')
    if (t.steps.some((s) => s.status !== 'SKIPPED' && s.status !== 'COMPLETED')) return waiting('WAIT_CURRENT')
    const state = await o.windows.current(tx, false)
    if (t.window !== state.windowKey || !state.snapshot || state.now >= state.snapshot.end)
      return waiting('WAIT_WINDOW')
    const { snapshot: s } = await webInputs(this.web, tx, await readInputs(this.d, tx))
    const catalog = await this.d.catalog.scheduling(tx)
    const items = pending.flatMap((i) => {
      const version = catalog.versions.find(
        (m) => m.versionId === i.procedureVersionId && m.procedureId === i.procedureId
      )
      if (!version) return []
      return [
        { ...version, id: i.orderItemId, dependsOn: (i.dependsOn ?? []).filter((id) => !order.started.includes(id)) }
      ]
    })
    if (!items.length || items.length !== pending.length) return waiting('WAIT_REVIEW')
    const holds = s.holds.filter((h) => !held?.rangeIds.includes(h.stepId))
    if (held) check(s.holds.length - holds.length === held.rangeIds.length, 'STALE_REVISION')
    const choice = remainder(
      { ...s, holds },
      t,
      {
        id: v.visitId,
        patient: v.patientId,
        windowKey: t.window,
        queued: s.asOf,
        version: v.version,
        courseVersion: v.courseVersion,
        orderId: t.order,
        orderVersion: t.orderVersion,
        diagnosisVersion: order.code.version,
        packageId: order.pkg.id ?? '',
        packageVersion: order.pkg.version,
        orderFlexible: false,
        packageFlexible: false,
        bypasses: 0,
        guard: 'ELIGIBLE',
        prior: [],
        previousPrimary: t.primary,
        waitUntil: null,
        needsExam: false,
        items
      },
      held?.plan
    )
    if (choice.status !== 'READY') return waiting(choice.status)
    const { plan, cleaner } = choice
    // Bind the actual resources and durations, not the drifting millisecond of the preview.
    const proposal = o.digest(
      JSON.stringify([
        s.epoch,
        s.revision,
        s.configVersion,
        s.windowKey,
        s.shiftEnd,
        t.id,
        t.version,
        t.orderVersion,
        t.bed,
        plan.bed,
        cleaner,
        plan.parts.map((p) => [
          p.item,
          p.kind,
          p.employee,
          p.equipment,
          p.start - plan.start,
          p.end - plan.start,
          p.busyUntil - plan.start
        ])
      ])
    )
    return {
      status: choice.status,
      plan,
      cleaner,
      proposal,
      items,
      now: s.asOf,
      from: t.bed,
      holds,
      minutes: state.transferHoldMinutes
    }
  }

  // The web command already owns the operations lock and a versioned session.
  async confirm(tx: Tx, v: FlowVisit, before: RecordOfCare, actor: string, i: Confirmation, store: ExecutionStore) {
    const o = this.d.orders
    const t = structuredClone(before)
    const all = await o.resources.roster(tx)
    const roster = await o.resources.lockAndRead(tx, {
      beds: [...new Set([t.bed, i.targetBedId])].sort(),
      employees: all.employees.map((e) => e.id).sort(),
      machines: all.machines.map((m) => m.id).sort()
    })
    const from = t.bed
    const command = i.operation
    const clock = (await o.windows.current(tx, false)).now
    check(
      t.visit === v.visitId && t.notes.awaitingPlan && t.status === 'IN_PROGRESS' && i.reason.trim(),
      'INVALID_STEP'
    )
    const prior = t.notes.remainderHold
    if (prior && !prior.startedAt && clock >= prior.expiresAt) releaseTransfer(t)
    const held = t.notes.remainderHold
    const save = async (at: number) => {
      await store.save(tx, before, t, actor, at, i.reason)
      return {
        value: {
          sessionId: t.id,
          version: t.version + 1,
          from,
          bedId: i.targetBedId,
          operation: command,
          at,
          expiresAt: t.notes.remainderHold?.expiresAt
        }
      }
    }
    if (held) {
      check(held.proposal === i.proposal && held.plan.bed === i.targetBedId, 'STALE_REVISION')
      if (command === 'CANCEL' || command === 'RECONCILE') {
        check(!i.transferred && (command === 'RECONCILE') === !!held.startedAt, 'INVALID_STEP')
        releaseTransfer(t)
        return save(clock)
      }
      check(held.startedAt ? !command && i.transferred : command === 'BEGIN' && !i.transferred, 'INVALID_STEP')
    } else check(!i.transferred && (command === 'HOLD' || !command), 'STALE_REVISION')
    const { catalog, policy } = await lockedOrder(o, tx, t.patient, t.visit, t.orderVersion, 'START')
    const choice = await this.calculate(tx, v, t, held)
    check(
      'plan' in choice &&
        (held ? held.cleaner === choice.cleaner : choice.proposal === i.proposal) &&
        choice.plan.bed === i.targetBedId,
      'STALE_REVISION'
    )
    const { plan, cleaner, now } = choice
    if (command === 'HOLD' || command === 'BEGIN') {
      check(from !== plan.bed && cleaner, 'INVALID_DATA')
      check(held ? now < held.expiresAt : !!choice.minutes, 'RECHECK_REQUIRED')
      const expiresAt = held?.expiresAt ?? now + choice.minutes! * 60000
      const end = held ? untilReconciled : expiresAt
      const staff = new Set([cleaner, ...plan.parts.map((part) => part.employee)])
      const machines = new Set(plan.parts.flatMap((part) => (part.equipment ? [part.equipment] : [])))
      const rangeIds: string[] = []
      releaseTransfer(t)
      const reserve = (kind: 'BED' | 'MACHINE' | 'STAFF_DIRECT', resource: string) => {
        check(
          !choice.holds.some(
            (h) =>
              h.id === resource &&
              (h.kind === kind || (kind === 'STAFF_DIRECT' && h.kind === 'MONITOR')) &&
              h.start < end &&
              (h.end === null || h.end > now)
          ),
          'RESOURCE_CONFLICT'
        )
        const id = o.uid()
        rangeIds.push(id)
        t.ranges.push({
          id,
          kind,
          resource,
          start: now,
          end,
          phase: 'PLANNED',
          step: null,
          move: null,
          released: false,
          workEnd: null
        })
      }
      reserve('BED', plan.bed)
      for (const id of machines) reserve('MACHINE', id)
      for (const id of staff) reserve('STAFF_DIRECT', id)
      t.notes.remainderHold = {
        proposal: held?.proposal ?? o.uid(),
        plan,
        cleaner,
        rangeIds,
        actor: held?.actor ?? actor,
        reason: i.reason,
        heldAt: held?.heldAt ?? now,
        expiresAt,
        ...(held ? { startedAt: now } : {})
      }
      return save(now)
    }
    check(i.transferred === (from !== plan.bed), 'INVALID_DATA')
    releaseTransfer(t)
    if (i.transferred) {
      const old = occupied(t)
      const source = roster.beds.find((b) => b.id === from)
      const target = roster.beds.find((b) => b.id === plan.bed)
      check(
        cleaner && source?.state === 'IN_TREATMENT' && target?.state === 'READY' && target.admin === 'ACTIVE',
        'BED_NOT_READY'
      )
      t.notes.priorBeds ??= {}
      t.notes.priorBeds[old.id] = { end: now, employee: cleaner }
      t.bed = target.id
      vacate(t, old, now)
      startCleanup(old, cleaner, now, policy.cleanup)
      const cleaning = o.uid(),
        id = o.uid()
      t.notes.cleanupHolds ??= {}
      t.notes.cleanupHolds[old.id] = cleaning
      const actual = {
        phase: 'ACTUAL' as const,
        start: now,
        end: null,
        workEnd: null,
        released: false,
        step: null,
        move: null
      }
      t.ranges.push(
        { ...actual, id: cleaning, kind: 'STAFF_DIRECT', resource: cleaner },
        { ...actual, id, kind: 'BED', resource: t.bed }
      )
      t.beds.push({
        id,
        bed: t.bed,
        held: now,
        contact: now,
        vacated: null,
        cleaning: null,
        cleaner: null,
        minimum: null,
        confirmed: null,
        pausedAt: null,
        pausedMs: 0
      })
      await o.resources.applyBedState(tx, source.id, source.version, 'CLEANING')
      await o.resources.applyBedState(tx, target.id, target.version, 'IN_TREATMENT')
    }
    installPlan(t, o.uid, plan, choice.items, catalog.methods)
    delete t.notes.awaitingPlan
    t.notes.replans ??= []
    t.notes.replans.push({ actor, at: now, version: t.orderVersion, from, to: t.bed, cleaner, reason: i.reason })
    await store.save(tx, before, t, actor, now, i.reason)
    return { value: { sessionId: t.id, version: t.version + 1, from, bedId: t.bed, cleaner, at: now } }
  }
}
