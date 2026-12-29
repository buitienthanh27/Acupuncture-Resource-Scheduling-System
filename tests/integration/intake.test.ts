import { daily, report } from './report-fixture.js'
import { readFile } from 'node:fs/promises'
import type request from 'supertest'
import { expect, it } from 'vitest'
import { historyLine, workbook } from '../history-fixture.js'
import { api, auth, cookie, db, id, operator, post, runtime, sessionFor } from './clinic-api.js'

async function patient() {
  const p = id()
  await runtime.query('INSERT INTO patients(id,internal_code,display_name) VALUES ($1,$2,$3)', [
    p,
    p.slice(0, 16),
    'Test'
  ])
  return p
}
async function course(patientId: string, no = 1) {
  const c = id()
  await runtime.query('INSERT INTO treatment_courses(id,patient_id,course_no) VALUES ($1,$2,$3)', [c, patientId, no])
  return c
}
async function visit(patientId: string, courseId: string, key: string | null = '2026-12-17/AM') {
  const v = id()
  await runtime.query(
    `INSERT INTO visits(id,patient_id,course_id,session_number_target,status,checked_in_by_user_id,intake_window_snapshot)
    VALUES ($1,$2,$3,1,'WAITING_INITIAL_EXAM',$4,$5)`,
    [v, patientId, courseId, operator, key && { windowKey: key }]
  )
  return v
}
async function examination(v: string, c: string) {
  const x = id()
  await runtime.query('INSERT INTO initial_examinations(id,visit_id,course_id) VALUES ($1,$2,$3)', [x, v, c])
  return x
}
async function walkIn() {
  const p = await patient(),
    c = await course(p),
    v = await visit(p, c)
  return { p, c, v }
}
it('INT-01 checks identity, atomic replay, search with accents or phone tail, minimal logs and stale edits', async () => {
  const data = { internalCode: 'BN-001', displayName: 'Đỗ An', phone: '0123 456 789', notesOperational: 'Ghi chú thử' }
  const body = { expectedConfigVersion: 1, expectedRecoveryEpoch: db.epoch, reason: 'Kiểm tra', data }
  const key = id()
  const create = (k: string, payload = body) => auth(post('/patients')).set('Idempotency-Key', k).send(payload)
  await api.get('/api/v1/patients?q=An').expect(401)
  await post('/patients').set('Cookie', cookie).send(body).expect(403)
  const result = await create(key).expect(200)
  expect((await create(key).expect(200)).body).toEqual(result.body)
  expect(JSON.stringify(result.body)).not.toContain('Đỗ An')
  const patientId = result.body.value.id as string
  const conflict = await create(id(), { ...body, data: { ...data, internalCode: 'BN-002' } }).expect(409)
  expect(conflict.body.error.code).toBe('REVIEW_DUPLICATE')
  await create(id()).expect(409)
  for (const q of ['do an', 'Đỗ', '6789', 'bn-001']) {
    const found = await auth(api.get('/api/v1/patients').query({ q })).expect(200)
    expect(found.headers['cache-control']).toBe('no-store')
    expect(found.body.value[0]).toMatchObject({ id: patientId, phoneTail: '6789', version: 1 })
    expect(JSON.stringify(found.body)).not.toContain('0123456789')
    expect(JSON.stringify(found.body)).not.toContain('Ghi chú thử')
  }
  const path = '/api/v1/patients/' + patientId
  const edit = () =>
    auth(api.patch(path))
      .set('Idempotency-Key', id())
      .send({ ...body, data: { ...data, expectedVersion: 1, displayName: 'Đỗ Bình' } })
  await edit().expect(200)
  await edit().expect(409)
  expect((await auth(api.get(path)).expect(200)).body.value).toMatchObject({ displayName: 'Đỗ Bình', version: 2 })
  const logs = await runtime.query("SELECT * FROM audit_logs WHERE entity_type='patient' AND entity_id=$1", [patientId])
  expect(logs.rowCount).toBe(2)
  expect(JSON.stringify(logs.rows)).not.toContain('0123456789')
  expect(JSON.stringify(logs.rows)).not.toContain('Đỗ')
})
it('INT-01 imports only a verified profile CSV, replays once and rolls back the whole batch on failure', async () => {
  const template = await auth(api.get('/api/v1/patients/import-csv/template')).expect(200)
  const csv = template.text.trim() + '\nCSV-01,"Test, 1",000001,1990,,,\nCSV-02,Test 2,000002,1991,,,'
  const send = (key: string, previewId?: string, source = csv) =>
    auth(post('/patients/import-csv'))
      .set('Idempotency-Key', key)
      .send({
        expectedConfigVersion: 1,
        expectedRecoveryEpoch: db.epoch,
        reason: 'Test',
        data: { csv: source, dryRun: !previewId, previewId }
      })
  const count = async () => (await runtime.query("SELECT id FROM patients WHERE internal_code LIKE 'CSV-%'")).rowCount
  const preview = await send(id()).expect(200)
  expect(preview.body.problems).toEqual([])
  expect(await count()).toBe(0)
  const key = id(),
    token = preview.body.previewId as string
  await send(key, token, csv.replace('CSV-01', 'CSV-03')).expect(409)
  await db.pool.query("ALTER TABLE patients ADD CONSTRAINT test_rollback CHECK (internal_code <> 'CSV-02')")
  try {
    await send(key, token).expect(500)
    expect(await count()).toBe(0)
    expect((await runtime.query("SELECT * FROM audit_logs WHERE action_code='PATIENTS_IMPORTED'")).rowCount).toBe(0)
  } finally {
    await db.pool.query('ALTER TABLE patients DROP CONSTRAINT test_rollback')
  }
  const saved = await send(key, token).expect(200)
  expect(saved.body.value.created).toBe(2)
  expect((await send(key, token).expect(200)).body).toEqual(saved.body)
  expect(await count()).toBe(2)
  expect((await send(id()).expect(200)).body.problems).toHaveLength(2)
  expect((await runtime.query("SELECT * FROM audit_logs WHERE action_code='PATIENTS_IMPORTED'")).rowCount).toBe(2)
})
const windowKey = '2026-12-17/TEST'
async function setupGate() {
  const now = Number(
    (await runtime.query('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint AS now')).rows[0].now
  )
  const snap = {
    key: windowKey,
    start: now - 3600000,
    cutoff: now + 600000,
    end: now + 1800000,
    calendarVersion: 1,
    openedAt: now - 1200,
    openedBy: operator
  }
  await db.pool.query(
    `UPDATE clinic_operational_state SET active_window_key=$1,active_window_snapshot=$2,intake_gate_status='PAUSED'
    WHERE id=1`,
    [windowKey, snap]
  )
  return snap
}
async function config() {
  return (await runtime.query('SELECT config_version FROM clinic_operational_state')).rows[0].config_version as number
}
function action(path: string, version: number, data: object, key = id()) {
  const r = path === '/intake/gate' ? api.patch('/api/v1' + path) : post(path)
  return auth(r)
    .set('Idempotency-Key', key)
    .send({ expectedConfigVersion: version, expectedRecoveryEpoch: db.epoch, reason: 'Test', data })
}
const checkIn = (p: string) => ({
  patientId: p,
  patientVersion: 1,
  present: true,
  windowKey,
  courseId: null,
  courseVersion: null,
  external: false
})
it('INT-04/07/08 checks a versioned gate, PAUSED, expiry, revoke and replay over HTTP', async () => {
  const snap = await setupGate(),
    p = await patient()
  const until = new Date(snap.cutoff + 60000).toISOString()
  const version = await config()
  await action('/intake/check-in', version, checkIn(p)).expect(409)
  await action('/intake/extensions', version, { windowKey, until }).expect(409)
  await action('/intake/gate', version, { windowKey, gate: 'OPEN' }).expect(200)
  await action('/intake/extensions', version, { windowKey, until }).expect(409)
  const ex = await action('/intake/extensions', await config(), { windowKey, until }).expect(200)
  expect(ex.body.value).toMatchObject({ end: snap.end, until: snap.cutoff + 60000 })
  await action('/intake/gate', await config(), { windowKey, gate: 'PAUSED' }).expect(200)
  await action('/intake/check-in', await config(), checkIn(p)).expect(409)
  await action('/intake/extensions/revoke', await config(), { windowKey }).expect(200)
  await action('/intake/gate', await config(), { windowKey, gate: 'OPEN' }).expect(200)
  const v = await config(),
    key = id()
  const saved = await action('/intake/check-in', v, checkIn(p), key).expect(200)
  expect(saved.body.value.status).toBe('WAITING_INITIAL_EXAM')
  await db.pool.query('UPDATE clinic_operational_state SET active_window_snapshot=$1 WHERE id=1', [
    { ...snap, cutoff: snap.start + 1000 }
  ])
  expect((await action('/intake/check-in', v, checkIn(p), key).expect(200)).body).toEqual(saved.body)
  const stored = (
    await runtime.query(
      `SELECT v.intake_window_snapshot AS snap,c.total_sessions,x.status FROM visits v
    JOIN treatment_courses c ON c.id=v.course_id JOIN initial_examinations x ON x.visit_id=v.id WHERE v.patient_id=$1`,
      [p]
    )
  ).rows
  expect(stored).toHaveLength(1)
  expect(stored[0]).toMatchObject({
    total_sessions: null,
    status: 'WAITING',
    snap: { windowKey, epoch: db.epoch, cutoff: snap.cutoff }
  })
  await action('/intake/check-in', v, checkIn(await patient())).expect(409)
})
it('INT-02/03/12 concurrent check-ins create one open course, defer and relink only in a different open window', async () => {
  const snap = await setupGate(),
    p = await patient()
  await action('/intake/gate', await config(), { windowKey, gate: 'OPEN' }).expect(200)
  const v = await config()
  const results = await Promise.all([
    action('/intake/check-in', v, checkIn(p)),
    action('/intake/check-in', v, checkIn(p))
  ])
  expect(results.map((r) => r.status).sort()).toEqual([200, 409])
  const saved = results.find((r) => r.status === 200)!.body.value
  const cancel = { patientId: p, version: 1, action: 'DEFER', confirmed: true }
  await action('/visits/' + saved.visitId + '/cancel-waiting', v, cancel).expect(200)
  expect(
    (await runtime.query('SELECT status FROM initial_examinations WHERE visit_id=$1', [saved.visitId])).rows[0].status
  ).toBe('CANCELLED')
  const request = { ...checkIn(p), courseId: saved.courseId, courseVersion: 1, deferredFrom: saved.visitId }
  await action('/intake/check-in', v, request).expect(409)
  const next = '2026-12-17/NEXT'
  await db.pool.query('UPDATE clinic_operational_state SET active_window_key=$1,active_window_snapshot=$2 WHERE id=1', [
    next,
    { ...snap, key: next }
  ])
  const newVisit = await action('/intake/check-in', v, { ...request, windowKey: next }).expect(200)
  expect(newVisit.body.value.courseId).toBe(saved.courseId)
  const rows = (
    await runtime.query('SELECT deferred_from_visit_id,bypass_count FROM visits WHERE id=$1', [
      newVisit.body.value.visitId
    ])
  ).rows
  expect(rows[0]).toEqual({ deferred_from_visit_id: saved.visitId, bypass_count: 0 })
  const kpi = await auth(
    api
      .get(report + 'kpis')
      .query({ from: new Date(Date.now() - 86400000).toISOString(), to: new Date(Date.now() + 86400000).toISOString() })
  ).expect(200)
  expect(kpi.body.departures['BEFORE_EXAM:SHIFT_CAPACITY_DEFERRED']).toBe(1)
  expect(kpi.body.wait.sample).toBe(0)
  expect(kpi.body.actual.normal).toBe(0)
  const day = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)
  expect((await daily(day)).rows).toHaveLength(0)
  const ext = await action('/intake/check-in', v, {
    ...checkIn(await patient()),
    windowKey: next,
    external: true
  }).expect(200)
  expect(ext.body.value.status).toBe('PENDING_EXTERNAL')
  expect(
    (await runtime.query('SELECT id FROM initial_examinations WHERE visit_id=$1', [ext.body.value.visitId])).rowCount
  ).toBe(0)
})
it('INT-07 rejects a request blocked on the patient until after cutoff and rolls back the claim', async () => {
  const snap = await setupGate(),
    p = await patient(),
    key = id()
  await action('/intake/gate', await config(), { windowKey, gate: 'OPEN' }).expect(200)
  const v = await config()
  const blocker = await db.pool.connect()
  try {
    await blocker.query('BEGIN')
    await blocker.query('SELECT id FROM patients WHERE id=$1 FOR UPDATE', [p])
    const send = action('/intake/check-in', v, checkIn(p), key).then((r) => r)
    let blocked = false
    const deadline = Date.now() + 3000
    while (!blocked && Date.now() < deadline) {
      const pending = await blocker.query(
        'SELECT 1 FROM pg_stat_activity WHERE pg_backend_pid()=ANY(pg_blocking_pids(pid))'
      )
      blocked = !!pending.rowCount
      if (!blocked) await new Promise((resolve) => setTimeout(resolve, 15))
    }
    expect(blocked).toBe(true)
    await blocker.query(`UPDATE clinic_operational_state SET active_window_snapshot=jsonb_set(active_window_snapshot,
      '{cutoff}',to_jsonb(floor(extract(epoch FROM clock_timestamp())*1000)::bigint+100)) WHERE id=1`)
    await blocker.query('SELECT pg_sleep(0.15)')
    await blocker.query('COMMIT')
    expect((await send).body.error.code).toBe('INTAKE_CLOSED')
  } finally {
    await blocker.query('ROLLBACK')
    blocker.release()
  }
  expect((await runtime.query('SELECT id FROM treatment_courses WHERE patient_id=$1', [p])).rowCount).toBe(0)
  expect((await runtime.query('SELECT key FROM idempotency_keys WHERE key=$1', [key])).rowCount).toBe(0)
  await db.pool.query('UPDATE clinic_operational_state SET active_window_snapshot=$1 WHERE id=1', [snap])
  await action('/intake/check-in', v, checkIn(p), key).expect(200)
}, 12000)
it('INT-08 a real front desk session cannot grant an extension or revoke one', async () => {
  const snap = await setupGate()
  await action('/intake/gate', await config(), { windowKey, gate: 'OPEN' }).expect(200)
  const v = await config(),
    username = 'reception',
    password = id()
  const issued = await auth(post('/users'))
    .send({ username, displayName: 'Test', employeeId: null, roles: ['TEAM_LEAD'] })
    .expect(200)
  const current = issued.body.temporaryPassword
  async function credentials(pw: string) {
    const result = await post('/auth/login').send({ username, password: pw }).expect(200)
    return (r: request.Test) =>
      r.set('Cookie', result.get('Set-Cookie')![0]!.split(';')[0]!).set('X-CSRF-Token', result.body.csrfToken)
  }
  const limited = await credentials(current)
  await limited(post('/auth/change-password')).send({ current, password }).expect(204)
  const front = await credentials(password)
  await front(post('/auth/logout')).expect(204)
  for (const revoke of [false, true]) {
    const data = revoke ? { windowKey } : { windowKey, until: new Date(snap.cutoff + 60000).toISOString() }
    await front(post('/intake/extensions' + (revoke ? '/revoke' : '')))
      .set('Idempotency-Key', id())
      .send({ expectedRecoveryEpoch: db.epoch, expectedConfigVersion: v, reason: 'Test', data })
      .expect(401)
  }
  expect(await config()).toBe(v)
})
it('040 keeps the runtime role restricted on the 26-table schema', async () => {
  expect(
    (await runtime.query('SELECT * FROM information_schema.tables WHERE table_schema=current_schema()')).rowCount
  ).toBe(26)
  await expect(runtime.query('DELETE FROM patients WHERE false')).rejects.toMatchObject({ code: '42501' })
})
it('INT-02 serializes competing open courses, allows pending null, keeps 11/10 active', async () => {
  const p = await patient()
  const attempts = await Promise.allSettled([course(p), course(p, 2)])
  expect(attempts.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
  expect(attempts).toContainEqual({ status: 'rejected', reason: expect.objectContaining({ code: '23505' }) })
  expect(
    (await runtime.query('SELECT total_sessions FROM treatment_courses WHERE patient_id=$1', [p])).rows[0]
      .total_sessions
  ).toBeNull()
  await expect(
    runtime.query("UPDATE treatment_courses SET status='ACTIVE' WHERE patient_id=$1", [p])
  ).rejects.toMatchObject({ code: '23514' })
  const result = await runtime.query(
    `UPDATE treatment_courses SET total_sessions=10,completed_sessions=11,status='ACTIVE',
    default_package_id=(SELECT id FROM service_packages LIMIT 1) WHERE patient_id=$1 RETURNING completed_sessions,status`,
    [p]
  )
  expect(result.rows[0]).toEqual({ completed_sessions: 11, status: 'ACTIVE' })
})
it('INT-03/09/12 blocks mismatched patients and exams, missing window, duplicate while absent', async () => {
  const { p, c, v } = await walkIn(),
    p2 = await patient(),
    c2 = await course(p2)
  await expect(visit(p2, c2, null)).rejects.toMatchObject({ code: '23514' })
  await expect(visit(p2, c)).rejects.toMatchObject({ code: '23503' })
  await expect(examination(v, c2)).rejects.toMatchObject({ code: '23503' })
  await runtime.query("UPDATE visits SET status='TEMPORARILY_ABSENT',queued_for_bed_at=now() WHERE id=$1", [v])
  await expect(visit(p, c)).rejects.toMatchObject({ code: '23505' })
  await runtime.query("UPDATE visits SET status='LEFT_WAITING' WHERE id=$1", [v])
  expect(await visit(p, c, '2026-12-17/PM')).not.toBe(v)
})
it('030 requires non-empty order items, reorder permission and a real operator', async () => {
  const { v } = await walkIn()
  const insert = (items: object[], mode: string, user: string) =>
    runtime.query(
      `INSERT INTO treatment_orders
    (id,visit_id,ordered_items,sequence_mode,confirmed_by_user_id) VALUES ($1,$2,$3,$4,$5)`,
      [id(), v, JSON.stringify(items), mode, user]
    )
  await expect(insert([], 'FIXED', operator)).rejects.toMatchObject({ code: '23514' })
  await expect(insert([{ orderItemId: 'a' }], 'FLEXIBLE', operator)).rejects.toMatchObject({ code: '23514' })
  await expect(insert([{ orderItemId: 'a' }], 'FIXED', id())).rejects.toMatchObject({ code: '23503' })
})
it.each(['STAFF_DIRECT', 'EXAM_DESK'])(
  '031 keeps %s until confirmation and through buffer, allows adjacent holds',
  async (kind) => {
    const a = await walkIn(),
      b = await walkIn()
    const first = await examination(a.v, a.c),
      second = await examination(b.v, b.c),
      resource = id()
    const hold = (exam: string, phase: string, start: string, end: string | null) =>
      runtime.query(
        `INSERT INTO resource_reservations
    (id,resource_kind,resource_id,initial_exam_id,reservation_phase,occupied_range)
    VALUES ($1,$2,$3,$4,$5,tstzrange($6,$7,'[)'))`,
        [id(), kind, resource, exam, phase, start, end]
      )
    const time = (m: number) => '2026-12-17T07:' + m + ':00+07:00'
    await expect(hold(first, 'PLANNED', time(35), null)).rejects.toMatchObject({ code: '23514' })
    await expect(hold(first, 'PLANNED', time(35), 'infinity')).rejects.toMatchObject({ code: '23514' })
    await hold(first, 'PLANNED', time(35), time(40))
    await expect(hold(second, 'PLANNED', time(36), time(45))).rejects.toMatchObject({ code: '23P01' })
    await hold(first, 'ACTUAL', time(35), null)
    await expect(hold(second, 'ACTUAL', time(42), null)).rejects.toMatchObject({ code: '23P01' })
    await runtime.query(
      `UPDATE resource_reservations SET occupied_range=tstzrange(lower(occupied_range),$2,'[)'), work_ended_at=$3
    WHERE initial_exam_id=$1 AND reservation_phase='ACTUAL'`,
      [first, time(43), time(42)]
    )
    await expect(hold(second, 'ACTUAL', time(42), null)).rejects.toMatchObject({ code: '23P01' })
    await hold(second, 'ACTUAL', time(43), null)
  }
)

async function authorized(username: string, roleName: string) {
  const response = await auth(post('/users'))
    .send({ username, displayName: 'Test', employeeId: null, roles: [roleName] })
    .expect(200)
  const current = response.body.temporaryPassword,
    password = id()
  async function login(pw: string) {
    const result = await post('/auth/login').send({ username, password: pw }).expect(200)
    return (r: request.Test) =>
      r.set('Cookie', result.get('Set-Cookie')![0]!.split(';')[0]!).set('X-CSRF-Token', result.body.csrfToken)
  }
  const limited = await login(current)
  await limited(post('/auth/change-password')).send({ current, password }).expect(204)
  const user = await login(password),
    version = await config()
  return (path: string, data: object, key = id(), epoch = db.epoch) =>
    user(post(path))
      .set('Idempotency-Key', key)
      .send({ expectedRecoveryEpoch: epoch, expectedConfigVersion: version, reason: 'Test', data })
}

it('INT-03 one examiner and desk, own plan converts, other visit blocked until each buffer expires', async () => {
  const w = await setupGate()
  await db.pool.query('UPDATE clinic_operational_state SET active_window_snapshot=$1 WHERE id=1', [
    { ...w, end: w.end + 5400000 }
  ])
  await action('/intake/gate', await config(), { windowKey, gate: 'OPEN' }).expect(200)
  await db.pool.query(`UPDATE employees SET duty_status='ON_DUTY' WHERE can_examine;
    UPDATE scheduling_policies SET is_active=true,approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1)`)
  const v = await config(),
    doctor = await authorized('examdoctor', 'TEAM_LEAD')
  const desk = async () => (await auth(api.get('/api/v1/intake')).expect(200)).body.value
  const first = await patient(),
    second = await patient()
  for (const p of [first, second]) await action('/intake/check-in', v, checkIn(p)).expect(200)
  const data = await desk()
  const examDeskId = data.desks[0].id,
    examinerId = data.examiners[0].id
  function build(patientId: string) {
    const row = data.queue.find((r: { patientId: string }) => r.patientId === patientId)
    return {
      exam: row.examId,
      path: '/initial-exams/' + row.examId + '/',
      target: {
        patientId,
        courseVersion: row.courseVersion,
        courseId: row.courseId,
        version: row.version,
        visitId: row.id,
        examinerId,
        examDeskId
      }
    }
  }
  const a = build(first),
    b = build(second)
  await runtime.query(
    `INSERT INTO resource_reservations(id,resource_kind,resource_id,initial_exam_id,reservation_phase,occupied_range)
    VALUES ($1,'STAFF_DIRECT',$2,$3,'PLANNED',tstzrange(now(),now()+interval '10 minutes','[)'))`,
    [id(), examinerId, a.exam]
  )
  await action(a.path + 'start', v, { ...a.target, version: 999 }).expect(409)
  await doctor(b.path + 'start', b.target).expect(409)
  const key = id()
  const started = await doctor(a.path + 'start', a.target, key).expect(200)
  expect((await doctor(a.path + 'start', a.target, key).expect(200)).body).toEqual(started.body)
  await doctor(b.path + 'start', b.target).expect(409)
  const { patientId, visitId, courseId, courseVersion } = a.target
  const complete = { patientId, visitId, courseId, courseVersion, version: 2, result: 'Private exam detail' }
  await doctor(a.path + 'complete', { ...complete, version: 1 }).expect(409)
  const done = await doctor(a.path + 'complete', complete).expect(200)
  expect(done.body.value.status).toBe('PENDING_ORDER_DETAILS')
  await doctor(b.path + 'start', b.target).expect(409)
  const holds = await runtime.query(
    `SELECT resource_kind AS kind,extract(epoch FROM (upper(occupied_range)-work_ended_at))/60 AS delay
    FROM resource_reservations WHERE initial_exam_id=$1 AND status='ACTIVE'`,
    [a.exam]
  )
  expect(holds.rows).toHaveLength(2)
  expect(holds.rows.every((r) => Number(r.delay) > 0)).toBe(true)
  expect(JSON.stringify(await desk())).not.toContain(complete.result)
  expect(
    JSON.stringify((await runtime.query('SELECT * FROM audit_logs WHERE entity_id=$1', [visitId])).rows)
  ).not.toContain(complete.result)
})

it('INT-09/14/16 absence keeps age and bypass, acknowledgement is per visit, closure is clinical, guarded and replayable', async () => {
  await setupGate()
  const p = await patient(),
    c = await course(p),
    v = await visit(p, c, windowKey),
    ver = await config()
  await runtime.query(
    `UPDATE treatment_courses SET status='ACTIVE',total_sessions=10,completed_sessions=11,
    default_package_id=(SELECT id FROM service_packages LIMIT 1) WHERE id=$1`,
    [c]
  )
  await runtime.query("UPDATE visits SET status='QUEUED_FOR_BED',queued_for_bed_at=now(),bypass_count=2 WHERE id=$1", [
    v
  ])
  const clinical = await authorized('closeuser', 'TEAM_LEAD'),
    lead = await authorized('leaduser', 'TEAM_LEAD')
  const close = '/courses/' + c + '/close',
    target = { patientId: p, courseVersion: 1 }
  await action(close, ver, target).expect(409)
  expect((await clinical(close, target).expect(409)).body.error.code).toBe('COURSE_WORK_OPEN')
  const path = '/visits/' + v + '/',
    presence = { ...target, courseId: c, version: 1, confirmed: true }
  const age = async () =>
    (await runtime.query('SELECT queued_for_bed_at,bypass_count FROM visits WHERE id=$1', [v])).rows[0]
  const before = await age()
  await action(path + 'temporary-absence', ver, { ...presence, version: 999 }).expect(409)
  await lead(path + 'temporary-absence', presence).expect(200)
  await lead(path + 'return', { ...presence, version: 2 }).expect(200)
  expect(await age()).toEqual(before)
  const ack = { ...target, courseId: c, version: 3, completed: 11, total: 10 },
    k = id()
  await clinical(path + 'ack-course-overrun', { ...ack, version: 999 }).expect(409)
  const response = await action(path + 'ack-course-overrun', ver, ack, k).expect(200)
  expect((await action(path + 'ack-course-overrun', ver, ack, k).expect(200)).body).toEqual(response.body)
  await action(path + 'ack-course-overrun', ver, { ...ack, version: 4 }).expect(409)
  await action(path + 'cancel-waiting', ver, { patientId: p, version: 4, action: 'CANCEL', confirmed: true }).expect(
    200
  )
  await clinical(close, { ...target, courseVersion: 2 }).expect(409)
  await clinical(close, target, id(), id()).expect(409)
  const key = id()
  const saved = await clinical(close, target, key).expect(200)
  expect(saved.body.value).toMatchObject({ completed: 11, total: 10, status: 'COMPLETED' })
  expect((await clinical(close, target, key).expect(200)).body).toEqual(saved.body)
  await clinical(close, target).expect(409)
  expect(
    (await runtime.query("SELECT 1 FROM audit_logs WHERE action_code='COURSE_CLOSED' AND entity_id=$1", [c])).rowCount
  ).toBe(1)
})

it('INT-03/05/06 binds the whole package, history and per-visit review to clinical confirmation, without a hold', async () => {
  await setupGate()
  await action('/intake/gate', await config(), { windowKey, gate: 'OPEN' }).expect(200)
  await db.pool.query(`INSERT INTO service_package_items(package_id,procedure_id,default_order)
      SELECT id,(SELECT id FROM procedures WHERE code='MASSAGE'),2 FROM service_packages WHERE code='PKG_M';
    UPDATE procedures SET status='ACTIVE';
    UPDATE procedure_versions SET status='ACTIVE',approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1);
    UPDATE service_packages SET status='ACTIVE',default_sessions=10,approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1);
    INSERT INTO diagnosis_codes(id,code,display_name,status,approved_by_user_id,approved_at)
      SELECT uuidv4(),'D-TEST','Mã minh họa','ACTIVE',id,now() FROM users LIMIT 1;
    UPDATE scheduling_policies SET is_active=true,approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1) WHERE approved_at IS NULL`)
  const ver = await config(),
    doctor = await authorized('ordermed', 'TEAM_LEAD')
  const p = await patient(),
    saved = await action('/intake/check-in', ver, { ...checkIn(p), external: true }).expect(200)
  const { visitId, courseId } = saved.body.value
  const path = '/visits/' + visitId + '/',
    confirm = path + 'confirm-order'
  const client = await auth(post('/users'))
    .send({ username: 'ordersread', displayName: 'Test', employeeId: null, roles: ['TEAM_LEAD'] })
    .expect(200)
  const pw = client.body.temporaryPassword,
    newPw = id()
  const login = async (password: string) =>
    await post('/auth/login').send({ username: 'ordersread', password }).expect(200)
  const temp = await login(pw)
  await post('/auth/change-password')
    .set('Cookie', temp.get('Set-Cookie')![0]!.split(';')[0]!)
    .set('X-CSRF-Token', temp.body.csrfToken)
    .send({ current: pw, password: newPw })
    .expect(204)
  const principal = await login(newPw)
  const authCookie = principal.get('Set-Cookie')![0]!.split(';')[0]!
  const read = () => api.get('/api/v1' + path + 'order-options').query({ patientId: p })
  await auth(read()).expect(200)
  const options = async () => (await read().set('Cookie', authCookie).expect(200)).body.value
  const initial = await options()
  const employeeId = (await runtime.query('SELECT id FROM employees WHERE can_examine LIMIT 1')).rows[0].id
  const diagnosisId = initial.diagnoses[0].id
  const fields = {
    patientId: p,
    courseId,
    courseVersion: 1,
    version: 1,
    historyRevision: initial.historyRevision,
    employeeId,
    diagnosisId,
    packageId: initial.packages.find((g: { code: string }) => g.code === 'PKG_E').id,
    total: 9,
    clinicalReason: 'Test',
    source: 'EXT-test',
    externalVerified: true,
    allowReorder: false,
    review: null
  }
  const send = (data: object, key = id()) =>
    post(confirm)
      .set('Cookie', authCookie)
      .set('X-CSRF-Token', principal.body.csrfToken)
      .set('Idempotency-Key', key)
      .send({ reason: 'Test', expectedConfigVersion: ver, expectedRecoveryEpoch: db.epoch, data })
  await action(confirm, ver, fields).expect(409)
  await doctor(confirm, fields).expect(409)
  await send({ ...fields, externalVerified: false }).expect(422)
  await send({ ...fields, allowReorder: true }).expect(422)
  await runtime.query(await readFile('tests/integration/fixtures/oc03-history.sql', 'utf8'), [
    p,
    courseId,
    operator,
    diagnosisId,
    employeeId
  ])
  await send(fields).expect(409)
  const snapshot = await options()
  expect(snapshot).toMatchObject({ reviewRequired: true, consecutive: 42 })
  const repeated = snapshot.packages.find((g: { code: string }) => g.code === 'PKG_M')
  expect(repeated.conditions[0]).toMatchObject({
    methodCount: 20,
    proposed: 2,
    allowed: false,
    reason: 'ORDER_EXCEEDS_LIMIT'
  })
  const current = { ...fields, historyRevision: snapshot.historyRevision }
  expect((await send({ ...current, packageId: repeated.id }).expect(409)).body.error.code).toBe('PROCEDURE_LIMIT')
  expect((await send(current).expect(409)).body.error.code).toBe('DIAGNOSIS_REVIEW')
  const review = { decision: 'CONTINUE', reason: 'Test', source: 'Test' }
  await send({ ...current, review: { ...review, decision: 'ADJUST' } }).expect(409)
  const key = id()
  const ok = await post(path + 'diagnosis-review')
    .set('Cookie', authCookie)
    .set('X-CSRF-Token', principal.body.csrfToken)
    .set('Idempotency-Key', key)
    .send({ reason: 'Test', expectedConfigVersion: ver, expectedRecoveryEpoch: db.epoch, data: { ...current, review } })
    .expect(200)
  expect(ok.body.value).toMatchObject({ status: 'QUEUED_FOR_BED', total: 9, sequence: 'FIXED', reviewed: true })
  expect((await send({ ...current, review }, key).expect(200)).body).toEqual(ok.body)
  const records = await runtime.query(
    `SELECT v.diagnosis_review->>'visitId' AS reviewed,c.total_sessions,c.completed_sessions,
    v.external_verified_order,o.ordered_items FROM visits v JOIN treatment_courses c ON c.id=v.course_id
    JOIN treatment_orders o ON o.visit_id=v.id WHERE v.id=$1`,
    [visitId]
  )
  expect(records.rows[0]).toMatchObject({
    reviewed: visitId,
    total_sessions: 9,
    completed_sessions: 0,
    external_verified_order: 'EXT-test'
  })
  expect(records.rows[0].ordered_items).toHaveLength(1)
  expect((await runtime.query('SELECT id FROM treatment_sessions WHERE visit_id=$1', [visitId])).rowCount).toBe(0)
}, 15000)

it('INT-10/13/14 Excel, grouped transactions, clinical evidence, 95/100 and retry, corrections and no live holds', async () => {
  await db.pool.query(`UPDATE procedures SET status='ACTIVE';
    UPDATE procedure_versions SET status='ACTIVE',approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1) WHERE approved_at IS NULL;
    UPDATE service_packages SET status='ACTIVE',default_sessions=10,approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1)
    WHERE approved_at IS NULL;
    INSERT INTO diagnosis_codes(id,code,display_name,status,approved_by_user_id,approved_at)
      SELECT uuidv4(),'D-TEST','Mã minh họa','ACTIVE',id,now() FROM users WHERE NOT EXISTS(SELECT FROM diagnosis_codes LIMIT 1) LIMIT 1;
    UPDATE scheduling_policies SET is_active=true,approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1) WHERE approved_at IS NULL`)
  const doctor = await sessionFor('importdoctor', 'TEAM_LEAD'),
    front = await sessionFor('frontpreview', 'TEAM_LEAD')
  const base = '/intake/history/',
    ver = await config()
  const send = (who: typeof auth, path: string, file: string, decisions?: object[], key = id()) =>
    who(post(base + path))
      .set('Idempotency-Key', key)
      .send({
        file,
        ...(decisions && {
          expectedRecoveryEpoch: db.epoch,
          expectedConfigVersion: ver,
          reason: 'Đã kiểm chứng dữ liệu thử',
          decisions
        })
      })
  const preview = async (file: string) => (await send(front, 'preview', file).expect(200)).body
  const group = (file: string) => preview(file).then((r) => r.groups[0])
  const lines = Array.from({ length: 100 }, (_, i) => historyLine('IMP-' + String(i + 1).padStart(3, '0')))
  for (let i = 95; i < 100; i++) lines[i]![7] = ''
  const file = workbook(lines).toString('base64')
  await front(api.get('/api/v1' + base + 'template')).expect(200)
  await send(front, 'confirm', file).expect(422)
  await send(front, 'verify', file).expect(200)
  await send(doctor, 'confirm', file).expect(422)
  await send(auth, 'verify', file).expect(200)
  await send(front, 'preview', 'YWJj').expect(422)
  expect((await preview(workbook([]).toString('base64'))).groups).toHaveLength(0)
  const list = await preview(file)
  expect(list.groups).toHaveLength(100)
  type Group = { token: string; group: string; problems: object[] }
  const valid = list.groups.filter((g: Group) => !g.problems.length) as Group[]
  expect(valid).toHaveLength(95)
  expect((await runtime.query("SELECT FROM patients WHERE internal_code LIKE 'IMP-%'")).rowCount).toBe(0)
  const examiner = list.reviewers[0].id,
    pkg = list.packages.find((p: { code: string }) => p.code === 'PKG_M').id
  const decision = (g: Group) => ({ token: g.token, group: g.group, acknowledgeOverrun: true })
  const review = (g: Group) => ({
    ...decision(g),
    mapping: {
      employeeId: examiner,
      steps: [] as { row: number; employeeId: string }[],
      data: [{ id: pkg, row: 0, status: 'ACTIVE', courseId: null }]
    }
  })
  const first = valid[0]!
  expect((await send(auth, 'confirm', file, [decision(first)]).expect(200)).body.results[0].status).toBe(
    'VERIFICATION_REQUIRED'
  )
  const verified = await send(doctor, 'verify', file, valid.map(review)).expect(200)
  expect(verified.body.results.filter((r: { status: string }) => r.status === 'VERIFIED')).toHaveLength(95)
  const before = (await runtime.query('SELECT count(*) AS n FROM resource_reservations')).rows[0].n
  expect((await send(auth, 'confirm', file, [decision(first)]).expect(200)).body.results[0].status).toBe(
    'STALE_PREVIEW'
  )
  const ready = (await preview(file)).groups.filter((g: Group) => !g.problems.length) as Group[]
  const key = id(),
    apply = () => send(front, 'confirm', file, ready.map(decision), key).expect(200)
  const imported = await apply()
  expect(imported.body.results[0].status).toBe('IMPORTED')
  expect(imported.body.results.filter((r: { status: string }) => r.status === 'IMPORTED')).toHaveLength(95)
  expect((await apply()).body).toEqual(imported.body)
  expect((await runtime.query("SELECT FROM patients WHERE internal_code LIKE 'IMP-%'")).rowCount).toBe(95)
  const corrected = workbook(
    Array.from({ length: 5 }, (_, i) => historyLine('IMP-' + String(i + 96).padStart(3, '0')))
  ).toString('base64')
  const fixes = (await preview(corrected)).groups as Group[]
  await send(doctor, 'verify', corrected, fixes.map(review)).expect(200)
  await send(auth, 'confirm', corrected, (await preview(corrected)).groups.map(decision)).expect(200)
  expect((await runtime.query("SELECT FROM patients WHERE internal_code LIKE 'IMP-%'")).rowCount).toBe(100)
  const old = 'IMP-001'
  const importedId = (await runtime.query('SELECT id FROM patients WHERE internal_code=$1', [old])).rows[0].id
  const recent = await front(api.get('/api/v1/patients/' + importedId + '/recent')).expect(200)
  expect(recent.body.value).toMatchObject([
    { methods: [expect.any(String)], staff: [expect.stringContaining('TEST-1')] }
  ])
  const more = workbook([
    historyLine(old),
    historyLine(old, 'B02', 'TEST-1', 'E2', 'MASSAGE', 2),
    historyLine(old, 'B03', 'TEST-1', 'E3', 'MASSAGE', 3),
    historyLine(old, 'B03', 'TEST-2', 'E3', 'MASSAGE', 3)
  ]).toString('base64')
  const a = await group(more)
  expect(a.courses[0]).toMatchObject({ prior: 1, after: 3 })
  expect(a.methods[0]).toMatchObject({ before: 1, after: 3 })
  expect(a.pending).toBe(2)
  const check = review(a)
  Object.assign(check.mapping.data[0]!, { courseId: a.courses[0].linked })
  const approve = () => send(doctor, 'verify', more, [check]).expect(200)
  expect((await approve()).body.results[0].status).toBe('PRIMARY_REQUIRED')
  check.mapping.steps = [{ row: 2, employeeId: id() }]
  expect((await approve()).body.results[0].status).toBe('PRIMARY_REQUIRED')
  const primary = a.visits[2].people[1].id
  check.mapping.steps = [{ row: 2, employeeId: primary }]
  expect((await approve()).body.results[0].status).toBe('VERIFIED')
  expect((await send(auth, 'confirm', corrected, [decision(a)]).expect(200)).body.results[0].status).toBe(
    'STALE_PREVIEW'
  )
  const priorProof = await group(more)
  expect(priorProof.verified.steps).toEqual(check.mapping.steps)
  const newMapping = { ...check.mapping, steps: [{ row: 2, employeeId: a.visits[2].people[0].id }] }
  expect(
    (await send(doctor, 'verify', more, [{ ...decision(priorProof), mapping: newMapping }]).expect(200)).body.results[0]
      .status
  ).toBe('VERIFIED')
  expect((await send(auth, 'confirm', more, [decision(priorProof)]).expect(200)).body.results[0].status).toBe(
    'STALE_PREVIEW'
  )
  const changed = await group(more)
  expect(changed.verified.steps).toEqual(newMapping.steps)
  await send(doctor, 'verify', more, [{ ...decision(changed), mapping: check.mapping }]).expect(200)
  const latest = await group(more)
  expect(latest.verified.steps).toEqual(check.mapping.steps)
  await db.pool.query(
    'ALTER TABLE visits ADD CONSTRAINT reject_test CHECK(history_source_key IS NULL OR session_number_target<>3) NOT VALID'
  )
  try {
    expect((await send(auth, 'confirm', more, [decision(latest)]).expect(200)).body.results[0].status).toBe(
      'GROUP_CONFLICT'
    )
    expect((await group(more)).pending).toBe(2)
  } finally {
    await db.pool.query('ALTER TABLE visits DROP CONSTRAINT reject_test')
  }
  expect((await send(auth, 'confirm', more, [decision(latest)]).expect(200)).body.results[0].status).toBe('IMPORTED')
  expect((await group(more)).pending).toBe(0)
  const facts = await runtime.query(
    `SELECT t.primary_employee_id,s.historical_participants,c.completed_sessions,s.planned_range,
      d.historical_evidence,d.confirmed_by_user_id FROM treatment_sessions t JOIN visits v ON v.id=t.visit_id
      JOIN treatment_session_steps s ON t.id=s.session_id JOIN patients p ON p.id=v.patient_id
      JOIN patient_diagnoses d ON d.id=v.patient_diagnosis_id JOIN treatment_courses c ON c.id=v.course_id
      WHERE p.internal_code=$1 ORDER BY v.arrived_at`,
    [old]
  )
  expect(facts.rows).toHaveLength(3)
  expect(facts.rows[2]).toMatchObject({
    primary_employee_id: primary,
    completed_sessions: 3,
    planned_range: null,
    historical_evidence: { approvedBy: operator, originalReference: 'CT-01' }
  })
  expect(facts.rows[2].historical_participants).toHaveLength(2)
  const historical = (await front(api.get('/api/v1/reports/kpis').query({ date: '2025-12-03' })).expect(200)).body
  expect(historical).toMatchObject({
    actual: { normal: 0 },
    history: { normal: 1 },
    directUse: { numerator: 0 },
    wait: { sample: 0 }
  })
  expect(Object.values(historical.history.methods)).toEqual([1])
  const archived = await daily('2025-12-03')
  const importedRows = archived.rows.filter((x) => x.includes(old))
  expect(importedRows).toHaveLength(1)
  expect(importedRows[0]?.match(/Thiếu giờ riêng/g)).toHaveLength(2)
  for (const row of importedRows) {
    expect(row).toMatch(/r="M\d+"\/>/)
    expect(row).toMatch(/r="Q\d+" t="b"><v>1<\/v>/)
  }
  expect(facts.rows[2].confirmed_by_user_id).not.toBe(operator)
  expect((await runtime.query('SELECT count(*) AS n FROM resource_reservations')).rows[0].n).toBe(before)
  await db.pool.query(`INSERT INTO diagnosis_codes(id,code,display_name,status,approved_by_user_id,approved_at,ended_at)
    SELECT uuidv4(),'D-OLD','Mã cũ','RETIRED',id,now()-interval '2 years',now()-interval '1 day' FROM users LIMIT 1`)
  const previous = Array.from({ length: 11 }, (_, i) => {
    const line = historyLine('OLD-11', 'B' + i, 'TEST-1', 'M' + i, 'MASSAGE', i + 1)
    line[14] = 'D-OLD'
    return line
  })
  const past = workbook(previous).toString('base64')
  const batch = await group(past)
  expect(batch.courses[0]).toMatchObject({ after: 11, total: 10, over: 1 })
  expect(batch.visits[0].retired).toBe(true)
  const without = { ...review(batch), acknowledgeOverrun: false }
  expect((await send(doctor, 'verify', past, [without]).expect(200)).body.results[0].status).toBe('OVER_CONFIRM')
  expect((await send(doctor, 'verify', past, [review(batch)]).expect(200)).body.results[0].status).toBe('VERIFIED')
  expect(
    (await send(auth, 'confirm', past, [{ ...decision(await group(past)), acknowledgeOverrun: false }]).expect(200))
      .body.results[0].status
  ).toBe('OVER_CONFIRM')
  expect((await send(auth, 'confirm', past, [decision(await group(past))]).expect(200)).body.results[0].status).toBe(
    'IMPORTED'
  )
  const person = (await runtime.query("SELECT id FROM patients WHERE internal_code='OLD-11'")).rows[0].id
  const progress = async () => (await front(api.get('/api/v1/patients/' + person + '/courses')).expect(200)).body.value
  const prior = (await progress())[0]
  expect(prior).toMatchObject({ completed: 11, total: 10, status: 'ACTIVE' })
  const closeData = { patientId: person, courseVersion: prior.version }
  await doctor(post('/courses/' + prior.id + '/close'))
    .set('Idempotency-Key', id())
    .send({
      data: closeData,
      expectedConfigVersion: ver,
      expectedRecoveryEpoch: db.epoch,
      reason: 'Test'
    })
    .expect(200)
  expect(await progress()).toMatchObject([{ status: 'COMPLETED', completed: 11, total: 10 }])
  const closed = await front(
    api.get(report + 'course-overruns').query({ patientId: person, status: 'COMPLETED' })
  ).expect(200)
  expect(closed.body.items).toMatchObject([{ courseId: prior.id, completedSessions: 11, totalSessions: 10, excess: 1 }])
  expect((await daily('2025-12-11')).sheet).toContain('Mã cũ')
  expect((await runtime.query("SELECT status FROM diagnosis_codes WHERE code='D-OLD'")).rows[0].status).toBe('RETIRED')
  const extra = historyLine(old, 'B04')
  extra[3] = 'course2'
  const conflict = workbook([extra]).toString('base64')
  const oldGroup = await group(conflict)
  expect((await send(doctor, 'verify', conflict, [review(oldGroup)]).expect(200)).body.results[0].status).toBe(
    'OPEN_COURSE_CONFLICT'
  )
  const completed = review(oldGroup)
  completed.mapping.data[0]!.status = 'COMPLETED'
  await send(doctor, 'verify', conflict, [completed]).expect(200)
  await runtime.query('UPDATE patients SET version=version+1 WHERE internal_code=$1', [old])
  expect((await send(auth, 'confirm', conflict, [decision(oldGroup)]).expect(200)).body.results[0].status).toBe(
    'STALE_PREVIEW'
  )
  const active = (await runtime.query('SELECT id,patient_id FROM treatment_courses WHERE id=$1', [a.courses[0].linked]))
    .rows[0]
  const allocated = await visit(active.patient_id, active.id, windowKey)
  await runtime.query(
    "UPDATE visits SET status='ALLOCATED',queued_for_bed_at=now(),course_overrun_ack='{}' WHERE id=$1",
    [allocated]
  )
  await runtime.query(
    `INSERT INTO treatment_orders(id,visit_id,ordered_items,confirmed_by_user_id)
    VALUES($1,$2,'[{"orderItemId":"pending"}]',$3)`,
    [id(), allocated, operator]
  )
  const refreshed = await group(conflict)
  const recheck = review(refreshed)
  recheck.mapping.data[0]!.status = 'COMPLETED'
  expect((await send(doctor, 'verify', conflict, [recheck]).expect(200)).body.results[0].status).toBe('VERIFIED')
  expect(
    (await send(auth, 'confirm', conflict, [decision(await group(conflict))]).expect(200)).body.results[0].status
  ).toBe('IMPORTED')
  expect(
    (
      await runtime.query(
        `SELECT v.status,v.course_overrun_ack,o.version,o.clinical_review
    FROM visits v JOIN treatment_orders o ON o.visit_id=v.id WHERE v.id=$1`,
        [allocated]
      )
    ).rows[0]
  ).toMatchObject({
    status: 'ALLOCATED',
    course_overrun_ack: null,
    version: 2,
    clinical_review: { historyChanged: true }
  })
  const longFile = workbook(
    Array.from({ length: 42 }, (_, i) => {
      const line = historyLine('XL42', 'S' + i, 'TEST-1', 'TH' + i, 'MASSAGE', (i % 21) + 1)
      line[4] = '42'
      if (i < 21) for (const j of [12, 13]) line[j] = line[j]!.replace('/12/', '/11/')
      return line
    })
  ).toString('base64')
  const long = await group(longFile)
  expect(long.consecutiveAfter).toBe(42)
  expect((await send(doctor, 'verify', longFile, [review(long)]).expect(200)).body.results[0].status).toBe('VERIFIED')
  expect(
    (await send(auth, 'confirm', longFile, [decision(await group(longFile))]).expect(200)).body.results[0].status
  ).toBe('IMPORTED')
  const check42 = (
    await runtime.query(`SELECT p.id,r.id AS method FROM patients p CROSS JOIN procedures r
    WHERE p.internal_code='XL42' AND r.code='MASSAGE'`)
  ).rows[0]
  const method = await front(api.get('/api/v1/patients/' + check42.id + '/method-eligibility'))
    .query({ procedureId: check42.method })
    .expect(200)
  expect(method.body.value[0]).toMatchObject({
    allowed: false,
    limit: 21,
    methodCount: 42,
    reason: 'ALTERNATIVE_REQUIRED'
  })

  // RPT-02. Published replacements do not rewrite the history or duplicate participant rows.
  const original = (
    await runtime.query(
      `SELECT id FROM procedure_versions
    WHERE procedure_id=$1 AND status='ACTIVE'`,
      [check42.method]
    )
  ).rows[0].id
  const replacement = id()
  await db.tx.run(async (tx) => {
    const client = db.tx.resolve(tx)
    await client.query("UPDATE procedure_versions SET status='SUPERSEDED',ended_at=now() WHERE id=$1", [original])
    await client.query(
      `INSERT INTO procedure_versions(id,procedure_id,version_no,display_name,required_device_type,
      steps_definition,total_minutes,approved_by_user_id,approved_at,status)
      SELECT $1,procedure_id,version_no+1,'NEW_NAME_ONLY',required_device_type,steps_definition,total_minutes,$2,now(),'ACTIVE'
      FROM procedure_versions WHERE id=$3`,
      [replacement, operator, original]
    )
    await client.query('UPDATE procedures SET active_version_id=$1 WHERE id=$2', [replacement, check42.method])
  })
  await expect(
    db.pool.query(
      `UPDATE treatment_session_steps SET procedure_version_id=(
      SELECT id FROM procedure_versions WHERE procedure_id<>$1 LIMIT 1)
    WHERE id=(SELECT id FROM treatment_session_steps WHERE procedure_version_id=$2 LIMIT 1)`,
      [check42.method, original]
    )
  ).rejects.toMatchObject({ code: '23503', constraint: 'fk_step_procedure_version' })
  const afterRevision = await daily('2025-12-03')
  const stable = (rows: string[]) =>
    rows
      .filter((x) => x.includes(old))
      .map((x) => x.replace(/\d+(?=")/g, '#'))
      .sort()
  expect(stable(afterRevision.rows)).toEqual(stable(importedRows))
  expect(afterRevision.sheet).not.toContain('NEW_NAME_ONLY')
}, 120000)

it('INT-09/12 releases only verified unused reservations atomically and rejects all releases after contact', async () => {
  await setupGate()
  const leader = await authorized('releaselead', 'TEAM_LEAD')
  const v = await config()
  const bed = (await db.pool.query("SELECT id FROM beds WHERE code='G02'")).rows[0].id
  for (const actionName of ['ABSENT', 'DEFER', 'CANCEL']) {
    const p = await patient(),
      c = await course(p),
      visitId = await visit(p, c, windowKey)
    await runtime.query(
      `UPDATE treatment_courses SET status='ACTIVE',total_sessions=10,completed_sessions=3,
      default_package_id=(SELECT id FROM service_packages LIMIT 1) WHERE id=$1`,
      [c]
    )
    await runtime.query(
      "UPDATE visits SET status='ALLOCATED',queued_for_bed_at=now()-interval '12 min',bypass_count=2 WHERE id=$1",
      [visitId]
    )
    await db.pool.query("UPDATE beds SET operational_status='RESERVED' WHERE id=$1", [bed])
    const order = id(),
      session = id()
    await runtime.query(
      `INSERT INTO treatment_orders(id,visit_id,ordered_items,confirmed_by_user_id)
      VALUES($1,$2,'[{"orderItemId":"x"}]',$3)`,
      [order, visitId, operator]
    )
    await runtime.query(
      `INSERT INTO treatment_sessions(id,visit_id,order_id,bed_id,primary_employee_id,policy_id,
      planned_start_at,planned_treatment_end_at,planned_bed_release_at,dispatch_source)
      SELECT $1,$2,$3,$4,(SELECT id FROM employees LIMIT 1),id,now(),now()+interval '5 min',now()+interval '7 min','AUTO_ASSIGN'
      FROM scheduling_policies LIMIT 1`,
      [session, visitId, order, bed]
    )
    await runtime.query(
      `INSERT INTO resource_reservations(id,resource_kind,resource_id,reservation_phase,session_id,occupied_range)
      VALUES(uuidv4(),'BED',$1,'ACTUAL',$2,tstzrange(now(),NULL,'[)')),
      (uuidv4(),'MACHINE',uuidv4(),'PLANNED',$2,tstzrange(now(),now()+interval '5 min','[)'))`,
      [bed, session]
    )
    const path = '/visits/' + visitId + '/release-unused'
    const cmd = {
      patientId: p,
      courseId: c,
      courseVersion: 1,
      version: 1,
      sessionId: session,
      bedId: bed,
      unused: true,
      action: actionName
    }
    const state = async () =>
      (
        await db.pool.query(
          `SELECT v.status,v.bypass_count,c.completed_sessions,v.queued_for_bed_at,
      s.status AS treatment,b.operational_status,(SELECT count(*)::int FROM resource_reservations WHERE session_id=s.id
      AND status='ACTIVE') AS holds FROM visits v JOIN treatment_courses c ON c.id=v.course_id
      JOIN treatment_sessions s ON s.visit_id=v.id JOIN beds b ON b.id=s.bed_id WHERE v.id=$1`,
          [visitId]
        )
      ).rows[0]
    const before = await state()
    await action(path, v, { ...cmd, unused: false }).expect(422)
    await leader(path, { ...cmd, unused: false }).expect(422)
    await leader(path, { ...cmd, sessionId: id() }).expect(409)
    if (actionName === 'CANCEL') {
      await runtime.query(
        "UPDATE resource_reservations SET bed_contact_at=clock_timestamp() WHERE session_id=$1 AND resource_kind='BED'",
        [session]
      )
      expect((await leader(path, cmd).expect(409)).body.error.code).toBe('BED_USE_UNVERIFIED')
      expect(await state()).toEqual(before)
      continue
    }
    const k = id()
    const ok = await leader(path, cmd, k).expect(200)
    expect((await leader(path, cmd, k).expect(200)).body).toEqual(ok.body)
    expect(await state()).toEqual({
      ...before,
      treatment: 'CANCELLED',
      operational_status: 'READY',
      holds: 0,
      status: actionName === 'ABSENT' ? 'TEMPORARILY_ABSENT' : 'LEFT_WAITING'
    })
    if (actionName === 'ABSENT') {
      await leader('/visits/' + visitId + '/return', {
        patientId: p,
        courseId: c,
        courseVersion: 1,
        version: 2,
        confirmed: true
      }).expect(200)
      expect(await state()).toMatchObject({
        status: 'QUEUED_FOR_BED',
        queued_for_bed_at: before.queued_for_bed_at,
        bypass_count: 2,
        holds: 0
      })
    }
  }
}, 15000)

it('INT-03/05/06/11 complete under lock, supersede with source and reapprove scoped changes before and after allocation', async () => {
  await db.pool.query(`UPDATE procedures SET status='ACTIVE';
    UPDATE procedure_versions SET status='ACTIVE',approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1) WHERE approved_at IS NULL;
    UPDATE service_packages SET status='ACTIVE',default_sessions=10,approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1)
    WHERE approved_at IS NULL;
    INSERT INTO diagnosis_codes(id,code,display_name,status,approved_by_user_id,approved_at)
      SELECT uuidv4(),'D-TEST','Mã minh họa','ACTIVE',id,now() FROM users WHERE NOT EXISTS(SELECT FROM diagnosis_codes LIMIT 1) LIMIT 1;
    UPDATE scheduling_policies SET is_active=true,approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1) WHERE approved_at IS NULL`)
  const w = await setupGate()
  await db.pool.query('UPDATE clinic_operational_state SET active_window_snapshot=$1 WHERE id=1', [
    { ...w, end: w.end + 5400000 }
  ])
  await db.pool.query("UPDATE employees SET duty_status='ON_DUTY' WHERE can_examine")
  await db.pool.query(
    "UPDATE resource_reservations SET status='RELEASED' WHERE initial_exam_id IS NOT NULL AND status='ACTIVE'"
  )
  await action('/intake/gate', await config(), { windowKey, gate: 'OPEN' }).expect(200)
  const actor = await sessionFor('amendexam', 'TEAM_LEAD'),
    ver = await config(),
    p = await patient()
  const send = (path: string, data: object, key = id(), epoch = db.epoch) =>
    actor(post(path))
      .set('Idempotency-Key', key)
      .send({ expectedRecoveryEpoch: epoch, expectedConfigVersion: ver, reason: 'Test', data })
  const read = (path: string) => actor(api.get('/api/v1' + path))
  const a = (await action('/intake/check-in', ver, checkIn(p)).expect(200)).body.value
  const { visitId, courseId } = a
  const desk = (await read('/intake').expect(200)).body.value
  const examId = desk.queue.find((v: { id: string }) => v.id === visitId).examId
  const employeeId = desk.examiners[0].id
  const target = { patientId: p, courseId, courseVersion: 1, version: 1 }
  await send('/initial-exams/' + examId + '/start', {
    ...target,
    visitId,
    examDeskId: desk.desks[0].id,
    examinerId: employeeId
  }).expect(200)
  const path = '/visits/' + visitId + '/',
    record = '/patients/' + p + '/'
  const options = async () =>
    (
      await read(path + 'order-options')
        .query({ patientId: p })
        .expect(200)
    ).body.value
  const first = await options()
  const diagnosis = {
    patientVersion: 1,
    employeeId,
    diagnosisId: first.diagnoses[0].id,
    source: 'private-source',
    clinicalReason: 'private-reason'
  }
  await action(record + 'diagnoses', ver, { ...diagnosis, source: ' ' }).expect(422)
  await send(record + 'diagnoses', { ...diagnosis, source: ' ' }).expect(422)
  await send(record + 'diagnoses', diagnosis, id(), id()).expect(409)
  const created = (await send(record + 'diagnoses', diagnosis).expect(200)).body.value
  const change = '/patient-diagnoses/' + created.id + '/supersede',
    next = { ...diagnosis, patientId: p, version: 1 }
  await send(change, { ...next, version: 2 }).expect(409)
  const key = id()
  const updated = await send(change, next, key).expect(200)
  expect((await send(change, next, key).expect(200)).body).toEqual(updated.body)
  await send(change, next).expect(409)
  const timeline = (await read(record + 'diagnoses').expect(200)).body.value
  expect(timeline).toHaveLength(2)
  expect(timeline[1].effectiveTo).toBe(timeline[0].effectiveFrom)
  expect(JSON.stringify(timeline)).not.toContain('private-')
  expect((await auth(api.get('/api/v1' + record + 'diagnoses')).expect(200)).body.value).toEqual(timeline)
  await send('/visits/' + visitId + '/diagnosis-review', {}).expect(422)
  const snapshot = await options()
  const pkg = snapshot.packages.find((x: { code: string }) => x.code === 'PKG_E')
  await read(record + 'method-eligibility')
    .query({ procedureId: pkg.procedureIds[0] })
    .expect(200)
  const data = {
    ...target,
    version: 2,
    exam: { examId, result: 'private-result' },
    packageId: pkg.id,
    total: 10,
    externalVerified: false,
    employeeId,
    diagnosisId: diagnosis.diagnosisId,
    source: 'Test',
    clinicalReason: 'Test',
    allowReorder: false,
    review: null,
    historyRevision: snapshot.historyRevision
  }
  await send(path + 'complete-order', { ...data, historyRevision: first.historyRevision }).expect(409)
  await db.pool.query('ALTER TABLE treatment_orders ADD CONSTRAINT test_rollback CHECK (false) NOT VALID')
  try {
    await send(path + 'complete-order', data).expect(500)
  } finally {
    await db.pool.query('ALTER TABLE treatment_orders DROP CONSTRAINT test_rollback')
  }
  expect((await runtime.query('SELECT status FROM initial_examinations WHERE id=$1', [examId])).rows[0].status).toBe(
    'IN_PROGRESS'
  )
  const { courseId: coursePath, ...full } = data
  const saved = await send('/courses/' + coursePath + '/confirm-total', { ...full, visitId }).expect(200)
  expect(saved.body.value).toMatchObject({ status: 'QUEUED_FOR_BED', version: 4 })
  const courses = (await read(record + 'courses').expect(200)).body.value
  expect(courses).toMatchObject([{ id: courseId, total: 10, completed: 0, version: 3 }])
  const review = async () =>
    (
      await read(path + 'order-review')
        .query({ patientId: p })
        .expect(200)
    ).body.value
  const initial = await review()
  expect(initial.hold).toEqual([])
  const item = initial.items[0]
  await db.pool.query("UPDATE procedure_versions SET status='RETIRED',ended_at=now() WHERE id=$1", [item.versionId])
  const held = await review()
  expect(held.hold).toEqual([item.id])
  expect(held.items[0].retired).toBe(true)
  await runtime.query("UPDATE visits SET status='ALLOCATED' WHERE id=$1", [visitId])
  const after = await review()
  expect(after.hold).toEqual([item.id])
  const amend = {
    ...target,
    version: after.version,
    courseVersion: after.courseVersion,
    orderVersion: after.orderVersion,
    historyRevision: after.historyRevision,
    scope: after.hold,
    source: 'Test',
    clinicalReason: 'private-reason',
    replacements: [{ itemId: item.id, versionId: after.methods[0].id }],
    approve: [],
    decision: null
  }
  const destination = path + 'review-order'
  await action(destination, ver, { ...amend, historyRevision: 'stale' }).expect(409)
  await send(destination, { ...amend, scope: [id()] }).expect(409)
  await send(destination, { ...amend, approve: [[item.id, id()]] }).expect(403)
  await send(destination, { ...amend, replacements: [] }).expect(409)
  const race = await Promise.all([send(destination, amend), send(destination, amend)])
  expect(race.map((r) => r.status).sort()).toEqual([200, 409])
  const final = await review()
  expect(final).toMatchObject({ orderVersion: 2, hold: [] })
  expect(final.items[0].versionId).toBe(after.methods[0].id)
  const evidence = (
    await runtime.query('SELECT clinical_review AS review FROM treatment_orders WHERE visit_id=$1', [visitId])
  ).rows[0].review
  expect(evidence.trail[0]).toMatchObject({ from: 1, to: 2, source: 'Test', scope: [item.id] })
  expect(
    JSON.stringify((await runtime.query('SELECT * FROM audit_logs WHERE entity_id=$1', [visitId])).rows)
  ).not.toContain('private-')
}, 20000)

async function closingCourse(total: number, completed: number) {
  const p = await patient(),
    c = await course(p),
    v = await visit(p, c, windowKey),
    order = id(),
    session = id()
  await runtime.query(
    `UPDATE treatment_courses SET status='ACTIVE',total_sessions=$2,completed_sessions=$3,
    default_package_id=(SELECT id FROM service_packages LIMIT 1) WHERE id=$1`,
    [c, total, completed]
  )
  await runtime.query(
    "UPDATE visits SET status='COMPLETED',counted_in_course=true,course_counted_at=now() WHERE id=$1",
    [v]
  )
  await runtime.query(
    `INSERT INTO treatment_orders(id,visit_id,ordered_items,confirmed_by_user_id)
    VALUES($1,$2,'[{"orderItemId":"x"}]',$3)`,
    [order, v, operator]
  )
  await runtime.query(
    `INSERT INTO treatment_sessions(id,visit_id,order_id,bed_id,primary_employee_id,policy_id,
    planned_start_at,planned_treatment_end_at,planned_bed_release_at,dispatch_source,status)
    SELECT $1,$2,$3,(SELECT id FROM beds LIMIT 1),(SELECT id FROM employees LIMIT 1),id,
      now()-interval '8 min',now()-interval '1 min',now()+interval '1 min','AUTO_ASSIGN','AWAITING_CLEANUP'
      FROM scheduling_policies LIMIT 1`,
    [session, v, order]
  )
  return { p, c, v, session }
}

it('POS-15-S2 blocks active treatment and an outstanding bed hold even at 15/15', async () => {
  await setupGate()
  const doctor = await authorized('fullcourse', 'TEAM_LEAD')
  const { p, c, session } = await closingCourse(15, 15)
  const close = () => doctor('/courses/' + c + '/close', { patientId: p, courseVersion: 1 })
  await runtime.query("UPDATE treatment_sessions SET status='IN_PROGRESS' WHERE id=$1", [session])
  expect((await close().expect(409)).body.error.code).toBe('COURSE_WORK_OPEN')
  await runtime.query(
    "UPDATE treatment_sessions SET status='COMPLETED',cleanup_confirmed_at=now(),cleanup_confirmed_by=$2 WHERE id=$1",
    [session, operator]
  )
  await runtime.query(
    `INSERT INTO resource_reservations(id,resource_kind,resource_id,session_id,reservation_phase,occupied_range)
    SELECT uuidv4(),'BED',bed_id,id,'PLANNED',tstzrange(now(),now()+interval '1 hour','[)')
    FROM treatment_sessions WHERE id=$1`,
    [session]
  )
  expect((await close().expect(409)).body.error.code).toBe('COURSE_WORK_OPEN')
  expect(
    (await runtime.query('SELECT status,completed_sessions,version FROM treatment_courses WHERE id=$1', [c])).rows
  ).toEqual([{ status: 'ACTIVE', completed_sessions: 15, version: 1 }])
  await runtime.query("UPDATE resource_reservations SET status='RELEASED' WHERE session_id=$1", [session])
  await close().expect(200)
})

it('INT-16 blocks unresolved cleanup and serializes closing an early course against check-in', async () => {
  await setupGate()
  await action('/intake/gate', await config(), { windowKey, gate: 'OPEN' }).expect(200)
  const doctor = await authorized('endcourse', 'TEAM_LEAD'),
    ver = await config()
  const { p, c, session } = await closingCourse(10, 3)
  const close = () => doctor('/courses/' + c + '/close', { patientId: p, courseVersion: 1 })
  expect((await close().expect(409)).body.error.code).toBe('COURSE_WORK_OPEN')
  await runtime.query(
    "UPDATE treatment_sessions SET status='COMPLETED',cleanup_confirmed_at=now(),cleanup_confirmed_by=$2 WHERE id=$1",
    [session, operator]
  )
  const [end, arrive] = await Promise.all([
    close(),
    action('/intake/check-in', ver, { ...checkIn(p), courseId: c, courseVersion: 1 })
  ])
  expect([end.status, arrive.status].sort()).toEqual([200, 409])
  if (arrive.status === 200) {
    await action('/visits/' + arrive.body.value.visitId + '/cancel-waiting', ver, {
      patientId: p,
      version: 1,
      action: 'CANCEL',
      confirmed: true
    }).expect(200)
    await close().expect(200)
  }
  const next = await action('/intake/check-in', ver, checkIn(p)).expect(200)
  expect(next.body.value.courseId).not.toBe(c)
  expect((await auth(api.get('/api/v1/patients/' + p + '/courses')).expect(200)).body.value).toMatchObject([
    { number: 2, completed: 0 },
    { number: 1, completed: 3, total: 10, status: 'COMPLETED' }
  ])
})
