import express, { type ErrorRequestHandler } from 'express'
import { healthRouter, type HealthDependencies } from '../presentation/routers/health.js'

export function createApp(
  deps: HealthDependencies,
  options: {
    spaOrigin: string
    assets?: string
    webIndex?: string
    catalog?: express.Router | undefined
    onError(): void
  }
) {
  const app = express()
  app.disable('x-powered-by')
  app.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'"
    )
    res.vary('Origin')
    if (deps.development && req.get('Origin') === options.spaOrigin && req.path.startsWith('/health/')) {
      res.setHeader('Access-Control-Allow-Origin', options.spaOrigin)
    }
    next()
  })
  app.use(healthRouter(deps))
  if (options.catalog) app.use('/api/v1', options.catalog)
  const assets = options.assets
  if (assets) {
    const index: express.RequestHandler = (_req, res) => {
      if (options.webIndex) res.type('html').send(options.webIndex)
      else res.sendFile('index.html', { root: assets })
    }
    if (options.webIndex) app.get(['/', '/index.html'], index)
    app.use(express.static(assets, { dotfiles: 'deny' }))
    app.get('/worklist', index)
    app.get(
      [
        '/login',
        '/setup',
        '/recover',
        '/change-password',
        '/recovery-code',
        '/users',
        '/role-templates',
        '/settings',
        '/sessions',
        '/reports/daily',
        '/reports/discharges',
        '/reports/pending',
        '/reports/overruns',
        '/reports/kpis',
        '/reports/services',
        '/audit',
        '/ops/status',
        '/ops/backups',
        '/ops/recovery',
        '/intake/print-sheet',
        '/intake/backfill',
        '/board',
        '/simulation',
        '/reports',
        '/resources',
        '/catalog',
        '/intake',
        '/intake/history-import'
      ],
      index
    )
  }
  app.use((_req, res) => {
    res.status(404).json({ code: 'NOT_FOUND' })
  })
  const handleError: ErrorRequestHandler = (_error, _req, res, next) => {
    options.onError()
    if (res.headersSent) return next()
    res.status(500).json({ code: 'INTERNAL_ERROR' })
  }
  app.use(handleError)
  return app
}
