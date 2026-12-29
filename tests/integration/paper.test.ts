import { it, expect } from 'vitest'
import { api, auth, id, db, post, sessionFor } from './clinic-api.js'
import { medic, prepare } from './scheduling-fixture.js'
import { historyLine, workbook } from '../history-fixture.js'
import { daily } from './report-fixture.js'

const path = '/ops/retroactive-sessions'
const status = async () =>
  (
    await db.pool.query(`SELECT
  (SELECT count(*) FROM resource_reservations) AS holds,
  (SELECT jsonb_agg(duty_status ORDER BY id) FROM employees) AS duties,
  (SELECT jsonb_agg(operational_status ORDER BY id) FROM beds) AS beds`)
  ).rows[0]

it('OPS-01/SEC-03 blank A4 requires authentication and has no patient identifiers', async () => {
  await api.get('/api/v1/ops/print-sheet').expect(401)
  const sheet = await medic(api.get('/api/v1/ops/print-sheet'))
    .expect('Cache-Control', /no-store/)
    .expect(200)
  expect(sheet.body).toEqual({ format: 'A4', template: 'CLINICFLOW-PAPER-1', lines: 6 })
  await auth(api.get('/api/v1/ops/print-sheet?patient=bad')).expect(422)
})
it('OPS-01 paper uses the selected course, rechecks proof and records participants once without changing resources', async () => {
  const current = await prepare()
  const desk = await sessionFor('paperlead', 'TEAM_LEAD')
  const { patient_id: patientId, course_id: courseId } = (
    await db.pool.query('SELECT * FROM visits WHERE id=$1', [current])
  ).rows[0]
  await db.pool.query("UPDATE patients SET internal_code='BN-PAPER' WHERE id=$1", [patientId])
  const opts = (await desk(api.get('/api/v1' + path + '/options').query({ patientId })).expect(200)).body
  expect(opts.courses[0].id).toBe(courseId)
  const before = await status()
  await api
    .post('/api/v1' + path)
    .send({})
    .expect(403) // no desktop origin
  await post(path).send({}).expect(403) // valid origin without a session/CSRF pair
  await api
    .get('/api/v1' + path + '/options')
    .query({ patientId })
    .expect(401)
  const date = '2025-12-01'
  await db.pool.query("UPDATE diagnosis_codes SET status='RETIRED',ended_at=now() WHERE code='D-DEMO'")
  await daily(date)
  const people = opts.employees.slice(0, 2).map((p: { code: string }) => ({ code: p.code, role: 'Trực tiếp' }))
  const visit = {
    patientId,
    courseId,
    reference: 'P-19',
    originalConfirmer: 'Xác nhận thử',
    sourceRef: 'Chứng từ thử',
    diagnosis: 'D-DEMO',
    outcome: 'Hoàn tất',
    items: [{ method: 'MASSAGE', start: date + 'T08:00', end: date + 'T08:30', outcome: 'Hoàn tất', people }]
  }
  const send = (body: object, key = id()) => desk(post(path)).set('Idempotency-Key', key).send(body)
  const preview = async (input = visit) => {
    const response = await send({ op: 'preview', visit: input })
    expect(response.status, JSON.stringify(response.body.error)).toBe(200)
    return response.body
  }
  const first = await preview(),
    group = first.groups[0]
  expect(group.problems).toEqual([])
  expect(group.visits[0]).toMatchObject({ retired: true, code: 'D-DEMO' })
  expect(group.courses[0].linked).toBe(courseId)
  expect(group.visits[0].people).toHaveLength(2)
  const envelope = {
    visit,
    reason: 'Đối chiếu giấy',
    expectedConfigVersion: first.configVersion,
    expectedRecoveryEpoch: first.epoch
  }
  const choice = { token: group.token, group: group.group, acknowledgeOverrun: false }
  const mapping = {
    employeeId: first.reviewers[0].id,
    steps: [] as { row: number; employeeId: string }[],
    data: [{ row: 0, id: group.courses[0].packageId, status: 'ACTIVE', courseId }]
  }
  const confirm = { ...envelope, op: 'confirm', decisions: [choice] }
  const verify = { ...envelope, op: 'verify', decisions: [{ ...choice, mapping }] }
  const result = async (data: object, key = id()) => (await send(data, key).expect(200)).body.results[0].status
  await send({ ...confirm, reason: '  ' }).expect(422)
  expect(await result(confirm)).toBe('VERIFICATION_REQUIRED')
  expect(await result(verify)).toBe('PRIMARY_REQUIRED')
  mapping.steps.push({ row: 0, employeeId: group.visits[0].people[1].id })
  expect(await result(verify)).toBe('VERIFIED')
  expect(await result(confirm)).toBe('STALE_PREVIEW')
  const checked = await preview()
  choice.token = checked.groups[0].token
  expect(await result({ ...confirm, visit: { ...visit, originalConfirmer: 'Đổi nguồn' } })).toBe('STALE_PREVIEW')
  const key = id()
  expect(await result(confirm, key)).toBe('IMPORTED')
  expect(await result(confirm, key)).toBe('IMPORTED')
  expect((await preview()).groups[0].pending).toBe(0)
  expect((await preview({ ...visit, reference: 'P-20' })).groups[0].problems).toContainEqual(
    expect.objectContaining({ code: 'DUPLICATE_INTERVAL' })
  )
  const evidence = (
    await db.pool.query("SELECT dispatch_explanation AS e FROM treatment_sessions WHERE dispatch_source='RETROACTIVE'")
  ).rows
  expect(evidence).toHaveLength(1)
  expect(evidence[0].e).toMatchObject({
    originalConfirmer: visit.originalConfirmer,
    primaryId: mapping.steps[0]!.employeeId,
    paper: true
  })
  expect(
    (await db.pool.query('SELECT completed_sessions FROM treatment_courses WHERE id=$1', [courseId])).rows[0]
      .completed_sessions
  ).toBe(1)
  expect(await status()).toEqual(before)
  expect((await db.pool.query("SELECT status FROM diagnosis_codes WHERE code='D-DEMO'")).rows[0].status).toBe('RETIRED')
  const procedure = (await db.pool.query("SELECT id FROM procedures WHERE code='MASSAGE'")).rows[0].id
  const usage = await desk(
    api.get('/api/v1/patients/' + patientId + '/method-eligibility').query({ procedureId: procedure })
  ).expect(200)
  expect(usage.body.value[0].methodCount).toBe(1)
  const exportRows = (await daily(date)).rows
  expect(exportRows).toHaveLength(1)
  for (const person of people.slice(0, 2)) expect(exportRows[0]).toContain(person.code)
  const line = historyLine(opts.code, 'COPY-EXCEL', people[0].code)
  line[2] = opts.name
  line[14] = visit.diagnosis
  const file = workbook([line]).toString('base64')
  const duplicate = await desk(post('/intake/history/preview')).send({ file }).expect(200)
  expect(duplicate.body.groups[0].problems).toContainEqual(expect.objectContaining({ code: 'DUPLICATE_INTERVAL' }))
  const pending = await desk(api.get('/api/v1/reports/daily-executions/pending')).expect(200)
  expect(pending.body.items[0].date).toBe(date)
}, 20000)
