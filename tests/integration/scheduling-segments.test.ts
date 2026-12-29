import { expect, it } from 'vitest'
import { auth, db, id, post, runtime, operator } from './clinic-api.js'
import { prepare } from './scheduling-fixture.js'

async function reserve() {
  const visit = await prepare()
  const proposal = (await auth(post('/dispatch/evaluate')).send({}).expect(200)).body.value
  await auth(post('/dispatch/commit'))
    .set('Idempotency-Key', id())
    .send({
      expectedConfigVersion: proposal.configVersion,
      expectedRecoveryEpoch: db.epoch,
      reason: 'Kiểm tra',
      data: { ...proposal.proposal, source: 'RECOMMENDED_APPROVED', signature: proposal.signature }
    })
    .expect(200)
  return (
    await runtime.query(
      `SELECT s.id,s.primary_employee_id AS employee,r.id AS hold,st.id AS step,st.machine_id AS machine,
      s.dispatch_explanation AS proof,lower(r.occupied_range) AS start
    FROM treatment_sessions s JOIN resource_reservations r ON s.id=r.session_id
      JOIN treatment_session_steps st ON st.session_id=s.id
    WHERE s.visit_id=$1 AND r.reservation_phase='ACTUAL' AND st.step_kind='MACHINE_RUN'`,
      [visit]
    )
  ).rows[0]
}
it('DSP-07 a recorded bed contact cannot be erased to return the segment as unused', async () => {
  const s = await reserve()
  await runtime.query('UPDATE resource_reservations SET bed_contact_at=clock_timestamp() WHERE id=$1', [s.hold])
  await expect(
    runtime.query(
      `UPDATE resource_reservations SET bed_contact_at=NULL,unused_verified_at=clock_timestamp(),
    unused_verified_by=$2,status='RELEASED' WHERE id=$1`,
      [s.hold, operator]
    )
  ).rejects.toMatchObject({ code: '23514' })
  expect((await runtime.query('SELECT status FROM resource_reservations WHERE id=$1', [s.hold])).rows[0].status).toBe(
    'ACTIVE'
  )
}, 12000)

it('DSP-04 rejects an incomplete portable move even across individual writes', async () => {
  const session = (await runtime.query('SELECT id FROM treatment_sessions LIMIT 1')).rows[0]?.id ?? (await reserve()).id
  await expect(
    runtime.query(
      `INSERT INTO resource_reservations(id,session_id,resource_kind,resource_id,
    reservation_phase,occupied_range,portable_move_id) VALUES(uuidv4(),$1,'MACHINE',uuidv4(),'PLANNED',
    tstzrange(now(),now()+interval '1 minute','[)'),uuidv4())`,
      [session]
    )
  ).rejects.toMatchObject({ code: '23514' })
})
it('DSP-07/18 rejects duplicate effective segments and anchors the reviewed versions', async () => {
  const s =
    (
      await runtime.query(`SELECT st.id AS step,s.dispatch_explanation AS proof,st.monitor_employee_id AS employee,
    st.machine_id AS machine FROM treatment_sessions s JOIN treatment_session_steps st ON st.session_id=s.id
    WHERE st.step_kind='MACHINE_RUN' LIMIT 1`)
    ).rows[0] ?? (await reserve())
  const a = {
    id: id(),
    kind: 'MONITOR',
    employeeId: s.employee,
    actorId: operator,
    machineId: s.machine,
    start: Date.now() - 4000,
    end: Date.now() - 3000,
    source: 'DESK'
  }
  const append = (items: unknown[]) =>
    runtime.query('UPDATE treatment_session_steps SET effective_segments=$2 WHERE id=$1', [
      s.step,
      JSON.stringify(items)
    ])
  await expect(append([a])).rejects.toMatchObject({ code: '23514' })
  await runtime.query("UPDATE treatment_session_steps SET status='IN_PROGRESS',actual_started_at=$2 WHERE id=$1", [
    s.step,
    new Date(a.start)
  ])
  await expect(append([{ ...a, kind: 'DIRECT' }])).rejects.toMatchObject({ code: '23514' })
  await expect(append([{ ...a, start: a.start - 1 }])).rejects.toMatchObject({ code: '23514' })
  await expect(append([a, a])).rejects.toMatchObject({ code: '23514' })
  await expect(append([{ ...a, end: a.start - 1 }])).rejects.toMatchObject({ code: '23514' })
  await expect(
    append([
      { ...a, end: null },
      { ...a, id: id(), end: null }
    ])
  ).rejects.toMatchObject({ code: '23514' })
  const pause = { ...a, id: id(), kind: 'PAUSE', start: a.end, end: a.end + 1000 }
  const next = {
    ...a,
    id: id(),
    employeeId: (await runtime.query('SELECT id FROM employees WHERE id<>$1 LIMIT 1', [s.employee])).rows[0].id,
    start: pause.end,
    end: null
  }
  await append([a, pause, next])
  await expect(append([a, next])).rejects.toMatchObject({ code: '23514' })
  expect(
    (await runtime.query('SELECT effective_segments FROM treatment_session_steps WHERE id=$1', [s.step])).rows[0]
      .effective_segments
  ).toEqual([a, pause, next])
  expect(s.proof.reviewed).toMatchObject({
    configVersion: expect.any(Number),
    courseVersion: expect.any(Number),
    diagnosisVersion: expect.any(Number),
    revision: expect.any(String),
    orderVersion: expect.any(Number)
  })
})

