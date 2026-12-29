// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useConnection } from '../../src/frontend/src/shared/api/use-connection'
import { healthUrl } from '../../src/frontend/src/shared/api/health'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('uses the same origin in Electron and only loopback for Vite', () => {
  expect(healthUrl(false, 'https://example.org')).toBe('/health/live')
  expect(healthUrl(true, 'http://localhost:9999')).toBe('http://localhost:9999/health/live')
  expect(() => healthUrl(true, 'http://127.0.0.1@example.org')).toThrow()
})

it('recovers from disconnection on retry without exposing technical errors', async () => {
  const fetcher = vi
    .fn()
    .mockRejectedValueOnce(new Error('sensitive'))
    .mockResolvedValueOnce(Response.json({ status: 'healthy' }))
  vi.stubGlobal('fetch', fetcher)
  const { result } = renderHook(useConnection)
  await waitFor(() => expect(result.current.status).toBe('unavailable'))
  act(() => {
    result.current.retry()
    result.current.retry()
  })
  await waitFor(() => expect(result.current.status).toBe('connected'))
  expect(fetcher).toHaveBeenCalledTimes(2)
})

it('rejects a 200 response with the wrong body', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ status: 'other' }))
  const { result } = renderHook(useConnection)
  await waitFor(() => expect(result.current.status).toBe('unavailable'))
})

it('aborts pending requests on unmount or timeout', async () => {
  vi.useFakeTimers()
  const signals: AbortSignal[] = []
  vi.stubGlobal('fetch', (_url: string, init: RequestInit) => {
    signals.push(init.signal!)
    return new Promise(() => {})
  })
  const first = renderHook(useConnection)
  first.unmount()
  expect(signals[0]!.aborted).toBe(true)
  const next = renderHook(useConnection)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(3000)
  })
  expect(next.result.current.status).toBe('unavailable')
  expect(signals[1]!.aborted).toBe(true)
})
