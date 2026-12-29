import { readMigration } from '../migrations.js'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import express from 'express'
import request from 'supertest'
import { Pool } from 'pg'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { protectedApi } from '../../src/backend/bootstrap/container.js'
import { PgUnitOfWork } from '../../src/backend/infrastructure/database/pg-unit-of-work.js'
import { testDatabase } from './provider.js'
import { fixture } from './catalog-fixture.js'

const db = fixture()
const role = 'runtime_' + db.schema
const origin = 'https://127.0.0.1:4100'
const runtime = new Pool({
  ...testDatabase(process.env),
  options: '-c search_path=' + db.schema + ',public -c role=' + role,
  connectionTimeoutMillis: 3000,
  statement_timeout: 5000
})
const uow = new PgUnitOfWork(runtime)
const ownerPassword = randomUUID()
const handover = randomUUID()
const publish = vi.fn()
const dutyLoad = vi.fn(async () => ({ actual: 0, monitors: 0, plannedIds: [] as string[], busy: [] }))
let initial = true
const installation = {
  async inspect() {
    return {
      binding: initial ? ('handover' as const) : ('established' as const),
      recovery: false,
      autoResumeRequired: false
    }
  },
  async requireAutoConfirmation() {},
  enableAutoEvaluation() {}
}
function client(attemptsPerMinute = 90) {
  const { router } = protectedApi(uow, installation, {
    origin,
    attemptsPerMinute,
    failureLimit: 4,
    cooldownMs: 60000,
    datasetId: db.dataset,
    async handover(req) {
      return req.get('x-test-handover') === handover ? db.dataset : null
    },
    clinical: { responsibilities: dutyLoad, affectedOrders: async () => [], machineOccupied: async () => false },
    publish,
    notifyFailure: vi.fn(),
    revokeStreams: vi.fn()
  })
  return request(express().use('/api/v1', router))
}
const api = client()
let owner: Session
let recoveryCode: string
interface Session {
  cookie: string
  csrf: string
}
const post = (path: string) => api.post('/api/v1' + path).set('Origin', origin)
function authorize(r: request.Test, session: Session) {
  return r.set('Cookie', session.cookie).set('X-CSRF-Token', session.csrf).set('Origin', origin)
}
function get(path: string, session: Session) {
  return authorize(api.get('/api/v1' + path), session)
}
async function login(username: string, password: string) {
  const r = await post('/auth/login').send({ username, password }).expect(200)
  const header = r.get('Set-Cookie')![0]!
  expect(header).toContain('HttpOnly')
  expect(header).toContain('Secure')
  expect(header).toContain('SameSite=Lax')
  expect(r.get('Cache-Control')).toBe('no-store')
  expect(r.body.token).toBeUndefined()
  return { cookie: header.split(';')[0]!, csrf: r.body.csrfToken }
}
const profile = (username: string, roles: string[]) => ({ username, displayName: 'Test', employeeId: null, roles })
async function issue(username: string, roles: string[]) {
  const result = await authorize(post('/users'), owner).send(profile(username, roles)).expect(200)
  return { id: result.body.id as string, temp: result.body.temporaryPassword as string }
}
async function change(username: string, current: string) {
  const limited = await login(username, current)
  await get('/resources/beds', limited).expect(403)
  const password = randomUUID()
  await authorize(post('/auth/change-password'), limited).send({ current, password }).expect(204)
  await get('/auth/me', limited).expect(401)
  return { password, session: await login(username, password) }
}

beforeAll(async () => {
  await db.create()
  const ddl = await readMigration('020_identity_audit')
  await db.tx.run(async (tx) => {
    const client = db.tx.resolve(tx)
    await client.query('CREATE ROLE ' + role + ' NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE')
    await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)", [role])
    await client.query(ddl)
  })
  expect((await runtime.query('SELECT current_user AS name')).rows[0].name).toBe(role)
  expect(
    (await runtime.query('SELECT * FROM information_schema.tables WHERE table_schema=current_schema()')).rowCount
  ).toBe(17)
  const data = { username: 'owner', password: ownerPassword, displayName: 'Test' }
  const initialize = () => post('/auth/owner/initialize')
  await initialize().send(data).expect(403)
  const results = await Promise.all([1, 2].map(() => initialize().set('x-test-handover', handover).send(data)))
  expect(results.map((r) => r.status).sort()).toEqual([200, 409])
  recoveryCode = results.find((r) => r.status === 200)!.body.recoveryCode
  initial = false
  await initialize().set('x-test-handover', handover).send(data).expect(403)
  owner = await login('owner', ownerPassword)
}, 15000)
afterAll(async () => {
  await runtime.end()
  try {
    await db.close()
  } finally {
    const admin = new Pool(testDatabase(process.env))
    try {
      await admin.query('DROP ROLE IF EXISTS ' + role)
    } finally {
      await admin.end()
    }
  }
})

