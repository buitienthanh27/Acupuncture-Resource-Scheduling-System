import express from 'express'
import { DomainError } from '../../domain/shared/domain-error.js'
import { z } from 'zod'
import type { TransactionContext as Tx } from '../../domain/shared/transaction-context.js'
import type { FlowApi } from '../../application/contracts/clinical-flow.js'
import type { WithWebSession } from '../../application/use-cases/identity/web-sessions.js'
import type { BoardEvents } from './board-events.js'

const id = z.uuid(),
  version = z.int32().positive(),
  text = z.string().trim().min(1)
const visit = { visitId: id, visitVersion: version }
const exam = { ...visit, examVersion: version }
const orderScope = z.strictObject({ orderId: id, version, duration: z.enum(['VISIT', 'COURSE']) }).optional()
const entry = z.strictObject({
  packageId: id.optional(),
  diagnosisId: id.optional(),
  primaryGroupId: id.optional(),
  procedures: z.array(id).max(32),
  total: version.optional(),
  source: text.max(120).optional()
})
const draft = {
  ...exam,
  orderScope,
  draftVersion: version.optional(),
  result: text.max(500).optional(),
  historyRevision: text.max(128),
  packageId: id.nullable().optional(),
  templateId: id.optional(),
  diagnosisId: id,
  total: version,
  source: text.max(120),
  secondaryDiagnosisIds: z.array(id).max(32).optional(),
  procedures: z.array(id).min(1).max(32).optional(),
  primaryGroupId: id.optional(),
  overlapRuleId: id.optional(),
  runWithDirect: z.tuple([id, id]).optional()
}
const evidence = z.strictObject({ source: text.max(120), reason: text.max(500) })
const record = { ...visit, courseId: id }
const closure = {
  decision: text.max(255),
  outcome: z.enum(['COMPLETE', 'EARLY_STOP', 'TRANSFER']),
  destination: text.max(120).optional()
}
const paper = { ...closure, signedBy: id, signedOn: z.iso.date(), originalSeen: z.literal(true) }
const session = { visitId: id, sessionVersion: version }
const phase = { ...session, stepId: id }
const completeStep = z.strictObject({
  ...phase,
  action: z.literal('COMPLETE_STEP'),
  earlyReason: text.max(300).optional()
})
const manual = {
  revision: z.string().regex(/^\d+$/),
  choice: z.strictObject({
    visit: id,
    bed: id,
    employee: id.nullable(),
    machine: id.nullable(),
    monitor: id.nullable(),
    closer: id.nullable(),
    mover: id.nullable()
  })
}
const identity = {
  birthYear: version.min(1900).max(2100).optional(),
  birthDate: z.iso.date().optional(),
  nationalId: z
    .string()
    .regex(/^\d{12}$/)
    .optional()
}
const command = z.discriminatedUnion('action', [
  z
    .strictObject({
      action: z.literal('CREATE_PATIENT'),
      internalCode: text.max(32).optional(),
      displayName: text.max(120),
      ...identity,
      phone: text.max(30).optional(),
      identityChecked: z.literal(true).optional(),
      unknownYear: z.literal(true).optional(),
      distinctFrom: z.array(z.strictObject({ id, version })).min(1).max(50).optional(),
      reviewProof: z
        .string()
        .regex(/^[\w-]{43}$/)
        .optional()
    })
    .refine((v) => !v.reviewProof || !v.distinctFrom)
    .refine((v) =>
      v.internalCode
        ? !v.identityChecked && !v.unknownYear && !v.distinctFrom && !v.nationalId && !v.birthDate && !v.reviewProof
        : v.identityChecked && !!(v.birthYear || v.birthDate) !== !!v.unknownYear
    ),
  z
    .strictObject({
      action: z.literal('SUPPLEMENT_IDENTITY'),
      patientId: id,
      patientVersion: version,
      ...identity,
      identityChecked: z.literal(true)
    })
    .refine((v) => !!(v.birthYear || v.birthDate || v.nationalId)),
  z.strictObject({
    action: z.literal('CORRECT_PATIENT_NUMBER'),
    patientId: id,
    patientVersion: version,
    nationalId: z.string().regex(/^\d{12}$/),
    identityChecked: z.literal(true),
    reason: z.enum(['ENTRY_ERROR', 'DOCUMENT_MISMATCH'])
  }),
  z.strictObject({
    action: z.literal('CHECK_IN'),
    patientId: id,
    patientVersion: version,
    courseId: id.nullable(),
    courseVersion: version.nullable(),
    windowKey: text.max(48),
    present: z.literal(true),
    deferredFrom: id.optional()
  }),
  z.strictObject({ action: z.literal('INTAKE_GATE'), windowKey: text.max(48), gate: z.enum(['OPEN', 'PAUSED']) }),
  z.strictObject({ ...exam, action: z.literal('ASSIGN_EXAM'), examinerId: id.optional(), deskId: id.optional() }),
  z.strictObject({ ...exam, action: z.literal('START_EXAM') }),
  z.strictObject({
    ...exam,
    action: z.literal('REQUEST_DRAFT'),
    recipientId: id,
    draftVersion: z.int32().nonnegative(),
    entry
  }),
  z.strictObject({ ...exam, action: z.literal('RECALL_DRAFT'), draftVersion: version }),
  z.strictObject({
    ...exam,
    action: z.literal('SUBMIT_DRAFT'),
    draftVersion: version,
    originalSeen: z.literal(true),
    entry
  }),
  z.strictObject({ ...exam, action: z.literal('CLARIFY_DRAFT'), draftVersion: version, reason: text.max(255) }),
  z.strictObject({ ...exam, action: z.literal('FINISH_PENDING'), result: text.max(500) }),
  z
    .strictObject({
      ...draft,
      action: z.literal('SIGN_ORDER'),
      reviewId: id.optional(),
      reviewVersion: version.optional(),
      review: z
        .strictObject({ decision: z.enum(['CONTINUE', 'ADJUST']), source: text.max(120), reason: text.max(500) })
        .optional(),
      categoryReview: evidence.extend({ expectedGroupId: id }).optional()
    })
    .refine((v) => !!v.reviewId === !!v.reviewVersion && (!v.reviewId || (!v.review && !v.categoryReview))),
  z.strictObject({ ...draft, action: z.literal('OPEN_CLINICAL_REVIEW'), note: text.max(500).optional() }),
  z
    .strictObject({
      action: z.literal('DECIDE_CLINICAL_REVIEW'),
      reviewId: id,
      reviewVersion: version,
      outcome: z.enum(['APPROVE', 'RETURN', 'DECLINE']),
      category: evidence.optional(),
      diagnosis: evidence.optional(),
      part: z.enum(['CATEGORY', 'DIAGNOSIS']).optional(),
      reason: text.max(500).optional()
    })
    .refine((v) =>
      v.outcome === 'APPROVE'
        ? !!(v.category || v.diagnosis) && !v.part && !v.reason
        : !!v.part && !!v.reason && !v.category && !v.diagnosis
    ),
  z.strictObject({ ...visit, action: z.literal('DEFER') }),
  z.strictObject({
    ...visit,
    action: z.literal('REVIEW_DEPARTURE'),
    reviewId: id,
    reviewVersion: version,
    confirmed: z.literal(true)
  }),
  z.strictObject({
    ...visit,
    action: z.literal('REQUEST_ORDER_VERIFICATION'),
    kind: z.enum(['FORGOT_BOOK', 'OUTSIDE_ORDER']),
    source: text.max(64)
  }),
  z
    .strictObject({
      ...visit,
      action: z.literal('RESOLVE_ORDER_VERIFICATION'),
      verificationId: id,
      verificationVersion: version,
      decision: z.enum(['REUSE', 'EXAM', 'SIGN']),
      reason: text.max(255),
      sourceOrderId: id.optional(),
      sourceVersion: version.optional(),
      originalSeen: z.literal(true).optional(),
      order: z
        .strictObject({
          orderScope,
          historyRevision: draft.historyRevision,
          packageId: draft.packageId,
          diagnosisId: id,
          total: version,
          primaryGroupId: draft.primaryGroupId,
          procedures: draft.procedures,
          secondaryDiagnosisIds: draft.secondaryDiagnosisIds
        })
        .optional()
    })
    .refine((v) =>
      v.decision === 'REUSE'
        ? !!(v.sourceOrderId && v.sourceVersion) && !v.order
        : !v.sourceOrderId && !v.sourceVersion && (v.decision === 'SIGN') === !!v.order
    ),
  z.strictObject({ ...visit, action: z.literal('CORRECT_OWN_RECEPTION'), reason: text.max(255) }),
  z.strictObject({ ...visit, action: z.literal('RESOLVE_SCREENING') }),
  z.strictObject({
    ...visit,
    action: z.literal('APPROVE_DAY'),
    day: z.iso.date(),
    total: version.min(2),
    reason: text.max(500)
  }),
  z.strictObject({
    ...visit,
    action: z.literal('ACK_OVERRUN'),
    courseVersion: version,
    completed: version,
    total: version,
    reason: text.max(500)
  }),
  z.strictObject({
    ...phase,
    action: z.literal('REPORT_ISSUE'),
    category: z.enum(['REFUSED', 'DEVICE', 'HANDOFF', 'STOP', 'TIME']),
    reason: text.max(300)
  }),
  z.strictObject({ ...session, action: z.literal('ACK_ISSUE'), issueId: id }),
  z.strictObject({
    ...session,
    action: z.literal('INTERRUPT'),
    decision: z.enum(['COUNT', 'PRESERVE']),
    reason: text.max(500)
  }),
  z.strictObject({ ...phase, action: z.literal('HANDOFF'), recipientId: id, reason: text.max(500) }),
  z.strictObject({
    ...session,
    action: z.literal('SUPPLEMENT'),
    orderVersion: version,
    appendVersionIds: z.array(id).min(1).max(32),
    source: text.max(120)
  }),
  z.strictObject({
    ...session,
    action: z.literal('ASSIGN_REMAINDER'),
    operation: z.enum(['HOLD', 'BEGIN', 'CANCEL', 'RECONCILE']).optional(),
    proposal: text.max(128),
    targetBedId: id,
    transferred: z.boolean(),
    reason: text.max(500)
  }),
  z.strictObject({ ...session, action: z.literal('CLEAN_OLD'), reservationId: id }),
  z.strictObject({
    ...visit,
    action: z.literal('REUSE_ORDER'),
    matchedBook: z.literal(true),
    sourceOrderId: id,
    sourceVersion: version
  }),
  z.strictObject({
    action: z.literal('DISPATCH_MODE'),
    revision: manual.revision,
    mode: z.enum(['RECOMMEND_ONLY', 'AUTO_ASSIGN'])
  }),
  z.strictObject({ action: z.literal('RESUME_AUTO'), revision: manual.revision }),
  z.strictObject({ action: z.literal('MANUAL'), ...manual, proposal: text.max(128), reason: text.max(500) }),
  z.strictObject({
    action: z.literal('ALLOCATE'),
    singleVisit: id.optional(),
    revision: z.string().regex(/^\d+$/),
    proposal: text.max(128)
  }),
  z.strictObject({ ...phase, action: z.literal('START_STEP'), recheck: z.literal(true).optional() }),
  z.strictObject({ ...phase, action: z.literal('PAUSE_STEP') }),
  completeStep,
  z.strictObject({
    ...phase,
    action: z.literal('PROXY_COMPLETE'),
    employeeId: id,
    effectiveAt: z.int().positive(),
    reason: text.max(255),
    source: z.enum(['STAFF_REPORT', 'DIRECT_OBSERVATION'])
  }),
  z.strictObject({ ...phase, action: z.literal('RESUME_STEP'), pauseId: id }),
  z.strictObject({ ...phase, action: z.literal('APPROVE_RESUME'), pauseId: id, source: text.max(120) }),
  z.strictObject({ ...session, action: z.enum(['BED_CONTACT', 'VACATE', 'CLEAN']) }),
  z.strictObject({
    ...record,
    ...closure,
    outcome: closure.outcome.optional(),
    action: z.literal('CLOSE_COURSE'),
    courseVersion: version,
    recordRecipient: id
  }),
  z.strictObject({
    ...record,
    ...paper,
    action: z.literal('CLOSE_WITH_PAPER'),
    courseVersion: version,
    recordRecipient: id
  }),
  z.strictObject({
    ...record,
    ...paper,
    action: z.literal('CORRECT_CLOSURE_PAPER'),
    courseVersion: version,
    revision: version,
    reason: text.max(500)
  }),
  z.strictObject({
    ...record,
    action: z.literal('RETURN_CLOSURE_PAPER'),
    recordId: id,
    recordVersion: version,
    revision: version,
    reason: text.max(500)
  }),
  z.strictObject({
    ...record,
    action: z.literal('REVIEW_EXECUTION'),
    recordId: id,
    recordVersion: version,
    reviewId: id,
    confirmed: z.literal(true)
  }),
  z.strictObject({
    ...record,
    action: z.literal('REVIEW_CLOSURE_PAPER'),
    recordId: id,
    recordVersion: version,
    revision: version,
    confirmed: z.literal(true)
  }),
  z.strictObject({ ...record, action: z.literal('ASSIGN_RECORD_CHECK'), courseVersion: version, recordRecipient: id }),
  z.strictObject({
    ...record,
    action: z.literal('RESOLVE_RECORD_CHECK'),
    recordId: id,
    recordVersion: version,
    queryId: id.optional(),
    confirmed: z.literal(true)
  }),
  z.strictObject({
    ...record,
    action: z.literal('REQUEST_DETAIL'),
    item: z.enum(['Chỉ định', 'Kết quả thực hiện', 'Thời gian', 'Thông tin trên giấy']).optional(),
    recordId: id,
    recordVersion: version,
    reason: text.max(500)
  }),
  z.strictObject({ ...record, action: z.literal('SUBMIT_DETAIL'), queryId: id, reply: text.max(500) }),
  z.strictObject({
    ...record,
    action: z.literal('COMPLETE_RECORD'),
    queryId: id.optional(),
    recordId: id,
    recordVersion: version,
    confirmed: z.literal(true),
    discharge: z.literal(true).optional()
  }),
  z.strictObject({
    ...record,
    action: z.literal('DISCHARGE'),
    recordId: id,
    recordVersion: version,
    confirmed: z.literal(true)
  })
])
const body = z.strictObject({ expectedRecoveryEpoch: id, expectedConfigVersion: version, command })
const intakeBody = body.extend({
  next: z
    .discriminatedUnion('action', [
      z.strictObject({ action: z.literal('CHECK_IN'), key: id, present: z.literal(true), windowKey: text.max(48) }),
      z.strictObject({
        action: z.literal('REUSE_ORDER'),
        key: id,
        matchedBook: z.literal(true),
        sourceOrderId: id,
        sourceVersion: version
      })
    ])
    .optional()
})

