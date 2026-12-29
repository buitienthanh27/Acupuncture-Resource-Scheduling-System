import express, { type ErrorRequestHandler, type RequestHandler } from 'express'
import { z } from 'zod'
import { mountHistory, type HistoryApi } from './history-import.js'
import type { ReadPatientTimeline, ConfirmPatientDiagnosis } from '../../application/use-cases/treatments/diagnoses.js'
import type { GetMethodEligibility } from '../../application/use-cases/treatments/eligibility.js'
import type { ReadOrderReview, ReviewOrder } from '../../application/use-cases/treatments/review-order.js'
import type { ReadOrderOptions, ConfirmOrder } from '../../application/use-cases/treatments/orders.js'
import type { ReadIntakeDesk } from '../../application/use-cases/patients/read-desk.js'
import type {
  StartInitialExam,
  FinishExamPendingDetails,
  RequireInitialExam
} from '../../application/use-cases/examinations/initial-exams.js'
import type { AcknowledgeCourseOverrun, CloseCourse } from '../../application/use-cases/treatments/courses.js'
import type { ConfirmPresence, ReleaseWaitingBed } from '../../application/use-cases/patients/desk-actions.js'
import type { CheckInPatientVisit, CancelWaitingVisit } from '../../application/use-cases/patients/visits.js'
import type { ToggleIntakeGate, ExtendIntake, RevokeIntake } from '../../application/use-cases/patients/windows.js'
import type { Identity, Receipt } from '../../application/ports/clinical/intake.js'
import { csvHeader, type ImportPatientsCsv } from '../../application/use-cases/patients/import-patients.js'
import { DomainError } from '../../domain/shared/domain-error.js'
import type {
  CreatePatient,
  ReadPatient,
  SearchPatient,
  UpdatePatient
} from '../../application/use-cases/patients/patients.js'

const field = (length: number) => z.string().trim().min(1).max(length)
const record = z.strictObject({
  internalCode: field(32),
  displayName: field(120),
  externalRefCode: field(64).optional(),
  birthYear: z.int32().optional(),
  gender: z.enum(['FEMALE', 'MALE', 'OTHER']).optional(),
  phone: field(32).optional(),
  notesOperational: field(500).optional()
})
const envelope = z.strictObject({
  expectedConfigVersion: z.int32().positive(),
  expectedRecoveryEpoch: z.uuid(),
  data: z.unknown(),
  reason: field(255)
})