it('SEC-01/03 uses non-owner privileges, forbids audit mutation and protects origin and CSRF', async () => {
  for (const sql of [
    'UPDATE audit_logs SET reason=NULL',
    'DELETE FROM audit_logs',
    'TRUNCATE audit_logs',
    'ALTER TABLE audit_logs ADD COLUMN injected text'
  ]) {
    await expect(runtime.query(sql)).rejects.toMatchObject({ code: '42501' })
  }
  await expect(db.pool.query('DELETE FROM audit_logs')).rejects.toMatchObject({ code: 'P0001' })
  await post('/auth/heartbeat').set('Cookie', owner.cookie).expect(403)
  await authorize(post('/auth/activity'), owner).set('Origin', 'https://invalid.example').expect(403)
  const before = (await get('/auth/me', owner).expect(200)).body
  const heartbeat = await authorize(post('/auth/heartbeat'), owner).expect(200)
  expect(heartbeat.body.idleUntil).toBe(before.idleUntil)
  const other = await login('owner', ownerPassword)
  await authorize(post('/auth/logout'), other).expect(204)
  await get('/auth/me', other).expect(401)
  await get('/auth/me', owner).expect(200)
})

it('SEC-05 changes a temporary password while activity is waiting on the same session', async () => {
  const username = 'desk-password-race'
  const { temp } = await issue(username, ['TEAM_LEAD'])
  const limited = await login(username, temp)
  const password = randomUUID()
  const blocker = await db.pool.connect()
  const waiting = async (pids: number[]) => {
    for (let i = 0; i < 120; i++) {
      const { rows } = await db.pool.query<{ pid: number }>(
        `SELECT pid FROM pg_stat_activity
        WHERE datname=current_database() AND pg_blocking_pids(pid) && $1::int[]`,
        [pids]
      )
      if (rows.length) return rows[0]!.pid
      await delay(10)
    }
    throw Error('Expected the request to be waiting for a PostgreSQL lock')
  }
  let changeRequest: PromiseLike<request.Response> | undefined
  let activityRequest: PromiseLike<request.Response> | undefined
  try {
    await blocker.query('BEGIN')
    const {
      rows: [held]
    } = await blocker.query<{ pid: number }>(
      `SELECT pg_backend_pid() AS pid FROM user_sessions s
      JOIN users u ON u.id=s.user_id WHERE u.username=$1 FOR UPDATE OF s`,
      [username]
    )
    changeRequest = authorize(post('/auth/change-password'), limited)
      .send({ current: temp, password })
      .then((r) => r)
    const changePid = await waiting([held!.pid])
    activityRequest = authorize(post('/auth/activity'), limited).then((r) => r)
    await waiting([changePid])
  } finally {
    await blocker.query('ROLLBACK')
    blocker.release()
  }
  const [changed, activity] = await Promise.all([changeRequest, activityRequest])
  expect([changed?.status, activity?.status]).toEqual([204, 401])
  await get('/auth/me', limited).expect(401)
  await login(username, password)
})

