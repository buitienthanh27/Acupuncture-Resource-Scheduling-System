import { expect, it, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../../src/backend/bootstrap/app.js'
import { createAppContainer } from '../../src/backend/bootstrap/container.js'
import { settings } from '../../src/backend/config/settings.js'
import { ReadStartup, type Installation } from '../../src/backend/application/use-cases/system/startup.js'

const spaOrigin = 'http://127.0.0.1:5173'
const launchKey = 'fixture-only'
const healthy: Installation = { binding: 'established', recovery: false, autoResumeRequired: false }
function fixture({ development = true, connected = true, state = healthy } = {}) {
  const ready = vi.fn(async () => connected && !state.recovery)
  const startup = new ReadStartup(
    async () => connected,
    {
      inspect: async () => state,
      requireAutoConfirmation: vi.fn(),
      enableAutoEvaluation: vi.fn()
    },
    false
  )
  return {
    ready,
    startup,
    api: request(createApp({ development, ready, startup, launchKey }, { spaOrigin, onError: vi.fn() }))
  }
}

it('keeps liveness independent from readiness and restricts development CORS', async () => {
  const { api, ready } = fixture({ connected: false })
  const response = await api.get('/health/live').set('Origin', spaOrigin).expect(200, { status: 'healthy' })
  expect(response.headers['access-control-allow-origin']).toBe(spaOrigin)
  expect(response.headers['access-control-allow-credentials']).toBeUndefined()
  expect(ready).not.toHaveBeenCalled()
  const bad = await api.get('/health/live').set('Origin', 'http://example.org').expect(200)
  expect(bad.headers['access-control-allow-origin']).toBeUndefined()
  await api.get('/health/ready').expect(503, { status: 'unavailable' })
  expect(ready).toHaveBeenCalledOnce()
})

it('returns development OpenAPI only and no CORS outside development', async () => {
  const { api } = fixture()
  const doc = await api.get('/openapi/v1.json').expect(200)
  expect(doc.body.paths['/health/live'].get.responses['200']).toBeDefined()
  await api.get('/health/ready').expect(200, { status: 'ready' })
  const prod = fixture({ development: false }).api
  await prod.get('/openapi/v1.json').expect(404)
  expect(
    (await prod.get('/health/live').set('Origin', spaOrigin)).headers['access-control-allow-origin']
  ).toBeUndefined()
})

it('denies unauthorized startup, including an absent launcher', async () => {
  const { api } = fixture()
  await api.get('/api/v1/system/startup').expect(403, { code: 'LAUNCH_REQUIRED' })
  await api.get('/api/v1/system/startup').set('X-ClinicFlow-Launch', 'wrong').expect(403)
  const container = createAppContainer(settings({}))
  const bare = request(createApp(container.health, { spaOrigin, onError: vi.fn() }))
  await bare.get('/health/ready').expect(503)
  await bare.get('/api/v1/system/startup').set('X-ClinicFlow-Launch', launchKey).expect(403)
  await container.close()
})

it.each([
  [healthy, true, 'READY'],
  [healthy, false, 'STARTING'],
  [{ ...healthy, binding: 'handover' as const }, true, 'SETUP_REQUIRED'],
  [{ ...healthy, recovery: true }, true, 'RECOVERY_REQUIRED'],
  [{ ...healthy, binding: 'invalid' as const }, true, 'BLOCKED']
] as const)('allows only minimal launcher status for %o', async (state, connected, status) => {
  const { api, startup } = fixture({ state, connected })
  const response = await api.get('/api/v1/system/startup').set('X-ClinicFlow-Launch', launchKey).expect(200)
  expect(response.body).toEqual(status === 'STARTING' ? { status, retryAllowed: false } : { status })
  startup.cancel()
  if (state.recovery) await api.get('/health/ready').expect(503)
})

it('sanitizes unexpected HTTP failures', async () => {
  const app = createApp(
    {
      development: true,
      launchKey,
      ready: async () => {
        throw new Error('secret')
      },
      startup: { read: async () => ({ status: 'BLOCKED' }) }
    },
    { spaOrigin, onError: vi.fn() }
  )
  await request(app).get('/health/ready').expect(500, { code: 'INTERNAL_ERROR' })
})
