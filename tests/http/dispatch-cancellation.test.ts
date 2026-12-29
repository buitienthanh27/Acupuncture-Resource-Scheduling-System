import { createServer } from 'node:http'
import { once } from 'node:events'
import { setImmediate as nextTurn } from 'node:timers/promises'
import { expect, it, vi } from 'vitest'
import { createApp } from '../../src/backend/bootstrap/app.js'
import { DomainError } from '../../src/backend/domain/shared/domain-error.js'
import { dispatchRouter } from '../../src/backend/presentation/routers/dispatch.js'

it.each(['snapshot', 'worker'])('handles a disconnected dispatch request during %s', async (phase) => {
  const started = Promise.withResolvers<void>()
  const disconnected = Promise.withResolvers<void>()
  const errorReported = vi.fn()
  const value = { revision: '1', windowKey: 'fixture', mode: 'RECOMMEND_ONLY', asOf: 1, expected: [], schedule: [] }
  const evaluate = vi
    .fn()
    .mockImplementationOnce(async (_actor: string, signal: AbortSignal) => {
      const closing = new Promise<void>((resolve) => signal.addEventListener('abort', () => resolve(), { once: true }))
      started.resolve()
      await closing
      disconnected.resolve()
      if (phase === 'worker') throw new DomainError('CANCELLED')
      signal.throwIfAborted()
    })
    .mockResolvedValueOnce(value)
    .mockRejectedValueOnce(new Error('Unexpected scheduling failure'))
  const handlers = { execution: {}, evaluate: { execute: evaluate } } as unknown as Parameters<typeof dispatchRouter>[0]
  const app = createApp(
    {
      development: false,
      ready: async () => true,
      launchKey: undefined,
      startup: { read: async () => ({ status: 'BLOCKED' }) }
    },
    {
      spaOrigin: '',
      catalog: dispatchRouter(
        handlers,
        async () => 'operator',
        async () => {}
      ),
      onError: errorReported
    }
  )
  const server = createServer(app).listen(0, '127.0.0.1')
  try {
    await once(server, 'listening')
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Expected loopback test server')
    const endpoint = 'http://127.0.0.1:' + address.port + '/api/v1/dispatch/evaluate'
    const options = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
    const client = new AbortController()
    const cancelled = fetch(endpoint, { ...options, signal: client.signal }).catch((error) => error)
    await started.promise
    client.abort()
    expect(await cancelled).toMatchObject({ name: 'AbortError' })
    await disconnected.promise
    await nextTurn()
    expect(errorReported).not.toHaveBeenCalled()

    const following = await fetch(endpoint, options)
    expect(following.status).toBe(200)
    expect(await following.json()).toMatchObject({ value: { ...value, proposal: null, signature: null } })

    const unexpected = await fetch(endpoint, options)
    expect(unexpected.status).toBe(500)
    expect(await unexpected.json()).toEqual({ code: 'INTERNAL_ERROR' })
    expect(errorReported).toHaveBeenCalledOnce()
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
})
