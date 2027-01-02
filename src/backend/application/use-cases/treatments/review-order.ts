import { orderedPair, phaseApproval } from '../../../domain/clinical/phase-approval.js'
import { categoryNoticeFor } from '../../../domain/clinical/category-review.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { requireFact, type Course, type Visit } from '../../../domain/clinical/intake.js'
import { diagnosisReview, evaluateOrder, reviewScope, type ReviewItem } from '../../../domain/clinical/history.js'
import type { OrderDependencies, OrderEligibilityPort, Pair, ApprovedItem } from '../../ports/clinical/orders.js'
import type { Identity } from '../../ports/clinical/intake.js'
import { current, execute, type VisitTarget } from '../patients/desk-actions.js'

type State = Awaited<ReturnType<OrderDependencies['windows']['current']>>
type Policy = NonNullable<Awaited<ReturnType<OrderDependencies['resources']['configuration']>>['policy']>
type Pairs = readonly (readonly [string, string])[]
function includes(pairs: Pairs, [a, b]: Pair) {
  return pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
}
function supported(items: ApprovedItem[], pkg: Pairs, policy: Pairs) {
  const result: Pair[] = []
  for (const [i, a] of items.entries())
    for (const b of items.slice(i + 1)) {
      const ids: Pair = [a.procedureId, b.procedureId]
      if (includes(pkg, ids) && includes(policy, ids)) result.push([a.orderItemId, b.orderItemId])
    }
  return result
}
export async function orderCategoryNotice(
  d: OrderDependencies,
  tx: Tx,
  patientId: string,
  courseId: string,
  groupId: string | undefined,
  policy: Policy,
  now: number
) {
  if (!groupId || !policy.categoryReviewDay || policy.clinicalLimitMode === 'PROCEDURE') return null
  const key = { patientId, courseId, categoryId: groupId }
  const origin = (await d.orders.categoryOrigins(tx, patientId, courseId, now)).find((r) => r.categoryId === groupId)
  const notice = categoryNoticeFor(key, origin?.confirmedAt ?? null, policy, now)
  return notice ? { status: notice.status, day: notice.day } : null
}
export async function inspect(d: OrderDependencies, tx: Tx, v: Visit, c: Course, state: State, lock = true) {
  requireFact(['QUEUED_FOR_BED', 'ALLOCATED', 'IN_TREATMENT'].includes(v.state), 'NOT_WAITING')
  const order = await d.orders.readOrder(tx, v.id, lock)
  requireFact(order?.items.length && order.pkg && order.code, 'HISTORY_REVIEW')
  const { policy, version } = await d.resources.configuration(tx)
  requireFact(policy && state.configVersion === version, 'POLICY_UNAVAILABLE')
  const catalog = await d.resources.treatmentOptions(tx)
  const history = await d.resources.historyOptions(tx)
  const chart = await d.orders.chart(tx, v.patientId)
  const active = new Set(catalog.methods.map((m) => m.procedureId))
  const valid = new Map(history.methods.map((m) => [m.id, m.procedureId]))
  const items: ReviewItem[] = order.items.map((i) => ({
    id: i.orderItemId,
    status: order.started.includes(i.orderItemId) ? 'RUNNING' : 'PENDING',
    dependsOn: i.dependsOn ?? []
  }))
  const pending = order.items.filter((i) => !order.started.includes(i.orderItemId))
  const retired = pending
    .filter((i) => !active.has(i.procedureId) || valid.get(i.procedureVersionId) !== i.procedureId)
    .map((i) => i.orderItemId)
  const conditions = pending.length ? evaluateOrder(chart.history, pending, policy, state.now) : []
  const locked = pending
    .filter((i) => conditions.some((r) => r.procedureId === i.procedureId && !r.allowed))
    .map((i) => i.orderItemId)
  const possible = supported(pending, order.pkg.concurrentPairs ?? [], policy.concurrentPairs)
  // An explicitly signed RUN/DIRECT pair remains checkable after setup starts.
  // Generic pair amendments still apply to pending items only.
  const signed = order.version === 1 ? order.evidence.runWithDirect : undefined
  const validSigned =
    signed &&
    includes(order.pairs, signed) &&
    includes(supported(order.items, order.pkg.concurrentPairs ?? [], policy.concurrentPairs), signed)
  const exact = signed && order.pairs.some(([a, b]) => a === signed[0] && b === signed[1])
  const grant =
    exact &&
    phaseApproval(
      catalog,
      policy.concurrentPairs,
      order.pkg,
      orderedPair(order.items, signed, (item) => item.orderItemId),
      order.evidence
    )
  const overlap = signed && grant ? { items: signed, allowSameEmployee: grant.allowSameEmployee } : undefined
  const invalid = order.pairs.filter(
    (pair) =>
      !includes(possible, pair) &&
      !(validSigned && signed && includes([signed], pair)) &&
      pair.some((id) => !order.started.includes(id))
  )
  const historyRevision = d.digest(
    JSON.stringify([v.patientId, v.id, chart, order.version, version, c.version, state.epoch])
  )
  const code = chart.current && history.diagnoses.find((h) => h.id === chart.current?.catalogId)
  requireFact(code && chart.current, 'HISTORY_REVIEW')
  const target = { visitId: v.id, patientId: v.patientId, primaryCode: code.code, catalogId: code.id, historyRevision }
  const review = diagnosisReview(chart.diagnoses, target, null, policy.reviewAfter, state.now)
  const needsReview =
    review.required &&
    (!order.review ||
      order.review.visitId !== v.id ||
      order.review.patientId !== v.patientId ||
      order.review.catalogId !== code.id ||
      order.review.primaryCode !== code.code ||
      order.evidence.historyChanged)
  const changed = !!order.evidence.historyChanged || order.diagnosisId !== chart.current.id || !!needsReview
  const impacted = [...retired, ...locked, ...invalid.flat()]
  const unknown = order.items.some((i) => !i.dependsOn)
  const scope = (ids: string[]) => reviewScope(items, unknown || changed ? null : ids, order.pairs)
  const affected = changed || impacted.length ? scope(impacted) : { hold: [], invalidPairs: [], wholeOrder: false }
  const ack = order.ack
  const overrun =
    c.total !== null &&
    c.completed >= c.total &&
    !(
      ack &&
      ack.courseId === c.id &&
      ack.visitId === v.id &&
      ack.courseVersion === c.version &&
      ack.completed === c.completed &&
      ack.total === c.total
    )
  const categoryNotice = await orderCategoryNotice(
    d,
    tx,
    v.patientId,
    c.id,
    order.evidence.primaryGroupId,
    policy,
    state.now
  )
  return {
    order,
    overlap,
    policy,
    catalog,
    chart,
    historyRevision,
    retired,
    locked,
    conditions,
    possible,
    impacted,
    affected,
    scope,
    categoryNotice,
    changed,
    overrun,
    target,
    needsReview: !!needsReview,
    decision: code.code === chart.diagnoses[0]?.primaryCode ? 'CONTINUE' : 'ADJUST',
    diagnosis: chart.current,
    code
  }
}

