import express, { type ErrorRequestHandler, type Request, type RequestHandler } from 'express'
import { z } from 'zod'
import { DomainError } from '../../domain/shared/domain-error.js'
import { roles, idleMs } from '../../domain/identity/permissions.js'
import type {
  Login,
  Logout,
  ValidateSession,
  InitializeOwner,
  RecoverOwner,
  ReplaceOwnerCode,
  ManageUser,
  ChangeOwnPassword,
  IssueTemporaryPassword,
  ResetTemporaryPassword
} from '../../application/use-cases/identity/accounts.js'

interface Handlers {
  login: Login
  logout: Logout
  validate: ValidateSession
  init: InitializeOwner
  recover: RecoverOwner
  replace: ReplaceOwnerCode
  users: ManageUser
  change: ChangeOwnPassword
  issue: IssueTemporaryPassword
  reset: ResetTemporaryPassword
}
export interface IdentityOptions {
  origin: string | (() => string)
  loopbackDemo?: true
  handover(req: Request): Promise<string | null>
  verified(): Promise<boolean>
  attemptsPerMinute: number
}
interface Context {
  digest(token: string): string
  denied(hash: string, requestId: string): Promise<void>
  enter(hash: string, next: () => void): void
}
const loginName = z.string().trim().min(1).max(64)
const name = z.string().trim().min(1).max(120)
const password = z.string().min(1).max(256)
const profile = z.strictObject({
  username: loginName,
  displayName: name,
  employeeId: z.uuid().nullable(),
  roles: z
    .array(z.enum(roles))
    .min(1)
    .max(roles.length)
    .refine((items) => new Set(items).size === items.length)
})
const id = z.uuid()
const version = z.int32().positive()
const login = z.strictObject({ username: loginName, password })
export function identityRouter(api: Handlers, options: IdentityOptions, context: Context) {
  const cookie = options.loopbackDemo ? 'clinicflow-local-demo' : '__Host-clinicflow'
  const flags = { secure: !options.loopbackDemo, httpOnly: true, sameSite: 'lax' as const, path: '/' }
  const router = express.Router()
  // A dynamically selected port must come from the bound listener, never Host or Origin.
  let start = performance.now(),
    count = 0
  const throttle: RequestHandler = (_req, _res, next) => {
    const now = performance.now()
    if (now - start >= 60000) {
      start = now
      count = 0
    }
    if (++count > options.attemptsPerMinute) throw new DomainError('RATE_LIMIT')
    next()
  }
  router.use(async (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    res.locals.requestId = crypto.randomUUID()
    const token = req.headers.cookie
      ?.split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(cookie + '='))
      ?.slice(cookie.length + 1)
    const hash = res.locals.browser ? res.locals.hash : token ? context.digest(token) : ''
    res.locals.hash = hash
    const csrf = res.locals.browser ? res.locals.csrf : token ? context.digest('csrf:' + token) : ''
    res.locals.csrf = csrf
    const expected = typeof options.origin === 'string' ? options.origin : options.origin()
    const url = URL.parse(expected)
    const demo =
      options.loopbackDemo &&
      url?.protocol === 'http:' &&
      req.socket.remoteAddress === '127.0.0.1' &&
      req.get('Host') === url.host
    if (
      url?.origin !== expected ||
      (url.hostname !== '127.0.0.1' && !(options.loopbackDemo && url.hostname === 'localhost')) ||
      (options.loopbackDemo ? !demo : url.protocol !== 'https:')
    ) {
      throw new DomainError('CATALOG_UNAVAILABLE')
    }
    if (!(await options.verified())) throw new DomainError('CATALOG_UNAVAILABLE')
    if (req.get('Origin') && req.get('Origin') !== expected) throw new DomainError('FORBIDDEN')
    if (req.method !== 'GET') {
      const anonymous = ['/auth/login', '/auth/owner/initialize', '/auth/owner/recover'].includes(req.path)
      if (req.get('Origin') !== expected || (!anonymous && (!csrf || req.get('X-CSRF-Token') !== csrf))) {
        throw new DomainError('FORBIDDEN')
      }
    }
    context.enter(hash, next)
  })
  router.use(['/auth', '/users'], express.json({ limit: '12kb' }))
  router.post('/auth/login', throttle, async (req, res) => {
    const input = login.parse(req.body)
    const { token, ...result } = await api.login.execute(input.username, input.password)
    if (res.locals.browser) return res.locals.browser.issue(token, result)
    res.cookie(cookie, token, flags).json({ ...result, csrfToken: context.digest('csrf:' + token) })
  })
  router.post('/auth/owner/initialize', throttle, async (req, res) => {
    const input = login.extend({ displayName: name }).parse(req.body)
    res.json(
      await api.init.execute(
        { username: input.username, displayName: input.displayName },
        input.password,
        await options.handover(req)
      )
    )
  })
  router.post('/auth/owner/recover', throttle, async (req, res) => {
    const data = login.extend({ recoveryCode: z.string().length(43) }).parse(req.body)
    res.json(await api.recover.execute(data.username, data.recoveryCode, data.password))
  })
  router.post('/auth/owner/recovery-code', throttle, async (req, res) => {
    res.json(await api.replace.execute(res.locals.hash, z.strictObject({ password }).parse(req.body).password))
  })
  router.post('/auth/logout', async (_req, res) => {
    await api.logout.execute(res.locals.hash)
    if (res.locals.browser) res.locals.browser.clear()
    else res.clearCookie(cookie, flags)
    res.sendStatus(204)
  })
  const me: RequestHandler = async (req, res) => {
    const s = await api.validate.execute(res.locals.hash, req.path === '/auth/activity', true)
    res.json({
      id: s.id,
      displayName: s.displayName,
      ...(s.recovery ? { recovery: true } : {}),
      roles: s.limited ? [] : s.roles,
      requiresPasswordChange: s.limited,
      expires: s.expires,
      idleUntil: Math.min(s.expires, s.lastActivity + idleMs),
      csrfToken: res.locals.csrf
    })
  }
  router.get('/auth/me', me)
  router.post('/auth/heartbeat', me)
  router.post('/auth/activity', me)
  router.post('/auth/change-password', throttle, async (req, res) => {
    const data = z.strictObject({ current: password, password }).parse(req.body)
    await api.change.execute(res.locals.hash, data.current, data.password)
    if (res.locals.browser) res.locals.browser.clear()
    else res.clearCookie(cookie, flags)
    res.sendStatus(204)
  })
  router.get('/users', async (_req, res) => {
    res.json(await api.users.list(res.locals.hash))
  })
  router.get('/users/:id', async (req, res) => {
    const key = id.parse(req.params.id)
    const account = (await api.users.list(res.locals.hash)).find((user) => user.id === key)
    if (!account) throw new DomainError('NOT_FOUND')
    res.json(account)
  })
  router.post('/users', async (req, res) => {
    res.json(await api.issue.execute(res.locals.hash, profile.parse(req.body)))
  })
  router.patch('/users/:id', async (req, res) => {
    const { expectedVersion, active, ...data } = profile
      .extend({ expectedVersion: version, active: z.boolean() })
      .parse(req.body)
    await api.users.execute(res.locals.hash, id.parse(req.params.id), expectedVersion, data, active)
    res.sendStatus(204)
  })
  router.post('/users/:id/reset-password', async (req, res) => {
    const { expectedVersion } = z.strictObject({ expectedVersion: version }).parse(req.body)
    res.json(await api.reset.execute(res.locals.hash, id.parse(req.params.id), expectedVersion))
  })
  const errors: ErrorRequestHandler = async (err, _req, res, next) => {
    const invalid = err instanceof z.ZodError || ['entity.parse.failed', 'entity.too.large'].includes(err?.type)
    const code = invalid
      ? 'INVALID_DATA'
      : err instanceof DomainError
        ? err.code
        : err?.code === '23505'
          ? 'RESOURCE_CONFLICT'
          : err?.code === '23503'
            ? 'INVALID_DATA'
            : null
    if (!code) return next(err)
    if (code === 'FORBIDDEN' && res.locals.hash) await context.denied(res.locals.hash, res.locals.requestId)
    const statuses: Record<string, number> = {
      UNAUTHENTICATED: 401,
      FORBIDDEN: 403,
      NOT_FOUND: 404,
      ALREADY_INITIALIZED: 409,
      RESOURCE_CONFLICT: 409,
      STALE_REVISION: 409,
      RATE_LIMIT: 429,
      CATALOG_UNAVAILABLE: 503
    }
    res
      .status(statuses[code] ?? 422)
      .json({ error: { code, message: 'Chưa thể thực hiện yêu cầu.', details: [] }, requestId: res.locals.requestId })
  }
  router.use(errors)
  return router
}
