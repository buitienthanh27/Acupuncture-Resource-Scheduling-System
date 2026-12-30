import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'
import type { FlowStore, FlowVisit } from '../../ports/clinical/flow.js'
import type { CurrentOrder, OrderDependencies } from '../../ports/clinical/orders.js'
import { inspect } from './review-order.js'

// Both the reception book match and the physician's verification bind the
// same current signed source. Neither path copies an exception or approval.
export async function reuseOrder(
  o: OrderDependencies,
  store: FlowStore,
  tx: Tx,
  v: FlowVisit,
  actor: string,
  orderId: string,
  version: number,
  matchedSource?: Awaited<ReturnType<FlowStore['lastOrder']>>
) {
  const state = await o.windows.current(tx, true)
  const patient = await o.patients.forTransaction(tx).get(v.patientId, true)
  check(patient?.active && !patient.historyReviewRequired, 'HISTORY_REVIEW')
  const source = matchedSource ?? (await store.lastOrder(tx, v))
  check(
    source &&
      source.orderId === orderId &&
      source.version === version &&
      v.windowKey === state.windowKey &&
      (await o.resources.activeDiagnosis(tx, source.diagnosisId)),
    'RECHECK_REQUIRED'
  )
  const order = await o.orders.readOrder(tx, source.visitId, true)
  check(canCopyOrder(order, version) && order.id === orderId, 'RECHECK_REQUIRED')
  await store.copyOrder(tx, v, orderId, version, actor, state.now)
  const visits = o.visits.forTransaction(tx)
  const active = await visits.active(v.patientId),
    course = await visits.openCourse(v.patientId)
  check(active && active.id === v.visitId && course, 'STALE_REVISION')
  const review = await inspect(o, tx, active, course, state)
  check(withinLimit(review.order, review.policy.maxOrderProcedures), 'RECHECK_REQUIRED')
  check(
    !review.changed &&
      !review.overrun &&
      !review.affected.hold.length &&
      !review.chart.history.reviewRequired &&
      methodNames(review.order, review.catalog.methods) !== null,
    'RECHECK_REQUIRED'
  )
  return {
    visitId: v.visitId,
    status: active.state,
    version: active.version,
    sourceOrderId: source.orderId,
    requiresMeasurement: !v.measured
  }
}

function withinLimit(order: CurrentOrder, max: number | null | undefined) {
  return max == null || order.items.length <= max
}

function methodNames(order: CurrentOrder, methods: readonly { id: string; procedureId: string; name: string }[]) {
  const names: string[] = []
  for (const item of order.items) {
    const method = methods.find((m) => m.id === item.procedureVersionId && m.procedureId === item.procedureId)
    if (!method) return null
    names.push(method.name)
  }
  return names
}

// Shared preflight for book comparison, an open visit and the physician's verification.
// Only the write can check locked clinical history, the daily limit and the live visit.
export async function previewReuse(
  d: OrderDependencies,
  tx: Tx,
  source: Awaited<ReturnType<FlowStore['lastOrder']>>,
  configVersion: number
) {
  if (!source) return null
  const order = await d.orders.readOrder(tx, source.visitId, false)
  if (!canCopyOrder(order, source.version) || order.id !== source.orderId) return null
  const { policy, version } = await d.resources.configuration(tx)
  if (version !== configVersion || !policy || !withinLimit(order, policy.maxOrderProcedures)) return null
  const { diagnoses, methods } = await d.resources.treatmentOptions(tx)
  if (!diagnoses.some((item) => item.id === source.diagnosisId)) return null
  const services = methodNames(order, methods)
  return services && { sourceOrderId: order.id, sourceVersion: order.version, services }
}

export function canCopyOrder(order: CurrentOrder | null, version: number): order is CurrentOrder {
  return (
    !!order &&
    order.version === version &&
    !order.evidence.historyChanged &&
    !order.review &&
    !order.pairs.length &&
    order.items.length > 0 &&
    order.items.every((item) => item.dependsOn?.length === 0)
  )
}
