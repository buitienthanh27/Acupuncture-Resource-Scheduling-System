import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import {
  patientData,
  requireFact as check,
  requireIntake,
  searchKey,
  nextSession
} from '../../../domain/clinical/intake.js'
import { checkSeparatePerson, identityFields } from '../../../domain/clinical/patient-identity.js'
import { closureDecision } from '../../../domain/clinical/course-closure.js'
import { clinicDate } from '../../../domain/shared/clinic-date.js'
import {
  checkStepSequence,
  lastDirect,
  latestInsertion,
  mayRecheckOverrun,
  running,
  type RunWithDirect
} from '../../../domain/clinical/execution.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import {
  assertCheckResolution,
  assertExam,
  assertRecord,
  assertPaperReview,
  executionReviewMayEndWork,
  assertClarification,
  assertReuse,
  assertDayApproval,
  mayApproveResume,
  closurePaperPending
} from '../../../domain/clinical/web-flow.js'
import type {
  BookQuery,
  DirectoryPage,
  DuplicateReview,
  FlowActor,
  TodayQuery,
  WorkflowChange
} from '../../contracts/clinical-flow.js'
import { reviewChain } from './duplicate-review.js'
import type { SharedDecisions } from '../../ports/clinical/shared-reviews.js'
import type { WebClinic, FlowVisit } from '../../ports/clinical/flow.js'
import type { WriteDependencies } from '../scheduling/commit.js'
import type { Identity } from '../../ports/clinical/intake.js'
import type { ExecutionStore } from '../../ports/clinical/execution.js'
import type { ResourceActions } from '../../contracts/resources.js'
import { ReadOrderOptions, ConfirmOrder } from '../treatments/orders.js'
import { inspect, orderCategoryNotice } from '../treatments/review-order.js'
import { CloseCourse, AcknowledgeCourseOverrun } from '../treatments/courses.js'
import { MatchExam } from '../examinations/web-exams.js'
import { StartInitialExam, FinishExamPendingDetails } from '../examinations/initial-exams.js'
import { CreatePatient } from './patients.js'
import { CheckInPatientVisit, CancelWaitingVisit } from './visits.js'
import { ToggleIntakeGate } from './windows.js'
import { releaseForecast } from '../scheduling/release-forecast.js'
import { WebPlan } from '../scheduling/web-plan.js'
import { PerformWebStep, proxyAfter } from '../treatments/web-steps.js'
import { PlanRemainder } from '../treatments/remainder.js'
import { canCopyOrder, reuseOrder } from '../treatments/reuse-order.js'

const roleFor = {
  RECEPTION: [
    'CREATE_PATIENT',
    'SUPPLEMENT_IDENTITY',
    'CORRECT_PATIENT_NUMBER',
    'CORRECT_OWN_RECEPTION',
    'CHECK_IN',
    'REUSE_ORDER',
    'DEFER',
    'REVIEW_DEPARTURE',
    'REQUEST_ORDER_VERIFICATION'
  ],
  DISPATCH: [
    'ASSIGN_RECORD_CHECK',
    'ACK_ISSUE',
    'HANDOFF',
    'INTERRUPT',
    'ACK_OVERRUN',
    'PROXY_COMPLETE',
    'ASSIGN_EXAM',
    'ALLOCATE',
    'MANUAL',
    'ASSIGN_REMAINDER',
    'DISPATCH_MODE',
    'RESUME_AUTO',
    'INTAKE_GATE',
    'DEFER',
    'REVIEW_DEPARTURE',
    'CLOSE_WITH_PAPER',
    'CORRECT_CLOSURE_PAPER'
  ],
  DOCTOR: [
    'REQUEST_DETAIL',
    'RESOLVE_RECORD_CHECK',
    'REQUEST_DRAFT',
    'RECALL_DRAFT',
    'APPROVE_DAY',
    'START_EXAM',
    'SIGN_ORDER',
    'OPEN_CLINICAL_REVIEW',
    'DECIDE_CLINICAL_REVIEW',
    'RESOLVE_SCREENING',
    'SUPPLEMENT',
    'FINISH_PENDING',
    'CLOSE_COURSE',
    'SUBMIT_DETAIL',
    'COMPLETE_RECORD',
    'DISCHARGE',
    'REVIEW_EXECUTION',
    'REVIEW_CLOSURE_PAPER',
    'RETURN_CLOSURE_PAPER',
    'APPROVE_RESUME',
    'RESOLVE_ORDER_VERIFICATION'
  ],
  TECHNICIAN: [
    'REPORT_ISSUE',
    'BED_CONTACT',
    'START_STEP',
    'COMPLETE_STEP',
    'PAUSE_STEP',
    'RESUME_STEP',
    'VACATE',
    'CLEAN',
    'CLEAN_OLD'
  ],
  RECORDS: [
    'RESOLVE_RECORD_CHECK',
    'SUBMIT_DRAFT',
    'CLARIFY_DRAFT',
    'REQUEST_DETAIL',
    'COMPLETE_RECORD',
    'DISCHARGE',
    'REVIEW_EXECUTION',
    'RETURN_CLOSURE_PAPER',
    'REVIEW_CLOSURE_PAPER'
  ],
  GUIDE: ['PROXY_COMPLETE']
} satisfies Record<FlowActor['position'], WorkflowChange['action'][]>

