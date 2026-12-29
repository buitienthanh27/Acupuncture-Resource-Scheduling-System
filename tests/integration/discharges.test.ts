import type { Test } from 'supertest'
import { strFromU8, unzipSync } from 'fflate'
import { createHash } from 'node:crypto'
import { expect, it, vi } from 'vitest'
import { api, post, db, id, runtime, sessionFor } from './clinic-api.js'
import { readMigration } from '../migrations.js'
import { report } from './report-fixture.js'
import { DailyWorkbook } from '../../src/backend/infrastructure/excel/daily-workbook.js'

it('POS-32-S2/S3 uses the correct event for each course and rechecks access before download', async () => {
  const password = id()
  await sessionFor('dischargereader', 'TEAM_LEAD', password)
  await db.tx.run(async (tx) => {
    const client = db.tx.resolve(tx)
    await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)", ['runtime_' + db.schema])
    for (const name of ['060_workstations', '061_web_configuration', '062_visit_assignments'] as const)
      await client.query(await readMigration(name))
  })
  const login = await post('/auth/login').send({ username: 'dischargereader', password }).expect(200)
  const auth = (r: Test) =>
    r.set('Cookie', login.get('Set-Cookie')![0]!.split(';')[0]!).set('X-CSRF-Token', login.body.csrfToken)
  const patient = id(),
    waiting = id(),
    done = id(),
    url = report + 'discharges'
  await db.pool.query(
    "INSERT INTO patients(id,internal_code,display_name,birth_year) VALUES($1,'X-OUT','=Mẫu <A>',1978)",
    [patient]
  )
  for (const [i, course] of [waiting, done].entries()) {
    await db.pool.query(
      `INSERT INTO treatment_courses(id,patient_id,course_no,default_package_id,total_sessions,completed_sessions,
      status,started_at,completed_at,closure_decision,record_completed_at,record_completed_by,discharge_recorded_at,discharge_recorded_by)
      SELECT $1,$2,$3,g.id,10,8,'COMPLETED','2026-09-01','2026-09-18','Đã kết thúc','2026-09-18T17:02:00Z',u.id,
        CASE WHEN $4 THEN '2026-09-19T17:05:00Z'::timestamptz END,CASE WHEN $4 THEN w.id END
      FROM service_packages g CROSS JOIN users u CROSS JOIN users w
      WHERE u.username='dischargereader' AND w.id<>u.id ORDER BY w.id LIMIT 1`,
      [course, patient, i + 1, i === 1]
    )
  }
  const range = { from: '2026-09-19', to: '2026-09-19' }
  const list = async (q: object) => (await auth(api.get(url).query({ ...range, ...q })).expect(200)).body
  expect((await list({})).rows).toMatchObject([
    {
      courseId: waiting,
      discharged: null,
      checked: range.from,
      recordedBy: null,
      birthYear: 1978,
      checkedBy: 'Test',
      checkedTime: '00:02:00',
      dischargedTime: null
    }
  ])
  expect((await list({ status: 'DISCHARGED' })).rows).toHaveLength(0)
  const {
    rows: [recorder]
  } = await db.pool.query(
    `SELECT display_name FROM users WHERE id=(SELECT discharge_recorded_by
    FROM treatment_courses WHERE id=$1)`,
    [done]
  )
  const completed = { from: '2026-09-20', to: '2026-09-20' }
  const expected = {
    courseId: done,
    courseNo: 2,
    checked: '2026-09-19',
    checkedBy: 'Test',
    checkedTime: '00:02:00',
    discharged: '2026-09-20',
    dischargedTime: '00:05:00',
    recordedBy: recorder.display_name
  }
  expect((await list(completed)).rows).toMatchObject([expected])
  expect((await list({ ...completed, courseId: done })).course).toMatchObject(expected)
  expect((await list({ courseId: waiting })).executions).toEqual([])
  await auth(api.get(url).query({ ...range, courseId: done })).expect(409)
  await auth(api.get(url).query({ ...range, to: '2026-09-18' })).expect(422)
  await api.get(url).query(range).expect(401)
  const file = await auth(api.get(url + '.xlsx').query(range))
    .buffer(true)
    .parse((stream, finish) => {
      const data: Buffer[] = []
      stream.on('data', (chunk) => data.push(chunk))
      stream.on('end', () => finish(null, Buffer.concat(data)))
      stream.on('error', finish)
    })
    .expect(200)
  const sheet = strFromU8(unzipSync(file.body)['xl/worksheets/sheet1.xml']!)
  expect(sheet).toContain('Chờ ra viện')
  const workbook = strFromU8(unzipSync(file.body)['xl/workbook.xml']!)
  expect(workbook).toContain('Tổng hợp ra viện')
  expect(workbook).toContain('Chi tiết thủ thuật')
  expect(sheet).toContain(waiting)
  expect(sheet).not.toContain(done)
  expect(sheet).toContain('Ngày hoàn thiện')
  expect(sheet).toContain('=Mẫu &lt;A&gt;')
  expect(sheet).not.toMatch(/<f>|Đã ra viện|<hyperlink/)
  const desk = auth
  vi.spyOn(DailyWorkbook.prototype, 'discharges').mockImplementationOnce(async () => {
    await db.pool.query("UPDATE users SET is_active=false WHERE username='dischargereader'")
    return new Uint8Array([1])
  })
  await desk(api.get(url + '.xlsx').query(range)).expect(401)
  const issued = await runtime.query("SELECT after_state FROM audit_logs WHERE action_code='DISCHARGE_EXPORT_ISSUED'")
  expect(issued.rows).toHaveLength(1)
  expect(issued.rows[0].after_state).toMatchObject({
    rowCount: 1,
    executions: 0,
    sha256: createHash('sha256').update(file.body).digest('hex')
  })
}, 18000)