// Caller keeps the transaction through allocation/start and binds the plan to this exact order version.
export const lockedOrderGuard: OrderEligibilityPort = async (
  d,
  tx,
  patientId,
  visitId,
  orderVersion,
  phase,
  effectiveAt
) => (await lockedOrder(d, tx, patientId, visitId, orderVersion, phase, effectiveAt)).conditions
export async function lockedOrder(
  d: OrderDependencies,
  tx: Tx,
  patientId: string,
  visitId: string,
  orderVersion: number,
  phase: 'COMMIT' | 'START',
  effectiveAt?: number
) {
  const patient = await d.patients.forTransaction(tx).get(patientId, true)
  requireFact(patient?.active && !patient.historyReviewRequired, 'HISTORY_REVIEW')
  const visits = d.visits.forTransaction(tx)
  const course = await visits.openCourse(patientId),
    v = await visits.active(patientId)
  requireFact(course?.status === 'ACTIVE' && v && v.id === visitId && course.id === v.courseId, 'STALE_REVISION')
  requireFact(
    phase === 'COMMIT' ? v.state === 'QUEUED_FOR_BED' : ['ALLOCATED', 'IN_TREATMENT'].includes(v.state),
    'STALE_REVISION'
  )
  const state = await d.windows.current(tx, true)
  requireFact(!state.recovery, 'RECOVERY_REQUIRED')
  const check = await inspect(d, tx, v, course, effectiveAt === undefined ? state : { ...state, now: effectiveAt })
  requireFact(check.order.version === orderVersion, 'STALE_REVISION')
  requireFact(!check.overrun, 'COURSE_OVERRUN')
  requireFact(!check.chart.history.reviewRequired && !check.changed && !check.affected.hold.length, 'HISTORY_REVIEW')
  return check
}

