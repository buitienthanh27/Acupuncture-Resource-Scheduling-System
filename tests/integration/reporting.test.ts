import { createHash } from 'node:crypto'
import { expect, it, vi } from 'vitest'
import { api, auth, db, id, runtime, sessionFor } from './clinic-api.js'
import { advance, reserve, simulateTime } from './execution-fixture.js'
import { employee, medic } from './scheduling-fixture.js'
import { daily, report, url } from './report-fixture.js'
import { DailyWorkbook } from '../../src/backend/infrastructure/excel/daily-workbook.js'

it('RPT-02 actual work only, one row for setup/monitor/closeout, safe text, exact revision, filters and audit', async () => {
  const { steps, command, sessionId } = await reserve()
  simulateTime()
  await db.pool.query("UPDATE patients SET display_name='=Mẫu <A> & B',birth_year=1978")
  const current = await command(steps[0] + 'start', 1, { employeeId: employee }).expect(200)
  const date = new Date(current.body.value.at + 7 * 3600000).toISOString().slice(0, 10)
  const preview = async () => (await auth(api.get(report + 'daily-executions').query({ date })).expect(200)).body
  expect(await preview()).toMatchObject({ rows: [], ongoing: 1 })
  const empty = await daily(date)
  expect(empty.rows).toHaveLength(0)
  expect(empty.meta).toMatch(/rowCount.*?<v>0<\/v>/)
  advance(3)
  await command(steps[0] + 'complete', 2, { employeeId: employee }).expect(200)
  expect((await daily(date)).rows).toHaveLength(0)
  let v = 3
  for (const step of steps.slice(1)) {
    await command(step + 'start', v++, { employeeId: employee }).expect(200)
    advance(3)
    await command(step + 'complete', v++, { employeeId: employee }).expect(200)
  }
  await command('finish-treatment', v).expect(200)
  await db.pool.query('UPDATE clinic_operational_state SET board_revision=9007199254740995')
  const method = (
    await runtime.query('SELECT procedure_id,procedure_execution_id FROM treatment_session_steps LIMIT 1')
  ).rows[0]
  const result = await daily(date, { employeeId: employee, procedureId: method.procedure_id }, medic)
  expect(result.rows).toHaveLength(1)
  const currentPreview = await preview()
  expect(currentPreview).toMatchObject({
    ongoing: 0,
    patients: 1,
    rowCount: 1,
    distinctExecutions: 1,
    revision: '9007199254740995'
  })
  expect(Object.keys(currentPreview.rows[0])).toHaveLength(20)
  expect(currentPreview.rows[0].staff[0].periods).toHaveLength(3)
  expect(JSON.stringify(currentPreview)).not.toMatch(/sessionDigest|phone|birthYear|actorId|csrfToken|sha256|password/)
  expect(result.rows[0]).toContain('=Mẫu &lt;A&gt; &amp; B')
  expect(result.rows[0]).toContain('SETUP_DIRECT, MONITOR, CLOSEOUT')
  expect(result.rows[0]).toContain(sessionId)
  expect(result.rows[0]).toContain(method.procedure_execution_id)
  expect(result.rows[0]).toContain('D-DEMO')
  expect(result.sheet).not.toMatch(/<f>|<hyperlink|birth_year|EXT-TEST|1978<|phone|password/)
  expect(result.sheet).toContain('state="frozen"')
  expect(result.sheet).toContain('autoFilter ref="A1:T2"')
  expect(result.meta).toContain('9007199254740995')
  expect(result.meta).toContain('Asia/Ho_Chi_Minh')
  expect(result.meta).toContain(employee)
  const minutes = Number(result.rows[0]!.match(/r="M2"[^>]*><v>([\d.]+)/)![1])
  expect(minutes).toBeGreaterThanOrEqual(6)
  expect(minutes).toBeLessThan(6.5)
  const log = (
    await runtime.query(
      "SELECT after_state FROM audit_logs WHERE action_code='DAILY_EXPORT_ISSUED' AND after_state->>'exportId'=$1",
      [result.exportId]
    )
  ).rows[0].after_state
  expect(log).toMatchObject({
    rowCount: 1,
    revision: '9007199254740995',
    sha256: createHash('sha256').update(result.bytes).digest('hex')
  })
  expect(JSON.stringify(log)).not.toContain('Mẫu')
  expect((await daily(date, { employeeId: id() })).rows).toHaveLength(0)
  expect((await daily(date, { procedureId: id() })).rows).toHaveLength(0)
}, 20000)

it('SEC-04/RPT-04 rechecks access and corrections after generating the bytes, before issuing any report', async () => {
  const desk = await sessionFor('checkexport', 'TEAM_LEAD')
  const date = '2025-05-01'
  await api.get(url).query({ date }).expect(401)
  for (const query of [{ date: '2026-02-29' }, { date, phone: 'x' }, { date, employeeId: 'abc' }])
    await auth(api.get(url).query(query)).expect(422)
  const issued = async () =>
    Number(
      (
        await runtime.query(
          "SELECT count(*) FROM audit_logs WHERE action_code='DAILY_EXPORT_ISSUED' AND entity_id=$1",
          [date]
        )
      ).rows[0].count
    )
  const writer = vi.spyOn(DailyWorkbook.prototype, 'write')
  writer.mockImplementationOnce(async () => {
    await db.pool.query("UPDATE users SET is_active=false WHERE username='checkexport'")
    return new Uint8Array([1])
  })
  await desk(api.get(url).query({ date })).expect(401)
  await desk(api.get(report + 'course-overruns')).expect(401)
  writer.mockImplementationOnce(async () => {
    await db.pool.query(
      `INSERT INTO audit_logs(id,actor_user_id,action_code,entity_type,entity_id,after_state)
      VALUES(uuidv4(),(SELECT id FROM users LIMIT 1),'EXECUTION_CORRECT','session','test',$1)`,
      [{ dates: [date], revision: '9007199254740996' }]
    )
    return new Uint8Array([2])
  })
  await auth(api.get(url).query({ date })).expect(409)
  expect(await issued()).toBe(0)
  await daily(date)
  expect(await issued()).toBe(1)
}, 15000)

it('RPT-03 lists only real excess by course, with a stable cursor and independent status and patient filters', async () => {
  const patient = id()
  await db.pool.query("INSERT INTO patients(id,internal_code,display_name) VALUES($1,'X-OVER','Test')", [patient])
  const ids = [id(), id(), id()].sort()
  for (const [i, completed] of [12, 10, 11].entries())
    await db.pool.query(
      `INSERT INTO treatment_courses(id,patient_id,course_no,default_package_id,total_sessions,completed_sessions,status)
      SELECT $1,$2,$3,id,10,$4,$5 FROM service_packages LIMIT 1`,
      [ids[i], patient, i + 1, completed, i === 2 ? 'ACTIVE' : 'COMPLETED']
    )
  const list = async (query: object) =>
    (await auth(api.get(report + 'course-overruns').query({ patientId: patient, ...query })).expect(200)).body
  const page = await list({ limit: 1 })
  expect(page).toMatchObject({ items: [{ courseId: ids[0], completedSessions: 12, excess: 2 }], next: ids[0] })
  expect(await list({ after: page.next, limit: 1 })).toMatchObject({
    items: [{ courseId: ids[2], excess: 1 }],
    next: null
  })
  expect((await list({ status: 'COMPLETED' })).items).toHaveLength(1)
  expect((await list({ courseId: ids[1] })).items).toHaveLength(0)
  expect((await list({ patientId: id() })).items).toHaveLength(0)
  await auth(api.get(report + 'course-overruns').query({ limit: 101 })).expect(422)
})
