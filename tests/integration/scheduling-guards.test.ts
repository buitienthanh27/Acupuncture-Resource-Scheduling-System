import { expect, it } from 'vitest'
import { auth, db, id, post, runtime } from './clinic-api.js'
import { medic, packageId, prepare, windowKey } from './scheduling-fixture.js'

it('invalidates a proposal when shift, course progress or the reviewed history changes before a write', async () => {
  const visit = await prepare()
  const read = async () => (await auth(post('/dispatch/evaluate')).send({}).expect(200)).body.value
  const forecast = () =>
    auth(post('/dispatch/shift-capacity/evaluate')).send({
      profile: { mix: [{ packageId, weight: 1 }], initialExamRatio: 0 }
    })
  const submit = (r: Awaited<ReturnType<typeof read>>) =>
    auth(post('/dispatch/commit'))
      .set('Idempotency-Key', id())
      .send({
        expectedRecoveryEpoch: r.epoch,
        expectedConfigVersion: r.configVersion,
        reason: 'Thử điều kiện',
        data: { ...r.proposal, source: 'RECOMMENDED_APPROVED', signature: r.signature }
      })
  const before = await read()
  expect(before.proposal.schedule[0].visit).toBe(visit)
  const changeShift = (key: string) =>
    db.pool.query(
      `UPDATE clinic_operational_state SET active_window_key=$1::text,
    active_window_snapshot=jsonb_set(active_window_snapshot,'{key}',to_jsonb($1::text))`,
      [key]
    )
  await changeShift('2026-12-18/OTHER')
  await submit(before).expect(409)
  await changeShift(windowKey)
  const v = (await runtime.query('SELECT patient_id,course_id,version FROM visits WHERE id=$1', [visit])).rows[0]
  const course = (
    await runtime.query(
      `UPDATE treatment_courses SET completed_sessions=10,total_sessions=10
    WHERE id=$1 RETURNING version`,
      [v.course_id]
    )
  ).rows[0]
  await submit(before).expect(409)
  expect((await read()).skipped).toContainEqual({ visit, reason: 'OVER_LIMIT' })
  await medic(post('/dispatch/shift-capacity/evaluate')).send({}).expect(200)
  expect((await forecast().expect(200)).body.value).toMatchObject({
    waiting: 1,
    unknown: 1,
    feasible: 0,
    conditional: true
  })
  await auth(post('/visits/' + visit + '/ack-course-overrun'))
    .set('Idempotency-Key', id())
    .send({
      expectedRecoveryEpoch: db.epoch,
      expectedConfigVersion: before.configVersion,
      reason: 'Đã xác nhận',
      data: {
        patientId: v.patient_id,
        version: v.version,
        courseVersion: course.version,
        courseId: v.course_id,
        completed: 10,
        total: 10
      }
    })
    .expect(200)
  const approved = await read()
  expect(approved.proposal.schedule[0].visit).toBe(visit)
  await runtime.query('UPDATE treatment_courses SET completed_sessions=11 WHERE id=$1', [v.course_id])
  await submit(approved).expect(409)
  expect((await read()).skipped).toContainEqual({ visit, reason: 'OVER_LIMIT' })
  await runtime.query('UPDATE treatment_courses SET completed_sessions=10 WHERE id=$1', [v.course_id])
  await runtime.query(
    `UPDATE treatment_orders SET clinical_review=clinical_review || '{"historyChanged":true}'::jsonb
    WHERE visit_id=$1`,
    [visit]
  )
  await submit(approved).expect(409)
  expect((await read()).skipped).toContainEqual({ visit, reason: 'CLINICAL_HOLD' })
  expect((await runtime.query('SELECT FROM resource_reservations')).rowCount).toBe(0)
  expect((await runtime.query('SELECT FROM treatment_sessions')).rowCount).toBe(0)
}, 20000)