it('SEC-02/03 and CAT-07 enforce admin approval and operator denial, roll back denial and replay one result', async () => {
  const { temp } = await issue('admin', ['ADMIN'])
  const { session: admin } = await change('admin', temp)
  const { temp: leadTemp } = await issue('medical', ['TEAM_LEAD'])
  const { session: medical } = await change('medical', leadTemp)
  const command = (session: Session, path: string, key: string, data: unknown) =>
    authorize(post('/catalog/diagnosis-codes' + path), session)
      .set('Idempotency-Key', key)
      .send({ expectedConfigVersion: 1, expectedRecoveryEpoch: db.epoch, reason: 'test', data })
  const payload = { code: 'DX-TEST', data: { name: 'Test only' } }
  const key = randomUUID()
  const save = () => command(admin, '', key, payload).expect(200)
  const [first, repeat] = await Promise.all([save(), save()])
  expect(first.body).toEqual(repeat.body)
  await command(admin, '', key, { ...payload, code: 'NEW' }).expect(409)
  const approve = { approver: 'Mẫu', affected: [], code: payload.code, replaces: null, rowVersion: 1 }
  const path = '/' + first.body.value.id + '/approve'
  await command(medical, path, randomUUID(), approve).expect(403)
  expect((await get('/catalog/diagnosis-codes', owner)).body.value).toHaveLength(0)
  await command(admin, path, randomUUID(), approve).expect(200)
  expect((await get('/catalog/diagnosis-codes', owner)).body.value).toHaveLength(1)
  expect(publish).toHaveBeenCalledTimes(2)
  const logs = await runtime.query("SELECT * FROM audit_logs WHERE action_code='diagnosis-codes.publish'")
  expect(logs.rowCount).toBe(1)
  expect(logs.rows[0].actor_roles).toEqual(['ADMIN'])
  expect((await runtime.query('SELECT * FROM idempotency_keys')).rowCount).toBe(2)
  expect(
    (
      await runtime.query(
        "SELECT * FROM audit_logs WHERE action_code='UNAUTHORIZED_ATTEMPT' AND 'TEAM_LEAD'=ANY(actor_roles)"
      )
    ).rowCount
  ).toBeGreaterThan(0)
  const ownerId = (await get('/auth/me', owner)).body.id
  await authorize(post('/users/' + ownerId + '/reset-password'), admin)
    .send({ expectedVersion: 1 })
    .expect(403)
  await authorize(api.patch('/api/v1/users/' + ownerId), admin)
    .send({ ...profile('owner', ['ADMIN']), expectedVersion: 1, active: true })
    .expect(403)
  await authorize(post('/users'), admin)
    .send(profile('another', ['OWNER']))
    .expect(403)
  const text =
    JSON.stringify((await runtime.query('SELECT * FROM audit_logs')).rows) +
    JSON.stringify((await runtime.query('SELECT * FROM idempotency_keys')).rows)
  for (const secret of [temp, leadTemp, recoveryCode, ownerPassword, owner.cookie, admin.csrf])
    expect(text).not.toContain(secret)
})

it('CAT-03/06/08/09 checks real catalog writes under runtime grants, scoped audit, expiry and stale epochs', async () => {
  const { temp } = await issue('coordinator', ['TEAM_LEAD'])
  const { session } = await change('coordinator', temp)
  const path = '/resources/operating-calendar'
  const read = async () => (await get(path, session).expect(200)).body.value
  const initialConfig = await read()
  const initialKey = randomUUID()
  const changeCalendar = (who: Session) =>
    authorize(api.patch('/api/v1' + path), who)
      .set('Idempotency-Key', initialKey)
      .send({
        expectedRecoveryEpoch: db.epoch,
        reason: 'sample',
        expectedConfigVersion: initialConfig.configVersion,
        data: {
          calendar: { ...initialConfig.calendar, cutoffBeforeEndMinutes: 19 },
          expectedVersion: initialConfig.version
        }
      })
  await changeCalendar(session).expect(403)
  await changeCalendar(owner).expect(200)
  await changeCalendar(owner).expect(200)
  const config = await read()
  expect(config.configVersion).toBe(initialConfig.configVersion + 1)
  const preference = (epoch: string, who: Session, key: string) =>
    authorize(api.patch('/api/v1/dispatch/preferences'), who)
      .set('Idempotency-Key', key)
      .send({
        expectedRecoveryEpoch: epoch,
        reason: 'sample',
        expectedConfigVersion: config.configVersion,
        data: { ...config.preferences, tieBreakMode: 'BALANCE_LOAD' }
      })
  await preference(randomUUID(), session, randomUUID()).expect(503)
  const key = randomUUID()
  await preference(db.epoch, session, key).expect(403)
  await preference(db.epoch, owner, key).expect(200)
  await preference(db.epoch, owner, key).expect(200)
  const logs = await runtime.query("SELECT * FROM audit_logs WHERE action_code='PREFERENCES_CHANGED'")
  expect(logs.rowCount).toBe(1)
  expect(logs.rows[0].before_state.tieBreakMode).toBe('CONTINUITY')
  expect(logs.rows[0].after_state.tieBreakMode).toBe('BALANCE_LOAD')
  const id = (await get('/resources/employees', session).expect(200)).body.value[0].id
  const duty = '/api/v1/resources/employees/' + id
  const body = {
    expectedRecoveryEpoch: db.epoch,
    expectedConfigVersion: (await read()).configVersion,
    reason: 'sample'
  }
  await authorize(api.patch(duty + '/duty'), session)
    .set('Idempotency-Key', randomUUID())
    .send({ ...body, data: { expectedVersion: 1, targetStatus: 'ON_DUTY' } })
    .expect(200)
  await authorize(api.patch(duty + '/monitor-limit'), session)
    .set('Idempotency-Key', randomUUID())
    .send({ ...body, data: { expectedVersion: 2, limit: 3 } })
    .expect(403)
  const who = (await get('/auth/me', session)).body.id
  await authorize(api.patch('/api/v1/users/' + who), owner)
    .send({ ...profile('coordinator', ['TEAM_LEAD']), expectedVersion: 2, active: false })
    .expect(204)
  await preference(db.epoch, session, key).expect(401)
})

