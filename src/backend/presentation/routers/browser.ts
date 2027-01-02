import express, { type Request, type Response } from 'express'
import { DomainError } from '../../domain/shared/domain-error.js'
import type { BrowserTokens } from '../../application/use-cases/identity/browser.js'
import type { BoardEvents } from './board-events.js'
import type { Position } from '../../domain/identity/positions.js'

export interface LoopbackPortal {
  origin: string
  desk: express.Router
  events?: BoardEvents
  // Only the disposable fixture can provision simulated workstations.
  prepare(username: string, position?: Position): Promise<{ position: Position; fingerprint: string } | null>
}

function cookie(req: Request, name: string) {
  const values =
    req.headers.cookie
      ?.split(';')
      .map((v) => v.trim())
      .filter((v) => v.startsWith(name + '=')) ?? []
  if (values.length > 1) throw new DomainError('UNAUTHENTICATED')
  return values[0]?.slice(name.length + 1) ?? ''
}

export function browserRoutes(tokens: BrowserTokens, local: boolean) {
  const access = local ? 'clinicflow-access' : '__Host-clinicflow-web'
  const refresh = local ? 'clinicflow-refresh' : '__Host-clinicflow-refresh'
  const flags = { httpOnly: true, secure: !local, sameSite: 'strict' as const, path: '/' }
  const router = express.Router({ caseSensitive: true, strict: true })
  function send(res: Response, pair: Awaited<ReturnType<BrowserTokens['issue']>>, result: object) {
    res.cookie(access, pair.access.token, flags)
    res.cookie(refresh, pair.refresh, flags)
    res.json({ ...result, csrfToken: pair.csrfToken, accessExpires: pair.access.expires })
  }
  router.use((req, res, next) => {
    const prior = cookie(req, refresh)
    const raw = cookie(req, access)
    const claims = raw ? tokens.codec.verify(raw) : null
    if (claims && !local && claims.station !== res.locals.fingerprint && req.path !== '/auth/login') {
      throw new DomainError('UNAUTHENTICATED')
    }
    if (!claims && prior && !['/auth/login', '/auth/csrf', '/auth/refresh'].includes(req.path)) {
      res.setHeader('X-ClinicFlow-Renew', '1')
      throw new DomainError('UNAUTHENTICATED')
    }
    const hash = claims?.sid ?? ''
    const csrf = hash ? tokens.codec.csrf(hash) : ''
    res.locals.hash = hash
    res.locals.management = !local && claims?.management === true
    res.locals.csrf = csrf
    res.locals.credential = {
      subject: claims?.sub,
      digest: hash,
      fingerprint: local ? claims?.station : res.locals.fingerprint
    }
    res.locals.browser = {
      async issue(token: string, result: object) {
        send(res, await tokens.issue(token, prior), result)
      },
      clear() {
        res.clearCookie(access, flags)
        res.clearCookie(refresh, flags)
      }
    }
    if (!['/auth/login', '/auth/refresh'].includes(req.path) && req.method !== 'GET') {
      if (!hash) throw new DomainError('UNAUTHENTICATED')
      if (!csrf || csrf !== req.get('X-CSRF-Token')) throw new DomainError('FORBIDDEN')
    }
    if (
      claims &&
      (req.path.endsWith('/events') ||
        req.path.startsWith('/events/') ||
        req.get('accept')?.includes('text/event-stream'))
    ) {
      const timer = setTimeout(() => res.end(), Math.max(0, claims.exp * 1000 - Date.now()))
      res.once('close', () => clearTimeout(timer))
    }
    next()
  })
  // Reload after access expiry: a same-origin read retrieves only the CSRF proof.
  router.get('/auth/csrf', async (req, res) => {
    const result = await tokens.renew(cookie(req, refresh), undefined, res.locals.fingerprint)
    res.json({ csrfToken: result.csrfToken })
  })
  router.post('/auth/refresh', async (req, res) => {
    const csrf = req.get('X-CSRF-Token')
    if (!csrf) throw new DomainError('FORBIDDEN')
    const pair = await tokens.renew(cookie(req, refresh), csrf, res.locals.fingerprint)
    if (!('access' in pair) || !pair.access || !pair.refresh) throw new DomainError('UNAUTHENTICATED')
    send(res, { ...pair, access: pair.access, refresh: pair.refresh }, {})
  })
  return router
}
