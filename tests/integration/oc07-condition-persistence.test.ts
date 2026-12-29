import { randomUUID } from 'node:crypto'
import { Pool } from 'pg'
import { afterAll, beforeAll, expect, expectTypeOf, it } from 'vitest'
import type { ConditionGroup, ConditionDetail, ClinicRoom } from '../../src/backend/domain/resources/conditions.js'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'
import { PgConditions } from '../../src/backend/infrastructure/repositories/resources/pg-conditions.js'
import type {
  groups,
  details,
  rooms
} from '../../src/backend/infrastructure/repositories/resources/condition-tables.js'
import { PgUnitOfWork } from '../../src/backend/infrastructure/database/pg-unit-of-work.js'
import { readMigration } from '../migrations.js'
import { fixture } from './catalog-fixture.js'
import { testDatabase } from './provider.js'

const db = fixture()
const role = 'runtime_' + db.schema
const runtime = new Pool({
  ...testDatabase(process.env),
  options: '-c search_path=' + db.schema + ',public -c role=' + role,
  statement_timeout: 5000
})
const uow = new PgUnitOfWork(runtime)
const repo = new PgConditions(uow.resolve)
const group = (code: string) => ({ id: randomUUID(), code, name: 'Nhóm ' + code, notes: '', active: true, version: 1 })

beforeAll(async () => {
  await db.create()
  await db.tx.run(async (tx) => {
    const client = db.tx.resolve(tx)
    await client.query('CREATE ROLE ' + role + ' NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE')
    await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)", [role])
    for (const migration of ['020_identity_audit', '065_condition_catalog', '066_details_rooms'] as const)
      await client.query(await readMigration(migration))
  })
})

afterAll(async () => {
  await runtime.end()
  await db.close()
  const admin = new Pool(testDatabase(process.env))
  try {
    await admin.query('DROP ROLE IF EXISTS ' + role)
  } finally {
    await admin.end()
  }
})

it('keeps inferred select types identical to the catalog port', () => {
  // ConditionDetail is an intersection. Compare its flattened set of fields.
  type Columns<T> = { [K in keyof T]: T[K] }
  expectTypeOf<typeof groups.$inferSelect>().toEqualTypeOf<ConditionGroup>()
  expectTypeOf<typeof details.$inferSelect>().toEqualTypeOf<Columns<ConditionDetail>>()
  expectTypeOf<typeof rooms.$inferSelect>().toEqualTypeOf<Omit<ClinicRoom, 'stations'>>()
})

it('uses one transaction in both directions and rolls back both writes on a duplicate', async () => {
  const g = group('ROLLBACK')
  const room = randomUUID()
  let expired!: TransactionContext
  await expect(
    uow.run(async (tx) => {
      expired = tx
      const client = uow.resolve(tx)
      await repo.create(tx, g)
      expect((await client.query('SELECT * FROM condition_groups WHERE id=$1', [g.id])).rows).toEqual([g])
      await client.query('INSERT INTO clinic_rooms(id,code,name) VALUES ($1,$2,$3)', [room, 'TEMP', 'Phòng thử'])
      expect((await repo.rooms(tx)).find((r) => r.id === room)).toMatchObject({ version: 1, stations: 0 })
      expect((await runtime.query('SELECT id FROM condition_groups WHERE id=$1', [g.id])).rowCount).toBe(0)
      await repo.create(tx, { ...g, id: randomUUID(), name: 'Trùng mã' })
    })
  ).rejects.toMatchObject({ code: 'DUPLICATE_CONDITION' })
  await expect(repo.groups(expired)).rejects.toThrow('Inactive transaction context')
  expect((await runtime.query('SELECT id FROM condition_groups WHERE id=$1', [g.id])).rowCount).toBe(0)
  expect((await runtime.query('SELECT id FROM clinic_rooms WHERE id=$1', [room])).rowCount).toBe(0)
})

it('allows only one of two writers to update the same group revision', async () => {
  const original = await uow.run((tx) => repo.create(tx, group('RACE')))
  const results = await Promise.allSettled(
    ['A', 'B'].map((notes) => uow.run((tx) => repo.update(tx, { ...original, notes })))
  )
  expect(results.filter((r) => r.status === 'rejected')).toMatchObject([{ reason: { code: 'STALE_REVISION' } }])
  const saved = (await uow.run((tx) => repo.groups(tx))).find((g) => g.id === original.id)
  expect(saved?.version).toBe(2)
  expect(results.filter((r) => r.status === 'fulfilled')).toEqual([{ status: 'fulfilled', value: saved }])
})

it('preserves detail ownership, mutable fields, immutable codes, defaults and stale errors', async () => {
  const a = await uow.run((tx) => repo.create(tx, group('A')))
  const b = await uow.run((tx) => repo.create(tx, group('B')))
  const detail = { ...group('D'), groupId: a.id }
  const room = { id: randomUUID(), code: 'TEST', name: 'Phòng thử', notes: '', version: 1 }
  await uow.run(async (tx) => {
    expect(await repo.saveDetail(tx, { ...detail, active: false, version: 5 }, true)).toEqual(detail)
    expect(await repo.saveRoom(tx, { ...room, version: 5 }, true)).toEqual(room)
    const moved = { ...detail, groupId: b.id, active: false, notes: "O'Neil $1" }
    expect(await repo.saveDetail(tx, { ...moved, code: 'OTHER' }, false)).toEqual({ ...moved, version: 2 })
    expect(await repo.saveRoom(tx, { ...room, name: 'Mới', code: 'OTHER' }, false)).toEqual({
      ...room,
      name: 'Mới',
      version: 2
    })
    expect(await repo.details(tx)).toContainEqual({ ...moved, version: 2 })
    expect(await repo.rooms(tx)).toContainEqual({ ...room, name: 'Mới', version: 2, stations: 0 })
  })
  await expect(uow.run((tx) => repo.saveDetail(tx, detail, false))).rejects.toMatchObject({ code: 'STALE_REVISION' })
  await expect(uow.run((tx) => repo.saveRoom(tx, room, false))).rejects.toMatchObject({ code: 'STALE_REVISION' })
  await expect(
    uow.run((tx) => repo.saveDetail(tx, { ...group('ORPHAN'), groupId: randomUUID() }, true))
  ).rejects.toMatchObject({ code: '23503' })
})

it('retains both the application guard and database denial of deletes outside demo schemas', async () => {
  const g = await uow.run((tx) => repo.create(tx, group('KEEP')))
  expect(await uow.run((tx) => repo.disposable(tx))).toBe(false)
  await expect(uow.run((tx) => repo.remove(tx, 'group', g.id, g.version))).rejects.toMatchObject({ code: '42501' })
  expect(await uow.run((tx) => repo.groups(tx))).toContainEqual(g)
})