it('CAT-01/02 loads the workspace, preserves machine storage and swaps once with protected history', async () => {
  const path = '/resources/stations'
  const view = async () => (await get(path, owner).expect(200)).body.value
  const initial = await view()
  expect(initial.beds).toHaveLength(10)
  const { temp } = await issue('deskstation', ['TEAM_LEAD'])
  const { session: desk } = await change('deskstation', temp)
  await get(path, desk).expect(200)
  const bed = initial.beds.find((b: { code: string }) => b.code === 'G03')
  const history = '/resources/beds/' + bed.id + '/assignments'
  await get(history, desk).expect(403)
  const data = { code: 'M12', name: 'Máy mới', device: 'ELECTRO', mobility: 'FIXED_TO_STATION', storageZone: 'Kho' }
  const create = (s: Session) =>
    authorize(post('/resources/machines'), s)
      .set('Idempotency-Key', randomUUID())
      .send({ expectedConfigVersion: initial.configVersion, expectedRecoveryEpoch: db.epoch, reason: 'Thêm máy', data })
  await create(desk).expect(403)
  const machine = (await create(owner).expect(200)).body.value
  const next = await view()
  expect(next.machines).toContainEqual(expect.objectContaining({ ...data, location: null, occupied: false }))
  const old = next.machines.find((m: { location: string }) => m.location === bed.id)
  const key = randomUUID()
  const swap = () =>
    authorize(api.patch('/api/v1/resources/beds/' + bed.id + '/machine'), owner)
      .set('Idempotency-Key', key)
      .send({
        expectedConfigVersion: next.configVersion,
        expectedRecoveryEpoch: db.epoch,
        reason: 'Đổi máy',
        data: { expectedVersion: bed.version, remove: old.id, install: machine.id }
      })
  await swap().expect(200)
  await swap().expect(200)
  const rows = (await get(history, owner).expect(200)).body.value
  expect(rows).toHaveLength(2)
  expect(rows[0].end).toBe(rows[1].start)
  const committed = await view()
  expect(committed.machines).toContainEqual(
    expect.objectContaining({ code: 'M12', location: bed.id, storageZone: 'Kho' })
  )
  const current = committed.machines.find((m: { id: string }) => m.id === machine.id)
  await authorize(api.patch('/api/v1/resources/machines/' + machine.id), owner)
    .set('Idempotency-Key', randomUUID())
    .send({
      expectedConfigVersion: committed.configVersion,
      expectedRecoveryEpoch: db.epoch,
      reason: 'Sửa tên máy',
      data: { expectedVersion: current.version, patch: { name: 'Máy mới đã kiểm tra' } }
    })
    .expect(200)
  expect((await view()).machines).toContainEqual(
    expect.objectContaining({
      name: 'Máy mới đã kiểm tra',
      storageZone: 'Kho',
      location: bed.id
    })
  )
})

