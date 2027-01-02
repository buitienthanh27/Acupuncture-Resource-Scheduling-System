import { nextBasis, type OrderScope, type OrderBase } from '../../../domain/clinical/order-draft.js'
import { orderedPair, phaseApproval } from '../../../domain/clinical/phase-approval.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import {
  confirmDiagnosis,
  diagnosisReview,
  evaluateOrder,
  type ClinicalReview,
  type ReviewTarget
} from '../../../domain/clinical/history.js'
import { exam, queue, requireFact, type Course, type Visit } from '../../../domain/clinical/intake.js'
import type { OrderDependencies, OrderProgram, Pair } from '../../ports/clinical/orders.js'
import type { Identity } from '../../ports/clinical/intake.js'
import { execute, current, type VisitTarget } from '../patients/desk-actions.js'
import { categoryNoticeFor, recordCategoryDecision } from '../../../domain/clinical/category-review.js'

type State = Awaited<ReturnType<OrderDependencies['windows']['current']>>

export function treatmentProgram(
  catalog: Awaited<ReturnType<OrderDependencies['resources']['treatmentOptions']>>,
  input: { packageId?: string | null | undefined; procedures?: readonly string[] | undefined },
  maxOrderProcedures?: number | null
): OrderProgram {
  const selected = input.packageId ? catalog.packages.find((p) => p.id === input.packageId) : null
  if (input.packageId) requireFact(selected, 'STALE_REVISION')
  const procedureIds = input.procedures ?? selected?.procedureIds
  requireFact(
    procedureIds?.length && (!input.procedures || new Set(procedureIds).size === procedureIds.length),
    'INVALID_COMMAND'
  )
  requireFact(maxOrderProcedures == null || procedureIds.length <= maxOrderProcedures, 'ORDER_PROCEDURE_LIMIT')
  requireFact(
    procedureIds.every((id) => catalog.methods.some((method) => method.procedureId === id)),
    'STALE_REVISION'
  )
  return selected ? { ...selected, procedureIds } : { id: null, version: 0, sequence: 'FIXED' as const, procedureIds }
}

export function secondaryDiagnosisSnapshots(
  catalog: Awaited<ReturnType<OrderDependencies['resources']['treatmentOptions']>>,
  primary: { id: string; code: string },
  ids: readonly string[] = []
) {
  const codes = new Set([primary.code])
  return ids.map((id) => {
    const match = catalog.diagnoses.find((item) => item.id === id)
    requireFact(match, 'STALE_REVISION')
    requireFact(!codes.has(match.code), 'INVALID_COMMAND')
    codes.add(match.code)
    return match
  })
}

export function selectedTemplate(
  catalog: Awaited<ReturnType<OrderDependencies['resources']['treatmentOptions']>>,
  input: { templateId?: string | undefined; primaryGroupId?: string | undefined }
) {
  if (!input.templateId) return
  const source = catalog.templates?.find(
    (t) => t.id === input.templateId && t.groupId === input.primaryGroupId && t.available
  )
  requireFact(
    source &&
      Number.isSafeInteger(source.version) &&
      source.version > 0 &&
      (!catalog.primaryGroups || catalog.primaryGroups.some((group) => group.id === source.groupId)) &&
      source.procedures.length &&
      source.procedures.every((id) => catalog.methods.some((m) => m.id === id)) &&
      source.diagnoses.every((id) => catalog.diagnoses.some((d) => d.id === id)),
    'STALE_REVISION'
  )
  return { id: source.id, groupId: source.groupId, version: source.version }
}
export function diagnosisTarget(
  visit: Pick<Visit, 'id' | 'patientId'>,
  historyRevision: string,
  code: { id: string; code: string }
): ReviewTarget {
  return { patientId: visit.patientId, visitId: visit.id, historyRevision, catalogId: code.id, primaryCode: code.code }
}