// Bind the object in the URL to the command before opening an authenticated transaction.
function endpoint(c: z.infer<typeof command>) {
  switch (c.action) {
    case 'REQUEST_DRAFT':
    case 'RECALL_DRAFT':
    case 'SUBMIT_DRAFT':
    case 'CLARIFY_DRAFT':
      return '/visits/' + c.visitId + '/drafts'
    case 'ASSIGN_EXAM':
      return '/visits/' + c.visitId + '/assign-examiner'
    case 'SIGN_ORDER':
    case 'REUSE_ORDER':
      return '/visits/' + c.visitId + '/confirm-order'
    case 'CLOSE_COURSE':
      return '/courses/' + c.courseId + '/close'
    case 'CLOSE_WITH_PAPER':
    case 'CORRECT_CLOSURE_PAPER':
    case 'RETURN_CLOSURE_PAPER':
    case 'REVIEW_CLOSURE_PAPER':
      return '/courses/' + c.courseId + '/closure-paper'
    case 'REQUEST_DETAIL':
      return '/courses/' + c.courseId + '/issues'
    case 'SUBMIT_DETAIL':
      return '/courses/' + c.courseId + '/issues/' + c.queryId + '/resubmit'
    case 'COMPLETE_RECORD':
      return '/courses/' + c.courseId + (c.queryId ? '/issues/' + c.queryId + '/verify' : '/complete-record')
    case 'REVIEW_EXECUTION':
      return '/courses/' + c.courseId + '/review-execution'
    case 'DISCHARGE':
      return '/courses/' + c.courseId + '/discharge'
    default:
      return '/flow'
  }
}

