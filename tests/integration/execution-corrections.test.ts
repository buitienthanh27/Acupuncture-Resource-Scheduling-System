import { readMigration } from '../migrations.js'
import { post } from './clinic-api.js'
import { daily } from './report-fixture.js'
import { PgExecution } from '../../src/backend/infrastructure/repositories/clinical/execution.js'
import { PgUnitOfWork } from '../../src/backend/infrastructure/database/pg-unit-of-work.js'
import { composeRecordReconciliation } from '../../src/backend/bootstrap/legacy-entry.js'
import { expect, it } from 'vitest'
import { api, auth, db, id, runtime, sessionFor, operator } from './clinic-api.js'
import { employee } from './scheduling-fixture.js'
import { advance, reserve, simulateTime } from './execution-fixture.js'

it('EXE-11 retains the original, rolls back report markers and rejects a concurrent stale correction', async () => {
  const { visit, sessionId, command, steps, bed, segment } = await reserve()
  const password = id()
  const desk = await sessionFor('corrections', 'TEAM_LEAD', password)
  simulateTime()
  let version = 1
  for (const path of steps) {
    await command(path + 'start', version++, { employeeId: employee }).expect(200)
    advance(4)
    await command(path + 'complete', version++, { employeeId: employee }).expect(200)
  }
  await command('finish-treatment', version++).expect(200)
  await command(bed + 'vacate', version++, { startCleanup: true, employeeId: employee }).expect(200)
  advance(3)
  await command('confirm-cleanup', version++, { reservationId: segment }).expect(200)
  const rows = await runtime.query('SELECT * FROM treatment_session_steps WHERE session_id=$1', [sessionId])
  const completed = async () => (await desk(api.get('/api/v1/dispatch/completed')).expect(200)).body.value
  const before = await completed()
  expect(before.rows).toHaveLength(3)
  expect(JSON.stringify(before)).not.toMatch(/evidence|phone|externalRef|source|actor_id/i)
  expect(
    (await desk(api.get('/api/v1/dispatch/completed').query({ q: 'missing-code' })).expect(200)).body.value.rows
  ).toEqual([])
  const progress = async () =>
    (
      await runtime.query(
        'SELECT completed_sessions FROM treatment_courses WHERE id=(SELECT course_id FROM visits WHERE id=$1)',
        [visit]
      )
    ).rows[0]
  const setup = rows.rows.find((x) => x.step_kind === 'SETUP_DIRECT')
  const other = (await runtime.query('SELECT id,code FROM employees WHERE id<>$1 LIMIT 1', [employee])).rows[0]
  const direct = setup.effective_segments[0]
  const fields = {
    stepId: setup.id,
    segmentId: direct.id,
    start: direct.start,
    end: direct.end,
    employeeId: other.id,
    evidence: 'TEST-REF'
  }
  const correct = () => command('corrections', version, fields, id(), desk)
  await command('corrections', version, { ...fields, diagnosis: id() }).expect(422)
  await correct().expect(409)
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short' }).format(direct.end)
  await db.pool.query(
    `INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,can_perform_setup,
      can_monitor,can_perform_closeout,approved_by_user_id,approved_at,valid_from)
      VALUES ($1,$2,true,true,true,true,$3,now(),now()-interval '1 day')`,
    [other.id, setup.procedure_id, operator]
  )
  // A released STAFF_DIRECT interval remains authoritative for a correction of actual work.
  const outside = await reserve()
  const hold = id()
  await db.pool.query(
    `INSERT INTO resource_reservations(id,resource_kind,resource_id,reservation_phase,
    session_id,occupied_range,work_ended_at,status)
    VALUES($1,'STAFF_DIRECT',$2,'ACTUAL',$3,tstzrange($4,$5,'[)'),$5,'RELEASED')`,
    [hold, other.id, outside.sessionId, new Date(direct.start), new Date(direct.end)]
  )
  try {
    const conflict = await correct().expect(409)
    expect(conflict.body.error.code).toBe('RESOURCE_CONFLICT')
  } finally {
    await db.pool.query('DELETE FROM resource_reservations WHERE id=$1', [hold])
  }
  await db.pool.query(
    `INSERT INTO audit_logs(id,actor_user_id,action_code,entity_type,entity_id)
    VALUES(uuidv4(),$1,'DAILY_EXPORT_SAVED','DAILY_EXPORT',$2)`,
    [operator, day]
  )
  await db.pool.query("ALTER TABLE audit_logs ADD CONSTRAINT test_rollback CHECK(action_code<>'EXECUTION_CORRECT')")
  try {
    await correct().expect(500)
  } finally {
    await db.pool.query('ALTER TABLE audit_logs DROP CONSTRAINT test_rollback')
  }
  const affected = () => runtime.query("SELECT * FROM audit_logs WHERE action_code='DAILY_EXPORT_INVALIDATED'")
  const events = async () =>
    (
      await runtime.query(
        `SELECT after_state->'periodCorrection' AS event
    FROM audit_logs WHERE action_code='EXECUTION_CORRECT' AND entity_id=$1`,
        [sessionId]
      )
    ).rows
  expect(await events()).toEqual([])
  expect((await affected()).rowCount).toBe(0)
  const races = await Promise.all([correct(), correct()])
  expect(races.map((x) => x.status).sort(), JSON.stringify(races.map((x) => x.body))).toEqual([200, 409])
  expect((await affected()).rows).toMatchObject([{ entity_id: day }])
  const patient = (await runtime.query('SELECT patient_id FROM visits WHERE id=$1', [visit])).rows[0].patient_id
  const success = races.find((r) => r.status === 200)!.body
  expect(success.value).not.toHaveProperty('periodCorrection')
  expect(await events()).toMatchObject([
    {
      event: {
        sessionId,
        visitId: visit,
        patientId: patient,
        courseId: expect.any(String),
        executionId: setup.procedure_execution_id,
        revision: success.revision,
        epoch: expect.any(String),
        version: version + 1,
        from: day,
        to: day
      }
    }
  ])
  const recent = (await auth(api.get('/api/v1/patients/' + patient + '/recent')).expect(200)).body.value
  expect(recent[0].methods[0]).toEqual(expect.any(String))
  expect(recent[0].staff).toContainEqual(expect.stringContaining(other.code))
  const original = (
    await runtime.query('SELECT effective_segments FROM treatment_session_steps WHERE id=$1', [setup.id])
  ).rows[0]
  expect((await completed()).rows).toContainEqual(
    expect.objectContaining({ segmentId: direct.id, employeeId: other.id })
  )
  expect(original.effective_segments[0]).toEqual(direct)
  const correctedFile = await daily(day, {}, desk)
  expect(correctedFile.rows).toHaveLength(1)
  expect(correctedFile.rows.find((x) => x.includes(other.code))).toContain('SETUP_DIRECT')
  expect(correctedFile.sheet).not.toContain('TEST-REF')
  const tx = new PgUnitOfWork(runtime)
  const conflicts = await tx.run((context) => new PgExecution(tx.resolve).history(context, id(), direct.start))
  expect(conflicts).toContainEqual(
    expect.objectContaining({
      kind: 'STAFF_DIRECT',
      id: other.id,
      stepId: setup.id,
      start: direct.start,
      end: direct.end
    })
  )
  expect((await progress()).completed_sessions).toBe(1)
  // Upgrade the isolated legacy dataset after the original EXE-11 assertions.
  // Migration 060 revokes sessions, so authenticate the test operator again.
  await db.tx.run(async (ctx) => {
    const client = db.tx.resolve(ctx)
    await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)", ['runtime_' + db.schema])
    for (const step of [
      '060_workstations',
      '061_web_configuration',
      '062_visit_assignments',
      '081_record_execution_reviews',
      '089_legacy_entry'
    ] as const)
      await client.query(await readMigration(step))
    await client.query(
      `UPDATE treatment_courses SET status='COMPLETED',completed_at=now(),completed_by_user_id=$2,
      closure_decision='Test decision',record_completed_at=now(),record_completed_by=$2
      WHERE id=(SELECT course_id FROM visits WHERE id=$1)`,
      [visit, operator]
    )
    await client.query(
      `INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by,status)
      VALUES(uuidv4(),$1,'RECORDS',$2,$2,'IN_PROGRESS')`,
      [visit, operator]
    )
  })
  const login = await post('/auth/login').send({ username: 'corrections', password }).expect(200)
  const grants = ['employee', 'time', 'method']
  const { legacy } = composeRecordReconciliation(
    tx,
    async () => ({ actorId: operator, position: 'RECORDS', readable: grants, confirmable: grants }),
    () => {}
  )
  const target = { patientId: patient, visitId: visit, courseId: (await events())[0]!.event.courseId, day }
  const list = () => legacy.list('test', target)
  const initial = await list()
  const commands = initial.items.map(({ sourceId, field, revision }) => ({
    ...target,
    sourceId,
    field,
    revision,
    compared: true,
    expectedConfigVersion: initial.configVersion,
    expectedRecoveryEpoch: initial.epoch,
    key: id()
  }))
  expect(commands).toHaveLength(3)
  for (const item of commands) await legacy.confirm('test', item)
  const confirmed = await list()
  expect(confirmed.items.every((item) => item.status === 'CONFIRMED')).toBe(true)
  const again = () =>
    command('corrections', version + 1, { ...fields, employeeId: employee, evidence: 'POS-05-S4' }, id(), (r) =>
      r.set('Cookie', login.get('Set-Cookie')![0]!.split(';')[0]!).set('X-CSRF-Token', login.body.csrfToken)
    )
  await db.pool.query(
    "ALTER TABLE audit_logs ADD CONSTRAINT test_rollback CHECK(action_code<>'EXECUTION_CORRECT') NOT VALID"
  )
  try {
    await again().expect(500)
  } finally {
    await db.pool.query('ALTER TABLE audit_logs DROP CONSTRAINT test_rollback')
  }
  expect((await runtime.query('SELECT FROM course_execution_reviews')).rowCount).toBe(0)
  expect(await list()).toEqual(confirmed)
  const accepted = await again()
  expect(accepted.status, JSON.stringify(accepted.body.error)).toBe(200)
  const changed = await list()
  expect(changed.items.filter((item) => item.status === 'RECHECK').map((item) => item.field)).toEqual(['employee'])
  expect(changed.items.filter((item) => item.field !== 'employee')).toEqual(
    confirmed.items.filter((item) => item.field !== 'employee')
  )
  const priorParts = confirmed.intervals?.[setup.procedure_execution_id]
  const correctedParts = changed.intervals?.[setup.procedure_execution_id]
  expect(priorParts?.[0]?.employee).toBe(other.code)
  expect(correctedParts?.[0]?.employee).toBe('TEST-1')
  expect(correctedParts?.map(({ start, end }) => [start, end])).toEqual(
    priorParts?.map(({ start, end }) => [start, end])
  )
  const old = commands.find((item) => item.field === 'employee')!
  await expect(legacy.confirm('test', old)).rejects.toThrow('STALE_REVISION')
  await legacy.confirm('test', {
    ...old,
    key: id(),
    revision: changed.items.find((item) => item.field === 'employee')!.revision
  })
  expect((await list()).items.every((item) => item.status === 'CONFIRMED')).toBe(true)
  expect((await runtime.query('SELECT FROM legacy_entry_receipts WHERE visit_id=$1', [visit])).rowCount).toBe(4)
  const reviews =
    await runtime.query(`SELECT r.previous_employee,r.corrected_employee,r.evidence,r.reviewed_at,a.version
    FROM course_execution_reviews r JOIN visit_work_assignments a ON a.visit_id=r.visit_id`)
  expect(reviews.rows).toEqual([
    { previous_employee: other.id, corrected_employee: employee, evidence: 'POS-05-S4', reviewed_at: null, version: 2 }
  ])
  expect((await affected()).rowCount).toBe(2)
  expect((await progress()).completed_sessions).toBe(1)
}, 30000)