export async function evaluate(
  d: OrderDependencies,
  tx: Tx,
  actor: string,
  v: Visit,
  course: Course,
  state: State,
  includeTemplates = false
) {
  requireFact(
    v.state === 'PENDING_EXTERNAL' || v.state === 'PENDING_ORDER_DETAILS' || v.state === 'IN_INITIAL_EXAM',
    'INVALID_EXAM_TRANSITION'
  )
  const { policy, version } = await d.resources.configuration(tx)
  requireFact(policy && state.configVersion === version, 'POLICY_UNAVAILABLE')
  const chart = await d.orders.chart(tx, v.patientId)
  const catalog = await d.resources.treatmentOptions(tx, includeTemplates)
  if (chart.current && !chart.current.code) {
    const records = await d.resources.historyOptions(tx)
    const record = records.diagnoses.find((r) => r.id === chart.current?.catalogId)
    requireFact(record, 'HISTORY_REVIEW')
    chart.current = { ...chart.current, code: record.code }
  }
  const categoryOrigins = policy.categoryReviewDay
    ? await d.orders.categoryOrigins(tx, v.patientId, course.id, state.now)
    : []
  const historyRevision = d.digest(
    JSON.stringify([actor, state.epoch, version, v.id, v.version, course.version, chart, categoryOrigins])
  )
  const target = diagnosisTarget(v, historyRevision, { id: '', code: '' })
  const review = diagnosisReview(chart.diagnoses, target, null, policy.reviewAfter, state.now)
  const currentCategoryId = categoryOrigins.find((origin) => origin.lastConfirmedAt !== null)?.categoryId ?? null
  return { chart, catalog, historyRevision, policy, review, categoryOrigins, currentCategoryId }
}

export class ReadOrderOptions {
  constructor(private readonly d: OrderDependencies) {}
  execute(actor: string, patientId: string, visitId: string, lock = true) {
    const d = this.d
    return d.uow.run(async (tx) => {
      await d.security.require(tx, actor, 'diagnosis:confirm')
      const patient = await d.patients.forTransaction(tx).get(patientId, lock)
      requireFact(patient?.active, 'PATIENT_UNAVAILABLE')
      const visits = d.visits.forTransaction(tx)
      const course = await visits.openCourse(patientId, lock),
        visit = await visits.active(patientId, lock)
      requireFact(visit && visit.id === visitId && course && course.id === visit.courseId, 'STALE_REVISION')
      const state = await d.windows.current(tx, lock)
      requireFact(!state.recovery, 'RECOVERY_REQUIRED')
      const { chart, catalog, historyRevision, policy, review, categoryOrigins, currentCategoryId } = await evaluate(
        d,
        tx,
        actor,
        visit,
        course,
        state,
        true
      )
      const history = {
        ...chart.history,
        reviewRequired: patient.historyReviewRequired || chart.history.reviewRequired
      }
      const packages = catalog.packages.map((pkg) => {
        const available =
          pkg.procedureIds.length > 0 &&
          pkg.procedureIds.every((id) => catalog.methods.some((m) => m.procedureId === id))
        const conditions = available
          ? evaluateOrder(
              history,
              pkg.procedureIds.map((procedureId, i) => ({
                procedureId,
                orderItemId: 'preview/' + i
              })),
              policy,
              state.now
            )
          : []
        const approved = (pkg.concurrentPairs ?? []).flatMap(([a, b]) => {
          const machine = catalog.methods.find((m) => m.procedureId === a)
          const direct = catalog.methods.find((m) => m.procedureId === b)
          if (!machine || !direct || !policy.concurrentPairs.some(([x, y]) => x === a && y === b)) return []
          return (catalog.phaseRules ?? [])
            .filter((r) => r.machineVersionId === machine.id && r.directVersionId === direct.id)
            .map((r) => ({
              primaryGroupId: r.groupId,
              overlapRuleId: r.id,
              runWithDirect: [a, b],
              allowSameEmployee: r.allowSameEmployee
            }))
        })
        // No pair is authorized by the package alone. Only offer choices for the selected primary group.
        const phaseOptions = Object.groupBy(approved, (r) => r.primaryGroupId)
        return { ...pkg, available, conditions, phaseOptions, allowedPairs: [] }
      })
      const current = chart.current
      const categoryNotices = categoryOrigins.flatMap((origin) => {
        if (!catalog.primaryGroups?.some((group) => group.id === origin.categoryId)) return []
        const notice = categoryNoticeFor(
          { patientId, courseId: course.id, categoryId: origin.categoryId },
          origin.confirmedAt,
          policy,
          state.now
        )
        return notice
          ? [{ categoryId: notice.categoryId, origin: notice.origin, day: notice.day, status: notice.status }]
          : []
      })
      return {
        actorId: actor,
        visitId,
        version: visit.version,
        courseVersion: course.version,
        configVersion: state.configVersion,
        epoch: state.epoch,
        historyRevision,
        packages,
        methods: catalog.methods,
        diagnoses: catalog.diagnoses,
        primaryGroups: catalog.primaryGroups ?? [],
        templates: catalog.templates ?? [],
        categoryNotices,
        currentCategoryId,
        maxOrderProcedures: policy.maxOrderProcedures ?? null,
        clinicalLimitMode: policy.clinicalLimitMode ?? 'BOTH',
        buffers: { between: policy.between, transition: policy.transition, cleanup: policy.cleanup },
        policyVersion: policy.version,
        returnDays: policy.returnDays,
        reviewAfter: policy.reviewAfter,
        reviewRequired: review.required,
        consecutive: review.consecutive,
        lastCode: chart.diagnoses[0]?.primaryCode ?? null,
        timeline: chart.diagnoses.map(({ visitId, primaryCode, catalogVersion, source, employeeId, completedAt }) => ({
          visitId,
          primaryCode,
          catalogVersion,
          source,
          employeeId,
          completedAt
        })),
        previous: current && {
          code: current.code,
          employeeId: current.employeeId,
          from: current.effectiveFrom,
          source: current.source
        }
      }
    })
  }
}