export class ReadOrderReview {
  constructor(private readonly d: OrderDependencies) {}
  execute(actor: string, patientId: string, visitId: string) {
    const d = this.d
    return d.uow.run(async (tx) => {
      await d.security.require(tx, actor, 'order:verify')
      const patient = await d.patients.forTransaction(tx).get(patientId, true)
      requireFact(patient?.active, 'PATIENT_UNAVAILABLE')
      const repo = d.visits.forTransaction(tx)
      const c = await repo.openCourse(patientId),
        v = await repo.active(patientId)
      requireFact(v && v.id === visitId && c && c.id === v.courseId, 'STALE_REVISION')
      const state = await d.windows.current(tx, true)
      requireFact(!state.recovery, 'RECOVERY_REQUIRED')
      const x = await inspect(d, tx, v, c, state)
      const o = x.order
      return {
        actorId: actor,
        epoch: state.epoch,
        configVersion: state.configVersion,
        visitId,
        version: v.version,
        courseVersion: c.version,
        orderVersion: o.version,
        historyRevision: x.historyRevision,
        historyChanged: x.changed,
        overrun: x.overrun,
        methods: x.catalog.methods.map(({ id, code, name, version }) => ({ id, code, name, version })),
        items: o.items.map((i) => ({
          id: i.orderItemId,
          name: i.method?.name ?? 'Mục ' + i.requestedOrder,
          versionId: i.procedureVersionId,
          started: o.started.includes(i.orderItemId),
          retired: x.retired.includes(i.orderItemId),
          limited: x.locked.includes(i.orderItemId),
          scope: x.scope([...x.impacted, i.orderItemId]).hold
        })),
        code: x.code.code,
        decision: x.needsReview ? x.decision : null,
        hold: x.affected.hold,
        whole: x.affected.wholeOrder,
        pairs: o.pairs,
        possible: x.possible,
        blocked: patient.historyReviewRequired || x.chart.history.reviewRequired
      }
    })
  }
}

