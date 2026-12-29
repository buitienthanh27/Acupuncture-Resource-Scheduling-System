import { checkOrderScope } from '../../../domain/clinical/order-draft.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'
import { assertExam } from '../../../domain/clinical/web-flow.js'
import { categoryNoticeFor, recordCategoryDecision } from '../../../domain/clinical/category-review.js'
import type { FlowActor, OrderDraft, ReviewPart, WorkflowChange } from '../../contracts/clinical-flow.js'
import type { FlowStore, FlowVisit } from '../../ports/clinical/flow.js'
import type { OrderDependencies } from '../../ports/clinical/orders.js'
import type { SharedReview, SharedReviewStore } from '../../ports/clinical/shared-reviews.js'
import { diagnosisTarget, evaluate, secondaryDiagnosisSnapshots, selectedTemplate, treatmentProgram } from './orders.js'

type Open = Extract<WorkflowChange, { action: 'OPEN_CLINICAL_REVIEW' }>
type Decide = Extract<WorkflowChange, { action: 'DECIDE_CLINICAL_REVIEW' }>
type Sign = Extract<WorkflowChange, { action: 'SIGN_ORDER' }>

function permitted(actor: FlowActor, part: ReviewPart) {
  return (
    actor.position === 'DOCTOR' &&
    !!actor.employeeId &&
    (!actor.actions || actor.actions.includes('READ_DETAIL')) &&
    (part === 'CATEGORY' ? actor.mayReviewCategory : actor.actions?.includes('REVIEW_DIAGNOSIS') === true)
  )
}
function draftFields(i: OrderDraft): OrderDraft {
  return {
    visitId: i.visitId,
    visitVersion: i.visitVersion,
    examVersion: i.examVersion,
    historyRevision: i.historyRevision,
    draftVersion: i.draftVersion,
    orderScope: i.orderScope,
    result: i.result,
    packageId: i.packageId,
    templateId: i.templateId,
    diagnosisId: i.diagnosisId,
    secondaryDiagnosisIds: i.secondaryDiagnosisIds,
    total: i.total,
    source: i.source,
    primaryGroupId: i.primaryGroupId,
    overlapRuleId: i.overlapRuleId,
    runWithDirect: i.runWithDirect,
    procedures: i.procedures
  }
}
const waiting = (r: SharedReview, p: ReviewPart) =>
  p === 'CATEGORY' ? r.needsCategory && !r.category : r.needsDiagnosis && !r.diagnosis
const ready = (r: SharedReview) => !waiting(r, 'CATEGORY') && !waiting(r, 'DIAGNOSIS')

export function authorizeReview(actor: FlowActor, i: Decide) {
  check(actor.position === 'DOCTOR' && actor.employeeId, 'FORBIDDEN')
  if (i.outcome === 'APPROVE') {
    check(
      (i.category || i.diagnosis) &&
        (!i.category || permitted(actor, 'CATEGORY')) &&
        (!i.diagnosis || permitted(actor, 'DIAGNOSIS')),
      'FORBIDDEN'
    )
  } else check(i.part && i.reason?.trim() && permitted(actor, i.part), 'FORBIDDEN')
}

