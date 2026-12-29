import { afterAll, beforeAll, expect, it } from 'vitest'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'
import { PgUnitOfWork } from '../../src/backend/infrastructure/database/pg-unit-of-work.js'
import { createPool } from '../../src/backend/infrastructure/database/pg-pool.js'
import { pgReadiness } from '../../src/backend/infrastructure/database/pg-readiness.js'
import { withinBudget } from '../../src/backend/application/use-cases/system/readiness.js'
import { testDatabase, verifyProvider } from './provider.js'

const db = testDatabase(process.env)
const pool = createPool(db, () => {})
const uow = new PgUnitOfWork(pool)
beforeAll(async () => {
  expect(await verifyProvider(process.env)).toBe(true)
})
afterAll(() => pool.end())

it('checks installed extensions and the independent production readiness path', async () => {
  const extensions = await pool.query("SELECT extname FROM pg_extension WHERE extname IN ('btree_gist','pg_trgm')")
  expect(extensions.rowCount).toBe(2)
  expect(await withinBudget(pgReadiness(pool), 3000)).toBe(true)
})

it('reports a failed real connection without credentials', async () => {
  await expect(verifyProvider({ ...process.env, CLINICFLOW_DB_PASSWORD: 'invalid-test-only' })).rejects.toThrow(
    /^Failed: PostgreSQL provider connection or query$/
  )
})

it('uses one client for two ports and maps text, null, bigint and UTC without loss', async () => {
  const value = "O'Neil $1"
  const iso = '2026-12-17T02:15:00.123Z'
  const writePort = async (context: TransactionContext, text: string) => {
    const client = uow.resolve(context)
    await client.query('INSERT INTO cf_pair VALUES ($1, $2, $3, $4)', [text, null, 9007199254740993n, iso])
    return client
  }
  const readPort = async (context: TransactionContext) => {
    const client = uow.resolve(context)
    const result = await client.query<{ label: string; note: string | null; n: string; instant: Date }>(
      'SELECT label, note, n, instant FROM cf_pair'
    )
    return { client, values: result.rows.map((r) => [r.label, r.note, BigInt(r.n), r.instant.toISOString()]) }
  }
  let closed!: TransactionContext
  await uow.run(async (tx) => {
    closed = tx
    await uow.resolve(tx).query('CREATE TEMP TABLE cf_pair(label text, note text, n bigint, instant timestamptz)')
    const first = await writePort(tx, value)
    await writePort(tx, '')
    const result = await readPort(tx)
    expect(result.client === first).toBe(true)
    expect(result.values).toEqual([
      [value, null, 9007199254740993n, iso],
      ['', null, 9007199254740993n, iso]
    ])
  })
  expect(() => uow.resolve(closed)).toThrow('Inactive')
  expect((await pool.query('SELECT count(*) AS n FROM cf_pair')).rows[0].n).toBe('2')
  let rolled!: TransactionContext
  await expect(
    uow.run(async (tx) => {
      rolled = tx
      await writePort(tx, 'discard')
      await uow.resolve(tx).query('SELECT 1/0')
    })
  ).rejects.toMatchObject({ code: '22012' })
  expect(() => uow.resolve(rolled)).toThrow('Inactive')
  expect(await uow.run(async (tx) => (await readPort(tx)).values.length)).toBe(2)
  expect(pool.idleCount).toBe(pool.totalCount)
})

it('isolates overlapping transactions and leaves only the committed temp table', async () => {
  const both = Promise.withResolvers<void>()
  const clients = new Set()
  const run = (fail: boolean) =>
    uow.run(async (tx) => {
      const client = uow.resolve(tx)
      clients.add(client)
      await client.query('CREATE TEMP TABLE cf_parallel(x integer)')
      await client.query('INSERT INTO cf_parallel VALUES ($1)', [fail ? 0 : 1])
      if (clients.size === 2) both.resolve()
      await both.promise
      expect(uow.resolve(tx) === client).toBe(true)
      if (fail) throw new Error('intentional rollback')
    })
  const results = await Promise.allSettled([run(false), run(true)])
  expect(results.map((result) => result.status)).toEqual(['fulfilled', 'rejected'])
  expect(clients.size).toBe(2)
  const leases = await Promise.all([pool.connect(), pool.connect()])
  try {
    const values = await Promise.all(
      leases.map(async (client) => {
        const exists = await client.query("SELECT to_regclass('pg_temp.cf_parallel') AS t")
        if (!exists.rows[0].t) return null
        return (await client.query('SELECT x FROM cf_parallel')).rows[0].x
      })
    )
    expect(values).toEqual(expect.arrayContaining([null, 1]))
  } finally {
    leases.forEach((client) => client.release())
  }
  expect(pool.idleCount).toBe(pool.totalCount)
})
