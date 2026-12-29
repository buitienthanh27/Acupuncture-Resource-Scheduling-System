import { requireFact as check } from '../../../domain/clinical/intake.js'
import { evaluateOrder } from '../../../domain/clinical/history.js'
import { placements } from '../../../domain/scheduling/generate.js'
import { claims } from '../../../domain/scheduling/availability.js'
import { minute, type Placement, type Demand, type OrderItem } from '../../../domain/scheduling/model.js'
import { readInputs } from '../scheduling/inputs.js'
import type { Context } from './execution.js'
import { lockedOrderGuard } from './review-order.js'

// OC-03 reviews replacements and dependencies. This command can also append
// medically confirmed items, then rebuild just the untouched part on the same bed or await a web reassignment.
export class AmendSessionOrder {
  async execute(c: Context) {
    const { d, tx, t, clock, input: i, policy } = c
    const o = d.orders
    await o.security.require(tx, clock.actor, 'order:verify')
    const defer = i.kind === 'SUPPLEMENT'
    check(!t.notes.awaitingPlan, 'RECHECK_REQUIRED')
    const approver = c.roster.employees.find((e) => e.id === i.employeeId)
    check(approver?.canExamine && approver.employment === 'ACTIVE' && i.source && i.appendVersionIds, 'NOT_ELIGIBLE')
    check(t.status === 'RESERVED' || t.status === 'IN_PROGRESS', 'INVALID_STEP')
    if (defer)
      check(
        t.status === 'IN_PROGRESS' &&
          !t.review &&
          approver.duty === 'ON_DUTY' &&
          !approver.pending &&
          i.appendVersionIds.length &&
          i.orderVersion === t.orderVersion &&
          !i.removeItemIds,
        'NOT_ELIGIBLE'
      )
    const order = await o.orders.readOrder(tx, t.visit, true)
    check(order && order.id === t.order && order.version === i.orderVersion, 'STALE_REVISION')
    const removed = new Set(i.removeItemIds)
    const changed = removed.size > 0 || i.appendVersionIds.length > 0
    check(order.version !== t.orderVersion || t.review || changed, 'INVALID_DATA')
    for (const item of removed) {
      check(
        !order.started.includes(item) &&
          order.items.some((x) => x.orderItemId === item) &&
          !order.pairs.some((pair) => pair.includes(item)),
        'INVALID_DATA'
      )
      check(
        order.items.every((x) => removed.has(x.orderItemId) || (x.dependsOn && !x.dependsOn.includes(item))),
        'HISTORY_REVIEW'
      )
    }
    await lockedOrderGuard(o, tx, t.patient, t.visit, order.version, 'START')
    const visit = await o.visits.forTransaction(tx).active(t.patient)
    check(visit && visit.id === t.visit, 'STALE_REVISION')
    const options = await o.resources.treatmentOptions(tx)
    const items = order.items
      .filter((x) => !removed.has(x.orderItemId))
      .map((x, n) => ({ ...x, requestedOrder: n + 1 }))
    for (const id of i.appendVersionIds) {
      const method = options.methods.find((x) => x.id === id)
      check(method, 'NOT_ELIGIBLE')
      if (defer) check(await o.resources.procedurePair(tx, method.procedureId, method.id, false), 'STALE_REVISION')
      if (defer) check(!items.some((x) => x.procedureId === method.procedureId), 'INVALID_DATA')
      items.push({
        orderItemId: clock.uid(),
        procedureVersionId: id,
        procedureId: method.procedureId,
        requestedOrder: items.length + 1,
        method,
        dependsOn: []
      })
    }
    if (i.appendVersionIds.length && policy.maxOrderProcedures != null) {
      check(items.length <= policy.maxOrderProcedures, 'ORDER_PROCEDURE_LIMIT')
    }
    const pending = items.filter((x) => !order.started.includes(x.orderItemId))
    const history = await o.orders.history(tx, t.patient)
    check(items.length, 'INCOMPLETE_ORDER')
    if (pending.length)
      check(
        evaluateOrder(history, pending, policy, clock.now).every((x) => x.allowed),
        'PROCEDURE_LIMIT'
      )
    const catalog = await d.catalog.scheduling(tx)
    const program: OrderItem[] = pending.map((item) => {
      const version = catalog.versions.find(
        (v) => v.versionId === item.procedureVersionId && v.procedureId === item.procedureId
      )
      check(version, 'NOT_ELIGIBLE')
      return { ...version, id: item.orderItemId, dependsOn: item.dependsOn ?? [] }
    })
    const { snapshot } = await readInputs(d, tx)
    check(
      snapshot.windowKey === t.window && !t.ranges.some((h) => h.move && h.phase === 'ACTUAL' && !h.released),
      'RESOURCE_CONFLICT'
    )
    const station = snapshot.beds.find((b) => b.id === t.bed)
    check(station?.admin === 'ACTIVE' && station.state === (t.start ? 'IN_TREATMENT' : 'RESERVED'), 'BED_NOT_READY')
    // Treat only our locked bed as selectable. Preserve the holds of the running execution.
    const untouched = t.steps.filter((s) => s.status === 'PLANNED' && !order.started.includes(s.item))
    const kept = t.steps.filter((s) => order.started.includes(s.item) && s.status !== 'SKIPPED')
    for (const s of untouched) s.status = 'SKIPPED'
    for (const h of t.ranges)
      if (h.phase === 'PLANNED' && (h.move || h.kind === 'BED' || untouched.some((x) => x.id === h.step)))
        h.released = true
    if (defer) t.notes.awaitingPlan = true
    else {
      const asOf = Math.max(clock.now, ...kept.map((s) => (s.end ?? s.due) + policy.between * minute))
      const holds = c.holds.filter((h) => h.id !== t.bed)
      for (const h of t.ranges)
        if (h.phase === 'PLANNED' && !h.released && h.kind !== 'BED')
          holds.push({
            phase: h.phase,
            id: h.resource,
            kind: h.kind,
            stepId: h.step ?? h.id,
            start: h.start,
            end: h.end
          })
      const demand: Demand = {
        id: t.visit,
        patient: t.patient,
        windowKey: t.window,
        queued: clock.now,
        version: visit.version,
        courseVersion: 0,
        orderId: t.order,
        orderVersion: order.version,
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
        items: program
      }
      const plans = placements(
        { ...snapshot, asOf, holds, beds: [{ ...station, state: 'READY' }] },
        demand,
        holds,
        snapshot.shiftEnd,
        { left: policy.candidates, limited: false }
      )
      const plan = plans.next().value
      check(plan || !program.length, 'RESOURCE_CONFLICT')
      if (plan) installPlan(t, clock.uid, plan, program, options.methods)
    }
    t.orderVersion = order.version + (changed ? 1 : 0)
    const approval = {
      at: clock.now,
      actor: clock.actor,
      employee: approver.id,
      source: i.source,
      version: t.orderVersion
    }
    if (changed) {
      await o.orders.revise(tx, {
        version: order.version,
        id: order.id,
        visit,
        items,
        pairs: defer ? order.pairs.filter((pair) => pair.every((x) => order.started.includes(x))) : order.pairs,
        actor: clock.actor,
        at: clock.now,
        code: order.code,
        diagnosisId: order.diagnosisId,
        review: order.review,
        evidence: {
          ...order.evidence,
          trail: [...(order.evidence.trail ?? []), { ...approval, before: order.items, after: items }]
        }
      })
    }
    t.notes.amendment = approval
    t.review = false
  }
}