export class SharedReviews {
  constructor(
    private readonly d: OrderDependencies,
    private readonly flow: FlowStore,
    private readonly store: SharedReviewStore
  ) {}
  private digest(draft: OrderDraft) {
    return this.d.digest(JSON.stringify(draftFields(draft)))
  }
  private async prepare(tx: Tx, v: FlowVisit, draft: OrderDraft, examiner: string, owner: string) {
    check(
      v.examinerId === examiner &&
        v.version === draft.visitVersion &&
        v.examVersion === draft.examVersion &&
        ['IN_INITIAL_EXAM', 'PENDING_ORDER_DETAILS'].includes(v.state),
      'STALE_REVISION'
    )
    check((v.state === 'IN_INITIAL_EXAM') === !!draft.result, 'INVALID_EXAM_TRANSITION')
    const patient = await this.d.patients.forTransaction(tx).get(v.patientId, true)
    check(patient?.active && !patient.historyReviewRequired, 'HISTORY_REVIEW')
    const visits = this.d.visits.forTransaction(tx)
    const course = await visits.openCourse(v.patientId),
      visit = await visits.active(v.patientId)
    check(visit?.id === v.visitId && course?.id === v.courseId, 'STALE_REVISION')
    const state = await this.d.windows.current(tx, true)
    check(!state.recovery, 'RECOVERY_REQUIRED')
    const current = await evaluate(this.d, tx, owner, visit, course, state, !!draft.templateId)
    check(draft.historyRevision === current.historyRevision, 'STALE_REVISION')
    const { catalog, currentCategoryId, categoryOrigins, chart, policy } = current
    treatmentProgram(catalog, draft, policy.maxOrderProcedures)
    selectedTemplate(catalog, draft)
    const code = catalog.diagnoses.find((x) => x.id === draft.diagnosisId)
    const group = catalog.primaryGroups?.find((x) => x.id === draft.primaryGroupId)
    check(code && (!draft.primaryGroupId || group), 'STALE_REVISION')
    secondaryDiagnosisSnapshots(catalog, code, draft.secondaryDiagnosisIds)
    const subject = currentCategoryId
      ? { patientId: v.patientId, courseId: v.courseId, categoryId: currentCategoryId }
      : null
    const origin = categoryOrigins.find((x) => x.categoryId === currentCategoryId)
    const notice = subject && group ? categoryNoticeFor(subject, origin?.confirmedAt ?? null, policy, state.now) : null
    const needsCategory = !!(subject && group && (subject.categoryId !== group.id || notice))
    return {
      current,
      state,
      subject,
      group,
      code,
      needsCategory,
      needsDiagnosis: current.review.required,
      context: {
        examinerId: examiner,
        categoryFrom: catalog.primaryGroups?.find((x) => x.id === currentCategoryId)?.name ?? null,
        categoryTo: group?.name ?? null,
        lastCode: chart.diagnoses[0]?.primaryCode ?? null,
        code: code.code,
        consecutive: current.review.consecutive
      }
    }
  }
  async open(tx: Tx, actor: FlowActor, v: FlowVisit, i: Open) {
    check(actor.employeeId && (!actor.actions || actor.actions.includes('SIGN_ORDER')), 'FORBIDDEN')
    assertExam(v, actor.employeeId, i.examVersion, 'SIGN_ORDER')
    checkOrderScope(v.courseStatus === 'ACTIVE' ? await this.flow.lastOrder(tx, v) : null, i.orderScope)
    const draft = draftFields(i),
      digest = this.digest(draft)
    const { state, needsCategory, needsDiagnosis, context } = await this.prepare(
      tx,
      v,
      draft,
      actor.employeeId,
      actor.accountId
    )
    check(needsCategory || needsDiagnosis, 'REVIEW_NOT_REQUIRED')
    const prior = await this.store.current(tx, v.visitId)
    const same = prior?.digest === digest && prior.submittedBy === actor.accountId
    if (prior?.status === 'RETURNED' || prior?.status === 'DECLINED')
      check(i.note && i.note !== prior.note, 'REVIEW_NEEDS_NEW_EVIDENCE')
    if (prior && same) check(prior.status !== 'OPEN', 'REVIEW_ALREADY_OPEN')
    if (prior) await this.store.update(tx, { ...prior, status: 'SUPERSEDED' })
    const result: SharedReview = {
      id: this.d.uid(),
      visitId: v.visitId,
      submittedBy: actor.accountId,
      at: state.now,
      version: 1,
      digest,
      draft,
      note: i.note ?? null,
      response: null,
      needsCategory,
      needsDiagnosis,
      context,
      status: 'OPEN',
      category: same && needsCategory ? prior.category : null,
      diagnosis: same && needsDiagnosis ? prior.diagnosis : null
    }
    await this.store.insert(tx, result)
    return { reviewId: result.id, reviewVersion: result.version, status: ready(result) ? 'READY' : 'OPEN' }
  }
  async subjectVisit(tx: Tx, i: Decide) {
    const r = await this.store.get(tx, i.reviewId)
    check(r, 'WORK_NOT_FOUND')
    const v = await this.flow.visit(tx, r.visitId, true)
    check(v, 'WORK_NOT_FOUND')
    return v
  }
  async decide(tx: Tx, actor: FlowActor, v: FlowVisit, i: Decide) {
    authorizeReview(actor, i)
    const r = await this.store.current(tx, v.visitId)
    check(r?.id === i.reviewId && r.version === i.reviewVersion && r.status === 'OPEN', 'STALE_REVISION')
    const { current, state, subject, group, code, context } = await this.prepare(
      tx,
      v,
      r.draft,
      r.context.examinerId,
      r.submittedBy
    )
    if (i.outcome !== 'APPROVE') {
      check(i.part && waiting(r, i.part), 'STALE_REVISION')
      await this.store.update(tx, {
        ...r,
        response: i.reason ?? null,
        status: i.outcome === 'RETURN' ? 'RETURNED' : 'DECLINED'
      })
      return { reviewId: r.id, reviewVersion: r.version + 1, status: i.outcome }
    }
    const next = { ...r }
    if (i.category) {
      check(waiting(r, 'CATEGORY') && subject && group, 'STALE_REVISION')
      next.category = recordCategoryDecision(
        subject,
        group.id,
        { accountId: actor.accountId, employeeId: actor.employeeId, mayReviewCategory: true },
        i.category,
        state.now
      )
    }
    if (i.diagnosis) {
      check(waiting(r, 'DIAGNOSIS') && current.review.required, 'STALE_REVISION')
      next.diagnosis = {
        ...diagnosisTarget({ id: v.visitId, patientId: v.patientId }, current.historyRevision, code),
        actor: actor.accountId,
        reviewedAt: state.now,
        decision: context.lastCode === code.code ? 'CONTINUE' : 'ADJUST',
        ...i.diagnosis
      }
    }
    await this.store.update(tx, next)
    if (i.category)
      await this.d.security.record(tx, {
        actor: actor.accountId,
        entity: v.visitId,
        entityType: 'visit',
        event: 'PRIMARY_CATEGORY_REVIEWED',
        at: state.now,
        reason: i.category.reason,
        before: { groupId: subject?.categoryId },
        after: {
          primaryGroupId: group?.id,
          outcome: next.category?.decision,
          source: i.category.source,
          employeeId: actor.employeeId,
          policyVersion: current.policy.version
        }
      })
    if (i.diagnosis)
      await this.d.security.record(tx, {
        actor: actor.accountId,
        entity: v.visitId,
        entityType: 'visit',
        event: 'DIAGNOSIS_STREAK_REVIEWED',
        at: state.now,
        reason: i.diagnosis.reason,
        before: null,
        after: {
          outcome: next.diagnosis?.decision,
          source: i.diagnosis.source,
          employeeId: actor.employeeId,
          policyVersion: current.policy.version
        }
      })
    return { reviewId: r.id, reviewVersion: r.version + 1, status: ready(next) ? 'READY' : 'OPEN' }
  }
  async list(tx: Tx, actor: FlowActor) {
    check(actor.position === 'DOCTOR', 'FORBIDDEN')
    const state = await this.d.windows.current(tx, false)
    check(!state.recovery, 'RECOVERY_REQUIRED')
    const category = permitted(actor, 'CATEGORY'),
      diagnosis = permitted(actor, 'DIAGNOSIS')
    const rows = category || diagnosis ? await this.store.pending(tx, category, diagnosis) : []
    return {
      position: actor.position,
      epoch: state.epoch,
      configVersion: state.configVersion,
      enabled: category || diagnosis,
      items: rows.map((r) => ({
        id: r.id,
        version: r.version,
        patientName: r.patientName,
        patientCode: r.patientCode,
        note: r.note,
        source: r.draft.source,
        ...(category && waiting(r, 'CATEGORY')
          ? { category: { from: r.context.categoryFrom, to: r.context.categoryTo } }
          : {}),
        ...(diagnosis && waiting(r, 'DIAGNOSIS')
          ? { diagnosis: { before: r.context.lastCode, code: r.context.code, consecutive: r.context.consecutive } }
          : {})
      }))
    }
  }
  async detail(tx: Tx, actor: FlowActor, v: FlowVisit) {
    const r = await this.store.current(tx, v.visitId)
    if (!r || r.submittedBy !== actor.accountId || r.context.examinerId !== actor.employeeId) return undefined
    return {
      id: r.id,
      version: r.version,
      status: r.status === 'OPEN' && ready(r) ? 'READY' : r.status,
      response: r.response,
      note: r.note,
      needsCategory: waiting(r, 'CATEGORY'),
      needsDiagnosis: waiting(r, 'DIAGNOSIS'),
      draft: r.draft
    }
  }
  async deskStatus(tx: Tx, visitId: string) {
    const r = await this.store.current(tx, visitId)
    return r ? { id: r.id, version: r.version, status: r.status === 'OPEN' && ready(r) ? 'READY' : r.status } : null
  }
  async departure(tx: Tx, v: FlowVisit, i: Extract<WorkflowChange, { action: 'REVIEW_DEPARTURE' }>) {
    const r = await this.store.current(tx, v.visitId)
    check(
      i.confirmed &&
        v.version === i.visitVersion &&
        v.state === 'PENDING_ORDER_DETAILS' &&
        !v.sessionId &&
        r?.id === i.reviewId &&
        r.version === i.reviewVersion &&
        r.status === 'DECLINED' &&
        r.response,
      'STALE_REVISION'
    )
    await this.store.update(tx, { ...r, status: 'DEPARTED' })
    return r.response
  }
  async forSigning(tx: Tx, actor: FlowActor, i: Sign) {
    const r = await this.store.current(tx, i.visitId)
    if (!r) {
      check(!i.reviewId, 'STALE_REVISION')
      return null
    }
    check(
      r.submittedBy === actor.accountId && r.context.examinerId === actor.employeeId && r.status === 'OPEN' && ready(r),
      'CLINICAL_REVIEW_PENDING'
    )
    check(i.reviewId === r.id && i.reviewVersion === r.version && r.digest === this.digest(i), 'STALE_REVISION')
    return r
  }
  consume(tx: Tx, r: SharedReview) {
    return this.store.update(tx, { ...r, status: 'USED' })
  }
}