export function clinicalRoutes(flow: FlowApi<Tx>, sessions: WithWebSession, events: BoardEvents) {
  const router = express.Router({ strict: true, caseSensitive: true })
  const json = express.json({ limit: '12kb' })
  const exitBody = body.extend({ command: completeStep })
  router.post('/flow/completion-exit', json, async (req, res) => {
    const key = id.parse(req.get('Idempotency-Key'))
    const { command, ...stamp } = exitBody.parse(req.body)
    await sessions.prepareExit({ ...res.locals.credential, action: 'COMPLETE_STEP' }, key, (tx, actor, stationId) =>
      flow.prepareExit(tx, { ...actor, stationId }, { ...command, ...stamp, key })
    )
    res.sendStatus(204)
  })
  router.get('/flow/completion-exit/:id', async (req, res) => {
    const key = id.parse(req.params.id)
    const status = await sessions.execute(
      { ...res.locals.credential, action: 'COMPLETE_STEP' },
      false,
      (tx, actor, s) => flow.exitResult(tx, { ...actor, stationId: s.stationId }, key)
    )
    res.json({ status })
  })
  router.post('/flow/completion-exit/:id/confirm', json, async (req, res) => {
    const key = id.parse(req.params.id)
    z.strictObject({}).parse(req.body)
    const result = await sessions.finishExit(
      { ...res.locals.credential, action: 'COMPLETE_STEP' },
      key,
      (tx, actor, stationId) => flow.finishExit(tx, { ...actor, stationId }, key)
    )
    if (result.changed) events.publish()
    res.locals.browser.clear()
    res.sendStatus(204)
  })
  router.get('/clinical-reviews', async (_req, res) => {
    res.json(
      await sessions.execute({ ...res.locals.credential, action: 'READ_DETAIL' }, false, (tx, actor, s) =>
        flow.reviews(tx, { ...actor, stationId: s.stationId })
      )
    )
  })
  router.get('/clinical-reviews/orders/:id', async (req, res) => {
    const requestId = id.parse(req.params.id)
    res.json(
      await sessions.execute({ ...res.locals.credential, action: 'VERIFY_EXTERNAL_ORDER' }, false, (tx, actor, s) =>
        flow.orderVerification(tx, { ...actor, stationId: s.stationId }, requestId)
      )
    )
  })
  router.post(['/flow/intake', '/flow/intake-result'], json, async (req, res) => {
    const key = id.parse(req.get('Idempotency-Key'))
    const { command, next, ...stamp } = intakeBody.parse(req.body)
    const write = req.path === '/flow/intake'
    if (command.action !== 'CREATE_PATIENT' && command.action !== 'CHECK_IN' && command.action !== 'REUSE_ORDER')
      throw new DomainError('INVALID_DATA')
    const first = { ...command, ...stamp, key }
    if (!next) {
      if (write) throw new DomainError('INVALID_DATA')
      res.json(
        await sessions.execute({ ...res.locals.credential, action: command.action }, true, (tx, actor, s) =>
          flow.intakeResult(tx, { ...actor, stationId: s.stationId }, first)
        )
      )
      return
    }
    const result = await flow.intakeSteps(first, next, write, async (step, apply, alsoRequire) => {
      const response = await sessions.execute(
        { ...res.locals.credential, action: step.action },
        true,
        async (tx, actor, s) => {
          if (actor.position !== 'RECEPTION' || (actor.actions && !actor.actions.includes(alsoRequire)))
            throw new DomainError('FORBIDDEN')
          const viewer = { ...actor, stationId: s.stationId }
          if (apply) return { status: 'RECORDED' as const, ...(await flow.change(tx, viewer, step)) }
          return { ...(await flow.intakeResult(tx, viewer, step)), changed: false }
        }
      )
      if (response.changed) events.publish()
      return response
    })
    res.json(result)
  })
  router.post('/flow/manual-preview', json, async (req, res) => {
    const input = z.strictObject(manual).parse(req.body)
    res.json(
      await sessions.execute({ ...res.locals.credential, action: 'ALLOCATE' }, true, (tx, actor, s) =>
        flow.manual(tx, { ...actor, stationId: s.stationId }, input)
      )
    )
  })
  router.post('/patients/today', json, async (req, res) => {
    const input = z
      .strictObject({
        filter: z.enum(['OPEN', 'COMPLETED', 'LEFT', 'RETURNING', 'ALL']).default('OPEN'),
        offset: z.int32().nonnegative().default(0)
      })
      .parse(req.body)
    res.json(
      await sessions.execute({ ...res.locals.credential, action: 'READ_DETAIL' }, true, (tx, actor, s) =>
        flow.today(tx, { ...actor, stationId: s.stationId }, input)
      )
    )
  })
  router.post('/patients/duplicate-review', json, async (req, res) => {
    const input = z
      .strictObject({
        displayName: text.max(120),
        phone: text.max(30).optional(),
        ...identity,
        qrVersion: version.optional(),
        cursor: z
          .string()
          .regex(/^[\da-f-]{36}\.[\w-]{43}\.[\w-]{43}$/)
          .optional()
      })
      .parse(req.body)
    res.json(
      await sessions.execute({ ...res.locals.credential, action: 'LOOKUP' }, true, (tx, actor, s) =>
        flow.duplicates(tx, { ...actor, stationId: s.stationId }, input)
      )
    )
  })
  router.post('/patients/lookup', json, async (req, res) => {
    const { term } = z.strictObject({ term: text.max(120) }).parse(req.body)
    res.json(
      await sessions.execute({ ...res.locals.credential, action: 'LOOKUP' }, true, (tx, actor, s) =>
        flow.search(tx, { ...actor, stationId: s.stationId }, term)
      )
    )
  })
  router.post('/patients/directory', json, async (req, res) => {
    const { term, ...page } = z
      .strictObject({
        term: z.string().trim().max(120).default(''),
        afterCode: text.max(32).optional(),
        offset: z.int32().nonnegative().default(0),
        limit: version.max(50).default(25)
      })
      .refine((p) => !p.afterCode || !p.offset)
      .parse(req.body)
    res.json(
      await sessions.execute({ ...res.locals.credential, action: 'LOOKUP' }, true, (tx, actor, s) =>
        flow.search(tx, { ...actor, stationId: s.stationId }, term, page)
      )
    )
  })
  router.post('/patients/book-preview', json, async (req, res) => {
    const query = z
      .strictObject({ patientId: id, patientVersion: version, courseId: id, courseVersion: version })
      .parse(req.body)
    res.json(
      await sessions.execute({ ...res.locals.credential, action: 'LOOKUP' }, true, (tx, actor, s) =>
        flow.book(tx, { ...actor, stationId: s.stationId }, query)
      )
    )
  })
  router.post('/patients/activity', json, async (req, res) => {
    const query = z
      .strictObject({
        patientId: id,
        visitId: id.optional(),
        from: z.iso.date(),
        to: z.iso.date(),
        offset: z.int32().nonnegative().default(0),
        limit: version.max(50).default(25)
      })
      .parse(req.body)
    res.json(
      await sessions.execute({ ...res.locals.credential, action: 'LOOKUP' }, true, (tx, actor, s) =>
        flow.activity(tx, { ...actor, stationId: s.stationId }, query)
      )
    )
  })
  router.get('/patients/treatment-follow-up', async (req, res) => {
    const { afterDay, afterCourse, ...range } = z
      .strictObject({
        filter: z.enum(['ALL', 'STARTED', 'NOT_STARTED']).default('ALL'),
        from: z.iso.date(),
        to: z.iso.date(),
        limit: z.coerce.number().int().min(1).max(50).default(25),
        afterDay: z.iso.date().optional(),
        afterCourse: id.optional()
      })
      .refine((q) => !!q.afterDay === !!q.afterCourse)
      .parse(req.query)
    const query = { ...range, ...(afterDay && afterCourse ? { after: { day: afterDay, courseId: afterCourse } } : {}) }
    res.set('Cache-Control', 'no-store')
    res.json(
      await sessions.execute({ ...res.locals.credential, action: 'TRACK_OPEN_COURSES' }, false, (tx, actor, s) =>
        flow.tracking(tx, { ...actor, stationId: s.stationId }, query)
      )
    )
  })
  router.get(['/flow', '/flow/:visitId'], async (req, res) => {
    const visitId = id.optional().parse(req.params.visitId)
    res.json(
      await sessions.execute({ ...res.locals.credential, action: 'READ_DETAIL' }, false, (tx, actor, s) =>
        flow.read(tx, { ...actor, stationId: s.stationId }, visitId)
      )
    )
  })
  router.get('/courses/follow-up', async (_req, res) => {
    res.json(
      await sessions.execute({ ...res.locals.credential, action: 'READ_DETAIL' }, false, (tx, actor, s) => {
        if (actor.position !== 'DOCTOR') throw new DomainError('FORBIDDEN')
        return flow.read(tx, { ...actor, stationId: s.stationId })
      })
    )
  })
  router.get('/courses/closure-work', async (req, res) => {
    const code = text.max(32).parse(req.query.code)
    res.json(
      await sessions.execute({ ...res.locals.credential, action: 'READ_DETAIL' }, false, (tx, actor, s) =>
        flow.closureWork(tx, { ...actor, stationId: s.stationId }, code)
      )
    )
  })
  router.post(
    [
      '/flow',
      '/visits/:id/drafts',
      '/visits/:id/assign-examiner',
      '/visits/:id/confirm-order',
      '/courses/:id/close',
      '/courses/:id/closure-paper',
      '/courses/:id/review-execution',
      '/courses/:id/issues',
      '/courses/:id/issues/:issueId/resubmit',
      '/courses/:id/issues/:issueId/verify',
      '/courses/:id/complete-record',
      '/courses/:id/discharge'
    ],
    json,
    async (req, res) => {
      const key = id.parse(req.get('Idempotency-Key'))
      const { command, ...stamp } = body.parse(req.body)
      if (req.path !== endpoint(command)) throw new DomainError('INVALID_DATA')
      const action =
        command.action === 'MANUAL' || command.action === 'ASSIGN_REMAINDER'
          ? 'ALLOCATE'
          : command.action === 'SUPPLEMENT' ||
              command.action === 'RESOLVE_SCREENING' ||
              command.action === 'OPEN_CLINICAL_REVIEW'
            ? 'SIGN_ORDER'
            : command.action === 'CLARIFY_DRAFT'
              ? 'SUBMIT_DRAFT'
              : command.action === 'RECALL_DRAFT'
                ? 'REQUEST_DRAFT'
                : command.action === 'DECIDE_CLINICAL_REVIEW'
                  ? [
                      'READ_DETAIL',
                      ...(command.category || command.part === 'CATEGORY' ? ['REVIEW_CATEGORY'] : []),
                      ...(command.diagnosis || command.part === 'DIAGNOSIS' ? ['REVIEW_DIAGNOSIS'] : [])
                    ]
                  : command.action === 'REVIEW_DEPARTURE'
                    ? 'DEFER'
                    : command.action === 'RESOLVE_ORDER_VERIFICATION'
                      ? 'VERIFY_EXTERNAL_ORDER'
                      : command.action === 'RESOLVE_RECORD_CHECK' ||
                          command.action === 'REVIEW_EXECUTION' ||
                          command.action === 'RETURN_CLOSURE_PAPER' ||
                          command.action === 'REVIEW_CLOSURE_PAPER'
                        ? 'COMPLETE_RECORD'
                        : command.action === 'CLEAN_OLD'
                          ? 'CLEAN'
                          : command.action
      const result = await sessions.execute({ ...res.locals.credential, action }, true, (tx, actor, s) =>
        flow.change(tx, { ...actor, stationId: s.stationId }, { ...command, ...stamp, key })
      )
      if (result.changed) events.publish()
      res.json(result.receipt)
    }
  )
  return router
}