export function installPlan(
  t: Context['t'],
  uid: () => string,
  plan: Placement,
  program: readonly OrderItem[],
  methods: readonly { id: string; name: string }[]
) {
  t.plannedEnd = plan.treatmentEnd
  t.plannedRelease = plan.release
  const executions = new Map<string, string>(),
    steps = new Map<string, string>(),
    moves = new Map<string, string>()
  for (const [index, p] of plan.parts.entries()) {
    const key = t.visit + '/' + index
    if (p.kind === 'MOVE') {
      moves.set(key, uid())
      continue
    }
    const method = program.find((x) => x.id === p.item)
    check(method && p.kind !== 'EXAM', 'INVALID_STEP')
    const id = uid()
    steps.set(key, id)
    const execution = executions.get(p.item) ?? uid()
    executions.set(p.item, execution)
    t.steps.push({
      id,
      item: p.item,
      execution,
      procedure: method.procedureId,
      versionId: method.versionId,
      name: methods.find((x) => x.id === method.versionId)?.name ?? '',
      kind: p.kind,
      employee: p.employee,
      machine: p.equipment,
      planned: p.start,
      due: p.end,
      device: method.device,
      status: 'PLANNED',
      start: null,
      end: null,
      segments: [],
      confirmer: null,
      cycleStart: null,
      allowHandoff: method.steps.some((x) => x.allowCloseoutHandoff)
    })
  }
  for (const h of claims(plan)) {
    if (h.kind === 'MONITOR' || h.kind === 'EXAM_DESK' || h.kind === 'BED') continue
    t.ranges.push({
      id: uid(),
      resource: h.id,
      kind: h.kind,
      phase: 'PLANNED',
      step: steps.get(h.stepId) ?? null,
      move: moves.get(h.stepId) ?? null,
      start: h.start,
      end: h.end,
      workEnd: null,
      released: false
    })
  }
}
