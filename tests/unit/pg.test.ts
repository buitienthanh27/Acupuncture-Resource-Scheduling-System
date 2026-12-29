import { EventEmitter } from 'node:events'
import { expect, it, vi } from 'vitest'
import type { Pool, PoolClient } from 'pg'
import { PgUnitOfWork } from '../../src/backend/infrastructure/database/pg-unit-of-work.js'
import { verifyProvider } from '../integration/provider.js'
import { pgReadiness } from '../../src/backend/infrastructure/database/pg-readiness.js'
import { withinBudget } from '../../src/backend/application/use-cases/system/readiness.js'

function fake() {
  const release = vi.fn()
  const query = vi.fn(async (command: string) => ({ command }))
  const client = Object.assign(new EventEmitter(), { release, query }) as unknown as PoolClient
  const connect = vi.fn(async () => client)
  const pool = { connect } as unknown as Pool
  return { client, connect, query, release, pool }
}

it('does not probe the default pg server or any unnamed database', async () => {
  await expect(verifyProvider({})).rejects.toThrow('Not Run')
})

it('does not release if checkout failed and discards a broken client exactly once', async () => {
  const { pool, connect, query, release } = fake()
  const uow = new PgUnitOfWork(pool)
  connect.mockRejectedValueOnce(new Error('checkout'))
  await expect(uow.run(async () => {})).rejects.toThrow('checkout')
  expect(release).not.toHaveBeenCalled()
  query.mockRejectedValueOnce(new Error('begin'))
  await expect(uow.run(async () => {})).rejects.toThrow('begin')
  expect(release).toHaveBeenCalledExactlyOnceWith(true)
})

it('propagates release failures and invalidates the transaction', async () => {
  const { pool, release } = fake()
  const uow = new PgUnitOfWork(pool)
  release.mockImplementationOnce(() => {
    throw new Error('release')
  })
  let stale!: () => PoolClient
  await expect(
    uow.run(async (tx) => {
      stale = () => uow.resolve(tx)
    })
  ).rejects.toThrow('release')
  expect(stale).toThrow('Inactive')
  expect(release).toHaveBeenCalledTimes(1)
})

it('discards on rollback failure without masking the application error', async () => {
  const { pool, query, release } = fake()
  await expect(
    new PgUnitOfWork(pool).run(async () => {
      query.mockRejectedValueOnce(new Error('network'))
      throw new Error('primary')
    })
  ).rejects.toThrow('primary')
  expect(release).toHaveBeenCalledExactlyOnceWith(true)
})

it('includes pool wait and query time in one deadline, including late checkouts', async () => {
  vi.useFakeTimers()
  try {
    for (const checkout of [true, false]) {
      const { pool, query, connect, release } = fake()
      const stall = () => new Promise<never>(() => {})
      if (checkout) connect.mockImplementationOnce(stall)
      else query.mockImplementationOnce(stall)
      const result = withinBudget(pgReadiness(pool), 3000)
      await vi.advanceTimersByTimeAsync(3000)
      expect(await result).toBe(false)
      if (!checkout) expect(release).toHaveBeenCalledExactlyOnceWith(true)
    }
    const { client, pool, connect, release, query } = fake()
    const late = Promise.withResolvers<PoolClient>()
    connect.mockReturnValueOnce(late.promise)
    const result = withinBudget(pgReadiness(pool), 250)
    await vi.advanceTimersByTimeAsync(250)
    expect(await result).toBe(false)
    late.resolve(client)
    await vi.advanceTimersByTimeAsync(1)
    expect(query).not.toHaveBeenCalled()
    expect(release).toHaveBeenCalledOnce()
  } finally {
    vi.useRealTimers()
  }
})