it('DSP-04 pairs the same interval atomically and refuses an independent release of the mover', async () => {
  const s =
    (
      await runtime.query(`SELECT session_id AS id,machine_id AS machine,monitor_employee_id AS employee
    FROM treatment_session_steps WHERE step_kind='MACHINE_RUN' LIMIT 1`)
    ).rows[0] ?? (await reserve())
  const move = id()
  const pair = (different: boolean) =>
    runtime.query(
      `INSERT INTO resource_reservations(id,session_id,resource_kind,resource_id,
    reservation_phase,occupied_range,portable_move_id) VALUES
    (uuidv4(),$1,'MACHINE',$2,'PLANNED',tstzrange(now()-interval '61 minutes',now()-interval '60 minutes','[)'),$4),
    (uuidv4(),$1,'STAFF_DIRECT',$3,'PLANNED',tstzrange(now()-interval '61 minutes',
      CASE WHEN $5 THEN now()-interval '60 minutes 1 second' ELSE now()-interval '60 minutes' END,'[)'),$4)`,
      [s.id, s.machine, s.employee, move, different]
    )
  await expect(pair(true)).rejects.toMatchObject({ code: '23514' })
  expect((await runtime.query('SELECT FROM resource_reservations WHERE portable_move_id=$1', [move])).rowCount).toBe(0)
  await pair(false)
  await expect(
    runtime.query(
      "UPDATE resource_reservations SET status='RELEASED' WHERE portable_move_id=$1 AND resource_kind='STAFF_DIRECT'",
      [move]
    )
  ).rejects.toMatchObject({ code: '23514' })
  expect(
    (
      await runtime.query(
        "UPDATE resource_reservations SET status='RELEASED' WHERE portable_move_id=$1 AND status='ACTIVE'",
        [move]
      )
    ).rowCount
  ).toBe(2)
})

it('DSP-07/18 counts active cleaning only and protects the old bed across pause and handoff', async () => {
  const s =
    (await runtime.query('SELECT id,primary_employee_id AS employee FROM treatment_sessions LIMIT 1')).rows[0] ??
    (await reserve())
  const hold = id()
  await runtime.query(
    `INSERT INTO resource_reservations(id,session_id,resource_kind,resource_id,reservation_phase,
    occupied_range,bed_contact_at,bed_vacated_at,cleanup_started_at,cleanup_min_minutes,cleanup_employee_id,cleanup_pauses)
    VALUES($1,$2,'BED',uuidv4(),'ACTUAL',tstzrange(now()-interval '8 min',NULL,'[)'),now()-interval '7 min',
    now()-interval '6 min',now()-interval '5 min',2,$3,tstzmultirange(tstzrange(now()-interval '4 min',NULL,'[)')))`,
    [hold, s.id, s.employee]
  )
  const confirm = (seconds: number) =>
    runtime.query(
      `UPDATE resource_reservations SET status='RELEASED',
    cleanup_confirmed_by=$2,cleanup_confirmed_at=cleanup_started_at+make_interval(secs=>$3) WHERE id=$1`,
      [hold, operator, seconds]
    )
  await expect(confirm(300)).rejects.toMatchObject({ code: '23514' })
  await expect(
    runtime.query("UPDATE resource_reservations SET cleanup_pauses='{}' WHERE id=$1", [hold])
  ).rejects.toMatchObject({ code: '23514' })
  await runtime.query(
    `UPDATE resource_reservations SET cleanup_pauses=tstzmultirange(tstzrange(
    lower(cleanup_pauses),cleanup_started_at+interval '4 min','[)')) WHERE id=$1`,
    [hold]
  )
  await expect(confirm(299)).rejects.toMatchObject({ code: '23514' })
  expect((await runtime.query('SELECT status FROM resource_reservations WHERE id=$1', [hold])).rows[0].status).toBe(
    'ACTIVE'
  )
  await confirm(300)
  await expect(confirm(301)).rejects.toMatchObject({ code: '23514' })
})
