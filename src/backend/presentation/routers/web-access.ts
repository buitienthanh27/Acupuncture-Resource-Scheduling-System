import express, { type ErrorRequestHandler, type Response } from 'express'
import { stationFingerprint } from './station-web.js'
import { clinicalRoutes } from './clinical-flow.js'
import type { FlowApi } from '../../application/contracts/clinical-flow.js'
import { z } from 'zod'
import { browserRoutes, type LoopbackPortal } from './browser.js'
import type { BrowserTokens } from '../../application/use-cases/identity/browser.js'
import type {
  WorkViewer,
  WorkFilter,
  WorkResult,
  MeasurementActor,
  MeasurementCommand,
  VisitReceipt
} from '../../application/contracts/worklist.js'
import type { ReferralActor, ReferralInput, ReferralViewer } from '../../application/contracts/referrals.js'
import type { ShiftViewer, ShiftChange } from '../../application/contracts/resources.js'
import { DomainError } from '../../domain/shared/domain-error.js'
import { positions } from '../../domain/identity/positions.js'
import { type Endpoint, verifyDestination } from '../../domain/identity/station.js'
import type { TransactionContext } from '../../domain/shared/transaction-context.js'
import type { CheckWorkstation } from '../../application/use-cases/identity/workstations.js'
import type {
  ChangeWebPosition,
  WebLogin,
  WebLogout,
  WithWebSession
} from '../../application/use-cases/identity/web-sessions.js'
import type { BoardEvents } from './board-events.js'

interface Handlers {
  workbook: express.Router
  legacyEntry: express.Router
  periods: express.Router
  patientImages?: express.Router
  importEnabled(tx: TransactionContext): Promise<boolean>
  administration?: express.Router
  management?: express.Router
  templates?: express.Router
  flow: FlowApi<TransactionContext>
  station: CheckWorkstation
  login: WebLogin
  change: ChangeWebPosition
  logout: WebLogout
  sessions: WithWebSession
  worklist(
    tx: TransactionContext,
    actor: WorkViewer,
    filter: WorkFilter
  ): Promise<WorkResult & { epoch: string; configVersion: number }>
  measure(
    tx: TransactionContext,
    actor: MeasurementActor,
    input: MeasurementCommand
  ): Promise<{ receipt: VisitReceipt; changed: boolean }>
  changeReferral(
    tx: TransactionContext,
    actor: ReferralActor,
    input: ReferralInput
  ): Promise<{ receipt: VisitReceipt; changed: boolean }>
  targets(tx: TransactionContext, actor: ReferralViewer): Promise<unknown>
  readTime(tx: TransactionContext, actor: ShiftViewer): Promise<unknown>
  adjustTime(
    tx: TransactionContext,
    actor: ShiftViewer,
    input: ShiftChange
  ): Promise<{ receipt: VisitReceipt; changed: boolean }>
  events: BoardEvents
  digest(token: string): string
  revision(tx: TransactionContext): Promise<{ epoch: string; revision: string; now: number }>
}

const login = z.strictObject({
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(256),
  position: z.enum(positions)
})