interface Change extends VisitTarget {
  orderVersion: number
  historyRevision: string
  source: string
  clinicalReason: string
  replacements: { itemId: string; versionId: string }[]
  scope: string[]
  approve: Pair[]
  decision: 'CONTINUE' | 'ADJUST' | null
}
export class ReviewOrder {
  constructor(private readonly d: OrderDependencies) {}
  execute(user: Identity, input: Change) {
    const d = this.d
    return execute(d, user, input, 'ORDER_REVIEWED', 'order:verify', async ({ tx, course, visit }) => {
      const v = current(input, visit)
      const patient = await d.patients.forTransaction(tx).get(v.patientId, true)
      requireFact(patient?.active && !patient.historyReviewRequired, 'HISTORY_REVIEW')
      return async (state) => {
        requireFact(v.windowKey === state.windowKey, 'OUTSIDE_WINDOW')
        const x = await inspect(d, tx, v, course, state)
        const o = x.order
        requireFact(o.version === input.orderVersion && x.historyRevision === input.historyRevision, 'STALE_REVISION')
        requireFact(
          !x.chart.history.reviewRequired && input.source.trim() && input.clinicalReason.trim(),
          'HISTORY_REVIEW'
        )
        const requested = new Map(input.replacements.map((r) => [r.itemId, r.versionId]))
        requireFact(requested.size === input.replacements.length, 'INVALID_DATA')
        const changed = [...requested.keys()]
        const items = o.items.map((i) => {
          const id = requested.get(i.orderItemId)
          if (!id) return i
          const method = x.catalog.methods.find((m) => m.id === id)
          requireFact(method && i.procedureVersionId !== id && !o.started.includes(i.orderItemId), 'STALE_REVISION')
          requested.delete(i.orderItemId)
          return { ...i, method, procedureId: method.procedureId, procedureVersionId: method.id }
        })
        requireFact(!requested.size, 'STALE_REVISION')
        if (input.approve.length) await d.security.require(tx, user.actor, 'scenario-b:approve')
        const ids = [...x.impacted, ...changed, ...input.approve.flat()]
        requireFact(ids.length || x.changed, 'INVALID_DATA')
        const scope = x.scope(ids)
        requireFact(
          scope.hold.length &&
            scope.hold.length === input.scope.length &&
            scope.hold.every((id) => input.scope.includes(id)),
          'STALE_REVISION'
        )
        const pending = items.filter((i) => !o.started.includes(i.orderItemId))
        for (const i of pending)
          requireFact(
            x.catalog.methods.some((m) => m.procedureId === i.procedureId) &&
              (await d.resources.procedurePair(tx, i.procedureId, i.procedureVersionId, true)),
            'STALE_REVISION'
          )
        requireFact(
          evaluateOrder(x.chart.history, pending, x.policy, state.now).every((r) => r.allowed),
          'PROCEDURE_LIMIT'
        )
        const possible = supported(pending, o.pkg.concurrentPairs ?? [], x.policy.concurrentPairs)
        const pairs = o.pairs.filter((p) => !includes(scope.invalidPairs, p))
        for (const pair of input.approve) {
          requireFact(includes(possible, pair) && !includes(pairs, pair), 'INVALID_DATA')
          pairs.push(pair)
        }
        const evidence = { actor: user.actor, at: state.now, reason: input.clinicalReason, source: input.source }
        if (x.needsReview) await d.security.require(tx, user.actor, 'diagnosis:review')
        requireFact(input.decision === (x.needsReview ? x.decision : null), 'DIAGNOSIS_REVIEW')
        const review = input.decision
          ? { ...x.target, ...evidence, decision: input.decision, reviewedAt: state.now }
          : o.review
        const change = {
          ...evidence,
          from: o.version,
          to: o.version + 1,
          scope: scope.hold,
          whole: scope.wholeOrder,
          before: o.items,
          previousPairs: o.pairs,
          after: items,
          pairs,
          previousDiagnosis: o.diagnosisId,
          previousReview: o.review,
          diagnosisId: x.diagnosis.id,
          policyVersion: x.policy.version
        }
        const code =
          x.diagnosis.id === o.diagnosisId
            ? o.code
            : {
                id: x.code.id,
                version: x.code.version,
                code: x.code.code,
                name: x.code.name,
                actor: x.diagnosis.actor,
                employeeId: x.diagnosis.employeeId,
                source: x.diagnosis.source,
                reason: x.diagnosis.reason
              }
        await d.orders.revise(tx, {
          id: o.id,
          version: o.version,
          at: state.now,
          actor: user.actor,
          visit: v,
          items,
          pairs,
          diagnosisId: x.diagnosis.id,
          code,
          review,
          evidence: { ...o.evidence, historyChanged: false, trail: [...(o.evidence.trail ?? []), change] }
        })
        return {
          status: v.state,
          version: v.version + 1,
          orderId: o.id,
          orderVersion: o.version + 1,
          scope: scope.hold,
          previousVersion: o.version,
          visitId: v.id,
          pairCount: pairs.length
        }
      }
    })
  }
}
