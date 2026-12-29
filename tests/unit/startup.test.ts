import { afterEach, expect, it, vi } from 'vitest'
import { ReadStartup, type Installation } from '../../src/backend/application/use-cases/system/startup.js'

const established: Installation = { binding: 'established', recovery: false, autoResumeRequired: false }
const ports = (state = established) => ({
  inspect: vi.fn(async () => state),
  requireAutoConfirmation: vi.fn(async () => {}),
  enableAutoEvaluation: vi.fn()
})
afterEach(() => {
  vi.useRealTimers()
})

it('recovers at second 20 and never overlaps checks', async () => {
  let time = 0
  const p = ports()
  const probe = vi.fn(async () => time >= 20_000)
  const startup = new ReadStartup(probe, p, false, () => time)
  const first = startup.read()
  expect(startup.read()).toBe(first)
  expect(await first).toEqual({ status: 'STARTING', retryAllowed: false })
  expect(probe).toHaveBeenCalledOnce()
  expect(p.enableAutoEvaluation).not.toHaveBeenCalled()
  time = 20_000
  expect(await startup.read()).toEqual({ status: 'READY' })
  await startup.read()
  expect(p.enableAutoEvaluation).toHaveBeenCalledOnce()
  expect(p.inspect.mock.invocationCallOrder[0]!).toBeLessThan(p.enableAutoEvaluation.mock.invocationCallOrder[0]!)
})

it('limits each attempt to 3s and the final attempt to the remaining part of 30s', async () => {
  vi.useFakeTimers({ now: 0 })
  const p = ports()
  const probe = vi.fn(async (): Promise<boolean> => new Promise(() => {}))
  const startup = new ReadStartup(probe, p, false, Date.now)
  const first = startup.read()
  await vi.advanceTimersByTimeAsync(3000)
  expect(await first).toEqual({ status: 'STARTING', retryAllowed: false })
  await vi.advanceTimersByTimeAsync(26_500)
  const last = startup.read(true)
  await vi.advanceTimersByTimeAsync(500)
  expect(await last).toEqual({ status: 'STARTING', retryAllowed: true })
  const countAtDeadline = probe.mock.calls.length
  expect(countAtDeadline).toBeGreaterThan(2)
  await vi.advanceTimersByTimeAsync(60_000)
  expect((await startup.read()).status).toBe('STARTING')
  expect(probe).toHaveBeenCalledTimes(countAtDeadline)
  probe.mockResolvedValueOnce(true)
  expect(await startup.read(true)).toEqual({ status: 'READY' })
})

it('automatically recovers at 20s without a second request and stops checking', async () => {
  vi.useFakeTimers({ now: 0 })
  const p = ports()
  const probe = vi.fn(async () => Date.now() >= 20_000)
  const startup = new ReadStartup(probe, p, false, Date.now)
  await startup.read()
  await vi.advanceTimersByTimeAsync(19_999)
  expect(p.enableAutoEvaluation).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(p.enableAutoEvaluation).toHaveBeenCalledOnce()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(probe).toHaveBeenCalledTimes(21)
  expect(await startup.read()).toEqual({ status: 'READY' })
})

it('cancels an in-flight probe and never enables the worker after cancellation', async () => {
  const p = ports()
  const startup = new ReadStartup(async () => new Promise(() => {}), p, false)
  const pending = startup.read()
  startup.cancel()
  expect(await pending).toEqual({ status: 'BLOCKED' })
  expect(p.enableAutoEvaluation).not.toHaveBeenCalled()
})

it('persists the auto hold on a verified crash and respects it after a clean exit', async () => {
  const p = ports()
  const crashed = new ReadStartup(async () => true, p, true)
  await crashed.read()
  expect(p.requireAutoConfirmation).toHaveBeenCalledOnce()
  expect(p.inspect.mock.invocationCallOrder[0]!).toBeLessThan(p.requireAutoConfirmation.mock.invocationCallOrder[0]!)
  p.inspect.mockResolvedValue({ ...established, autoResumeRequired: true })
  await new ReadStartup(async () => true, p, false).read()
  expect(p.enableAutoEvaluation).not.toHaveBeenCalled()
})

it.each([
  { ...established, recovery: true },
  { ...established, binding: 'invalid' as const }
])('blocks all worker writes before restore or dataset verification', async (state) => {
  const p = ports(state)
  const startup = new ReadStartup(async () => true, p, true)
  await startup.read()
  await startup.read(true)
  expect(p.inspect).toHaveBeenCalledOnce()
  expect(p.requireAutoConfirmation).not.toHaveBeenCalled()
  expect(p.enableAutoEvaluation).not.toHaveBeenCalled()
})

it('OPS-05 rechecks an earlier recovery result after release without restarting Auto', async () => {
  const p = ports({ ...established, recovery: true })
  const startup = new ReadStartup(async () => true, p, false)
  expect((await startup.read()).status).toBe('RECOVERY_REQUIRED')
  p.inspect.mockResolvedValue({ ...established, autoResumeRequired: true })
  expect((await startup.read(true)).status).toBe('RECOVERY_REQUIRED')
  expect((await startup.afterRecovery()).status).toBe('READY')
  expect(p.enableAutoEvaluation).not.toHaveBeenCalled()
})