// Deliberately standalone. Never mount the desktop router (handover, recovery,
// native tools and desk-wide permissions) under this HTTPS listener.
export function webAccessRouter(
  server: Endpoint,
  api: Handlers,
  attemptsPerMinute: number,
  tokens: BrowserTokens,
  local?: LoopbackPortal
) {
  const router = express.Router({ strict: true, caseSensitive: true })
  const origin = new URL(local?.origin ?? server.origin)
  let windowStart = performance.now(),
    count = 0
  router.use(async (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    if (local) {
      if (
        origin.protocol !== 'http:' ||
        origin.hostname !== 'localhost' ||
        req.socket.remoteAddress !== '127.0.0.1' ||
        req.get('Host') !== origin.host ||
        ((req.method !== 'GET' || req.get('Origin')) && req.get('Origin') !== origin.origin)
      ) {
        throw new DomainError('FORBIDDEN')
      }
      const protocol = req.get('X-ClinicFlow-Protocol')
      const dataset = req.get('X-ClinicFlow-Dataset')
      if (
        req.path === '/system/client' ||
        protocol !== undefined ||
        dataset !== undefined ||
        (req.method !== 'GET' && req.get('sec-fetch-mode') === 'cors')
      ) {
        if (Number(protocol) !== server.protocol) throw new DomainError('INCOMPATIBLE_PROTOCOL')
        if (dataset !== server.datasetId) throw new DomainError('WRONG_CLINIC')
      }
      next()
      return
    }
    const fingerprint = stationFingerprint(req, origin)
    // EventSource cannot attach custom headers. Only this read-only route may use the
    // public installation binding from the page. Session and certificate checks still run.
    const stream = req.method === 'GET' && req.path === '/auth/events' && req.get('Accept') === 'text/event-stream'
    const binding =
      stream && Object.keys(req.query).length
        ? z.strictObject({ dataset: z.uuid(), protocol: z.string().regex(/^[1-9][0-9]*$/) }).parse(req.query)
        : undefined
    if (binding && (req.get('X-ClinicFlow-Dataset') !== undefined || req.get('X-ClinicFlow-Protocol') !== undefined))
      throw new DomainError('INVALID_DATA')
    verifyDestination(
      {
        kind: 'STATION',
        origin: server.origin,
        datasetId: binding?.dataset ?? req.get('X-ClinicFlow-Dataset') ?? '',
        protocol: Number(binding?.protocol ?? req.get('X-ClinicFlow-Protocol'))
      },
      server
    )
    res.locals.fingerprint = fingerprint
    next()
  })
  router.get('/system/client', async (_req, res) => {
    if (!local) await api.station.execute(res.locals.fingerprint)
    res.json({
      origin: origin.origin,
      datasetId: server.datasetId,
      protocol: server.protocol,
      access: local ? 'LOOPBACK_DEMO' : 'STATION'
    })
  })
  router.use(browserRoutes(tokens, !!local))
  if (api.management) {
    const management = api.management
    router.use((req, res, next) => {
      if (!res.locals.management || req.path === '/auth/login' || req.path === '/system/startup') return next()
      const viewer = req.get('X-ClinicFlow-Viewer')
      if (viewer && viewer !== res.locals.credential.subject) throw new DomainError('UNAUTHENTICATED')
      management(req, res, next)
    })
  }
  if (local)
    router.use(['/system', '/role-templates'], async (_req, res, next) => {
      if (!res.locals.credential.fingerprint) return next()
      // A valid position session is not a desk administrator. Do not expire it on a denied request.
      await api.sessions.execute(res.locals.credential, false, async () => {
        throw new DomainError('FORBIDDEN')
      })
    })
  // Bind requests from a still-open tab to its viewer, even after another tab replaces the cookies.
  router.use(['/legacy-entry', '/record-periods', '/intake/history', '/reports', '/prices'], (req, res, next) => {
    const viewer = req.get('X-ClinicFlow-Viewer')
    if (viewer && viewer !== res.locals.credential.subject) throw new DomainError('UNAUTHENTICATED')
    next()
  })
  router.use(api.workbook)
  if (local)
    router.use(['/ops/print-sheet', '/ops/retroactive-sessions'], () => {
      throw new DomainError('FORBIDDEN')
    })
  router.use(api.legacyEntry)
  router.use(api.periods)
  if (api.patientImages) router.use('/patient-images', api.patientImages)
  if (local && api.templates && api.administration) router.use(api.templates, api.administration)
  if (local)
    router.use((req, res, next) => {
      if (req.path === '/auth/login' || res.locals.credential.fingerprint) return next()
      if (!res.locals.hash && (req.path.startsWith('/auth/') || req.path.startsWith('/worklist')))
        throw new DomainError('UNAUTHENTICATED')
      local.desk(req, res, next)
    })
  router.get('/system/startup', async (_req, res) => {
    await api.station.execute(res.locals.credential.fingerprint)
    res.json({ datasetId: server.datasetId, protocol: server.protocol })
  })
  const json = express.json({ limit: '12kb' })
  async function issue(res: Response, { token, ...result }: Awaited<ReturnType<WebLogin['execute']>>) {
    await res.locals.browser.issue(token, result)
  }
  router.post('/auth/login', json, async (req, res, next) => {
    const now = performance.now()
    if (now - windowStart >= 60_000) {
      windowStart = now
      count = 0
    }
    if (++count > attemptsPerMinute) throw new DomainError('RATE_LIMIT')
    if (local) {
      const input = login.partial({ position: true }).parse(req.body)
      const grant = await local.prepare(input.username, input.position)
      if (!grant) return local.desk(req, res, next)
      res.locals.credential.fingerprint = grant.fingerprint
      req.body = { ...input, position: grant.position }
    }
    const { username, password, position } = login.partial({ position: true }).parse(req.body)
    await issue(res, await api.login.execute(res.locals.credential.fingerprint, username, password, position))
  })
  router.post('/auth/change-password', json, async (req, res) => {
    const { current, password } = z
      .strictObject({ current: z.string().min(1).max(256), password: z.string().min(12).max(256) })
      .parse(req.body)
    await api.sessions.changePassword(res.locals.credential, current, password)
    res.locals.browser.clear()
    res.sendStatus(204)
  })
  router.post('/auth/active-role', json, async (req, res) => {
    const { position } = z.strictObject({ position: z.enum(positions) }).parse(req.body)
    await issue(res, await api.change.execute(res.locals.credential, position))
  })
  async function readSession(res: Response, activity: boolean) {
    const profile = await api.sessions.profile(res.locals.credential, activity, api.importEnabled)
    res.json({ ...profile, csrfToken: res.locals.csrf })
  }
  router.get('/auth/me', async (_req, res) => readSession(res, false))
  router.post('/auth/activity', async (_req, res) => readSession(res, true))
  router.post('/auth/logout', async (_req, res) => {
    await api.logout.execute(res.locals.credential)
    res.locals.browser.clear()
    res.sendStatus(204)
  })
  router.get('/worklist/:id/summary', async (req, res) => {
    const id = z.uuid().parse(req.params.id)
    const viewer = req.get('X-ClinicFlow-Viewer')
    if (viewer && viewer !== res.locals.credential.subject) throw new DomainError('UNAUTHENTICATED')
    const result = await api.sessions.execute({ ...res.locals.credential, action: 'READ_DETAIL' }, false, (tx, actor) =>
      api.worklist(tx, actor, { id, summary: true })
    )
    const item = result.items[0]
    if (!item?.summary) throw new DomainError('WORK_NOT_FOUND')
    res.set('Cache-Control', 'no-store').json({
      position: result.position,
      id: item.id,
      visitId: item.visitId,
      visitVersion: item.visitVersion,
      version: item.version,
      patientCode: item.patientCode,
      patientName: item.patientName,
      summary: item.summary
    })
  })
  router.get(['/worklist', '/worklist/:id'], async (req, res) => {
    const { reminders } = z.strictObject({ reminders: z.enum(['true', 'false']).optional() }).parse(req.query)
    const id = z.uuid().optional().parse(req.params.id)
    const value = await api.sessions.execute(res.locals.credential, false, (tx, actor) =>
      api.worklist(tx, actor, { ...(id ? { id } : {}), reminders: reminders === 'true' })
    )
    if (req.get('X-ClinicFlow-Viewer') && req.get('X-ClinicFlow-Viewer') !== res.locals.credential.subject)
      throw new DomainError('UNAUTHENTICATED')
    res.json(value)
  })
  router.get('/shift/current', async (_req, res) => {
    res.json(
      await api.sessions.execute({ ...res.locals.credential, action: 'READ_SHIFT' }, false, (tx, actor, session) =>
        api.readTime(tx, { ...actor, stationId: session.stationId })
      )
    )
  })
  const shift = {
    windowKey: z.string().min(1).max(48),
    expectedRecoveryEpoch: z.uuid(),
    expectedConfigVersion: z.int32().positive()
  }
  const changeShift = z.discriminatedUnion('action', [
    z.strictObject({ ...shift, action: z.literal('OVERTIME'), end: z.int().positive() }),
    z.strictObject({ ...shift, action: z.literal('MY_HOURS'), start: z.int().positive(), end: z.int().positive() }),
    z.strictObject({
      ...shift,
      action: z.literal('WORK_PREFERENCES'),
      employeeId: z.uuid(),
      employeeVersion: z.int32().positive(),
      exam: z.boolean(),
      treat: z.boolean()
    })
  ])
  router.post('/shift/current', json, async (req, res) => {
    const input = { ...changeShift.parse(req.body), key: z.uuid().parse(req.get('Idempotency-Key')) }
    const result = await api.sessions.execute(
      { ...res.locals.credential, action: input.action },
      true,
      (tx, actor, session) => api.adjustTime(tx, { ...actor, stationId: session.stationId }, input)
    )
    if (result.changed) api.events.publish()
    res.json(result.receipt)
  })
  router.get('/referrals', async (_req, res) => {
    res.json(
      await api.sessions.execute({ ...res.locals.credential, action: 'REFERRAL_TARGETS' }, false, (tx, actor) =>
        api.targets(tx, actor)
      )
    )
  })
  const current = z.strictObject({ id: z.uuid(), version: z.int32().positive() })
  const revision = {
    visitVersion: z.int32().positive(),
    expectedRecoveryEpoch: z.uuid(),
    expectedConfigVersion: z.int32().positive()
  }
  const referral = z.discriminatedUnion('action', [
    z.strictObject({
      ...revision,
      action: z.literal('ASSIGN_GUIDE'),
      recipientId: z.uuid(),
      current: current.nullable()
    }),
    z.strictObject({ ...revision, action: z.literal('TRANSFER_RECORD'), recipientId: z.uuid(), current }),
    z.strictObject({ ...revision, action: z.enum(['START_GUIDE', 'FINISH_GUIDE']), current })
  ])
  router.post('/visits/:id/referrals', json, async (req, res) => {
    const input = {
      ...referral.parse(req.body),
      key: z.uuid().parse(req.get('Idempotency-Key')),
      visitId: z.uuid().parse(req.params.id)
    }
    const result = await api.sessions.execute(
      { ...res.locals.credential, action: input.action },
      true,
      (tx, actor, session) => api.changeReferral(tx, { ...actor, stationId: session.stationId }, input)
    )
    if (result.changed) api.events.publish()
    res.json(result.receipt)
  })
  router.post('/visits/:id/measurement', json, async (req, res) => {
    const visitId = z.uuid().parse(req.params.id)
    const key = z.uuid().parse(req.get('Idempotency-Key'))
    const { version, expectedRecoveryEpoch, expectedConfigVersion, measuredAt, systolic, diastolic, reviewRequired } = z
      .strictObject({
        confirmed: z.literal(true),
        version: z.int32().positive(),
        expectedRecoveryEpoch: z.uuid(),
        expectedConfigVersion: z.int32().positive(),
        measuredAt: z.int().positive().optional(),
        systolic: z.int32().positive().optional(),
        diastolic: z.int32().positive().optional(),
        reviewRequired: z.literal(true).optional()
      })
      .parse(req.body)
    const result = await api.sessions.execute(
      { ...res.locals.credential, action: 'MEASURE' },
      true,
      (tx, actor, session) =>
        api.measure(
          tx,
          { ...actor, stationId: session.stationId },
          {
            visitId,
            key,
            version,
            expectedRecoveryEpoch,
            expectedConfigVersion,
            ...(measuredAt !== undefined ? { measuredAt } : {}),
            ...(systolic !== undefined ? { systolic } : {}),
            ...(diastolic !== undefined ? { diastolic } : {}),
            ...(reviewRequired && { reviewRequired })
          }
        )
    )
    if (result.changed) api.events.publish()
    res.json(result.receipt)
  })
  router.use(clinicalRoutes(api.flow, api.sessions, api.events))
  router.get('/auth/events', (req, res, next) => {
    const station = res.locals.credential
    return api.events.subscribe(() =>
      api.sessions.execute(station, false, async (tx, actor, session) => {
        const state = await api.revision(tx)
        return {
          user: actor.accountId,
          session: session.sessionId,
          boardRevision: state.revision,
          recoveryEpoch: state.epoch,
          serverTime: state.now
        }
      })
    )(req, res, next)
  })
  router.use((_req, res) => {
    res.sendStatus(404)
  })
  const errors: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) return next(err)
    const code =
      err instanceof DomainError
        ? err.code
        : err?.code === '23505'
          ? 'RESOURCE_CONFLICT'
          : err instanceof z.ZodError || err?.type === 'entity.parse.failed' || err?.type === 'entity.too.large'
            ? 'INVALID_DATA'
            : 'UNAVAILABLE'
    const status: Record<string, number> = {
      WORK_NOT_FOUND: 404,
      UNAUTHENTICATED: 401,
      FORBIDDEN: 403,
      INVALID_EMPLOYEE_LINK: 403,
      FEATURE_DISABLED: 403,
      RESOURCE_CONFLICT: 409,
      INVALID_PASSWORD: 422,
      OUTSIDE_WINDOW: 409,
      INVALID_WINDOW: 422,
      RECIPIENT_UNAVAILABLE: 409,
      RECORD_RECIPIENT_REQUIRED: 409,
      STALE_REVISION: 409,
      IDENTITY_UNCHANGED: 409,
      ALREADY_MEASURED: 409,
      IDEMPOTENCY_KEY_REUSED: 409,
      INVALID_MEASUREMENT: 422,
      CATEGORY_REVIEW_REQUIRED: 409,
      INVALID_CATEGORY_DECISION: 422,
      INVALID_CLOSURE: 422,
      CLOSURE_PAPER_PENDING: 409,
      EXECUTION_REVIEW_PENDING: 409,
      INCOMPLETE_EXPORT: 409,
      WRONG_CLINIC: 403,
      INCOMPATIBLE_PROTOCOL: 409,
      STATION_NOT_AUTHORIZED: 403,
      RATE_LIMIT: 429,
      INVALID_DATA: 422
    }
    res.status(status[code] ?? (err instanceof DomainError ? 409 : 503)).json({ error: { code } })
  }
  router.use(errors)
  return router
}
