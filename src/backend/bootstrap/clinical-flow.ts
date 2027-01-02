import { composeServiceCapture } from './service-capture.js'
import { createHmac, randomBytes, randomUUID } from 'node:crypto'
import { PgPatientIdentities } from '../infrastructure/repositories/clinical/patient-identity.js'
import type { TransactionContext as Tx } from '../domain/shared/transaction-context.js'
import { DomainError } from '../domain/shared/domain-error.js'
import type { FlowActor, FlowApi } from '../application/contracts/clinical-flow.js'
import type { webLegacyEntry } from './web-legacy-entry.js'
import { canReadEntries } from './record-delivery.js'
import type { WebPeriodPolicy } from './web-periods.js'
import type { WebClinic } from '../application/ports/clinical/flow.js'
import type { OrderDependencies } from '../application/ports/clinical/orders.js'
import type { ReferralDependencies } from '../application/ports/clinical/referrals.js'
import type { Dependencies } from '../application/ports/identity.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import { PgVisitScope } from '../infrastructure/repositories/clinical/visits.js'
import { PgPatientScope } from '../infrastructure/repositories/clinical/patients.js'
import { PgOrders } from '../infrastructure/repositories/clinical/orders.js'
import { PgSharedReviews } from '../infrastructure/repositories/clinical/shared-reviews.js'
import { PgOrderVerification } from '../infrastructure/repositories/clinical/order-verification.js'
import { PgDeskScope } from '../infrastructure/repositories/clinical/desk.js'
import { PgAllocation } from '../infrastructure/repositories/clinical/allocation.js'
import { PgExecution } from '../infrastructure/repositories/clinical/execution.js'
import { PgClinicalReader } from '../infrastructure/repositories/clinical/scheduling.js'
import { PgDispatchCatalog } from '../infrastructure/repositories/resources/scheduling.js'
import type { PgCatalogScope } from '../infrastructure/repositories/resources/pg-catalog.js'
import { PgWorkingTime } from '../infrastructure/repositories/resources/working-time.js'
import { PgRecipients } from '../infrastructure/repositories/identity/recipients.js'
import { PgFlow } from '../infrastructure/repositories/clinical/flow.js'
import { PgCompletionExits } from '../infrastructure/repositories/clinical/completion-exit.js'
import { requireFact as check } from '../domain/clinical/intake.js'
import { ResourcePorts } from '../application/use-cases/resources/read-catalog.js'
import { PgConditions } from '../infrastructure/repositories/resources/pg-conditions.js'
import { WebPlan } from '../application/use-cases/scheduling/web-plan.js'
import { VisitWorkflow, requireFlowAction, recordAction } from '../application/use-cases/patients/visit-workflow.js'
import { flowCommand, intakeResult } from '../application/use-cases/patients/intake-result.js'
import { intakeSteps } from '../application/use-cases/patients/intake-steps.js'
import { patientActivity, trackOpenCourses } from '../application/use-cases/patients/patient-activity.js'
import { authorizeReview, SharedReviews } from '../application/use-cases/treatments/shared-reviews.js'
import { PgSettings } from '../infrastructure/repositories/resources/web-settings.js'
import { PgOrderDrafts } from '../infrastructure/repositories/clinical/order-drafts.js'
import { OrderDrafts } from '../application/use-cases/treatments/order-drafts.js'
import { OrderVerification } from '../application/use-cases/treatments/order-verification.js'

export function webEligibility(uow: PgUnitOfWork): Pick<WebClinic, 'store' | 'availability' | 'clinicians'> {
  const db = uow.resolve
  const hours = new PgWorkingTime(db)
  return {
    store: new PgFlow(db),
    availability: (tx, key) => hours.availability(tx, key),
    clinicians: (tx, position) => new PgRecipients(db(tx)).linked(position)
  }
}

