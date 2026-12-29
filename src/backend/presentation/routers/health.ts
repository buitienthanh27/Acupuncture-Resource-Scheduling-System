import { timingSafeEqual } from 'node:crypto'
import { Router } from 'express'
import type { ReadStartup } from '../../application/use-cases/system/startup.js'

export interface HealthDependencies {
  ready(): Promise<boolean>
  startup: Pick<ReadStartup, 'read'>
  launchKey: string | undefined
  development: boolean
}

export function healthRouter(deps: HealthDependencies) {
  const router = Router()
  router.get('/health/live', (_req, res) => {
    res.json({ status: 'healthy' })
  })
  router.get('/health/ready', async (_req, res) => {
    const ready = await deps.ready()
    res.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'unavailable' })
  })
  router.get('/api/v1/system/startup', async (req, res) => {
    const actual = Buffer.from(req.get('X-ClinicFlow-Launch') ?? '')
    const expected = Buffer.from(deps.launchKey ?? '')
    if (!expected.length || actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      res.status(403).json({ code: 'LAUNCH_REQUIRED' })
      return
    }
    res.json(await deps.startup.read(req.query.retry === 'manual'))
  })
  if (deps.development)
    router.get('/openapi/v1.json', (_req, res) => {
      res.json({
        openapi: '3.1.0',
        info: { title: 'ClinicFlow Foundation', version: '0.1.0' },
        paths: {
          '/health/live': {
            get: {
              responses: {
                200: {
                  description: 'Host is alive',
                  content: {
                    'application/json': {
                      schema: {
                        type: 'object',
                        required: ['status'],
                        properties: { status: { const: 'healthy' } }
                      }
                    }
                  }
                }
              }
            }
          },
          '/health/ready': {
            get: {
              responses: {
                200: { description: 'Dependencies ready' },
                503: { description: 'Unavailable' }
              }
            }
          }
        }
      })
    })
  return router
}
