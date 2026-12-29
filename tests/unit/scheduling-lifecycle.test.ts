import { expect, it, vi } from 'vitest'
import { mayAuto } from '../../src/backend/application/use-cases/scheduling/auto.js'
import { AutoLoop } from '../../src/backend/bootstrap/auto.js'
import { ReplanUnstartedSteps } from '../../src/backend/application/use-cases/scheduling/replan.js'
import { solve } from '../../src/backend/domain/scheduling/solve.js'
import { at, busy, fixture, staff } from './scheduling-fixture.js'

it('re-evaluates on a timer without events, coalesces changes, honours a crash hold and stops on exit', async () => {
  vi.useFakeTimers()
  let suspended = false
  const execute = vi.fn(async (signal: AbortSignal, due = false) => {
    expect(signal.aborted).toBe(false)
    return due ? [] : [Date.now() + 30000]
  })
  const fail = vi.fn()
  const loop = new AutoLoop(
    { execute },
    {
      inspect: async () => ({ binding: 'established', recovery: false, autoResumeRequired: suspended }),
      requireAutoConfirmation: vi.fn(),
      enableAutoEvaluation: vi.fn()
    },
    fail
  )
  try {
    loop.start()
    loop.changed()
    loop.changed()
    await vi.advanceTimersByTimeAsync(1)
    expect(execute).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(29999)
    expect(execute.mock.calls[1]?.[1]).toBe(true)
    suspended = true
    loop.changed()
    await vi.advanceTimersByTimeAsync(10)
    expect(execute).toHaveBeenCalledTimes(2)
    suspended = false
    loop.changed()
    await vi.advanceTimersByTimeAsync(1)
    await loop.stop()
    loop.changed()
    await vi.advanceTimersByTimeAsync(31000)
    expect(execute).toHaveBeenCalledTimes(3)
    expect(execute.mock.calls[0]?.[0].aborted).toBe(true)
    expect(fail).not.toHaveBeenCalled()
  } finally {
    await loop.stop()
    vi.useRealTimers()
  }
})

it('replaces only an unstarted Auto assignment at the same time, protecting every actual hold', () => {
  const s = fixture()
  s.mode = 'AUTO_ASSIGN'
  const plan = solve(s).schedule[0]!
  const group = {
    session: 'S',
    plan,
    source: 'AUTO_ASSIGN',
    orderId: s.queue[0]!.orderId,
    orderVersion: 1,
    policyId: s.policy.id,
    unstarted: true,
    noContact: true
  }
  s.beds = [{ ...s.beds[0]!, state: 'RESERVED' }]
  s.employees = [{ ...staff('A'), pending: 'OFF_DUTY' }, staff('B')]
  const replan = new ReplanUnstartedSteps()
  const old = structuredClone(group)
  expect(replan.execute(s, group, 'A', true)).toMatchObject({ replacement: 'B', plan: { bed: 'G1', start: s.asOf } })
  expect(group).toEqual(old)
  for (const changed of [
    { unstarted: false },
    { noContact: false },
    { source: 'RECOMMENDED_APPROVED' },
    { orderVersion: 2 }
  ])
    expect(() => replan.execute(s, { ...group, ...changed }, 'A', true)).toThrow('RECHECK_REQUIRED')
  expect(() => replan.execute(s, group, 'A', false)).toThrow('RECHECK_REQUIRED')
  expect(() => replan.execute({ ...s, asOf: at(16) }, group, 'A', true)).toThrow('RECHECK_REQUIRED')
  for (const h of [busy('B', -5, 1), busy('B', -10, null)]) {
    s.holds = [h]
    expect(() => replan.execute(s, group, 'A', true)).toThrow('RECHECK_REQUIRED')
    expect(s.holds).toEqual([h])
  }
})

it('DSP-05/07 keeps running work and separates a paused intake from a hard scheduling stop', () => {
  const s = fixture()
  s.accepting = false
  s.mode = 'AUTO_ASSIGN'
  s.holds = [busy('A', -2, null)]
  const before = structuredClone(s)
  expect(mayAuto(s)).toBe(true)
  expect(solve(s).schedule).toHaveLength(0)
  for (const blocked of [
    { recovery: true },
    { autoResumeRequired: true },
    { shiftEnd: s.asOf },
    { mode: 'RECOMMEND_ONLY' as const }
  ])
    expect(mayAuto({ ...s, ...blocked })).toBe(false)
  expect(s).toEqual(before)
})
