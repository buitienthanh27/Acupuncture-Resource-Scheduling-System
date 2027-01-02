import express, { type Request } from 'express'
import { TLSSocket } from 'node:tls'
import { DomainError } from '../../domain/shared/domain-error.js'
import type { Endpoint } from '../../domain/identity/station.js'
import type { CheckWorkstation } from '../../application/use-cases/identity/workstations.js'

// Only the TLS peer can identify a station. Proxy headers are never credentials.
export function stationFingerprint(req: Request, origin: URL) {
  const socket = req.socket
  if (!(socket instanceof TLSSocket) || !socket.authorized) throw new DomainError('STATION_NOT_AUTHORIZED')
  const peer = socket.getPeerX509Certificate()
  if (!peer || Date.now() >= peer.validToDate.getTime()) throw new DomainError('STATION_NOT_AUTHORIZED')
  if (
    req.get('Host') !== origin.host ||
    ((!['GET', 'HEAD'].includes(req.method) || req.get('Origin') !== undefined) && req.get('Origin') !== origin.origin)
  )
    throw new DomainError('FORBIDDEN')
  return peer.fingerprint256.replaceAll(':', '').toLowerCase()
}

export function stationWeb(server: Endpoint, station: CheckWorkstation, assets: string, html: string) {
  const router = express.Router({ caseSensitive: true, strict: true })
  const origin = new URL(server.origin)
  router.use(async (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    res.set('Referrer-Policy', 'no-referrer')
    res.set('X-Content-Type-Options', 'nosniff')
    res.set(
      'Content-Security-Policy',
      "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
    )
    if (!['GET', 'HEAD'].includes(req.method)) return res.sendStatus(404)
    try {
      const fingerprint = stationFingerprint(req, origin)
      await station.execute(fingerprint)
    } catch (err) {
      return res.sendStatus(err instanceof DomainError ? 403 : 503)
    }
    next()
  })
  // Keep the entry link behind the station check and drop any query parameters.
  router.get(['/phong-kham', '/phong-kham/'], (_req, res) => res.redirect(302, '/login'))
  router.get(
    [
      '/',
      '/index.html',
      '/login',
      '/change-password',
      '/worklist',
      '/users',
      '/role-templates',
      '/settings',
      '/sessions',
      '/audit',
      '/resources',
      '/catalog',
      '/reports',
      '/reports/kpis',
      '/reports/daily',
      '/reports/discharges',
      '/reports/services',
      '/reports/pending',
      '/reports/overruns'
    ],
    (_req, res) => res.type('html').send(html)
  )
  router.use(
    '/assets',
    express.static(assets, { dotfiles: 'deny', index: false, redirect: false, cacheControl: false })
  )
  // Older download and desktop bookmarks must not resolve to the SPA.
  router.use((_req, res) => res.sendStatus(404))
  return router
}