export function requireFlowAction(actor: FlowActor, input: WorkflowChange) {
  const actions: readonly string[] = roleFor[actor.position]
  check(actions.includes(input.action), 'FORBIDDEN')
  if (actor.position === 'DOCTOR' && recordAction(input.action))
    check(
      actor.employeeId &&
        actor.mayCompleteRecord &&
        (!actor.actions || (actor.actions.includes('READ_DETAIL') && actor.actions.includes('COMPLETE_RECORD'))),
      'FORBIDDEN'
    )
  if (input.action === 'SUPPLEMENT_IDENTITY')
    check(actor.actions?.includes('SUPPLEMENT_IDENTITY') && actor.actions.includes('LOOKUP'), 'FORBIDDEN')
  if (input.action === 'CORRECT_PATIENT_NUMBER')
    check(
      actor.actions?.includes('CORRECT_PATIENT_NUMBER') &&
        actor.actions.includes('LOOKUP') &&
        actor.actions.includes('READ_DETAIL'),
      'FORBIDDEN'
    )
  if (input.action === 'CORRECT_OWN_RECEPTION') check(actor.actions?.includes('CORRECT_OWN_RECEPTION'), 'FORBIDDEN')
  if (input.action === 'REQUEST_ORDER_VERIFICATION')
    check(actor.actions?.includes('REQUEST_ORDER_VERIFICATION') && actor.actions.includes('READ_DETAIL'), 'FORBIDDEN')
  if (input.action === 'RESOLVE_ORDER_VERIFICATION')
    check(
      actor.employeeId &&
        actor.actions?.includes('VERIFY_EXTERNAL_ORDER') &&
        actor.actions.includes('READ_DETAIL') &&
        (input.decision !== 'SIGN' || actor.actions.includes('SIGN_ORDER')),
      'FORBIDDEN'
    )
  if (input.action === 'SIGN_ORDER') {
    if (input.categoryReview) check(actor.mayReviewCategory, 'FORBIDDEN')
    if (input.review) check(actor.actions?.includes('REVIEW_DIAGNOSIS'), 'FORBIDDEN')
  }
  if (input.action === 'CREATE_PATIENT' && (input.nationalId || input.reviewProof || input.distinctFrom))
    check(!actor.actions || actor.actions.includes('LOOKUP'), 'FORBIDDEN')
  if (input.action === 'DISPATCH_MODE') check(actor.mayChangeMode, 'FORBIDDEN')
  if (input.action === 'RESUME_AUTO') check(actor.mayResumeAuto, 'FORBIDDEN')
  if (input.action === 'ALLOCATE') check(!actor.actions || actor.actions.includes('ALLOCATE'), 'FORBIDDEN')
  if (input.action === 'MANUAL' || input.action === 'ASSIGN_REMAINDER')
    check(!actor.actions || (actor.actions.includes('ALLOCATE') && actor.actions.includes('READ_DETAIL')), 'FORBIDDEN')
  if (input.action === 'SUPPLEMENT') check(!actor.actions || actor.actions.includes('SIGN_ORDER'), 'FORBIDDEN')
  if (input.action === 'RESOLVE_SCREENING') check(!actor.actions || actor.actions.includes('SIGN_ORDER'), 'FORBIDDEN')
  if (input.action === 'CLEAN_OLD') check(!actor.actions || actor.actions.includes('CLEAN'), 'FORBIDDEN')
  if (input.action === 'INTERRUPT') check(actor.mayInterrupt, 'FORBIDDEN')
  if (input.action === 'ACK_OVERRUN') check(actor.mayAckOverrun, 'FORBIDDEN')
  if ('reason' in input && input.action !== 'DECIDE_CLINICAL_REVIEW') check(input.reason.trim(), 'INVALID_DATA')
  if (input.action === 'PROXY_COMPLETE') {
    check(actor.mayConfirmForOther, 'FORBIDDEN')
    check(
      input.stepId &&
        input.employeeId &&
        input.employeeId !== actor.employeeId &&
        Number.isSafeInteger(input.effectiveAt) &&
        input.effectiveAt > 0 &&
        (input.source === 'STAFF_REPORT' || input.source === 'DIRECT_OBSERVATION') &&
        input.reason.trim().length <= 255,
      'INVALID_PROXY'
    )
  }
  if (input.action === 'CLOSE_COURSE' || input.action === 'SUBMIT_DETAIL') check(actor.mayCloseCourse, 'FORBIDDEN')
  if (
    input.action === 'ASSIGN_RECORD_CHECK' ||
    input.action === 'CLOSE_WITH_PAPER' ||
    input.action === 'CORRECT_CLOSURE_PAPER'
  )
    check(actor.actions?.includes(input.action) && actor.actions.includes('READ_DETAIL'), 'FORBIDDEN')
  if (input.action === 'APPROVE_RESUME') check(actor.mayApproveResume, 'FORBIDDEN')
  if (
    ['COMPLETE_RECORD', 'REQUEST_DETAIL', 'REVIEW_EXECUTION', 'RETURN_CLOSURE_PAPER', 'REVIEW_CLOSURE_PAPER'].includes(
      input.action
    )
  )
    check(actor.mayCompleteRecord, 'FORBIDDEN')
  if (input.action === 'RESOLVE_RECORD_CHECK' || input.action === 'REQUEST_DETAIL')
    check(
      actor.mayCompleteRecord &&
        (!actor.actions ||
          (actor.actions.includes('READ_DETAIL') &&
            actor.actions.includes('COMPLETE_RECORD') &&
            (input.action !== 'REQUEST_DETAIL' || actor.actions.includes('REQUEST_DETAIL')))),
      'FORBIDDEN'
    )
  if (input.action === 'REVIEW_EXECUTION')
    check(
      !actor.actions || (actor.actions.includes('READ_DETAIL') && actor.actions.includes('COMPLETE_RECORD')),
      'FORBIDDEN'
    )
  if (input.action === 'DISCHARGE' || (input.action === 'COMPLETE_RECORD' && input.discharge))
    check(actor.mayRecordDischarge, 'FORBIDDEN')
}

export function recordAction(action: WorkflowChange['action']) {
  return [
    'RESOLVE_RECORD_CHECK',
    'COMPLETE_RECORD',
    'DISCHARGE',
    'REQUEST_DETAIL',
    'REVIEW_EXECUTION',
    'REVIEW_CLOSURE_PAPER',
    'RETURN_CLOSURE_PAPER'
  ].includes(action)
}

function assignedRecord(v: FlowVisit, actor: FlowActor) {
  if (v.recipient !== actor.accountId || !v.recordId) return false
  if (v.dedicatedRecords) return actor.position === 'RECORDS'
  return (
    actor.position === 'DOCTOR' &&
    !!actor.employeeId &&
    actor.mayCompleteRecord &&
    (!actor.actions || actor.actions.includes('READ_DETAIL'))
  )
}

export class VisitWorkflow {
  constructor(
    private readonly d: WriteDependencies,
    private readonly web: WebClinic,
    private readonly execution: ExecutionStore,
    private readonly actions: ResourceActions<Tx>
  ) {}

