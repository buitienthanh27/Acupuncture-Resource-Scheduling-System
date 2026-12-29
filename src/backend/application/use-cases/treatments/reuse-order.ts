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
  check(canCopyOrder(order, version), 'RECHECK_REQUIRED')
  await store.copyOrder(tx, v, orderId, version, actor, state.now)
  const visits = o.visits.forTransaction(tx)
  const active = await visits.active(v.patientId),
    course = await visits.openCourse(v.patientId)
  check(active && active.id === v.visitId && course, 'STALE_REVISION')
  const review = await inspect(o, tx, active, course, state)
  check(
    review.policy.maxOrderProcedures == null || review.order.items.length <= review.policy.maxOrderProcedures,
    'RECHECK_REQUIRED'
  )
  check(
    !review.changed &&
      !review.overrun &&
      !review.affected.hold.length &&
      !review.chart.history.reviewRequired &&
      review.order.items.every((item) => review.catalog.methods.some((m) => m.id === item.procedureVersionId)),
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
