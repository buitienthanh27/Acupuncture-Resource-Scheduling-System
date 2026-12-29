import { afterAll, beforeAll, expect, it } from 'vitest'
import { PgReadSnapshotRunner } from '../../src/backend/infrastructure/database/pg-read-snapshot.js'
import { PgDispatchCatalog } from '../../src/backend/infrastructure/repositories/resources/scheduling.js'
import { SchedulingExecutor } from '../../src/backend/infrastructure/workers/scheduling/executor.js'
import { fixture as scheduling } from '../unit/scheduling-fixture.js'
import { fixture } from './catalog-fixture.js'

const db = fixture()
const runner = new PgReadSnapshotRunner(db.tx)
const catalog = new PgDispatchCatalog(db.tx.resolve)
beforeAll(() => db.create())
afterAll(() => db.close())

it('uses one repeatable snapshot across readers even during a concurrent parameter change', async () => {
  const ctx = await runner.run(async (ctx) => {
    const tx = runner.transaction(ctx)
    const client = db.tx.resolve(tx)
    const before = await catalog.scheduling(tx)
    expect(before.mode).toBe('RECOMMEND_ONLY')
    await db.pool.query("UPDATE clinic_operational_state SET dispatch_mode='AUTO_ASSIGN'")
    expect((await catalog.scheduling(tx)).mode).toBe(before.mode)
    expect((await client.query('SHOW transaction_read_only')).rows[0].transaction_read_only).toBe('on')
    expect((await client.query('SHOW transaction_isolation')).rows[0].transaction_isolation).toBe('repeatable read')
    return ctx
  })
  expect(() => runner.transaction(ctx)).toThrow('Inactive snapshot')
  expect((await runner.run((ctx) => catalog.scheduling(runner.transaction(ctx)))).mode).toBe('AUTO_ASSIGN')
  await expect(
    runner.run((ctx) =>
      db.tx.resolve(runner.transaction(ctx)).query("UPDATE clinic_operational_state SET dispatch_mode='RECOMMEND_ONLY'")
    )
  ).rejects.toMatchObject({ code: '25006' })
  expect(db.pool.idleCount).toBe(db.pool.totalCount)
})

it('executes the built worker off-thread, rejects overload, cancels and releases the slot', async () => {
  const executor = new SchedulingExecutor(1)
  const snapshot = scheduling()
  snapshot.policy.budgetMs = 2000
  const job = { type: 'evaluate' as const, snapshot }
  const control = new AbortController()
  const first = executor.run(job, control.signal)
  await expect(executor.run(job, control.signal)).rejects.toThrow('DISPATCH_BUSY')
  control.abort()
  await expect(first).rejects.toThrow('CANCELLED')
  const signal = new AbortController().signal
  const second = executor.run(job, signal)
  await new Promise<void>((resolve) => setImmediate(resolve))
  expect(db.pool.idleCount).toBe(db.pool.totalCount)
  expect(await second).toMatchObject({ type: 'evaluate', result: { score: { completedWithinH: 1 } } })
  snapshot.policy.budgetMs = 1
  await expect(executor.run(job, signal)).rejects.toThrow('NO_FEASIBLE_PLAN_WITHIN_BUDGET')
})

it('returns only the last validated candidate on watchdog expiry, with a replayable count', async () => {
  const executor = new SchedulingExecutor(1, new URL('./fixtures/scheduling-stalled.mjs', import.meta.url))
  const snapshot = scheduling()
  snapshot.policy.budgetMs = 1000
  const job = { type: 'evaluate' as const, snapshot }
  const signal = new AbortController().signal
  const pending = executor.run(job, signal)
  expect((await db.pool.query('SELECT 1 AS live')).rows).toEqual([{ live: 1 }])
  const response = await pending
  expect(response).toMatchObject({
    type: 'evaluate',
    result: { termination: 'BEST_FOUND_TIME_LIMIT', exploredCount: 1 }
  })
  const replay = await new SchedulingExecutor(1).run(job, signal)
  expect(replay.result).toEqual({ ...response.result, termination: 'BEST_FOUND' })
})