export function clinicalFlow(
  uow: PgUnitOfWork,
  identity: Dependencies,
  catalog: PgCatalogScope,
  referrals: ReferralDependencies,
  entryTargets?: ReturnType<typeof webLegacyEntry>['targets'],
  periodPolicy?: WebPeriodPolicy,
  imageAccess = false
): FlowApi<Tx> {
  const db = uow.resolve
  const clinical = new PgClinicalReader(db)
  const dispatch = new PgDispatchCatalog(db)
  const exits = new PgCompletionExits(db)
  const eligibility = webEligibility(uow)
  // Reviews are transient. After an API restart the desk must review again.
  const reviewKey = randomBytes(32)
  const web: WebClinic = {
    sealReview: (value) => createHmac('sha256', reviewKey).update(value).digest('base64url'),
    ...eligibility,
    identities: new PgPatientIdentities(db),
    records: (tx, id) => referrals.candidates(tx, 'RECORDS', id)
  }
  // Inner commands join the authenticated transaction. Their audit writes persist
  // with it. Only the outer command notifies listeners, after WithWebSession commits.
  function bind(tx: Tx, a: FlowActor) {
    const store = identity.scope.forTransaction(tx)
    const allowed: Record<FlowActor['position'], readonly string[]> = {
      RECEPTION: ['patients:read', 'intake:write', 'visits:cancel'],
      DISPATCH: [
        'intake:gate',
        'visits:cancel',
        'execution:any',
        ...(a.mayAckOverrun ? ['course:ack-overrun'] : []),
        ...(a.actions?.includes('CLOSE_WITH_PAPER') ? ['course:close'] : [])
      ],
      DOCTOR: [
        'exam:start',
        'exam:complete',
        'diagnosis:confirm',
        'order:verify',
        'course:confirm-total',
        ...(a.mayReviewCategory ? ['category:review'] : []),
        ...(a.actions?.includes('REVIEW_DIAGNOSIS') ? ['diagnosis:review'] : []),
        ...(a.mayCloseCourse ? ['course:close'] : []),
        ...(a.mayApproveResume ? ['execution:approve-resume'] : [])
      ],
      TECHNICIAN: ['execution:any', 'cleanup:confirm'],
      GUIDE: a.mayConfirmForOther ? ['execution:any'] : [],
      RECORDS: []
    }
    const security: OrderDependencies['security'] = {
      async require(ctx, id, permission) {
        check(tx === ctx && a.accountId === id && allowed[a.position].includes(permission), 'FORBIDDEN')
      },
      claim: (ctx, cmd) => identity.scope.forTransaction(ctx).claim(cmd),
      remember: (ctx, cmd, result) => identity.scope.forTransaction(ctx).remember(cmd, result),
      record: (ctx, event) => identity.scope.forTransaction(ctx).audit(event, [])
    }
    const common = {
      uow: { run: <T>(fn: (t: Tx) => Promise<T>) => fn(tx) },
      uid: randomUUID,
      publish: () => {},
      notifyFailure: () => {}
    }
    const resources = new ResourcePorts(
      {
        ...common,
        clinical,
        catalog,
        datasetId: identity.datasetId,
        security: {
          ...security,
          async require(ctx, id, permission) {
            // Only completion of a previously approved pending leave during release.
            check(
              ctx === tx &&
                a.accountId === id &&
                (a.position === 'TECHNICIAN' || a.position === 'DISPATCH' || a.mayConfirmForOther) &&
                permission === 'employees:duty',
              'FORBIDDEN'
            )
          },
          record: (ctx, event) => identity.scope.forTransaction(ctx).audit(event, [])
        }
      },
      new PgConditions(db)
    )
    const orders: OrderDependencies = {
      ...common,
      resources,
      windows: resources,
      security,
      digest: identity.secrets.digest,
      revisions: { advance: (ctx, id, config = false) => catalog.forTransaction(ctx).advance(id, config) },
      orders: new PgOrders(db),
      visits: new PgVisitScope(db),
      patients: new PgPatientScope(db),
      desk: new PgDeskScope(db, composeServiceCapture(db))
    }
    const deps = { orders, clinical, catalog: dispatch, controls: dispatch, allocations: new PgAllocation(db) }
    return {
      plan: new WebPlan(deps, web),
      flow: new VisitWorkflow(deps, web, new PgExecution(db, composeServiceCapture(db)), resources),
      store,
      resources,
      drafts: new OrderDrafts(
        orders,
        web.store,
        new PgOrderDrafts(db),
        (ctx) => new PgSettings(db).draftsEnabled(ctx),
        (ctx, target) => new PgRecipients(db(ctx)).draftRecipients(target)
      ),
      reviews: new SharedReviews(orders, web.store, new PgSharedReviews(db)),
      verification: new OrderVerification(orders, web.store, new PgOrderVerification(db))
    }
  }
  async function findExit(tx: Tx, actor: FlowActor, key: string, lock: boolean) {
    check(
      actor.position === 'TECHNICIAN' &&
        actor.employeeId &&
        (!actor.actions || actor.actions.includes('COMPLETE_STEP')),
      'FORBIDDEN'
    )
    const { epoch, recovery } = await catalog.forTransaction(tx).operations(lock)
    check(!recovery, 'STALE_REVISION')
    const intent = await exits.find(tx, actor, epoch, key, lock)
    check(intent, 'WORK_NOT_FOUND')
    return intent
  }
  const api: FlowApi<Tx> = {
    closureWork: (tx, actor, code) => bind(tx, actor).flow.closureWork(tx, actor, code),
    async prepareExit(tx, actor, input) {
      requireFlowAction(actor, input)
      const { flow } = bind(tx, actor)
      const state = await catalog.forTransaction(tx).operations(true)
      check(
        !state.recovery &&
          state.epoch === input.expectedRecoveryEpoch &&
          state.configVersion === input.expectedConfigVersion,
        'STALE_REVISION'
      )
      const visit = await flow.scoped(tx, actor, input.visitId, true, input.stepId)
      check(visit.sessionVersion === input.sessionVersion, 'STALE_REVISION')
      check(await exits.prepare(tx, actor, input), 'IDEMPOTENCY_KEY_REUSED')
    },
    async exitResult(tx, actor, key) {
      const { command } = await findExit(tx, actor, key, false)
      if (!command) return 'RECORDED'
      const { flow } = bind(tx, actor)
      const state = await catalog.forTransaction(tx).operations(false)
      try {
        const visit = await flow.scoped(tx, actor, command.visitId, false, command.stepId)
        return state.configVersion === command.expectedConfigVersion && visit.sessionVersion === command.sessionVersion
          ? 'PENDING'
          : 'CHANGED'
      } catch (error) {
        if (error instanceof DomainError && error.code === 'WORK_NOT_FOUND') return 'CHANGED'
        throw error
      }
    },
    async finishExit(tx, actor, key) {
      const { command } = await findExit(tx, actor, key, true)
      check(command, 'STALE_REVISION')
      const result = await api.change(tx, actor, command)
      check(await exits.complete(tx, key), 'STALE_REVISION')
      return { changed: result.changed }
    },
    async read(tx, actor, id) {
      const { flow, reviews, verification, drafts } = bind(tx, actor)
      if (actor.position === 'RECORDS') {
        const stamp = await flow.read(tx, actor)
        if (!id)
          return {
            ...stamp,
            assignedDrafts: await drafts.queue(tx, actor),
            ...(entryTargets && canReadEntries(actor) ? { canListEntryDays: true } : {})
          }
        const v = await web.store.visit(tx, id, false)
        if (v && v.recipient !== actor.accountId) return { ...stamp, ...(await drafts.detail(tx, actor, id)) }
        if (v && (entryTargets || periodPolicy)) {
          const key = { patientId: v.patientId, courseId: v.courseId }
          const targets = await entryTargets?.(tx, actor, key, stamp.now)
          // Only advertise the assigned course. The list request checks its own grant again.
          const allowed = await periodPolicy?.allows(tx, actor, actor.stationId, key, 'LIST', false)
          // A dual-role recipient can deliver from RECORDS, never read the
          // doctor's notes or complete a clinical review through this branch.
          if (!v.dedicatedRecords) {
            check(v.recordActive && v.recordId && (allowed || targets != null), 'WORK_NOT_FOUND')
            return {
              ...stamp,
              visitId: id,
              visitVersion: v.version,
              courseId: v.courseId,
              recordId: v.recordId,
              recordVersion: v.recordVersion,
              deliveryOnly: true,
              ...(targets?.length ? { legacyTargets: targets } : {}),
              ...(allowed ? { periodTarget: key } : {})
            }
          }
          const detail = await flow.read(tx, actor, id)
          return {
            ...detail,
            ...(targets?.length ? { legacyTargets: targets } : {}),
            ...(allowed ? { periodTarget: key } : {})
          }
        }
      }
      const result = await flow.read(tx, actor, id)
      if (!id && actor.position === 'RECEPTION' && (!actor.actions || actor.actions.includes('LOOKUP'))) {
        const settings = await new PgSettings(db).read(tx, false)
        return {
          ...result,
          qr: settings.qr && (!actor.actions || actor.actions.includes('CREATE_PATIENT')),
          imageAccess: imageAccess && (!actor.actions || actor.actions.includes('READ_DETAIL'))
        }
      }
      if (id && actor.position === 'RECEPTION')
        return {
          ...result,
          reviewStatus: await reviews.deskStatus(tx, id),
          orderVerification: await verification.status(tx, id)
        }
      if (!id || actor.position !== 'DOCTOR' || !('options' in result) || !result.options) return result
      const v = await flow.scoped(tx, actor, id, false)
      const clinicalReview = await reviews.detail(tx, actor, v)
      const base = v.courseStatus === 'ACTIVE' ? await web.store.lastOrder(tx, v) : null
      return {
        ...result,
        clinicalReview,
        ...(await drafts.physician(tx, actor, v)),
        orderBase: base ? { orderId: base.orderId, version: base.version } : null
      }
    },
    async reviews(tx, actor) {
      const { reviews, verification } = bind(tx, actor)
      return { ...(await reviews.list(tx, actor)), ...(await verification.list(tx, actor)) }
    },
    orderVerification: (tx, actor, id) => bind(tx, actor).verification.detail(tx, actor, id),
    async manual(tx, actor, input) {
      check(actor.position === 'DISPATCH' && (!actor.actions || actor.actions.includes('READ_DETAIL')), 'FORBIDDEN')
      const { summary } = await bind(tx, actor).plan.preview(tx, input)
      return { proposal: summary.proposal, plan: summary.immediate[0] }
    },
    search: (tx, actor, term, page) => bind(tx, actor).flow.search(tx, actor, term, page),
    async duplicates(tx, actor, input) {
      if (input.qrVersion !== undefined) {
        const flags = await new PgSettings(db).read(tx, false)
        check(flags.qr, 'FEATURE_DISABLED')
        check(flags.version === input.qrVersion, 'STALE_REVISION')
        check(!!input.nationalId && !!input.birthDate, 'INVALID_DATA')
      }
      return bind(tx, actor).flow.duplicates(tx, actor, input)
    },
    today: (tx, actor, input) => bind(tx, actor).flow.today(tx, actor, input),
    book: (tx, actor, query) => bind(tx, actor).flow.book(tx, actor, query),
    async activity(tx, actor, query) {
      check(!(await catalog.forTransaction(tx).operations(false)).recovery, 'RECOVERY_REQUIRED')
      return patientActivity(tx, actor, query, web.identities, bind(tx, actor).resources)
    },
    async tracking(tx, actor, query) {
      const state = await catalog.forTransaction(tx).operations(false)
      check(!state.recovery, 'RECOVERY_REQUIRED')
      return trackOpenCourses(tx, actor, query, web.identities, state.now)
    },
    intakeSteps,
    async intakeResult(tx, actor, input) {
      requireFlowAction(actor, input)
      const state = await catalog.forTransaction(tx).operations(true)
      return intakeResult(identity.scope.forTransaction(tx), state, actor, input)
    },
    async change(tx, actor, input) {
      requireFlowAction(actor, input)
      const { flow, store, reviews, verification, drafts } = bind(tx, actor)
      const resources = catalog.forTransaction(tx)
      const state = await resources.operations(true)
      check(!state.recovery && input.expectedRecoveryEpoch === state.epoch, 'STALE_REVISION')
      if (input.action === 'DECIDE_CLINICAL_REVIEW') authorizeReview(actor, input)
      const visit =
        input.action === 'SUBMIT_DRAFT' || input.action === 'CLARIFY_DRAFT'
          ? (await drafts.subject(tx, actor, input.visitId, true)).v
          : input.action === 'DECIDE_CLINICAL_REVIEW'
            ? await reviews.subjectVisit(tx, input)
            : input.action === 'RESOLVE_ORDER_VERIFICATION'
              ? await web.store.visit(tx, input.visitId, true)
              : 'visitId' in input
                ? await flow.scoped(
                    tx,
                    actor,
                    input.visitId,
                    true,
                    'stepId' in input ? input.stepId : undefined,
                    recordAction(input.action) ? 'record' : 'clinical'
                  )
                : null
      if (input.action === 'RESOLVE_ORDER_VERIFICATION') check(visit, 'WORK_NOT_FOUND')
      if (visit && 'courseId' in input) check(visit.courseId === input.courseId, 'WORK_NOT_FOUND')
      const command = flowCommand(actor, input)
      const prior = await store.claim(command)
      if (prior) return { receipt: prior, changed: false }
      check(state.configVersion === input.expectedConfigVersion, 'STALE_REVISION')
      if (input.action === 'REUSE_ORDER' || input.action === 'DEFER') {
        const review = await reviews.deskStatus(tx, input.visitId)
        check(input.action === 'DEFER' ? review?.status !== 'DECLINED' : !review, 'CLINICAL_REVIEW_PENDING')
      }
      if (input.action === 'REQUEST_ORDER_VERIFICATION')
        check(!(await reviews.deskStatus(tx, input.visitId)), 'CLINICAL_REVIEW_PENDING')
      if (input.action === 'REQUEST_DRAFT' || input.action === 'RECALL_DRAFT')
        check(!(await reviews.deskStatus(tx, input.visitId)), 'CLINICAL_REVIEW_PENDING')
      const signedDraft =
        input.action === 'SIGN_ORDER' || input.action === 'OPEN_CLINICAL_REVIEW'
          ? await drafts.checkSignature(tx, actor, visit!, state.configVersion, input.draftVersion)
          : undefined
      const approved = input.action === 'SIGN_ORDER' ? await reviews.forSigning(tx, actor, input) : null
      const departureReason = input.action === 'REVIEW_DEPARTURE' ? await reviews.departure(tx, visit!, input) : null
      const user = {
        actor: actor.accountId,
        key: randomUUID(),
        epoch: state.epoch,
        expectedConfigVersion: state.configVersion,
        reason: departureReason ? Array.from(departureReason).slice(0, 255).join('') : input.action
      }
      const value =
        input.action === 'REQUEST_DRAFT' ||
        input.action === 'RECALL_DRAFT' ||
        input.action === 'SUBMIT_DRAFT' ||
        input.action === 'CLARIFY_DRAFT'
          ? await drafts.change(tx, actor, visit!, input)
          : input.action === 'OPEN_CLINICAL_REVIEW'
            ? await reviews.open(tx, actor, visit!, input)
            : input.action === 'DECIDE_CLINICAL_REVIEW'
              ? await reviews.decide(tx, actor, visit!, input)
              : input.action === 'REQUEST_ORDER_VERIFICATION'
                ? await verification.request(tx, actor, visit!, input)
                : input.action === 'RESOLVE_ORDER_VERIFICATION'
                  ? await verification.resolve(tx, actor, visit!, user, input)
                  : await flow.execute(
                      tx,
                      actor,
                      input.action === 'SIGN_ORDER' ? { ...input, draftVersion: signedDraft } : input,
                      visit,
                      user,
                      approved ?? undefined
                    )
      if (approved) await reviews.consume(tx, approved)
      if (input.action === 'DEFER' && visit?.state === 'PENDING_EXTERNAL') await verification.cancel(tx, actor, visit)
      const current = await resources.operations(false)
      const revision =
        state.revision === current.revision
          ? await resources.advance(actor.accountId, false)
          : { revision: current.revision, configVersion: current.configVersion }
      const receipt = { ...revision, pending: false, value }
      const changedMode = input.action === 'DISPATCH_MODE' || input.action === 'RESUME_AUTO'
      const modeData = changedMode ? (value as { before: unknown; mode: string; autoPaused: boolean }) : null
      const entity =
        input.action === 'MANUAL'
          ? input.choice.visit
          : (visit?.visitId ?? ('patientId' in input ? input.patientId : (state.snapshot?.key ?? input.key)))
      const identityEdit = input.action === 'SUPPLEMENT_IDENTITY' || input.action === 'CORRECT_PATIENT_NUMBER'
      const recordWrite = input.action === 'COMPLETE_RECORD' || input.action === 'DISCHARGE' ? input : null
      await store.audit(
        {
          actor: actor.accountId,
          entity,
          entityType: changedMode
            ? 'dispatch'
            : identityEdit
              ? 'patient'
              : visit || input.action === 'MANUAL'
                ? 'visit'
                : 'intake',
          event: 'WEB_' + input.action,
          at: current.now,
          reason:
            departureReason ??
            ('reason' in input ? input.reason : undefined) ??
            (input.action === 'COMPLETE_STEP' && input.earlyReason ? input.earlyReason : input.action),
          before: identityEdit
            ? { version: input.patientVersion }
            : recordWrite && visit
              ? {
                  id: recordWrite.recordId,
                  courseId: recordWrite.courseId,
                  version: recordWrite.recordVersion,
                  status: visit.verified ? 'RECORD_COMPLETED' : 'RECORD_PENDING'
                }
              : visit
                ? { version: visit.version, status: visit.state }
                : (modeData?.before ?? null),
          after: {
            position: actor.position,
            station: actor.stationId,
            revision: receipt.revision,
            ...(input.action === 'SUPPLEMENT_IDENTITY'
              ? {
                  birthPrecision: input.birthDate ? 'DAY' : input.birthYear ? 'YEAR' : 'UNCHANGED',
                  numberAdded: !!input.nationalId,
                  version: input.patientVersion + 1
                }
              : input.action === 'CORRECT_PATIENT_NUMBER'
                ? { version: input.patientVersion + 1 }
                : modeData
                  ? { mode: modeData.mode, autoPaused: modeData.autoPaused }
                  : input.action === 'MANUAL'
                    ? { assigned: (value as { assigned: unknown }).assigned, source: 'MANUAL_OVERRIDE' }
                    : input.action === 'START_STEP'
                      ? { employeeId: actor.employeeId, stepId: input.stepId }
                      : input.action === 'COMPLETE_STEP'
                        ? {
                            employeeId: actor.employeeId,
                            stepId: input.stepId,
                            early: (value as { early: boolean }).early
                          }
                        : input.action === 'ASSIGN_REMAINDER' || input.action === 'CLEAN_OLD'
                          ? { result: value }
                          : input.action === 'SUPPLEMENT'
                            ? {
                                employeeId: actor.employeeId,
                                previousOrderVersion: input.orderVersion,
                                added: input.appendVersionIds,
                                source: input.source
                              }
                            : input.action === 'HANDOFF'
                              ? { stepId: input.stepId, recipientId: input.recipientId }
                              : input.action === 'PROXY_COMPLETE'
                                ? {
                                    employeeId: input.employeeId,
                                    stepId: input.stepId,
                                    source: input.source,
                                    effectiveAt: input.effectiveAt,
                                    recordedAt: current.now
                                  }
                                : input.action === 'DECIDE_CLINICAL_REVIEW'
                                  ? {
                                      id: input.reviewId,
                                      outcome: input.outcome,
                                      kind: input.part,
                                      employeeId: actor.employeeId
                                    }
                                  : input.action === 'REQUEST_DRAFT' ||
                                      input.action === 'RECALL_DRAFT' ||
                                      input.action === 'SUBMIT_DRAFT' ||
                                      input.action === 'CLARIFY_DRAFT'
                                    ? { ...(value as object), employeeId: actor.employeeId }
                                    : input.action === 'SIGN_ORDER'
                                      ? {
                                          employeeId: actor.employeeId,
                                          draftVersion: input.draftVersion,
                                          orderScope: input.orderScope
                                        }
                                      : input.action === 'REQUEST_ORDER_VERIFICATION'
                                        ? { kind: input.kind, source: input.source }
                                        : input.action === 'RESOLVE_ORDER_VERIFICATION'
                                          ? {
                                              id: input.verificationId,
                                              outcome: input.decision,
                                              employeeId: actor.employeeId
                                            }
                                          : input.action === 'CLOSE_COURSE' ||
                                              input.action === 'CLOSE_WITH_PAPER' ||
                                              input.action === 'CORRECT_CLOSURE_PAPER'
                                            ? {
                                                courseId: input.courseId,
                                                courseVersion: input.courseVersion,
                                                closureRevision: (visit?.closure?.revision ?? 0) + 1,
                                                closureSource:
                                                  input.action === 'CLOSE_COURSE' ? 'DOCTOR' : 'SIGNED_PAPER',
                                                recordedAt: (value as { at: number }).at
                                              }
                                            : input.action === 'ASSIGN_RECORD_CHECK'
                                              ? {
                                                  courseId: input.courseId,
                                                  id: (value as { recordId: string }).recordId,
                                                  recipientId: input.recordRecipient,
                                                  status: 'CHECK_ASSIGNED'
                                                }
                                              : input.action === 'RESOLVE_RECORD_CHECK' ||
                                                  input.action === 'REQUEST_DETAIL' ||
                                                  input.action === 'SUBMIT_DETAIL'
                                                ? {
                                                    courseId: input.courseId,
                                                    id: visit?.recordId,
                                                    recipientId: visit?.recipient,
                                                    queryId: visit?.query?.id ?? null,
                                                    version: (visit?.recordVersion ?? 0) + 1,
                                                    status: input.action
                                                  }
                                                : input.action === 'REVIEW_EXECUTION'
                                                  ? {
                                                      courseId: input.courseId,
                                                      id: input.recordId,
                                                      reviewId: input.reviewId,
                                                      version: input.recordVersion + 1,
                                                      status: 'EXECUTION_REVIEWED'
                                                    }
                                                  : recordWrite
                                                    ? {
                                                        courseId: recordWrite.courseId,
                                                        id: recordWrite.recordId,
                                                        version: recordWrite.recordVersion + 1,
                                                        courseVersion: visit?.courseVersion,
                                                        closureRevision: visit?.closure?.revision ?? null,
                                                        closureSource: visit?.closure?.source ?? 'COURSE_DECISION',
                                                        status:
                                                          recordWrite.action === 'DISCHARGE' ||
                                                          recordWrite.discharge === true
                                                            ? 'DISCHARGED'
                                                            : 'RECORD_COMPLETED',
                                                        employeeId: actor.employeeId
                                                      }
                                                    : { employeeId: actor.employeeId })
          }
        },
        []
      )
      await store.remember(command, receipt)
      return { receipt, changed: true }
    }
  }
  return api
}