it('CAT-03-S8 / CAT-06-S7 audits creation once and requires a reason for leave', async () => {
  const roster = async () => (await get('/resources/staffing', owner).expect(200)).body.value
  const actor = (await get('/auth/me', owner).expect(200)).body.id
  const key = randomUUID()
  const initial = await roster()
  const envelope = { expectedRecoveryEpoch: db.epoch, expectedConfigVersion: initial.configVersion }
  const data = { code: 'OPT1', name: 'Nhân viên mẫu', jobTitle: 'KTV', canTreat: true, canExamine: false }
  const create = (reason?: string) =>
    authorize(post('/resources/employees'), owner)
      .set('Idempotency-Key', key)
      .send({ ...envelope, data, reason })
  const before = Date.now()
  const member = (await create().expect(200)).body.value
  expect(member.duty).toBe('OFF_DUTY')
  await create('   ').expect(200)
  const logs = await runtime.query(
    `SELECT actor_user_id,occurred_at,reason FROM audit_logs
    WHERE action_code='EMPLOYEE_CHANGED' AND after_state->>'id'=$1`,
    [member.id]
  )
  expect(logs.rows).toHaveLength(1)
  expect(logs.rows[0]).toMatchObject({ actor_user_id: actor, reason: 'Tạo hồ sơ nhân viên' })
  expect(logs.rows[0].occurred_at.getTime()).toBeGreaterThanOrEqual(before)
  expect(logs.rows[0].occurred_at.getTime()).toBeLessThanOrEqual(Date.now())
  const duty = async (targetStatus: string, expectedVersion: number, reason: string, status: number) => {
    const config = (await roster()).configVersion
    await authorize(api.patch('/api/v1/resources/employees/' + member.id + '/duty'), owner)
      .set('Idempotency-Key', randomUUID())
      .send({ ...envelope, expectedConfigVersion: config, data: { targetStatus, expectedVersion }, reason })
      .expect(status)
  }
  await duty('ON_DUTY', 1, 'Bắt đầu ca', 200)
  await duty('OFF_DUTY', 2, '   ', 422)
  expect((await roster()).employees).toContainEqual(
    expect.objectContaining({ id: member.id, duty: 'ON_DUTY', pending: null, version: 2 })
  )
  await duty('OFF_DUTY', 2, 'Hết ca', 200)
  expect((await roster()).employees).toContainEqual(expect.objectContaining({ id: member.id, duty: 'OFF_DUTY' }))
})

it('CAT-03/06 reloads actual and planned counts, retains pending leave on restart and rejects stale changes', async () => {
  const path = '/api/v1/resources/staffing'
  const read = async () => (await authorize(client().get(path), owner).expect(200)).body.value
  await api.get(path).expect(401)
  const initial = await read()
  const member = initial.employees.find((e: { duty: string }) => e.duty === 'OFF_DUTY')
  const change = (targetStatus: string, expectedVersion: number) =>
    authorize(api.patch('/api/v1/resources/employees/' + member.id + '/duty'), owner)
      .set('Idempotency-Key', randomUUID())
      .send({
        expectedConfigVersion: initial.configVersion,
        expectedRecoveryEpoch: initial.recoveryEpoch,
        reason: 'Đổi trạng thái trực',
        data: { targetStatus, expectedVersion }
      })
  await change('ON_DUTY', member.version).expect(200)
  dutyLoad.mockResolvedValue({ actual: 1, monitors: 1, plannedIds: ['internal-only'], busy: [] })
  try {
    const request = await change('OFF_DUTY', member.version + 1).expect(202)
    expect(request.body.pending).toBe(true)
    const next = await read()
    expect(next.revision).not.toBe(initial.revision)
    expect(next.employees).toContainEqual(
      expect.objectContaining({
        id: member.id,
        monitorLimit: member.monitorLimit,
        duty: 'ON_DUTY',
        pending: 'OFF_DUTY',
        actual: 1,
        monitors: 1,
        planned: 1
      })
    )
    expect(JSON.stringify(next)).not.toContain('internal-only')
    await change('ON_BREAK', member.version + 1).expect(409)
  } finally {
    dutyLoad.mockResolvedValue({ actual: 0, monitors: 0, plannedIds: [], busy: [] })
  }
})

