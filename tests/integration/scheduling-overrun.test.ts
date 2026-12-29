import { expect, it } from 'vitest'
import { api, auto, auth, db, id, post, runtime } from './clinic-api.js'
import { prepare } from './scheduling-fixture.js'

it('DSP-07 refuses a cleaning ETA and invalidates only pending work on actual overrun, once even while paused', async () => {
  await prepare()
  const r = (await auth(post('/dispatch/evaluate')).send({}).expect(200)).body.value
  const bed = r.proposal.schedule[0].bed
  await db.pool.query("UPDATE beds SET operational_status='CLEANING' WHERE id=$1", [bed])
  const result = await auth(post('/dispatch/commit'))
    .set('Idempotency-Key', id())
    .send({
      expectedConfigVersion: r.configVersion,
      expectedRecoveryEpoch: db.epoch,
      reason: 'Test',
      data: { ...r.proposal, source: 'RECOMMENDED_APPROVED', signature: r.signature }
    })
    .expect(409)
  expect.soft(result.body.error.code).toBe('BED_AWAITING_CLEANUP')
  await db.pool.query("UPDATE beds SET operational_status='READY' WHERE id=$1", [bed])
  const run = () => auto.execute(new AbortController().signal)
  await db.pool.query("UPDATE clinic_operational_state SET dispatch_mode='AUTO_ASSIGN',intake_gate_status='PAUSED'")
  await run()
  // Simulate the execution writer sharing 040, without starting a real treatment.
  await db.pool.query(`
    UPDATE clinic_operational_state SET dispatch_mode='RECOMMEND_ONLY';
    UPDATE treatment_sessions SET status='IN_PROGRESS',actual_started_at=now();
    UPDATE beds SET operational_status='IN_TREATMENT' WHERE operational_status='RESERVED';
    UPDATE resource_reservations SET bed_contact_at=now() WHERE resource_kind='BED' AND reservation_phase='ACTUAL';
    UPDATE treatment_session_steps SET status='COMPLETED' WHERE step_kind='SETUP_DIRECT';
    UPDATE treatment_session_steps SET status='IN_PROGRESS',actual_started_at=now() WHERE step_kind='MACHINE_RUN';
    INSERT INTO resource_reservations(id,session_id,session_step_id,resource_kind,resource_id,reservation_phase,occupied_range)
      SELECT uuidv4(),session_id,id,'MACHINE',machine_id,'ACTUAL',tstzrange(now(),NULL,'[)') FROM treatment_session_steps
      WHERE step_kind='MACHINE_RUN'`)
  const actual = async () =>
    (await runtime.query("SELECT * FROM resource_reservations WHERE reservation_phase='ACTUAL' ORDER BY id")).rows
  const before = await actual()
  expect(before).toHaveLength(2)
  const wake = await run()
  const planned = (
    await runtime.query("SELECT id,upper(planned_range) AS due FROM treatment_session_steps WHERE status='IN_PROGRESS'")
  ).rows[0]
  expect.soft(wake).toContain(planned.due.getTime())
  await db.pool.query(`UPDATE treatment_session_steps SET actual_started_at=now()-interval '23 minutes',
    planned_range=tstzrange(now()-interval '23 minutes',now()-interval '3 minutes','[)') WHERE status='IN_PROGRESS'`)
  await run()
  await run()
  const closeout = (await runtime.query("SELECT id FROM treatment_session_steps WHERE status='PLANNED'")).rows[0]
  expect(
    (await runtime.query("SELECT dispatch_explanation->'pendingReview' AS review FROM treatment_sessions")).rows[0]
      .review
  ).toMatchObject({ reason: 'ACTUAL_OVERRUN', steps: [closeout.id] })
  const board = (await auth(api.get('/api/v1/dispatch/board')).expect(200)).body.value
  expect(board.active[0]).toMatchObject({ status: 'IN_PROGRESS', contact: true, review: true })
  expect(
    (await runtime.query("SELECT FROM audit_logs WHERE action_code='DISPATCH_REPLAN' AND actor_kind='SYSTEM'")).rowCount
  ).toBe(1)
  const staff = async () => (await auth(api.get('/api/v1/resources/staffing')).expect(200)).body.value
  const live = await staff()
  const monitor = live.employees.find((e: { id: string }) => e.id === board.active[0].primary)
  expect.soft(monitor).toMatchObject({ actual: 1, monitors: 1, planned: 1 })
  const stations = (await auth(api.get('/api/v1/resources/stations')).expect(200)).body.value
  expect.soft(stations.machines).toContainEqual(
    expect.objectContaining({
      id: before.find((h) => h.resource_kind === 'MACHINE').resource_id,
      occupied: true
    })
  )
  await auth(api.patch('/api/v1/resources/employees/' + monitor.id + '/duty'))
    .set('Idempotency-Key', id())
    .send({
      expectedRecoveryEpoch: db.epoch,
      expectedConfigVersion: live.configVersion,
      reason: 'Xin nghỉ khi đang giám sát',
      data: { targetStatus: 'OFF_DUTY', expectedVersion: monitor.version }
    })
    .expect(202)
  expect((await staff()).employees).toContainEqual(
    expect.objectContaining({ id: monitor.id, duty: 'ON_DUTY', pending: 'OFF_DUTY' })
  )
  expect(await actual()).toEqual(before)
  expect((await runtime.query("SELECT id FROM treatment_session_steps WHERE status='IN_PROGRESS'")).rows).toEqual([
    { id: planned.id }
  ])
}, 15000)
