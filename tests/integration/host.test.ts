import { it, expect, vi } from 'vitest'
import { createAppContainer } from '../../src/backend/bootstrap/container.js'
import { startHost } from '../../src/backend/bootstrap/startup.js'
import { settings } from '../../src/backend/config/settings.js'
import { testDatabase } from './provider.js'

it('releases the HTTP port and pool after real requests, including unavailable PostgreSQL', async () => {
  testDatabase(process.env)
  const config = { ...settings(process.env), port: 0 }
  const host = await startHost(config)
  const url = 'http://127.0.0.1:' + host.port
  try {
    expect((await fetch(url + '/health/ready')).status).toBe(200)
  } finally {
    await host.close()
  }
  const failed = await startHost({
    ...config,
    port: host.port,
    db: { ...testDatabase(process.env), port: 1 }
  })
  try {
    expect((await fetch(url + '/health/live')).status).toBe(200)
    expect((await fetch(url + '/health/ready')).status).toBe(503)
  } finally {
    await failed.close()
  }
})

it('checks recovery even on a live database', async () => {
  testDatabase(process.env)
  const container = createAppContainer(
    settings(process.env),
    { key: 'test', unclean: false },
    {
      inspect: async () => ({ binding: 'established', recovery: true, autoResumeRequired: true }),
      requireAutoConfirmation: vi.fn(),
      enableAutoEvaluation: vi.fn()
    }
  )
  try {
    expect(await container.health.ready()).toBe(false)
    expect(await container.health.startup.read()).toEqual({ status: 'RECOVERY_REQUIRED' })
  } finally {
    await container.close()
  }
})
