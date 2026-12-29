import { expect, it } from 'vitest'
import { api, auth, db, id, post, runtime } from './clinic-api.js'
import { employee, prepare, medic, windowKey } from './scheduling-fixture.js'

it('DSP-04/05 validates qualifications even for manual orders and reserves the portable move pair on the same clock', async () => {
  const visit = await prepare()
  await db.pool.query("UPDATE machines SET admin_status='MAINTENANCE' WHERE mobility_mode='FIXED_TO_STATION'")
  const r = (await auth(post('/dispatch/evaluate')).send({}).expect(200)).body.value
  const order = (await runtime.query('SELECT id FROM treatment_orders WHERE visit_id=$1', [visit])).rows[0].id
  for (const key of ['procedures/ELECTRO_ACUPUNCTURE', 'packages/PKG_E', 'diagnosis-codes/D-DEMO']) {
    const impact = await auth(api.get('/api/v1/catalog/' + key + '/impact')).expect(200)
    expect(impact.body.value).toEqual([order])
  }
  const plan = r.proposal.schedule[0]
  const move = plan.parts[0]
  expect(move.kind).toBe('MOVE')
  const unqualified = (await runtime.query('SELECT id FROM employees WHERE id<>$1 LIMIT 1', [employee])).rows[0].id
  const forced = structuredClone(r.proposal)
  for (const p of forced.schedule[0].parts)
    if (p.kind === 'SETUP_DIRECT' || p.kind === 'CLOSEOUT') p.employee = unqualified
  const commit = (data: object) =>
    auth(post('/dispatch/commit')).set('Idempotency-Key', id()).send({
      expectedConfigVersion: r.configVersion,
      expectedRecoveryEpoch: db.epoch,
      reason: 'Kiểm tra di chuyển',
      data
    })
  const denied = await commit({ ...forced, source: 'MANUAL_OVERRIDE' }).expect(409)
  expect(denied.body.error.code).toBe('EMPLOYEE_UNAVAILABLE')
  expect((await runtime.query('SELECT FROM resource_reservations')).rowCount).toBe(0)
  await commit({ ...r.proposal, source: 'RECOMMENDED_APPROVED', signature: r.signature }).expect(200)
  const holds = (
    await runtime.query(
      `SELECT r.portable_move_id AS move,r.resource_kind AS kind,r.resource_id AS resource,
    lower(r.occupied_range) AS start,upper(r.occupied_range) AS finish FROM resource_reservations r
    JOIN treatment_sessions s ON s.id=r.session_id WHERE s.visit_id=$1 AND r.portable_move_id IS NOT NULL
    ORDER BY r.resource_kind`,
      [visit]
    )
  ).rows
  expect(holds).toMatchObject([
    { kind: 'MACHINE', resource: move.equipment },
    { kind: 'STAFF_DIRECT', resource: move.employee }
  ])
  expect(holds[0].move).toBe(holds[1].move)
  expect(holds[0].start).toEqual(holds[1].start)
  expect(holds[0].finish).toEqual(holds[1].finish)
  expect(holds[0].finish - holds[0].start).toBe(move.end - move.start)
  const patientId = id()
  await runtime.query("INSERT INTO patients(id,internal_code,display_name) VALUES($1,'DEMO-EXAM','Test')", [patientId])
  const envelope = {
    expectedRecoveryEpoch: db.epoch,
    expectedConfigVersion: r.configVersion,
    reason: 'Kiểm tra lịch khám'
  }
  const checkIn = await auth(post('/intake/check-in'))
    .set('Idempotency-Key', id())
    .send({
      ...envelope,
      data: {
        patientId,
        patientVersion: 1,
        present: true,
        windowKey,
        courseId: null,
        courseVersion: null,
        external: false
      }
    })
    .expect(200)
  const { courseId, visitId } = checkIn.body.value
  const desk = (await medic(api.get('/api/v1/intake')).expect(200)).body.value
  const exam = desk.queue.find((v: { id: string }) => v.id === visitId)
  await medic(post('/initial-exams/' + exam.examId + '/start'))
    .set('Idempotency-Key', id())
    .send({
      ...envelope,
      data: {
        patientId,
        courseId,
        visitId,
        version: exam.version,
        courseVersion: exam.courseVersion,
        examinerId: employee,
        examDeskId: desk.desks[0].id
      }
    })
    .expect(409)
  expect(
    (await runtime.query('SELECT FROM resource_reservations WHERE initial_exam_id=$1', [exam.examId])).rowCount
  ).toBe(0)
}, 15000)