  // Re-check object scope even before replaying a receipt.
  async scoped(
    tx: Tx,
    actor: FlowActor,
    id: string,
    lock: boolean,
    stepId?: string,
    scope: 'clinical' | 'record' | 'detail' = 'clinical'
  ) {
    const v = await this.web.store.visit(tx, id, lock)
    check(v, 'WORK_NOT_FOUND')
    if (scope === 'record') {
      check(assignedRecord(v, actor), 'WORK_NOT_FOUND')
      return v
    }
    if (scope === 'detail' && assignedRecord(v, actor)) return v
    switch (actor.position) {
      case 'DOCTOR':
        check(
          actor.employeeId && (v.examinerId === actor.employeeId || v.signerId === actor.accountId),
          'WORK_NOT_FOUND'
        )
        break
      case 'TECHNICIAN':
        check(
          actor.employeeId && v.sessionId && (await this.web.store.assigned(tx, v.sessionId, actor.employeeId, stepId)),
          'WORK_NOT_FOUND'
        )
        break
      case 'RECORDS':
        check(assignedRecord(v, actor), 'WORK_NOT_FOUND')
        break
      case 'GUIDE':
        check(
          actor.mayConfirmForOther && v.sessionId && (await this.web.store.guideAssigned(tx, id, actor.accountId)),
          'WORK_NOT_FOUND'
        )
        break
      case 'RECEPTION':
      case 'DISPATCH':
        break
      default:
        check(false, 'FORBIDDEN')
    }
    return v
  }
  async search(tx: Tx, actor: FlowActor, term: string, page?: DirectoryPage) {
    check(actor.position === 'RECEPTION' && (!actor.actions || actor.actions.includes('LOOKUP')), 'FORBIDDEN')
    check(!(await this.d.orders.windows.current(tx, false)).recovery, 'RECOVERY_REQUIRED')
    const key = searchKey(term)
    check((key || page) && key.length <= 120, 'INVALID_SEARCH')
    const detail = !actor.actions || actor.actions.includes('READ_DETAIL')
    const rows = await this.web.identities.directory(
      tx,
      key,
      page?.offset ?? 0,
      page ? page.limit + 1 : 50,
      !!page && detail,
      page?.afterCode
    )
    const items = rows.slice(0, page?.limit ?? 50).map((p) => ({
      id: p.id,
      internalCode: p.internalCode,
      displayName: p.displayName,
      birthYear: p.birthYear ?? undefined,
      needsBirthYear: p.birthYear === null,
      phoneTail: p.phoneTail ?? undefined,
      active: p.active,
      version: p.version,
      historyReviewRequired: p.historyReviewRequired,
      ...(detail && p.birthDate && { birthDate: p.birthDate }),
      ...(detail && page && { days: p.days, hasNumber: p.hasNumber, currentVisit: p.currentVisit }),
      course: p.course && {
        id: p.course.id,
        status: p.course.status,
        version: p.course.version,
        progress: p.course.status === 'ACTIVE' ? nextSession(p.course) : null
      }
    }))
    if (!page) return items
    const hasMore = rows.length > page.limit
    return { items, hasMore, offset: page.offset, nextCode: hasMore ? items.at(-1)?.internalCode : null }
  }
  async today(tx: Tx, actor: FlowActor, input: TodayQuery) {
    check(actor.position === 'RECEPTION' && (!actor.actions || actor.actions.includes('READ_DETAIL')), 'FORBIDDEN')
    const state = await this.d.orders.windows.current(tx, false)
    check(!state.recovery, 'RECOVERY_REQUIRED')
    return this.web.store.today(tx, clinicDate(state.now), input)
  }
  async duplicates(tx: Tx, actor: FlowActor, input: DuplicateReview) {
    const state = await this.d.orders.windows.current(tx, false)
    check(!state.recovery, 'RECOVERY_REQUIRED')
    return reviewChain(this.web, actor, input, state).page(tx)
  }
  async book(tx: Tx, actor: FlowActor, q: BookQuery) {
    check(
      actor.position === 'RECEPTION' &&
        (!actor.actions ||
          ['LOOKUP', 'READ_DETAIL', 'CHECK_IN', 'REUSE_ORDER'].every((a) => actor.actions?.includes(a))),
      'FORBIDDEN'
    )
    const o = this.d.orders
    const state = await o.windows.current(tx, false)
    check(!state.recovery, 'RECOVERY_REQUIRED')
    const patient = await o.patients.forTransaction(tx).get(q.patientId, true)
    check(patient?.active && patient.version === q.patientVersion, 'STALE_REVISION')
    const visits = o.visits.forTransaction(tx)
    const course = await visits.openCourse(q.patientId)
    check(course && course.id === q.courseId && course.version === q.courseVersion, 'STALE_REVISION')
    const active = await visits.active(q.patientId)
    if (active) return { status: 'ACTIVE_VISIT', visitId: active.id }
    if (
      patient.historyReviewRequired ||
      course.status !== 'ACTIVE' ||
      !course.total ||
      course.completed >= course.total
    )
      return { status: 'RECHECK_REQUIRED' }
    const deferred = await this.web.store.deferred(tx, course.id, patient.id)
    const source = await this.web.store.lastOrder(tx, { ...q, visitId: null, deferred })
    if (!source || !(await o.resources.activeDiagnosis(tx, source.diagnosisId))) return { status: 'RECHECK_REQUIRED' }
    const order = await o.orders.readOrder(tx, source.visitId, false)
    if (!canCopyOrder(order, source.version)) return { status: 'RECHECK_REQUIRED' }
    const { methods } = await o.resources.treatmentOptions(tx)
    const services = order.items.map((item) => methods.find((m) => m.id === item.procedureVersionId)?.name)
    if (services.some((name) => !name)) return { status: 'RECHECK_REQUIRED' }
    return {
      ...q,
      status: 'COMPARE_BOOK',
      internalCode: patient.internalCode,
      displayName: patient.displayName,
      completed: course.completed,
      total: course.total,
      services,
      sourceOrderId: order.id,
      sourceVersion: order.version,
      accepting: state.accepting,
      windowKey: state.windowKey
    }
  }
  async closureWork(tx: Tx, actor: FlowActor, code: string) {
    const mayClose = actor.actions?.includes('CLOSE_WITH_PAPER') === true
    const mayCorrect = actor.actions?.includes('CORRECT_CLOSURE_PAPER') === true
    const mayAssign = actor.actions?.includes('ASSIGN_RECORD_CHECK') === true
    check(
      actor.position === 'DISPATCH' && actor.actions?.includes('READ_DETAIL') && (mayAssign || mayClose || mayCorrect),
      'FORBIDDEN'
    )
    check(!(await this.d.orders.windows.current(tx, false)).recovery, 'RECOVERY_REQUIRED')
    const papers = mayClose || mayCorrect ? await this.web.store.closureWork(tx, code, mayClose, mayCorrect) : []
    return mayAssign ? [...(await this.web.store.reviewWork(tx, code)), ...papers] : papers
  }
  async read(tx: Tx, actor: FlowActor, id?: string) {
    const o = this.d.orders
    const state = await o.windows.current(tx, false)
    check(!state.recovery, 'RECOVERY_REQUIRED')
    const shared = {
      now: state.now,
      position: actor.position,
      epoch: state.epoch,
      configVersion: state.configVersion,
      windowKey: state.windowKey,
      canMeasure: !!actor.canMeasure,
      actions: actor.actions ?? null,
      accepting: state.accepting,
      originalEnd: state.snapshot?.originalEnd ?? state.snapshot?.end ?? null,
      cutoff: state.snapshot?.cutoff ?? null,
      end: state.snapshot?.end ?? null
    }
    if (!id) {
      if (actor.position === 'DISPATCH') {
        const desk = await o.resources.desk(tx, actor.accountId)
        const roster = await o.resources.roster(tx)
        const doctors = await this.web.clinicians(tx, 'DOCTOR')
        const recipients = await this.web.clinicians(tx, 'TECHNICIAN')
        const windows = new Map(
          (state.windowKey ? await this.web.availability(tx, state.windowKey) : []).map((w) => [w.id, w])
        )
        const tasks =
          !actor.actions || actor.actions.includes('WORK_PREFERENCES')
            ? roster.employees.flatMap((e) => {
                const w = windows.get(e.id)
                if (!w || e.employment !== 'ACTIVE' || (!e.canTreat && !e.canExamine)) return []
                return [
                  {
                    id: e.id,
                    code: e.code,
                    name: e.name,
                    version: e.version,
                    duty: e.duty,
                    pending: e.pending,
                    exam: w.exam,
                    treat: w.treat,
                    canExamine: e.canExamine,
                    canTreat: e.canTreat,
                    doctor: doctors.includes(e.id),
                    technician: recipients.includes(e.id)
                  }
                ]
              })
            : undefined
        const technicians = roster.employees
          .filter(
            (e) =>
              recipients.includes(e.id) &&
              e.canTreat &&
              windows.get(e.id)?.treat &&
              e.employment === 'ACTIVE' &&
              e.duty === 'ON_DUTY' &&
              !e.pending
          )
          .map(({ id, name }) => ({ id, name }))
        const preview =
          state.windowKey && (await o.resources.configuration(tx)).policy
            ? await new WebPlan(this.d, this.web).preview(tx)
            : null
        const holds = preview?.snapshot.holds ?? (await this.d.clinical.holds(tx, state.now))
        const transfers = new Map(holds.filter((h) => h.kind === 'BED' && h.transfer).map((h) => [h.id, h.end]))
        const visits = await this.web.store.dispatchVisits(tx, desk.snapshot?.key ?? '')
        const options = await o.resources.treatmentOptions(tx)
        return {
          ...shared,
          windowKey: desk.snapshot?.key ?? null,
          gate: desk.gate,
          intakeInHours: desk.intakeInHours,
          intakeUntil: desk.snapshot?.extension?.until ?? desk.snapshot?.cutoff ?? null,
          plan: preview ? { ...preview.summary, releaseForecast: releaseForecast(preview.snapshot, visits) } : null,
          tasks,
          outstanding: await this.web.store.outstanding(tx),
          mayChangeMode: !!actor.mayChangeMode,
          mayResumeAuto: !!actor.mayResumeAuto,
          mayConfirmForOther: !!actor.mayConfirmForOther,
          visits,
          technicians,
          mayInterrupt: !!actor.mayInterrupt,
          mayAckOverrun: !!actor.mayAckOverrun,
          start: desk.snapshot?.start ?? null,
          beds: roster.beds
            .filter((b) => b.kind === 'TREATMENT_BED' && b.admin !== 'RETIRED')
            .map(({ id, code, zone, admin, state }) => ({
              id,
              code,
              zone,
              admin,
              state,
              ...(transfers.has(id) ? { transferUntil: transfers.get(id) } : {})
            })),
          machines: roster.machines.map(({ id, code, name, location, admin }) => ({ id, code, name, location, admin })),
          staff: roster.employees.map(({ id, name }) => ({ id, name })),
          programs: options.packages.map(({ id, name }) => ({ id, name })),
          doctors: roster.employees
            .filter((e) => doctors.includes(e.id))
            .map((e) => ({
              id: e.id,
              code: e.code,
              name: e.name,
              accepting:
                !!windows.get(e.id)?.exam &&
                e.canExamine &&
                e.employment === 'ACTIVE' &&
                e.duty === 'ON_DUTY' &&
                !e.pending
            })),
          desks: roster.beds.filter((b) => b.kind === 'EXAM_DESK').map((b) => ({ id: b.id, code: b.code }))
        }
      }
      if (actor.position === 'DOCTOR' || actor.position === 'TECHNICIAN') {
        const hours =
          actor.employeeId && state.windowKey
            ? (await this.web.availability(tx, state.windowKey)).find((w) => w.id === actor.employeeId)
            : null
        const personal = hours && hours.start !== null ? { start: hours.start, end: hours.end } : null
        return {
          ...shared,
          personal,
          start: state.snapshot?.start ?? null,
          followUp: await this.web.store.followUp(tx, actor),
          workPreferences: hours ? { exam: hours.exam, treat: hours.treat } : null,
          ...(actor.position === 'DOCTOR' ? { mayCloseCourse: actor.mayCloseCourse } : {}),
          ...(actor.position === 'TECHNICIAN' && actor.employeeId
            ? { timers: await this.web.store.timers(tx, actor.employeeId) }
            : {})
        }
      }
      return shared
    }
    const v = await this.scoped(tx, actor, id, false, undefined, 'detail')
    const record = assignedRecord(v, actor)
    const progress =
      !record && ['RECEPTION', 'DISPATCH', 'DOCTOR'].includes(actor.position)
        ? {
            courseVersion: v.courseVersion,
            total: v.total,
            completed: v.completed,
            next: v.completed + 1,
            over: v.total === null ? null : Math.max(0, v.completed + 1 - v.total),
            overrunApproved: v.overrunApproved,
            dayLimit: await this.web.store.daily(tx, v.patientId, state.now)
          }
        : {}
    const info = {
      ...shared,
      ...progress,
      visitId: id,
      courseId: v.courseId,
      visitVersion: v.version,
      state: v.state,
      measured: v.measured,
      screeningPending: !!v.screeningPending
    }
    if (actor.position === 'RECEPTION') {
      check(!['COMPLETED', 'LEFT_WAITING', 'INTERRUPTED'].includes(v.state), 'WORK_NOT_FOUND')
      const prior = v.state === 'PENDING_ORDER_DETAILS' ? await this.web.store.lastOrder(tx, v) : null
      const order = prior ? await o.orders.readOrder(tx, prior.visitId, false) : null
      return {
        ...info,
        mayRequestOrderVerification:
          actor.actions?.includes('REQUEST_ORDER_VERIFICATION') === true &&
          !v.sessionId &&
          (v.state === 'WAITING_INITIAL_EXAM' || (v.state === 'PENDING_ORDER_DETAILS' && !v.examId)),
        prior: order && {
          sourceOrderId: order.id,
          sourceVersion: order.version,
          services: order.items.map((i) => i.method?.name ?? null),
          total: v.total,
          completed: v.completed
        }
      }
    }
    if (record) {
      check(!v.discharged || closurePaperPending(v.closure) || v.pendingExecutionReview, 'WORK_NOT_FOUND')
      const midCourse = v.courseStatus === 'ACTIVE'
      return {
        ...info,
        ...(midCourse ? { midCourse, checkDay: v.checkDay, checkDetails: v.checkDetails } : {}),
        recordId: v.recordId,
        recordVersion: v.recordVersion,
        query: v.query,
        decision: v.decision,
        mayCloseCourse:
          actor.position === 'DOCTOR' &&
          actor.mayCloseCourse &&
          v.signerId === actor.accountId &&
          v.query?.signerId === actor.accountId,
        closure: v.closure,
        discharged: v.discharged,
        workOpen:
          !midCourse && !v.discharged && !!(await o.desk.forTransaction(tx).closureBlock(v.courseId, 'preview')),
        recordHistory: await this.web.store.recordHistory(tx, v, actor.accountId),
        earlier: v.query ? await this.web.store.earlierExchanges(tx, actor, v) : [],
        verified: v.verified,
        completed: v.completed,
        total: v.total,
        mayCompleteRecord: actor.mayCompleteRecord,
        mayRecordDischarge: actor.mayRecordDischarge
      }
    }
    if (actor.position === 'GUIDE' || actor.position === 'DISPATCH') {
      if (actor.position === 'DISPATCH' && ['COMPLETED', 'INTERRUPTED'].includes(v.state)) {
        const closing = v.courseStatus === 'ACTIVE' && actor.actions?.includes('CLOSE_WITH_PAPER') === true
        const correcting =
          v.closure?.source === 'SIGNED_PAPER' && actor.actions?.includes('CORRECT_CLOSURE_PAPER') === true
        const assign =
          v.courseStatus === 'ACTIVE' &&
          actor.actions?.includes('ASSIGN_RECORD_CHECK') === true &&
          (await this.web.store.reviewWork(tx, v.patientCode ?? '')).some((row) => row.visitId === v.visitId)
        if (closing || correcting || assign)
          return {
            ...info,
            closure: v.closure,
            discharged: v.discharged,
            ...(assign ? { canAssignRecordCheck: true, checkDay: v.checkDay } : {}),
            mayCloseWithPaper: closing,
            mayCorrectClosurePaper: correcting,
            closureBlock: closing ? await o.desk.forTransaction(tx).closureBlock(v.courseId, 'preview') : null,
            recipients: closing || assign ? await this.web.records(tx) : [],
            signers: closing || correcting ? await this.web.store.paperSigners(tx) : []
          }
      }
      if (actor.position === 'DISPATCH' && actor.mayInterrupt && v.sessionId && v.sessionStatus === 'RESERVED') {
        const t = await this.execution.load(tx, v.sessionId, false)
        return {
          ...info,
          sessionVersion: t.version,
          bedContact: t.beds.find((b) => b.bed === t.bed && !b.confirmed)?.contact ?? null
        }
      }
      if (
        (actor.mayConfirmForOther || actor.position === 'DISPATCH') &&
        v.sessionId &&
        v.sessionStatus === 'IN_PROGRESS'
      ) {
        const t = await this.execution.load(tx, v.sessionId, false)
        const recipients = actor.position === 'DISPATCH' ? await this.web.clinicians(tx, 'TECHNICIAN') : []
        const accepting = new Set(
          recipients.length
            ? (await this.web.availability(tx, v.windowKey)).filter((w) => w.treat).map((w) => w.id)
            : []
        )
        const technicians = recipients.length
          ? (await o.resources.roster(tx)).employees
              .filter(
                (e) =>
                  recipients.includes(e.id) &&
                  accepting.has(e.id) &&
                  e.canTreat &&
                  e.employment === 'ACTIVE' &&
                  e.duty === 'ON_DUTY' &&
                  !e.pending
              )
              .map((e) => ({ id: e.id, name: e.name }))
          : []
        const remainder =
          actor.position === 'DISPATCH' && t.notes.awaitingPlan
            ? await new PlanRemainder(this.d, this.web).preview(tx, v, t)
            : undefined
        return {
          ...info,
          remainder,
          technicians,
          sessionVersion: t.version,
          steps: t.steps
            .filter(
              (step) => step.status === 'IN_PROGRESS' || (actor.position === 'DISPATCH' && step.status === 'PAUSED')
            )
            .map((step) => ({
              id: step.id,
              status: step.status,
              kind: step.kind,
              method: step.name,
              employeeId: step.employee,
              started: step.start,
              ...(actor.mayConfirmForOther ? { proxyAfter: proxyAfter(actor, step, t.steps) } : {})
            }))
        }
      }
      check(actor.position === 'DISPATCH', 'WORK_NOT_FOUND')
      return { ...info, examVersion: v.examVersion, examinerId: v.examinerId, deskId: v.deskId }
    }
    if (actor.position === 'DOCTOR' && v.state === 'QUEUED_FOR_BED' && v.signerId === actor.accountId)
      return { ...info, pressure: { systolic: v.systolic, diastolic: v.diastolic, at: v.measuredAt } }
    if (actor.position === 'DOCTOR' && ['COMPLETED', 'INTERRUPTED'].includes(v.state)) {
      if (v.courseStatus === 'COMPLETED' || v.query?.reply === null) {
        check(actor.mayCloseCourse && v.query?.signerId === actor.accountId && v.query.reply === null, 'WORK_NOT_FOUND')
        return {
          ...info,
          query: v.query,
          decision: v.decision,
          mayCloseCourse: actor.mayCloseCourse,
          ...(v.courseStatus === 'ACTIVE'
            ? { midCourse: true, checkDay: v.checkDay, checkDetails: v.checkDetails }
            : {})
        }
      }
      check(v.signerId === actor.accountId && v.courseStatus === 'ACTIVE', 'WORK_NOT_FOUND')
      return {
        ...info,
        completed: v.completed,
        total: v.total,
        courseVersion: v.courseVersion,
        mayCloseCourse: actor.mayCloseCourse,
        closureBlock: actor.mayCloseCourse ? await o.desk.forTransaction(tx).closureBlock(v.courseId, 'preview') : null,
        recipients: actor.mayCloseCourse ? await this.web.records(tx) : []
      }
    }
    if (
      actor.position === 'DOCTOR' &&
      v.examinerId === actor.employeeId &&
      ['WAITING_INITIAL_EXAM', 'IN_INITIAL_EXAM', 'PENDING_ORDER_DETAILS'].includes(v.state)
    ) {
      const options =
        v.state === 'WAITING_INITIAL_EXAM'
          ? null
          : await new ReadOrderOptions(o).execute(actor.accountId, v.patientId, v.visitId, false)
      const desk = (await o.resources.roster(tx)).beds.find((b) => b.id === v.deskId)
      return {
        ...info,
        examVersion: v.examVersion,
        deskId: v.deskId,
        deskCode: desk?.code,
        options,
        pressure: { systolic: v.systolic, diastolic: v.diastolic, at: v.measuredAt },
        returning: v.returning,
        mayReviewCategory: actor.mayReviewCategory,
        mayReviewDiagnosis: !!actor.actions?.includes('REVIEW_DIAGNOSIS')
      }
    }
    if (
      actor.position === 'DOCTOR' &&
      v.signerId === actor.accountId &&
      v.sessionStatus === 'IN_PROGRESS' &&
      v.sessionId &&
      (!actor.actions || actor.actions.includes('SIGN_ORDER'))
    ) {
      const t = await this.execution.load(tx, v.sessionId, false)
      if (!actor.mayApproveResume || !t.steps.some((s) => s.status === 'PAUSED')) {
        const order = await o.orders.readOrder(tx, id, false)
        check(order && order.id === t.order && order.version === t.orderVersion, 'STALE_REVISION')
        const { methods } = await o.resources.treatmentOptions(tx)
        const { policy } = await o.resources.configuration(tx)
        const remaining =
          policy?.maxOrderProcedures == null ? 32 : Math.max(0, policy.maxOrderProcedures - order.items.length)
        return {
          ...info,
          sessionVersion: t.version,
          availableSlots: Math.min(32, remaining),
          awaitingMethods: t.notes.awaitingPlan
            ? order.items
                .filter((item) => !order.started.includes(item.orderItemId))
                .map(
                  (item) =>
                    item.method?.name ??
                    methods.find((m) => m.id === item.procedureVersionId)?.name ??
                    'Thủ thuật đang chờ'
                )
            : [],
          orderVersion: t.orderVersion,
          bedId: t.bed,
          awaitingPlan: !!t.notes.awaitingPlan,
          steps: t.steps
            .filter((s) => s.status !== 'SKIPPED')
            .map((s) => ({
              id: s.id,
              status: s.status,
              kind: s.kind,
              method: s.name,
              employeeId: s.employee
            })),
          methods: methods
            .filter((m) => !order.items.some((item) => item.procedureId === m.procedureId))
            .map((m) => ({ id: m.id, name: m.name }))
        }
      }
    }
    check(
      v.sessionId &&
        (actor.position === 'TECHNICIAN' ||
          (actor.position === 'DOCTOR' && actor.mayApproveResume && v.signerId === actor.accountId)),
      'WORK_NOT_FOUND'
    )
    const t = await this.execution.load(tx, v.sessionId, false)
    check(['RESERVED', 'IN_PROGRESS', 'AWAITING_CLEANUP'].includes(t.status), 'WORK_NOT_FOUND')
    const { policy } = await o.resources.configuration(tx)
    const categoryOrder =
      policy && policy.clinicalLimitMode !== 'PROCEDURE' && policy.categoryReviewDay
        ? await o.orders.readOrder(tx, id, false)
        : null
    const categoryNotice =
      policy && categoryOrder
        ? await orderCategoryNotice(
            o,
            tx,
            v.patientId,
            v.courseId,
            categoryOrder.evidence.primaryGroupId,
            policy,
            state.now
          )
        : null
    let approval: RunWithDirect | undefined
    if (
      t.steps.some((s) => s.kind === 'MACHINE_RUN' && running(s)) &&
      t.steps.some((s) => s.kind === 'DIRECT' && s.status === 'PLANNED')
    ) {
      const course = await o.visits.forTransaction(tx).openCourse(v.patientId, false)
      const active = await o.visits.forTransaction(tx).active(v.patientId, false)
      if (course && active?.id === v.visitId) {
        const result = await inspect(o, tx, active, course, state, false)
        if (
          result.order.id === t.order &&
          result.order.version === t.orderVersion &&
          !result.changed &&
          !result.affected.hold.length
        )
          approval = result.overlap
      }
    }
    const guiding = (await this.web.store.awaitingGuidance(tx, [v.visitId])).length > 0
    const steps = t.steps
      .filter((s) => (actor.position === 'TECHNICIAN' ? s.employee === actor.employeeId : s.status === 'PAUSED'))
      .map((s) => {
        const previous = t.steps.slice(0, t.steps.indexOf(s)).findLast((x) => x.status !== 'SKIPPED')
        const between =
          previous?.end && previous.execution !== s.execution ? previous.end + (policy?.between ?? 0) * 60000 : 0
        const buffer = Math.max(
          between,
          ...t.ranges
            .filter(
              (r) =>
                r.kind === 'STAFF_DIRECT' &&
                r.phase === 'ACTUAL' &&
                r.resource === s.employee &&
                r.end !== null &&
                s.kind !== 'MACHINE_RUN'
            )
            .map((r) => r.end!)
        )
        const at = Math.max(state.now, buffer)
        const pause = s.segments.find((e) => e.kind === 'PAUSE' && e.end === null)
        let canStart = false
        const recheck = mayRecheckOverrun(t, s)
        if (
          policy &&
          s.status === 'PLANNED' &&
          v.measured &&
          !guiding &&
          (!t.review || recheck) &&
          !t.beds.some((b) => b.bed !== t.bed && !b.confirmed && b.cleaner === s.employee)
        ) {
          try {
            checkStepSequence(t, s, { at, now: at }, policy.between, approval, policy.transition)
            canStart = true
          } catch (error) {
            if (!(error instanceof DomainError)) throw error
          }
        }
        return {
          id: s.id,
          status: s.status,
          kind: s.kind,
          method: s.name,
          started: s.start,
          finished: s.end,
          early: s.end !== null && s.start !== null && s.end < s.start + s.due - s.planned,
          deadline: s.start === null ? null : s.start + (s.due - s.planned),
          minutes: (s.due - s.planned) / 60000,
          planned: s.planned,
          canStart,
          ...(canStart && recheck ? { recheck: true } : {}),
          earliest: buffer > state.now ? buffer : null,
          canFinish:
            s.status === 'IN_PROGRESS' &&
            !(s.kind === 'MACHINE_RUN' && t.steps.some((x) => x.kind === 'DIRECT' && running(x))),
          pauseId: pause?.id ?? null,
          resumeApproved: !!pause && t.notes.resume?.id === pause.id,
          ...(actor.position === 'DOCTOR' && actor.employeeId
            ? {
                canApproveResume: mayApproveResume(
                  actor.accountId,
                  v.signerId,
                  actor.employeeId,
                  s.employee,
                  s.segments.map((e) => e.employeeId ?? null),
                  actor.mayApproveResume
                )
              }
            : {}),
          latest:
            canStart && policy && s.kind === 'DIRECT' && previous?.status === 'PLANNED' && t.steps[1]
              ? latestInsertion(t.steps[1], s, policy.between, policy.transition)
              : null
        }
      })
    const bed = t.beds.find((b) => b.bed === t.bed && !b.confirmed)
    const { beds } = await o.resources.roster(tx)
    const bedCode = beds.find((b) => b.id === t.bed)?.code
    const cleaner =
      t.status === 'AWAITING_CLEANUP' && bed && !bed.cleaning
        ? (bed.cleaner ?? lastDirect(t.steps)?.employee ?? (t.start === null ? t.primary : null))
        : null
    // A completed direct phase can still hold the cleaner through the configured transition.
    const cleanupReadyAt =
      cleaner && cleaner === actor.employeeId
        ? Math.max(
            0,
            ...t.ranges
              .filter(
                (range) =>
                  range.phase === 'ACTUAL' &&
                  range.kind === 'STAFF_DIRECT' &&
                  range.resource === cleaner &&
                  !range.released &&
                  range.end !== null &&
                  range.end > state.now
              )
              .map((range) => range.end!)
          )
        : 0
    return {
      ...info,
      sessionVersion: t.version,
      sessionStatus: t.status,
      guiding,
      bedId: t.bed,
      bedCode,
      steps,
      categoryNotice,
      cleanupReadyAt: cleanupReadyAt || null,
      awaitingPlan: !!t.notes.awaitingPlan,
      priorCleanups: t.beds
        .filter((b) => b.bed !== t.bed && !b.confirmed && b.cleaner === actor.employeeId)
        .map((b) => ({
          reservationId: b.id,
          bedId: b.bed,
          bedCode: beds.find((station) => station.id === b.bed)?.code,
          cleanAfter: b.cleaning! + b.minimum! * 60000 + b.pausedMs
        })),
      issues:
        actor.position === 'TECHNICIAN'
          ? (await this.web.store.issues(tx, t.id)).filter((i) => i.employee === actor.employeeId)
          : [],
      assignedCleanup:
        actor.position === 'TECHNICIAN' && !!actor.employeeId && (bed?.cleaner ?? cleaner) === actor.employeeId,
      canRecordContact:
        actor.position === 'TECHNICIAN' &&
        t.primary === actor.employeeId &&
        t.status === 'RESERVED' &&
        bed?.contact === null,
      bedContact: bed?.contact ?? null,
      cleanAfter: bed?.cleaning && bed.minimum ? bed.cleaning + bed.minimum * 60000 + bed.pausedMs : null
    }
  }