interface OrderInput extends VisitTarget {
  orderScope?: OrderScope | undefined
  basis?: (OrderBase & { primaryGroupId?: string | null }) | null
  draftVersion?: number | undefined
  historyRevision: string
  packageId?: string | null | undefined
  templateId?: string | undefined
  total: number
  employeeId: string
  diagnosisId: string
  secondaryDiagnosisIds?: readonly string[] | undefined
  source: string
  clinicalReason: string
  allowReorder: boolean
  externalVerified: boolean
  exam?: { examId: string; result: string } | undefined
  confirmTotal?: true
  procedures?: readonly string[]
  primaryGroupId?: string
  overlapRuleId?: string
  runWithDirect?: Pair
  review: null | { decision: 'CONTINUE' | 'ADJUST'; reason: string; source: string }
  categoryReview?: { expectedGroupId: string; reason: string; source: string }
  approved?: { category: ReturnType<typeof recordCategoryDecision> | null; diagnosis: ClinicalReview | null }
}
export class ConfirmOrder {
  constructor(private readonly d: OrderDependencies) {}
  execute(user: Identity, input: OrderInput) {
    const d = this.d
    return execute(d, user, input, 'ORDER_CONFIRMED', 'order:verify', async ({ tx, course, visit, repo }) => {
      if (input.confirmTotal) requireFact(course.status === 'PENDING_INITIAL_EXAM', 'STALE_REVISION')
      const v = current(input, visit),
        external = v.state === 'PENDING_EXTERNAL'
      requireFact(input.externalVerified === external && (!external || input.source.length <= 64), 'SOURCE_REQUIRED')
      requireFact(!!input.exam === (v.state === 'IN_INITIAL_EXAM'), 'INVALID_EXAM_TRANSITION')
      const held = input.exam ? await repo.running(v) : null
      if (held) requireFact(held.id === input.exam?.examId && input.exam.result.trim(), 'STALE_REVISION')
      if (!held && !external && course.status === 'PENDING_INITIAL_EXAM') {
        requireFact(!(await d.visits.forTransaction(tx).needsExam(course.id)), 'INVALID_EXAM_TRANSITION')
      }
      const person = await d.patients.forTransaction(tx).get(input.patientId, true)
      requireFact(person?.active && !person.historyReviewRequired, 'HISTORY_REVIEW')
      const resources = await d.resources.lockAndRead(tx, {
        employees: held ? [...new Set([input.employeeId, held.examinerId])] : [input.employeeId],
        beds: held ? [held.examDeskId] : [],
        machines: []
      })
      requireFact(
        resources.employees.some((e) => e.id === input.employeeId && e.canExamine && e.employment === 'ACTIVE'),
        'EXAMINER_UNAVAILABLE'
      )
      return async (state) => {
        requireFact(state.windowKey === v.windowKey, 'OUTSIDE_WINDOW')
        await d.security.require(tx, user.actor, 'diagnosis:confirm')
        if (course.status === 'PENDING_INITIAL_EXAM') await d.security.require(tx, user.actor, 'course:confirm-total')
        if (held) await d.security.require(tx, user.actor, 'exam:complete')
        const { chart, catalog, policy, historyRevision, review, currentCategoryId } = await evaluate(
          d,
          tx,
          user.actor,
          v,
          course,
          state,
          !!input.templateId
        )
        requireFact(input.historyRevision === historyRevision, 'STALE_REVISION')
        const pkg = treatmentProgram(catalog, input, policy.maxOrderProcedures)
        const template = selectedTemplate(catalog, input)
        requireFact(!input.procedures || !input.allowReorder, 'INVALID_COMMAND')
        const code = catalog.diagnoses.find((c) => c.id === input.diagnosisId)
        requireFact(code && (await d.resources.activeDiagnosis(tx, code.id)), 'STALE_REVISION')
        const secondaryDiagnoses = secondaryDiagnosisSnapshots(catalog, code, input.secondaryDiagnosisIds)
        requireFact(!input.allowReorder || pkg.sequence === 'FLEXIBLE', 'REORDER_FORBIDDEN')
        requireFact(course.status === 'PENDING_INITIAL_EXAM' || course.total === input.total, 'STALE_REVISION')
        const items = []
        for (const procedureId of pkg.procedureIds) {
          const method = catalog.methods.find((m) => m.procedureId === procedureId)
          requireFact(method && (await d.resources.procedurePair(tx, procedureId, method.id, false)), 'STALE_REVISION')
          items.push({
            orderItemId: d.uid(),
            procedureId,
            procedureVersionId: method.id,
            requestedOrder: items.length + 1,
            method,
            dependsOn: []
          })
        }
        const primaryGroupId = input.primaryGroupId ?? (external ? (currentCategoryId ?? undefined) : undefined)
        requireFact(!primaryGroupId || catalog.primaryGroups?.some((g) => g.id === primaryGroupId), 'INVALID_DATA')
        const oldGroup = currentCategoryId
        const changingGroup = !!(oldGroup && primaryGroupId && primaryGroupId !== oldGroup)
        let categoryAssessment = input.approved?.category ?? undefined
        if (categoryAssessment) {
          requireFact(
            categoryAssessment.patientId === v.patientId &&
              categoryAssessment.courseId === course.id &&
              categoryAssessment.categoryId === oldGroup &&
              (categoryAssessment.confirmation?.categoryId ?? categoryAssessment.categoryId) === primaryGroupId,
            'STALE_REVISION'
          )
        }
        if (input.categoryReview) {
          await d.security.require(tx, user.actor, 'category:review')
          requireFact(oldGroup && input.categoryReview.expectedGroupId === oldGroup && primaryGroupId, 'STALE_REVISION')
          categoryAssessment = recordCategoryDecision(
            { patientId: v.patientId, courseId: course.id, categoryId: oldGroup },
            primaryGroupId,
            { accountId: user.actor, employeeId: input.employeeId, mayReviewCategory: true },
            input.categoryReview,
            state.now
          )
        }
        requireFact(
          !changingGroup || categoryAssessment?.confirmation?.categoryId === primaryGroupId,
          'CATEGORY_REVIEW_REQUIRED'
        )
        requireFact(!!input.runWithDirect === !!input.overlapRuleId, 'INVALID_DATA')
        let runWithDirect: Pair | undefined
        if (input.runWithDirect) {
          const [a, b] = input.runWithDirect
          const pair = orderedPair(items, input.runWithDirect, (item) => item.procedureId)
          const [machine, direct] = pair
          const rule = phaseApproval(catalog, policy.concurrentPairs, pkg, pair, input)
          requireFact(
            a !== b &&
              machine?.procedureId === a &&
              direct?.procedureId === b &&
              machine.method.steps.map((s) => s.stepKind).join(',') === 'SETUP_DIRECT,MACHINE_RUN,CLOSEOUT' &&
              direct.method.steps.length === 1 &&
              direct.method.steps[0]?.stepKind === 'DIRECT' &&
              rule &&
              !input.allowReorder,
            'INVALID_DATA'
          )
          runWithDirect = [machine.orderItemId, direct.orderItemId]
        }
        requireFact(
          evaluateOrder(chart.history, items, policy, state.now).every((r) => r.allowed),
          'PROCEDURE_LIMIT'
        )
        const subject = diagnosisTarget(v, historyRevision, code)
        let decision: ClinicalReview | null = input.approved?.diagnosis ?? null
        if (review.required && !decision) {
          await d.security.require(tx, user.actor, 'diagnosis:review')
          requireFact(
            input.review &&
              input.review.decision === (code.code === chart.diagnoses[0]?.primaryCode ? 'CONTINUE' : 'ADJUST'),
            'DIAGNOSIS_REVIEW'
          )
          decision = { ...input.review, ...subject, actor: user.actor, reviewedAt: state.now }
        } else requireFact(input.review === null, 'STALE_REVISION')
        requireFact(!decision || review.required, 'STALE_REVISION')
        requireFact(
          diagnosisReview(chart.diagnoses, subject, decision, policy.reviewAfter, state.now).allowed,
          'DIAGNOSIS_REVIEW'
        )
        const { confirmed } = confirmDiagnosis(
          chart.current,
          {
            id: d.uid(),
            patientId: v.patientId,
            catalogId: code.id,
            code: code.code,
            actor: user.actor,
            employeeId: input.employeeId,
            effectiveFrom: state.now,
            effectiveTo: null,
            source: input.source,
            reason: input.clinicalReason
          },
          state.now
        )
        const active: Course =
          course.status === 'ACTIVE' ? course : { ...course, status: 'ACTIVE', total: input.total, packageId: pkg.id }
        const completed = held ? exam(v, 'END_INCOMPLETE', course.id) : v
        const next = queue(completed, active, state.now, {
          visitId: v.id,
          verified: true,
          externalVerified: external,
          procedureIds: pkg.procedureIds,
          reorderPermission: input.allowReorder
        })
        if (held && input.exam) {
          requireFact(state.now >= held.started, 'INVALID_CLOCK')
          await repo.finish(completed, held, state.now, user.actor, input.exam.result.trim())
        }
        const orderId = d.uid()
        const nextOrder = nextBasis(input.basis ?? null, input.orderScope, { orderId, version: 1 })
        const temporary = nextOrder.orderId !== orderId
        // A temporary change to procedures must not retire the still effective diagnosis.
        if (temporary)
          requireFact(
            chart.current?.catalogId === code.id &&
              (!primaryGroupId || primaryGroupId === (currentCategoryId ?? input.basis?.primaryGroupId)),
            'RECHECK_REQUIRED'
          )
        await d.orders.save(tx, {
          ...(input.orderScope ? { orderScope: input.orderScope } : {}),
          ...(temporary ? { resumeOrder: nextOrder } : {}),
          ...(input.draftVersion ? { draftVersion: input.draftVersion } : {}),
          ...(runWithDirect ? { runWithDirect } : {}),
          visit: next.visit,
          orderId,
          pkg,
          items,
          sequence: next.sequence,
          policyVersion: policy.version,
          ...(primaryGroupId ? { primaryGroupId } : {}),
          ...(input.overlapRuleId ? { overlapRuleId: input.overlapRuleId } : {}),
          ...(categoryAssessment ? { categoryAssessment } : {}),
          ...(template ? { template } : {}),
          diagnosis: confirmed,
          previousId: confirmed.supersedesId,
          code,
          secondaryDiagnoses,
          review: decision,
          total: input.total,
          external
        })
        if (categoryAssessment && !input.approved)
          await d.security.record(tx, {
            actor: user.actor,
            entityType: 'visit',
            entity: v.id,
            event: 'PRIMARY_CATEGORY_REVIEWED',
            at: state.now,
            reason: categoryAssessment.reason,
            before: { groupId: categoryAssessment.categoryId },
            after: {
              primaryGroupId,
              outcome: categoryAssessment.decision,
              source: categoryAssessment.source,
              employeeId: input.employeeId,
              policyVersion: policy.version
            }
          })
        return {
          orderId,
          visitId: v.id,
          courseId: course.id,
          status: next.visit.state,
          version: next.visit.version,
          total: input.total,
          sequence: next.sequence,
          policyVersion: policy.version,
          diagnosisId: temporary ? confirmed.supersedesId : confirmed.id,
          reviewed: !!decision,
          ...(categoryAssessment && { categoryDecision: categoryAssessment.decision })
        }
      }
    })
  }
}
