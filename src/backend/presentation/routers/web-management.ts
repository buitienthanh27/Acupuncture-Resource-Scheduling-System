import express from 'express'
import { z } from 'zod'
import type {
  ChangeOwnPassword,
  Logout,
  ResetTemporaryPassword,
  ValidateSession
} from '../../application/use-cases/identity/accounts.js'
import { DomainError } from '../../domain/shared/domain-error.js'
import { idleMs } from '../../domain/identity/permissions.js'

// Explicitly bounded surface for authenticated management sessions. Do not
// fall through to worklist, native recovery, device approval or clinical routes.
export function managementRouter(api: {
  validate: ValidateSession
  change: ChangeOwnPassword
  logout: Logout
  reset: ResetTemporaryPassword
  events: express.RequestHandler
  administration: express.Router
  templates: express.Router
  catalog: express.Router
  reports: express.Router
}) {
  const router = express.Router({ caseSensitive: true, strict: true })
  const json = express.json({ limit: '12kb' })
  async function read(res: express.Response, active: boolean) {
    const user = await api.validate.execute(res.locals.hash, active)
    res.json({
      id: user.id,
      displayName: user.displayName,
      roles: user.limited ? [] : user.roles,
      management: true,
      requiresPasswordChange: user.limited,
      expires: user.expires,
      idleUntil: Math.min(user.expires, user.lastActivity + idleMs),
      csrfToken: res.locals.csrf
    })
  }
  router.get('/auth/me', (_req, res) => read(res, false))
  router.post('/auth/activity', (_req, res) => read(res, true))
  router.post('/auth/change-password', json, async (req, res) => {
    const { current, password } = z
      .strictObject({
        current: z.string().min(1).max(256),
        password: z.string().min(12).max(256)
      })
      .parse(req.body)
    await api.change.execute(res.locals.hash, current, password)
    res.locals.browser.clear()
    res.sendStatus(204)
  })
  router.post('/auth/logout', async (_req, res) => {
    await api.logout.execute(res.locals.hash)
    res.locals.browser.clear()
    res.sendStatus(204)
  })
  router.post('/users/:id/reset-password', json, async (req, res) => {
    const { expectedVersion } = z.strictObject({ expectedVersion: z.int().positive() }).parse(req.body)
    res.json(await api.reset.execute(res.locals.hash, z.uuid().parse(req.params.id), expectedVersion))
  })
  router.get('/auth/events', api.events)
  router.use(api.administration, api.templates, api.catalog, api.reports)
  router.use(() => {
    throw new DomainError('FORBIDDEN')
  })
  return router
}