  async execute(
    tx: Tx,
    actor: FlowActor,
    i: WorkflowChange,
    v: FlowVisit | null,
    user: Identity,
    approved?: SharedDecisions
  ) {
    requireFlowAction(actor, i)
    check(
      i.action !== 'REQUEST_DRAFT' &&
        i.action !== 'RECALL_DRAFT' &&
        i.action !== 'SUBMIT_DRAFT' &&
        i.action !== 'CLARIFY_DRAFT' &&
        i.action !== 'OPEN_CLINICAL_REVIEW' &&
        i.action !== 'DECIDE_CLINICAL_REVIEW' &&
        i.action !== 'REQUEST_ORDER_VERIFICATION' &&
        i.action !== 'RESOLVE_ORDER_VERIFICATION',
      'INVALID_COMMAND'
    )
    const o = this.d.orders
    const web = this.web
    const match = new MatchExam(o, web)
    switch (i.action) {
      case 'CREATE_PATIENT': {
        const { internalCode, displayName, birthYear, phone } = i
        const create = new CreatePatient(o)
        if (internalCode) return (await create.execute(user, { internalCode, displayName, birthYear, phone })).value
        const state = await o.windows.current(tx, true)
        const identity = identityFields(i, clinicDate(state.now))
        check(i.identityChecked && !!identity.birthYear !== !!i.unknownYear, 'INVALID_PATIENT')
        if (i.next) {
          check(i.next.action === 'CHECK_IN' && requireIntake(state).windowKey === i.next.windowKey, 'STALE_REVISION')
        }
        const data = patientData({
          internalCode: await web.store.nextPatientCode(tx),
          displayName,
          birthYear: identity.birthYear,
          phone
        })
        const matches = await web.identities.matches(tx, data.displayName, data.phone, identity.nationalId)
        const compared = i.reviewProof
          ? reviewChain(web, actor, i, state).verify(matches, i.reviewProof)
          : (i.distinctFrom ?? [])
        checkSeparatePerson({ ...data, ...identity }, matches, compared)
        const { value } = await create.execute(user, data, compared)
        const saved = value as { id: string; version: number }
        await web.identities.attach(tx, saved.id, identity)
        return { ...saved, internalCode: data.internalCode, needsBirthYear: !identity.birthYear }
      }
      case 'SUPPLEMENT_IDENTITY': {
        check(i.identityChecked && (i.birthYear || i.birthDate || i.nationalId), 'INVALID_DATA')
        const identity = identityFields(i, clinicDate((await o.windows.current(tx, true)).now))
        const version = await web.identities.supplement(tx, i.patientId, i.patientVersion, identity)
        return { id: i.patientId, version }
      }
      case 'CORRECT_PATIENT_NUMBER': {
        check(
          i.identityChecked && /^\d{12}$/.test(i.nationalId) && ['ENTRY_ERROR', 'DOCUMENT_MISMATCH'].includes(i.reason),
          'INVALID_DATA'
        )
        const version = await web.identities.correctNumber(
          tx,
          actor.accountId,
          i.patientId,
          i.patientVersion,
          i.nationalId
        )
        return { id: i.patientId, version }
      }
      case 'INTAKE_GATE':
        return (await new ToggleIntakeGate(o).execute(user, i)).value
      case 'CHECK_IN': {
        const p = await o.patients.forTransaction(tx).get(i.patientId, true)
        check(p?.active, 'PATIENT_UNAVAILABLE')
        const existing = await o.visits.forTransaction(tx).active(i.patientId)
        if (existing) return { visitId: existing.id, version: existing.version, status: existing.state, existing: true }
        const deferred = i.courseId ? await web.store.deferred(tx, i.courseId, i.patientId) : null
        check(!i.deferredFrom || i.deferredFrom === deferred, 'INVALID_DEFERRAL')
        const result = await new CheckInPatientVisit(o).execute(user, {
          ...i,
          external: false,
          deferredFrom: deferred ?? undefined
        })
        const value = result.value as { visitId: string; status: string }
        if (value.status !== 'WAITING_INITIAL_EXAM') return value
        const row = await web.store.visit(tx, value.visitId, true)
        check(row, 'WORK_NOT_FOUND')
        const assigned = await match.execute(tx, row, {})
        return { ...value, assigned: !!assigned }
      }
      case 'DISPATCH_MODE':
        return new WebPlan(this.d, web).mode(tx, i.revision, i.mode)
      case 'RESUME_AUTO':
        return new WebPlan(this.d, web).mode(tx, i.revision)
      case 'MANUAL':
        return new WebPlan(this.d, web).commit(tx, actor.accountId, i.revision, i.proposal, i)
      case 'ALLOCATE':
        return new WebPlan(this.d, web).commit(tx, actor.accountId, i.revision, i.proposal, undefined, i.singleVisit)
    }
    check(v && i.visitId === v.visitId, 'WORK_NOT_FOUND')
    if (i.action === 'RESOLVE_SCREENING') {
      check(
        actor.employeeId &&
          (v.state === 'QUEUED_FOR_BED' ? v.signerId === actor.accountId : v.examinerId === actor.employeeId),
        'WORK_NOT_FOUND'
      )
      check(v.version === i.visitVersion && v.screeningPending, 'STALE_REVISION')
      check(await web.store.resolveScreening(tx, v.visitId, v.version, actor.accountId), 'STALE_REVISION')
      return { visitId: v.visitId, version: v.version + 1, screeningPending: false }
    }
    if (i.action === 'CORRECT_OWN_RECEPTION') {
      check(v.version === i.visitVersion, 'STALE_REVISION')
      check(v.windowKey === (await o.windows.current(tx, false)).windowKey, 'OUTSIDE_WINDOW')
      check(await web.store.markWrongPatient(tx, actor.accountId, v.visitId, v.version), 'WORK_NOT_FOUND')
      return { visitId: v.visitId, version: v.version + 1, status: 'WRONG_PATIENT' }
    }
    if ('sessionVersion' in i) {
      const saved = await new PerformWebStep(this.d, this.execution, web, this.actions).execute(tx, actor, user, v, i)
      return saved.value
    }
    check(i.visitVersion === v.version, 'STALE_REVISION')
    const target = {
      patientId: v.patientId,
      courseId: v.courseId,
      courseVersion: v.courseVersion,
      visitId: v.visitId,
      version: v.version
    }
    if (i.action === 'APPROVE_DAY') {
      check(
        v.signerId === actor.accountId && actor.employeeId && v.state === 'QUEUED_FOR_BED' && !v.sessionId,
        'WORK_NOT_FOUND'
      )
      const state = await o.windows.current(tx, true)
      check(state.windowKey === v.windowKey, 'OUTSIDE_WINDOW')
      const current = await web.store.daily(tx, v.patientId, state.now)
      assertDayApproval(current, i)
      const { employee } = await o.resources.readDuty(tx, actor.employeeId)
      check(
        employee.canExamine && employee.employment === 'ACTIVE' && employee.duty === 'ON_DUTY' && !employee.pending,
        'EXAMINER_UNAVAILABLE'
      )
      await web.store.approveDay(tx, v, actor.employeeId, i.total, i.reason, state.now)
      return { visitId: v.visitId, day: i.day, used: current.used, allowed: i.total }
    }
    if (i.action === 'ACK_OVERRUN') {
      check(v.courseVersion === i.courseVersion && !v.sessionId && !v.overrunApproved, 'STALE_REVISION')
      return (
        await new AcknowledgeCourseOverrun(o).execute(
          { ...user, reason: i.reason },
          { ...target, completed: i.completed, total: i.total }
        )
      ).value
    }
    if (i.action === 'DEFER' || i.action === 'REVIEW_DEPARTURE') {
      check(!v.sessionId, 'NOT_WAITING')
      const result = await new CancelWaitingVisit(o).execute(user, {
        ...target,
        action: i.action === 'DEFER' ? 'DEFER' : 'CANCEL',
        confirmed: true
      })
      await web.store.endGuidance(tx, v.visitId)
      return result.value
    }
    if (i.action === 'ASSIGN_EXAM') {
      check(v.examVersion === i.examVersion, 'STALE_REVISION')
      const pair = await match.execute(tx, v, { examinerId: i.examinerId, deskId: i.deskId })
      check(pair, 'NO_EXAM_PAIR')
      return { ...pair, examVersion: i.examVersion + 1, visitId: v.visitId }
    }
    if (i.action === 'CLOSE_COURSE' || i.action === 'CLOSE_WITH_PAPER' || i.action === 'CORRECT_CLOSURE_PAPER') {
      const correction = i.action === 'CORRECT_CLOSURE_PAPER'
      const direct = i.action === 'CLOSE_COURSE'
      check(
        v.version === i.visitVersion &&
          v.courseVersion === i.courseVersion &&
          ['COMPLETED', 'INTERRUPTED'].includes(v.state),
        'STALE_REVISION'
      )
      const { now } = await o.windows.current(tx, false)
      const document = closureDecision(v, actor, i, now)
      const { outcome, signedBy, signedOn } = document
      if (!direct) check((await web.store.paperSigners(tx, signedBy)).length === 1, 'INVALID_CLOSURE')
      if (correction) {
        check(
          v.courseStatus === 'COMPLETED' &&
            v.closure?.source === 'SIGNED_PAPER' &&
            v.closure.revision === i.revision &&
            v.recordId,
          'STALE_REVISION'
        )
        check(v.closure.requestReason || !closurePaperPending(v.closure), 'RECORD_NOT_READY')
        check(
          v.closure.decision !== i.decision ||
            v.closure.outcome !== outcome ||
            v.closure.signedBy !== signedBy ||
            v.closure.signedOn !== signedOn ||
            (v.closure.destination ?? null) !== (i.destination ?? null),
          'INVALID_CLOSURE'
        )
      } else {
        check(
          v.courseStatus === 'ACTIVE' && ['COMPLETED', 'INTERRUPTED'].includes(v.sessionStatus ?? ''),
          'COURSE_WORK_OPEN'
        )
        const candidates = direct
          ? await web.store.followUp(tx, actor)
          : await web.store.closureWork(tx, v.patientCode ?? '', true, false)
        check(
          candidates.some((r) => r.visitId === v.visitId),
          'STALE_REVISION'
        )
        check(
          (await web.records(tx, i.recordRecipient)).some((r) => r.id === i.recordRecipient),
          'RECIPIENT_UNAVAILABLE'
        )
        await new CloseCourse(o).execute({ ...user, reason: i.decision }, target)
        await web.store.close(tx, v, actor, i.recordRecipient, i.decision)
      }
      const recordedAt = await web.store.writeClosure(tx, v, actor.accountId, {
        ...document,
        reason: correction ? i.reason : undefined
      })
      return {
        courseId: v.courseId,
        visitId: v.visitId,
        completed: v.completed,
        total: v.total,
        version: v.courseVersion + 1,
        status: 'COMPLETED',
        at: recordedAt,
        actor: actor.accountId,
        closureRevision: (v.closure?.revision ?? 0) + 1,
        discharged: v.discharged
      }
    }
    if (i.action === 'ASSIGN_RECORD_CHECK') {
      check(v.courseVersion === i.courseVersion && v.courseStatus === 'ACTIVE' && !v.recordId, 'STALE_REVISION')
      check(
        (await web.store.reviewWork(tx, v.patientCode ?? '')).some((r) => r.visitId === v.visitId),
        'RECORD_NOT_READY'
      )
      check(
        (await web.records(tx, i.recordRecipient)).some((r) => r.id === i.recordRecipient),
        'RECIPIENT_UNAVAILABLE'
      )
      const recordId = await web.store.assignCheck(tx, v, actor.accountId, i.recordRecipient)
      return { courseId: v.courseId, visitId: v.visitId, recordId, recordVersion: 1 }
    }
    if (i.action === 'RESOLVE_RECORD_CHECK') {
      assertCheckResolution(v, actor, i)
      await web.store.resolveCheck(tx, v, actor.accountId)
      return { courseId: v.courseId, visitId: v.visitId, recordId: v.recordId, recordVersion: i.recordVersion + 1 }
    }
    if (i.action === 'REVIEW_EXECUTION') {
      const mayEndWork = executionReviewMayEndWork(v, actor, i)
      await web.store.reviewExecution(tx, v, actor.accountId, i.reviewId, mayEndWork)
      return { visitId: v.visitId, reviewId: i.reviewId, discharged: v.discharged, recordVersion: i.recordVersion + 1 }
    }
    if (i.action === 'RETURN_CLOSURE_PAPER' || i.action === 'REVIEW_CLOSURE_PAPER') {
      assertPaperReview(v, actor, i)
      await web.store.reviewClosure(
        tx,
        v,
        actor.accountId,
        i.revision,
        i.action === 'RETURN_CLOSURE_PAPER' ? i.reason : undefined
      )
      return { visitId: v.visitId, closureRevision: i.revision, discharged: v.discharged }
    }
    if (i.action === 'REQUEST_DETAIL' || i.action === 'SUBMIT_DETAIL') {
      assertClarification(v, actor, i)
      if (i.action === 'REQUEST_DETAIL' && v.courseStatus !== 'ACTIVE') {
        check(actor.position === 'RECORDS', 'FORBIDDEN')
        check(!i.item, 'INVALID_DATA')
      }
      await web.store.clarify(
        tx,
        v,
        actor,
        i.action === 'REQUEST_DETAIL' && i.item ? { reason: i.item + ' · ' + i.reason.trim() } : i
      )
      return { visitId: v.visitId, awaitingReply: i.action === 'REQUEST_DETAIL' }
    }
    if (i.action === 'COMPLETE_RECORD' || i.action === 'DISCHARGE') {
      const action = i.action === 'COMPLETE_RECORD' && i.discharge ? 'COMPLETE_AND_DISCHARGE' : i.action
      assertRecord(v, actor, i.recordId, i.recordVersion, action)
      if (i.action === 'COMPLETE_RECORD') check((v.query?.id ?? undefined) === i.queryId, 'STALE_REVISION')
      check(!(await o.desk.forTransaction(tx).closureBlock(v.courseId)), 'COURSE_WORK_OPEN')
      await web.store.record(tx, v, actor, action)
      return {
        visitId: v.visitId,
        verified: true,
        discharged: action !== 'COMPLETE_RECORD',
        recordVersion: i.recordVersion + 1
      }
    }
    if (i.action === 'REUSE_ORDER') {
      const source = await web.store.lastOrder(tx, v)
      assertReuse(v, i.matchedBook, source, i.sourceOrderId, i.sourceVersion)
      return reuseOrder(o, web.store, tx, v, actor.accountId, i.sourceOrderId, i.sourceVersion, source)
    }
    check('examVersion' in i && actor.employeeId && v.examId, 'WORK_NOT_FOUND')
    assertExam(v, actor.employeeId, i.examVersion, i.action)
    if (i.action === 'START_EXAM') {
      check(
        v.deskId && (await match.execute(tx, v, { examinerId: actor.employeeId, deskId: v.deskId }, true)),
        'NO_EXAM_PAIR'
      )
      return (
        await new StartInitialExam(o).execute(user, {
          ...target,
          examId: v.examId,
          examinerId: actor.employeeId,
          examDeskId: v.deskId
        })
      ).value
    }
    if (i.action === 'FINISH_PENDING') {
      return (await new FinishExamPendingDetails(o).execute(user, { ...target, examId: v.examId, result: i.result }))
        .value
    }
    check(v.state === 'IN_INITIAL_EXAM' ? !!i.result : !i.result, 'INVALID_EXAM_TRANSITION')
    return (
      await new ConfirmOrder(o).execute(user, {
        ...target,
        historyRevision: i.historyRevision,
        packageId: i.packageId,
        templateId: i.templateId,
        total: i.total,
        employeeId: actor.employeeId,
        diagnosisId: i.diagnosisId,
        secondaryDiagnosisIds: i.secondaryDiagnosisIds,
        source: i.source,
        basis: v.courseStatus === 'ACTIVE' ? await web.store.lastOrder(tx, v) : null,
        orderScope: i.orderScope,
        draftVersion: i.draftVersion,
        clinicalReason: 'DOCTOR_CONFIRMED',
        allowReorder: false,
        externalVerified: false,
        review: i.review ?? null,
        ...(approved ? { approved } : {}),
        ...(i.categoryReview ? { categoryReview: i.categoryReview } : {}),
        ...(i.primaryGroupId ? { primaryGroupId: i.primaryGroupId } : {}),
        ...(i.overlapRuleId ? { overlapRuleId: i.overlapRuleId } : {}),
        ...(i.runWithDirect ? { runWithDirect: i.runWithDirect } : {}),
        ...(i.procedures ? { procedures: i.procedures } : {}),
        ...(i.result ? { exam: { examId: v.examId, result: i.result } } : {})
      })
    ).value
  }
}