interface Handlers {
  history: HistoryApi
  timeline: ReadPatientTimeline
  diagnosis: ConfirmPatientDiagnosis
  eligibility: GetMethodEligibility
  readReview: ReadOrderReview
  review: ReviewOrder
  options: ReadOrderOptions
  confirm: ConfirmOrder
  desk: ReadIntakeDesk
  start: StartInitialExam
  finish: FinishExamPendingDetails
  requireExam: RequireInitialExam
  release: ReleaseWaitingBed
  presence: ConfirmPresence
  acknowledge: AcknowledgeCourseOverrun
  close: CloseCourse
  checkIn: CheckInPatientVisit
  leave: CancelWaitingVisit
  gate: ToggleIntakeGate
  extend: ExtendIntake
  revoke: RevokeIntake
  csv: ImportPatientsCsv
  create: CreatePatient
  update: UpdatePatient
  search: SearchPatient
  read: ReadPatient
}
export function patientRouter(
  api: Handlers,
  authenticate: () => Promise<string | null>,
  denied: (id: string) => Promise<void>
) {
  const router = express.Router()
  const auth: RequestHandler = async (_req, res, next) => {
    const actor = await authenticate()
    if (!actor) throw new DomainError('UNAUTHENTICATED')
    res.locals.actor = actor
    next()
  }
  mountHistory(router, auth, api.history)
  router.get('/patients', auth, async (req, res) => {
    const query = field(120).parse(req.query.q)
    res.json({ value: await api.search.execute(res.locals.actor, query) })
  })
  router.get('/patients/import-csv/template', auth, (_req, res) => {
    res
      .attachment('ClinicFlow-Patients.csv')
      .type('text/csv')
      .send('\uFEFF' + csvHeader + '\r\n')
  })
  router.post('/patients/import-csv', auth, express.json({ limit: '2mb' }), async (req, res) => {
    const { expectedConfigVersion, expectedRecoveryEpoch, reason, data } = envelope.parse(req.body)
    const input = z
      .discriminatedUnion('dryRun', [
        z.strictObject({ dryRun: z.literal(true), csv: z.string().min(1) }),
        z.strictObject({ dryRun: z.literal(false), csv: z.string().min(1), previewId: field(64) })
      ])
      .parse(data)
    const key = input.dryRun ? '' : field(128).parse(req.get('Idempotency-Key'))
    res.json(
      await api.csv.execute(
        { actor: res.locals.actor, epoch: expectedRecoveryEpoch, expectedConfigVersion, reason, key },
        input
      )
    )
  })
  router.get('/patients/:id', auth, async (req, res) => {
    res.json({ value: await api.read.execute(res.locals.actor, z.uuid().parse(req.params.id)) })
  })
  const write: RequestHandler = async (req, res) => {
    const { expectedConfigVersion, expectedRecoveryEpoch, reason, data } = envelope.parse(req.body)
    const user = {
      actor: res.locals.actor,
      key: field(128).parse(req.get('Idempotency-Key')),
      epoch: expectedRecoveryEpoch,
      expectedConfigVersion,
      reason
    }
    if (req.method === 'POST') res.json(await api.create.execute(user, record.parse(data)))
    else {
      const { expectedVersion, ...patient } = record.extend({ expectedVersion: z.int32().positive() }).parse(data)
      res.json(await api.update.execute(user, { id: z.uuid().parse(req.params.id), expectedVersion }, patient))
    }
  }
  const json = express.json({ limit: '12kb' })
  const command = (
    method: 'patch' | 'post',
    path: string,
    run: (user: Identity, raw: unknown, id: unknown) => Promise<Receipt>
  ) => {
    router[method](path, auth, json, async (req, res) => {
      const { expectedConfigVersion, expectedRecoveryEpoch, reason, data } = envelope.parse(req.body)
      const key = field(128).parse(req.get('Idempotency-Key'))
      res.json(
        await run(
          { actor: res.locals.actor, key, epoch: expectedRecoveryEpoch, expectedConfigVersion, reason },
          data,
          req.params.id
        )
      )
    })
  }
  router.get('/intake', auth, async (req, res) => {
    const term = z.string().trim().max(120).default('').parse(req.query.q)
    res.json({ value: await api.desk.execute(res.locals.actor, term) })
  })
  for (const kind of ['courses', 'diagnoses', 'recent'] as const) {
    router.get('/patients/:id/' + kind, auth, async (req, res) => {
      res.json({ value: await api.timeline.execute(res.locals.actor, z.uuid().parse(req.params.id), kind) })
    })
  }
  router.get('/patients/:id/method-eligibility', auth, async (req, res) => {
    res.json({
      value: await api.eligibility.execute(res.locals.actor, z.uuid().parse(req.params.id), [
        z.uuid().parse(req.query.procedureId)
      ])
    })
  })
  const diagnosis = z.strictObject({
    patientVersion: z.int32().positive(),
    diagnosisId: z.uuid(),
    employeeId: z.uuid(),
    source: field(120),
    clinicalReason: field(500)
  })
  command('post', '/patients/:id/diagnoses', (u, v, id) =>
    api.diagnosis.execute(u, {
      ...diagnosis.parse(v),
      patientId: z.uuid().parse(id),
      prior: null
    })
  )
  command('post', '/patient-diagnoses/:id/supersede', (u, v, id) => {
    const { version, ...data } = diagnosis.extend({ patientId: z.uuid(), version: z.int32().positive() }).parse(v)
    return api.diagnosis.execute(u, { ...data, prior: { id: z.uuid().parse(id), version } })
  })
  const course = z.strictObject({ patientId: z.uuid(), courseVersion: z.int32().positive() })
  const target = course.extend({ courseId: z.uuid(), version: z.int32().positive() })
  router.get('/visits/:id/order-options', auth, async (req, res) => {
    res.json({
      value: await api.options.execute(
        res.locals.actor,
        z.uuid().parse(req.query.patientId),
        z.uuid().parse(req.params.id)
      )
    })
  })
  router.get('/visits/:id/order-review', auth, async (req, res) => {
    res.json({
      value: await api.readReview.execute(
        res.locals.actor,
        z.uuid().parse(req.query.patientId),
        z.uuid().parse(req.params.id)
      )
    })
  })
  command('post', '/visits/:id/review-order', (u, v, id) =>
    api.review.execute(u, {
      visitId: z.uuid().parse(id),
      ...target
        .extend({
          historyRevision: field(128),
          orderVersion: z.int32().positive(),
          source: field(120),
          clinicalReason: field(500),
          replacements: z.array(z.strictObject({ itemId: z.uuid(), versionId: z.uuid() })),
          scope: z.array(z.uuid()).min(1),
          approve: z.array(z.tuple([z.uuid(), z.uuid()])),
          decision: z.enum(['CONTINUE', 'ADJUST']).nullable()
        })
        .parse(v)
    })
  )
  const order = target.extend({
    historyRevision: field(128),
    packageId: z.uuid(),
    total: z.int32().positive(),
    employeeId: z.uuid(),
    diagnosisId: z.uuid(),
    source: field(120),
    clinicalReason: field(500),
    allowReorder: z.boolean(),
    externalVerified: z.boolean(),
    review: z
      .strictObject({ decision: z.enum(['CONTINUE', 'ADJUST']), reason: field(500), source: field(120) })
      .nullable()
  })
  const complete = order.extend({ exam: z.strictObject({ examId: z.uuid(), result: field(1500) }).optional() })
  for (const route of ['confirm-order', 'complete-order']) {
    command('post', '/visits/:id/' + route, (u, v, id) =>
      api.confirm.execute(u, { visitId: z.uuid().parse(id), ...complete.parse(v) })
    )
  }
  command('post', '/visits/:id/diagnosis-review', (u, v, id) =>
    api.confirm.execute(u, {
      visitId: z.uuid().parse(id),
      ...complete.extend({ review: order.shape.review.unwrap() }).parse(v)
    })
  )
  command('post', '/courses/:id/confirm-total', (u, v, id) =>
    api.confirm.execute(u, {
      courseId: z.uuid().parse(id),
      confirmTotal: true,
      ...complete.omit({ courseId: true }).extend({ visitId: z.uuid() }).parse(v)
    })
  )
  const exam = target.extend({ visitId: z.uuid() })
  command('post', '/initial-exams/:id/start', (u, v, id) =>
    api.start.execute(u, {
      examId: z.uuid().parse(id),
      ...exam.extend({ examDeskId: z.uuid(), examinerId: z.uuid() }).parse(v)
    })
  )
  command('post', '/initial-exams/:id/complete', (u, v, id) =>
    api.finish.execute(u, { examId: z.uuid().parse(id), ...exam.extend({ result: field(1500) }).parse(v) })
  )
  command('post', '/visits/:id/verify-external-order', (u, v, id) => {
    const input = z
      .discriminatedUnion('decision', [
        target.extend({ decision: z.literal('REQUIRE_EXAM') }),
        order.extend({ decision: z.literal('VERIFY'), externalVerified: z.literal(true) })
      ])
      .parse(v)
    if (input.decision === 'VERIFY') return api.confirm.execute(u, { visitId: z.uuid().parse(id), ...input })
    return api.requireExam.execute(u, { visitId: z.uuid().parse(id), ...input })
  })
  command('post', '/visits/:id/release-unused', (u, v, id) =>
    api.release.execute(u, {
      visitId: z.uuid().parse(id),
      ...target
        .extend({
          sessionId: z.uuid(),
          bedId: z.uuid(),
          unused: z.literal(true),
          action: z.enum(['ABSENT', 'DEFER', 'CANCEL'])
        })
        .parse(v)
    })
  )
  for (const path of ['temporary-absence', 'return'] as const) {
    command('post', '/visits/:id/' + path, (u, v, id) =>
      api.presence.execute(
        u,
        { visitId: z.uuid().parse(id), ...target.extend({ confirmed: z.literal(true) }).parse(v) },
        path === 'return' ? 'RETURN' : 'ABSENT'
      )
    )
  }
  command('post', '/visits/:id/ack-course-overrun', (u, v, id) =>
    api.acknowledge.execute(u, {
      visitId: z.uuid().parse(id),
      ...target.extend({ completed: z.int32().nonnegative(), total: z.int32().positive() }).parse(v)
    })
  )
  command('post', '/courses/:id/close', (u, v, id) =>
    api.close.execute(u, { courseId: z.uuid().parse(id), ...course.parse(v) })
  )
  const window = z.strictObject({ windowKey: field(48) })
  command('patch', '/intake/gate', (u, v) =>
    api.gate.execute(u, window.extend({ gate: z.enum(['OPEN', 'PAUSED']) }).parse(v))
  )
  command('post', '/intake/extensions', (u, v) =>
    api.extend.execute(
      u,
      window
        .extend({
          until: z.iso.datetime({ offset: true }).transform((s) => Date.parse(s))
        })
        .parse(v)
    )
  )
  command('post', '/intake/extensions/revoke', (u, v) => api.revoke.execute(u, window.parse(v)))
  command('post', '/intake/check-in', (u, v) =>
    api.checkIn.execute(
      u,
      window
        .extend({
          patientId: z.uuid(),
          patientVersion: z.int32().positive(),
          present: z.literal(true),
          courseId: z.uuid().nullable(),
          courseVersion: z.int32().positive().nullable(),
          external: z.boolean(),
          deferredFrom: z.uuid().optional()
        })
        .parse(v)
    )
  )
  command('post', '/visits/:id/cancel-waiting', (u, v, id) =>
    api.leave.execute(u, {
      visitId: z.uuid().parse(id),
      ...z
        .strictObject({
          patientId: z.uuid(),
          version: z.int32().positive(),
          action: z.enum(['CANCEL', 'DEFER']),
          confirmed: z.literal(true)
        })
        .parse(v)
    })
  )
  router.post('/patients', auth, json, write)
  router.patch('/patients/:id', auth, json, write)
  const errors: ErrorRequestHandler = async (err, _req, res, next) => {
    const invalid = err instanceof z.ZodError || err?.type === 'entity.parse.failed' || err?.type === 'entity.too.large'
    if (!invalid && !(err instanceof DomainError)) return next(err)
    const code = invalid ? 'INVALID_DATA' : err.code
    if (code === 'FORBIDDEN') await denied(res.locals.requestId)
    const statuses: Record<string, number> = {
      UNAUTHENTICATED: 401,
      FORBIDDEN: 403,
      NOT_FOUND: 404,
      RECOVERY_REQUIRED: 409,
      PROCEDURE_LIMIT: 409,
      ORDER_PROCEDURE_LIMIT: 409,
      HISTORY_REVIEW: 409,
      DIAGNOSIS_REVIEW: 409,
      POLICY_UNAVAILABLE: 409,
      EXAMINER_UNAVAILABLE: 409,
      EXAM_TOO_LATE: 409,
      RESOURCE_CONFLICT: 409,
      COURSE_WORK_OPEN: 409,
      INVALID_EXAM_TRANSITION: 409,
      INVALID_ABSENCE: 409,
      INVALID_RETURN: 409,
      INACTIVE_COURSE: 409,
      ACTIVE_VISIT: 409,
      INTAKE_CLOSED: 409,
      OUTSIDE_WINDOW: 409,
      INVALID_DEFERRAL: 409,
      NOT_WAITING: 409,
      BED_USE_UNVERIFIED: 409,
      PATIENT_UNAVAILABLE: 409,
      STALE_REVISION: 409,
      STALE_PREVIEW: 409,
      IDENTITY_CONFLICT: 409,
      REVIEW_DUPLICATE: 409,
      IDEMPOTENCY_KEY_REUSED: 409,
      DATASET_MISMATCH: 503,
      CATALOG_UNAVAILABLE: 503
    }
    const message =
      code === 'REVIEW_DUPLICATE'
        ? 'Trùng tên và số điện thoại. Hãy đối chiếu hồ sơ trước khi tiếp tục.'
        : code === 'IDENTITY_CONFLICT'
          ? 'Kiểm tra lại mã hồ sơ hoặc mã tham chiếu.'
          : 'Chưa thể xử lý hồ sơ. Hãy kiểm tra lại.'
    res.status(statuses[code] ?? 422).json({ error: { code, message, details: [] }, requestId: res.locals.requestId })
  }
  router.use(errors)
  return router
}