it('CAT-04/05/07/09 loads consistent published and draft revisions, separate from front desk access', async () => {
  const doctor = await issue('catalogdoctor', ['ADMIN'])
  const desk = await issue('catalogdesk', ['TEAM_LEAD'])
  const { session: approver } = await change('catalogdoctor', doctor.temp)
  const { session: reader } = await change('catalogdesk', desk.temp)
  const read = async (who: Session, drafts = false) =>
    (await get('/catalog' + (drafts ? '?drafts=true' : ''), who).expect(200)).body.value
  await get('/catalog?drafts=true', reader).expect(403)
  const initial = await read(owner, true)
  expect(initial).toMatchObject({ recoveryEpoch: db.epoch, actorId: (await get('/auth/me', owner)).body.id })
  expect(initial.procedures.length).toBeGreaterThan(0)
  expect(initial.packages.length).toBeGreaterThan(0)
  expect(initial.policies.length).toBeGreaterThan(0)
  const code = 'UI_TEST'
  const submit = (who: Session, url: string, data: unknown, expectedConfigVersion: number) =>
    authorize(post('/catalog/procedures' + url), who)
      .set('Idempotency-Key', randomUUID())
      .send({ expectedRecoveryEpoch: db.epoch, expectedConfigVersion, reason: 'Kiểm tra phiên bản', data })
  const draft = (minutes: number) => ({
    code,
    data: {
      name: 'Mẫu thử',
      requiredDeviceType: null,
      totalMinutes: minutes,
      steps: [{ stepOrder: 1, stepKind: 'DIRECT', durationMinutes: minutes, allowCloseoutHandoff: false }]
    }
  })
  const one = (await submit(owner, '', draft(20), initial.configVersion).expect(200)).body.value
  const approve = { approver: 'Mẫu', affected: [], code, rowVersion: one.rowVersion, replaces: null }
  await submit(reader, '/' + one.id + '/approve', approve, initial.configVersion).expect(403)
  const first = (await submit(approver, '/' + one.id + '/approve', approve, initial.configVersion).expect(200)).body
  const two = (await submit(owner, '', draft(25), first.configVersion).expect(200)).body.value
  const active = (await read(reader)).procedures.filter((r: { code: string }) => r.code === code)
  expect(active).toMatchObject([{ id: one.id, status: 'ACTIVE', data: { totalMinutes: 20 } }])
  const preview = await read(approver, true)
  expect(preview.procedures).toContainEqual(
    expect.objectContaining({ id: two.id, status: 'DRAFT', procedureId: one.procedureId })
  )
  await submit(
    approver,
    '/' + two.id + '/approve',
    { approver: 'Mẫu', affected: [], code, rowVersion: two.rowVersion, replaces: one.id },
    preview.configVersion
  ).expect(200)
  const published = await read(owner, true)
  expect(published.procedures).toContainEqual(expect.objectContaining({ id: one.id, status: 'SUPERSEDED' }))
  expect(published.procedures).toContainEqual(
    expect.objectContaining({ id: two.id, status: 'ACTIVE', procedureId: one.procedureId })
  )
  expect((await read(reader)).procedures.filter((r: { code: string }) => r.code === code)).toMatchObject([
    { id: two.id, status: 'ACTIVE', data: { totalMinutes: 25 } }
  ])
}, 12000)

it('CAT-08 preserves the open cutoff and persists exactly one audited calendar revision under contention', async () => {
  const path = '/resources/operating-calendar'
  const read = async () => (await get(path, owner).expect(200)).body.value
  const before = await read()
  const now = Date.now()
  const snapshot = {
    key: new Date(now).toISOString().slice(0, 10) + '/AM',
    start: now - 60000,
    openedAt: now - 1000,
    openedBy: (await get('/auth/me', owner)).body.id,
    cutoff: now + 60000,
    end: now + 120000,
    calendarVersion: before.version
  }
  await db.pool.query(
    "UPDATE clinic_operational_state SET active_window_key=$1,active_window_snapshot=$2,intake_gate_status='OPEN'",
    [snapshot.key, snapshot]
  )
  try {
    const mutate = (lead: number) =>
      authorize(api.patch('/api/v1' + path), owner)
        .set('Idempotency-Key', randomUUID())
        .send({
          expectedRecoveryEpoch: db.epoch,
          expectedConfigVersion: before.configVersion,
          reason: 'CAT08 RACE',
          data: { expectedVersion: before.version, calendar: { ...before.calendar, cutoffBeforeEndMinutes: lead } }
        })
    const writes = await Promise.all([mutate(21), mutate(22)])
    expect(writes.map((r) => r.status).sort()).toEqual([200, 409])
    const after = await read()
    expect(after).toMatchObject({
      version: before.version + 1,
      configVersion: before.configVersion + 1,
      snapshot,
      gate: 'OPEN',
      accepting: true,
      actorId: snapshot.openedBy
    })
    expect(after.now).toBeGreaterThanOrEqual(snapshot.openedAt)
    const logs = await runtime.query(
      "SELECT * FROM audit_logs WHERE action_code='CALENDAR_CHANGED' AND reason='CAT08 RACE'"
    )
    expect(logs.rowCount).toBe(1)
    expect(logs.rows[0].before_state).toEqual(before.calendar)
    expect(logs.rows[0].after_state.calendar).toEqual(after.calendar)
  } finally {
    await db.pool.query(
      "UPDATE clinic_operational_state SET active_window_key=NULL,active_window_snapshot=NULL,intake_gate_status='PAUSED'"
    )
  }
})

