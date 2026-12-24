import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { performance } from 'node:perf_hooks'
import { Client, Pool } from 'pg'
import { PgUnitOfWork } from '../dist/backend/infrastructure/database/pg-unit-of-work.js'
import { PgConditions } from '../dist/backend/infrastructure/repositories/resources/pg-conditions.js'
import { sandbox } from './demo/database.mjs'

// Baseline queries from PgConditions at 00d9c70. Test-only, never used by the server.
async function readSql(db) {
  return [
    (await db.query('SELECT id,code,name,notes,active,version FROM condition_groups ORDER BY name,id')).rows,
    (await db.query('SELECT id,group_id AS "groupId",name,code,notes,active,version FROM condition_details ORDER BY name,code')).rows,
    (await db.query(`SELECT r.*, count(b.id)::int AS stations FROM clinic_rooms r
      LEFT JOIN beds b ON b.room_zone=r.code GROUP BY r.id ORDER BY r.name,r.code`)).rows,
  ]
}

async function writeSql(db, { group: g, detail: d, room: r }) {
  const one = async (sql, params) => (await db.query(sql, params)).rows[0]
  const fields = ' RETURNING id,code,name,notes,active,version,group_id AS "groupId"'
  const saved = [
    await one('INSERT INTO condition_groups(id,code,name,notes) VALUES ($1,$2,$3,$4) RETURNING *',
      [g.id,g.code,g.name,g.notes]),
    await one('INSERT INTO condition_details(id,code,name,notes,group_id) VALUES ($1,$2,$3,$4,$5)' + fields,
      [d.id,d.code,d.name,d.notes,d.groupId]),
    await one('INSERT INTO clinic_rooms(id,code,name,notes) VALUES ($1,$2,$3,$4) RETURNING *',
      [r.id,r.code,r.name,r.notes]),
    await one('UPDATE condition_groups SET name=$3,notes=$4,active=$5,version=version+1 WHERE id=$1 AND version=$2 RETURNING *',
      [g.id,g.version,g.name,'Đổi',g.active]),
    await one('UPDATE condition_details SET name=$3,notes=$4,group_id=$5,active=$6,version=version+1 WHERE id=$1 AND version=$2' + fields,
      [d.id,d.version,d.name,'Đổi',d.groupId,false]),
    await one('UPDATE clinic_rooms SET name=$3,notes=$4,version=version+1 WHERE id=$1 AND version=$2 RETURNING *',
      [r.id,r.version,r.name,'Đổi']),
  ]
  for (const [table,id] of [['condition_details',d.id],['clinic_rooms',r.id],['condition_groups',g.id]]) {
    const result = await db.query('DELETE FROM ' + table + ' WHERE id=$1 AND version=$2', [id,2])
    assert.equal(result.rowCount, 1)
  }
  return saved
}

async function writeOrm(repo, tx, { group, detail, room }) {
  const saved = [
    await repo.create(tx, group),
    await repo.saveDetail(tx, detail, true),
    await repo.saveRoom(tx, room, true),
    await repo.update(tx, { ...group, notes: 'Đổi' }),
    await repo.saveDetail(tx, { ...detail, notes: 'Đổi', active: false }, false),
    await repo.saveRoom(tx, { ...room, notes: 'Đổi' }, false),
  ]
  await repo.remove(tx, 'detail', detail.id, 2)
  await repo.remove(tx, 'room', room.id, 2)
  await repo.remove(tx, 'group', group.id, 2)
  return saved
}

async function seed(db) {
  const admin = new PgUnitOfWork(db.pool)
  await admin.run(async tx => {
    const client = admin.resolve(tx)
    await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)", [db.role])
    for (const name of ['065_condition_catalog', '066_details_rooms'])
      await client.query(await readFile('src/backend/infrastructure/database/migrations/' + name + '.sql', 'utf8'))
    await client.query(`
      INSERT INTO condition_groups(id,code,name) SELECT uuidv4(),'G'||n,'Nhóm '||n FROM generate_series(1,100) n;
      INSERT INTO condition_details(id,group_id,code,name)
        SELECT uuidv4(),g.id,g.code||'_'||n,'Bệnh '||n FROM condition_groups g CROSS JOIN generate_series(1,5) n;
      INSERT INTO clinic_rooms(id,code,name) SELECT uuidv4(),'R'||n,'Phòng '||n FROM generate_series(1,30) n;
    `)
  })
}

class CountingClient extends Client {
  statements = 0
  query(...args) {
    this.statements++
    return super.query(...args)
  }
}

const db = await sandbox()
const runtime = new Pool({ ...db.restricted.db, Client: CountingClient, max: 1, statement_timeout: 5000 })
const uow = new PgUnitOfWork(runtime)
const repo = new PgConditions(uow.resolve)
const item = code => ({ id: randomUUID(), code, name: 'Thử ' + code, notes: "Mẫu ' $1", version: 1 })
const group = { ...item('TG'), active: true }
const data = { group, detail: { ...item('TD'), active: true, groupId: group.id }, room: item('TR') }
const warmup = 10, iterations = 100

async function compare(label, count, sql, orm) {
  const times = { sql: [], drizzle: [] }
  for (let i = -warmup; i < iterations; i++) {
    const results = {}
    // Same connection, separate transactions. Alternate which adapter goes first.
    for (const name of i % 2 ? ['sql', 'drizzle'] : ['drizzle', 'sql']) {
      results[name] = await uow.run(async tx => {
        const client = uow.resolve(tx)
        const startCount = client.statements
        const start = performance.now()
        const value = name === 'sql' ? await sql(client) : await orm(tx)
        const elapsed = performance.now() - start
        assert.equal(client.statements - startCount, count)
        if (i >= 0) times[name].push(elapsed)
        return value
      })
    }
    assert.deepEqual(results.drizzle, results.sql)
  }
  for (const [name, samples] of Object.entries(times)) {
    samples.sort((a,b) => a-b)
    const percentile = p => Number(samples[Math.ceil(p * samples.length) - 1].toFixed(3))
    console.log({ label, name, count, iterations, p50ms: percentile(0.5), p95ms: percentile(0.95) })
  }
}

try {
  await seed(db)
  await uow.run(async tx => {
    assert.equal(await repo.disposable(tx), true)
    const [groups, details, rooms] = await readSql(uow.resolve(tx))
    assert.ok(rooms.some(r => r.stations > 0) && rooms.some(r => r.stations === 0))
    console.log({ groups: groups.length, details: details.length, rooms: rooms.length, warmup })
    await assert.rejects(repo.remove(tx, 'room', rooms[0].id, 0), { code: 'STALE_REVISION' })
  })
  await assert.rejects(uow.run(tx => repo.remove(tx, 'group', group.id, 1)), { code: 'STALE_REVISION' })
  for (const entity of ['group', 'room']) {
    await assert.rejects(uow.run(async tx => {
      const linked = entity === 'group' ? (await repo.groups(tx))[0] : (await repo.rooms(tx)).find(r => r.stations > 0)
      await repo.remove(tx, entity, linked.id, linked.version)
    }), { code: 'LINKED_CATALOG' })
  }
  await compare('read', 3, readSql, async tx => [await repo.groups(tx), await repo.details(tx), await repo.rooms(tx)])
  await compare('write', 9, client => writeSql(client, data), tx => writeOrm(repo, tx, data))
} finally {
  await runtime.end()
  await db.close()
}
