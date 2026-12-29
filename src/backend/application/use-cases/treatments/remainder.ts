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

export class PlanRemainder {
  constructor(
    private readonly d: WriteDependencies,
    private readonly web: WebClinic
  ) {}

  async preview(tx: Tx, v: FlowVisit, t: RecordOfCare) {
    const result = await this.calculate(tx, v, t)
    if (!('plan' in result)) return result
    const { status, plan, cleaner, proposal, from } = result
    return { status, plan, cleaner, proposal, from }
  }

  private async calculate(tx: Tx, v: FlowVisit, t: RecordOfCare) {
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
    const choice = remainder(s, t, {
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
    })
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
    return { status: choice.status, plan, cleaner, proposal, items, now: s.asOf, from: t.bed }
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
    const { catalog, policy } = await lockedOrder(o, tx, t.patient, t.visit, t.orderVersion, 'START')
    const choice = await this.calculate(tx, v, t)
    check('plan' in choice && choice.proposal === i.proposal && choice.plan.bed === i.targetBedId, 'STALE_REVISION')
    const { plan, cleaner, now } = choice
    const from = t.bed
    check(i.transferred === (from !== plan.bed), 'INVALID_DATA')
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