it('CAT-09-S8 publishes directly once, detects stale impact and preserves prior versions', async () => {
  const { session: manager } = await change('manager', (await issue('manager', ['ADMIN'])).temp)
  const { session: operator } = await change('casual', (await issue('casual', ['TEAM_LEAD'])).temp)
  const info = async () => (await get('/catalog?drafts=true', manager).expect(200)).body.value
  const url = '/catalog/diagnosis-codes/apply'
  const version = (await info()).configVersion
  const send = (s: Session, version: number, replaces: string | null, key = randomUUID(), affected: string[] = []) =>
    authorize(post(url), s)
      .set('Idempotency-Key', key)
      .send({
        expectedConfigVersion: version,
        expectedRecoveryEpoch: db.epoch,
        reason: 'Thử áp dụng',
        data: {
          definition: { code: 'DEMO-APPLY', data: { name: 'Mẫu' } },
          draft: null,
          approver: 'Người duyệt mẫu',
          replaces,
          affected
        }
      })
  await send(operator, version, null).expect(403)
  const key = randomUUID()
  const first = (await send(manager, version, null, key).expect(200)).body
  expect((await send(manager, version, null, key).expect(200)).body).toEqual(first)
  expect(first.value.row.status).toBe('ACTIVE')
  await send(owner, first.configVersion, null).expect(409)
  await send(manager, first.configVersion, first.value.row.id, randomUUID(), [randomUUID()]).expect(409)
  const second = (await send(owner, first.configVersion, first.value.row.id).expect(200)).body
  expect(second.value.row.version).toBe(2)
  const saved = (await info())['diagnosis-codes'].filter((r: { code: string }) => r.code === 'DEMO-APPLY')
  expect(saved.map((r: { status: string }) => r.status).sort()).toEqual(['ACTIVE', 'SUPERSEDED'])
  expect(
    (
      await runtime.query(
        "SELECT FROM audit_logs WHERE action_code='diagnosis-codes.apply' AND after_state->>'approvedBy'='Người duyệt mẫu'"
      )
    ).rowCount
  ).toBe(2)
})

it('SEC-02-S9 upgrades old grants without promotion, invalidates sessions and preserves history', async () => {
  for (const retired of ['MEDICAL_LEAD', 'EXAMINER', 'FRONT_DESK']) {
    await authorize(post('/users'), owner)
      .send(profile('oldrole', [retired]))
      .expect(422)
  }
  const ddl = await readMigration('020_identity_audit')
  const suffix = ddl.slice(ddl.indexOf('-- DESK-ROLES-20261218'))
  const rollback = new Error('test rollback')
  await expect(
    db.tx.run(async (tx) => {
      const client = db.tx.resolve(tx)
      const ids = [randomUUID(), randomUUID()]
      await client.query(`ALTER TABLE user_roles DROP CONSTRAINT user_roles_role_code_check;
      ALTER TABLE user_roles ADD CONSTRAINT user_roles_role_code_check CHECK (role_code IN
        ('OWNER','ADMIN','TEAM_LEAD','FRONT_DESK','EXAMINER','MEDICAL_LEAD'))`)
      await client.query(
        `INSERT INTO users(id,username,display_name,password_hash,must_change_password)
      VALUES ($1,'former','Demo','x',false),($2,'combined','Demo','x',false)`,
        ids
      )
      await client.query(
        "INSERT INTO user_roles(user_id,role_code) VALUES ($1,'EXAMINER'),($2,'FRONT_DESK'),($2,'TEAM_LEAD')",
        ids
      )
      const count = (await client.query('SELECT count(*) FROM audit_logs')).rows
      await client.query(suffix)
      await client.query(suffix)
      expect(
        (await client.query('SELECT username,is_active FROM users WHERE id IN ($1,$2) ORDER BY username', ids)).rows
      ).toEqual([
        { username: 'combined', is_active: true },
        { username: 'former', is_active: false }
      ])
      expect((await client.query('SELECT role_code FROM user_roles WHERE user_id IN ($1,$2)', ids)).rows).toEqual([
        { role_code: 'TEAM_LEAD' }
      ])
      expect((await client.query('SELECT FROM user_sessions WHERE revoked_at IS NULL')).rowCount).toBe(0)
      expect((await client.query('SELECT count(*) FROM audit_logs')).rows).toEqual(count)
      throw rollback
    })
  ).rejects.toThrow(rollback)
})

