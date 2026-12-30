import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { FlowActor, WorkflowChange } from '../../contracts/clinical-flow.js'
import type { FlowStore, FlowVisit } from '../../ports/clinical/flow.js'
import type { Identity } from '../../ports/clinical/intake.js'
import type { OrderVerificationStore } from '../../ports/clinical/order-verification.js'
import type { OrderDependencies } from '../../ports/clinical/orders.js'
import { ConfirmOrder, ReadOrderOptions } from './orders.js'
import { previewReuse, reuseOrder } from './reuse-order.js'

type Request = Extract<WorkflowChange, { action: 'REQUEST_ORDER_VERIFICATION' }>
type Resolve = Extract<WorkflowChange, { action: 'RESOLVE_ORDER_VERIFICATION' }>
const authorized = (actor: FlowActor) =>
  actor.position === 'DOCTOR' &&
  !!actor.employeeId &&
  actor.actions?.includes('VERIFY_EXTERNAL_ORDER') === true &&
  actor.actions.includes('READ_DETAIL')

export class OrderVerification {
  constructor(
    private readonly d: OrderDependencies,
    private readonly flow: FlowStore,
    private readonly store: OrderVerificationStore
  ) {}
  async request(tx: Tx, a: FlowActor, v: FlowVisit, i: Request) {
    check(
      v.version === i.visitVersion &&
        !v.sessionId &&
        ['WAITING_INITIAL_EXAM', 'PENDING_ORDER_DETAILS'].includes(v.state) &&
        ['ACTIVE', 'PENDING_INITIAL_EXAM'].includes(v.courseStatus) &&
        (!v.examId || v.state === 'WAITING_INITIAL_EXAM'),
      'INVALID_EXAM_TRANSITION'
    )
    const state = await this.d.windows.current(tx, true)
    check(v.windowKey === state.windowKey, 'OUTSIDE_WINDOW')
    const patient = await this.d.patients.forTransaction(tx).get(v.patientId, true)
    check(patient?.active, 'PATIENT_UNAVAILABLE')
    if (i.kind === 'FORGOT_BOOK')
      check(!v.examId && v.courseStatus === 'ACTIVE' && (await this.flow.lastOrder(tx, v)), 'RECHECK_REQUIRED')
    check(!(await this.store.current(tx, v.visitId)), 'STALE_REVISION')
    const id = this.d.uid()
    await this.store.open(tx, v, {
      id,
      visitId: v.visitId,
      kind: i.kind,
      source: i.source,
      version: 1,
      requestedBy: a.accountId,
      requestedAt: state.now
    })
    return { visitId: v.visitId, version: v.version + 1, status: 'PENDING_EXTERNAL', verificationId: id }
  }
  async resolve(tx: Tx, a: FlowActor, v: FlowVisit, user: Identity, i: Resolve) {
    check(authorized(a) && a.employeeId, 'FORBIDDEN')
    const r = await this.store.current(tx, v.visitId)
    check(
      r?.id === i.verificationId &&
        r.version === i.verificationVersion &&
        v.state === 'PENDING_EXTERNAL' &&
        v.version === i.visitVersion &&
        !v.sessionId &&
        ['ACTIVE', 'PENDING_INITIAL_EXAM'].includes(v.courseStatus),
      'STALE_REVISION'
    )
    const state = await this.d.windows.current(tx, true)
    check(v.windowKey === state.windowKey, 'OUTSIDE_WINDOW')
    const patient = await this.d.patients.forTransaction(tx).get(v.patientId, true)
    check(patient?.active, 'PATIENT_UNAVAILABLE')
    let result: unknown
    if (i.decision === 'EXAM') {
      await this.store.requireExam(tx, v, this.d.uid())
      result = { visitId: v.visitId, version: v.version + 1, status: 'WAITING_INITIAL_EXAM' }
    } else if (i.decision === 'REUSE') {
      check(
        r.kind === 'FORGOT_BOOK' && i.sourceOrderId && i.sourceVersion && !v.examId && v.courseStatus === 'ACTIVE',
        'RECHECK_REQUIRED'
      )
      result = await reuseOrder(this.d, this.flow, tx, v, a.accountId, i.sourceOrderId, i.sourceVersion)
    } else {
      check(
        r.kind === 'OUTSIDE_ORDER' && i.originalSeen && i.order && a.actions?.includes('SIGN_ORDER'),
        'SOURCE_REQUIRED'
      )
      const order = i.order
      result = (
        await new ConfirmOrder(this.d).execute(user, {
          patientId: v.patientId,
          courseId: v.courseId,
          courseVersion: v.courseVersion,
          visitId: v.visitId,
          version: v.version,
          historyRevision: order.historyRevision,
          packageId: order.packageId,
          total: order.total,
          employeeId: a.employeeId,
          basis: v.courseStatus === 'ACTIVE' ? await this.flow.lastOrder(tx, v) : null,
          orderScope: order.orderScope,
          diagnosisId: order.diagnosisId,
          secondaryDiagnosisIds: order.secondaryDiagnosisIds,
          source: r.source,
          clinicalReason: i.reason,
          externalVerified: true,
          allowReorder: false,
          review: null,
          ...(order.primaryGroupId ? { primaryGroupId: order.primaryGroupId } : {}),
          ...(order.procedures ? { procedures: order.procedures } : {})
        })
      ).value
      await this.store.releaseUnusedExam(tx, v)
    }
    await this.store.finish(tx, r, a.accountId, i.decision, i.reason, state.now)
    return result
  }
  async detail(tx: Tx, a: FlowActor, id: string) {
    check(authorized(a), 'FORBIDDEN')
    const r = await this.store.get(tx, id)
    const v = r && (await this.flow.visit(tx, r.visitId, false))
    check(r && v?.state === 'PENDING_EXTERNAL', 'WORK_NOT_FOUND')
    const patient = await this.d.patients.forTransaction(tx).get(v.patientId, false)
    check(patient?.active, 'WORK_NOT_FOUND')
    const state = await this.d.windows.current(tx, false)
    check(!state.recovery, 'RECOVERY_REQUIRED')
    const prior = r.kind === 'FORGOT_BOOK' ? await this.flow.lastOrder(tx, v) : null
    const previous =
      !patient.historyReviewRequired && v.total && (v.completed < v.total || v.overrunApproved)
        ? await previewReuse(this.d, tx, prior, state.configVersion)
        : null
    let options: Awaited<ReturnType<ReadOrderOptions['execute']>> | null = null
    let orderUnavailable = false
    if (r.kind === 'OUTSIDE_ORDER' && a.actions?.includes('SIGN_ORDER')) {
      orderUnavailable = patient.historyReviewRequired
      if (!orderUnavailable) {
        try {
          options = await new ReadOrderOptions(this.d).execute(a.accountId, v.patientId, v.visitId, false)
        } catch (error) {
          if (!(error instanceof DomainError && ['HISTORY_REVIEW', 'POLICY_UNAVAILABLE'].includes(error.code)))
            throw error
          orderUnavailable = true
        }
      }
    }
    const base = options && v.courseStatus === 'ACTIVE' ? await this.flow.lastOrder(tx, v) : null
    return {
      orderBase: base ? { orderId: base.orderId, version: base.version } : null,
      id: r.id,
      version: r.version,
      visitId: v.visitId,
      visitVersion: v.version,
      kind: r.kind,
      source: r.source,
      measured: v.measured,
      total: v.total,
      epoch: state.epoch,
      configVersion: state.configVersion,
      position: a.position,
      prior: previous && {
        orderId: previous.sourceOrderId,
        version: previous.sourceVersion,
        methods: previous.services
      },
      options,
      orderUnavailable
    }
  }
  async list(tx: Tx, a: FlowActor) {
    if (!authorized(a)) return { verificationEnabled: false, verifications: [] }
    const rows = await this.store.pending(tx)
    return {
      verificationEnabled: true,
      verifications: rows.map(({ id, kind, patientName, patientCode }) => ({ id, kind, patientName, patientCode }))
    }
  }
  async status(tx: Tx, v: string) {
    const r = await this.store.current(tx, v)
    return r ? { kind: r.kind, source: r.source } : null
  }
  async cancel(tx: Tx, a: FlowActor, v: FlowVisit) {
    const r = await this.store.current(tx, v.visitId)
    if (!r) return
    const state = await this.d.windows.current(tx, true)
    await this.store.releaseUnusedExam(tx, v)
    await this.store.finish(tx, r, a.accountId, 'CANCELLED', 'Hẹn sang ca khác', state.now)
  }
}