it('SEC-01/05 temporary reset revokes both sessions, role change and deadlines take effect server-side', async () => {
  const { id, temp } = await issue('staff', ['TEAM_LEAD'])
  const { session, password } = await change('staff', temp)
  const second = await login('staff', password)
  const reset = await authorize(post('/users/' + id + '/reset-password'), owner)
    .send({ expectedVersion: 2 })
    .expect(200)
  for (const s of [session, second]) await get('/auth/me', s).expect(401)
  const updated = await change('staff', reset.body.temporaryPassword)
  await authorize(api.patch('/api/v1/users/' + id), owner)
    .send({ ...profile('staff', ['TEAM_LEAD', 'ADMIN']), expectedVersion: 4, active: true })
    .expect(204)
  await get('/auth/me', updated.session).expect(401)
  const fresh = await login('staff', updated.password)
  expect((await get('/auth/me', fresh)).body.roles).toContain('ADMIN')
  await db.pool.query(
    "UPDATE user_sessions SET last_seen_at=clock_timestamp()-interval '30 minutes' WHERE user_id=$1",
    [id]
  )
  await authorize(post('/auth/activity'), fresh).expect(401)
  const expiring = await issue('limited', ['TEAM_LEAD'])
  const restricted = await login('limited', expiring.temp)
  await db.pool.query('UPDATE users SET temporary_password_expires_at=clock_timestamp() WHERE id=$1', [expiring.id])
  await get('/auth/me', restricted).expect(401)
  await post('/auth/login').send({ username: 'limited', password: expiring.temp }).expect(401)
}, 12000)

it('SEC-01 caps failed login requests without reflecting credentials', async () => {
  const limited = client(1)
  const attempt = () =>
    limited.post('/api/v1/auth/login').set('Origin', origin).send({ username: 'missing', password: ownerPassword })
  await attempt().expect(401)
  const blocked = await attempt().expect(429)
  expect(blocked.text).not.toContain(ownerPassword)
})

it('SEC-06 rolls the recovery code once and rejects a restored code from another epoch', async () => {
  const password = randomUUID()
  const recover = (code: string) =>
    post('/auth/owner/recover').send({ username: 'owner', recoveryCode: code, password })
  const race = await Promise.all([recover(recoveryCode), recover(recoveryCode)])
  expect(race.map((r) => r.status).sort()).toEqual([200, 401])
  await get('/auth/me', owner).expect(401)
  const newOwner = await login('owner', password)
  const rotated = await authorize(post('/auth/owner/recovery-code'), newOwner).send({ password }).expect(200)
  await recover(race.find((r) => r.status === 200)!.body.recoveryCode).expect(401)
  await db.pool.query('UPDATE clinic_operational_state SET recovery_epoch=uuidv4()')
  await recover(rotated.body.recoveryCode).expect(401)
  await get('/auth/me', newOwner).expect(401)
  const persisted =
    JSON.stringify((await runtime.query('SELECT * FROM audit_logs')).rows) +
    JSON.stringify((await runtime.query('SELECT * FROM idempotency_keys')).rows)
  for (const secret of [
    password,
    recoveryCode,
    race.find((r) => r.status === 200)!.body.recoveryCode,
    rotated.body.recoveryCode,
    newOwner.csrf,
    newOwner.cookie
  ])
    expect(persisted).not.toContain(secret)
})
