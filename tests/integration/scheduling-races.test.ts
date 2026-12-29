import { expect, it } from 'vitest'
import type { PoolClient } from 'pg'
import { auth, api, post, db, runtime, id, operator, sessionFor } from './clinic-api.js'
import { prepare, employee } from './scheduling-fixture.js'

async function waitsFor(writer: PoolClient) {
  await expect
    .poll(
      async () =>
        (
          await writer.query(`SELECT EXISTS(SELECT FROM pg_locks
    WHERE pg_backend_pid()=ANY(pg_blocking_pids(pid))) AS waiting`)
        ).rows[0].waiting,
      { timeout: 3000 }
    )
    .toBe(true)
}
const proposal = async () => (await auth(post('/dispatch/evaluate')).send({}).expect(200)).body.value
async function commit(r: Awaited<ReturnType<typeof proposal>>) {
  return auth(post('/dispatch/commit'))
    .set('Idempotency-Key', id())
    .send({
      expectedConfigVersion: r.configVersion,
      expectedRecoveryEpoch: db.epoch,
      reason: 'Kiểm tra khóa',
      data: { ...r.proposal, source: 'RECOMMENDED_APPROVED', signature: r.signature }
    })
}

it('DSP-02/04 patient lock makes a concurrent historical execution count before allocation', async () => {
  const limit = (await runtime.query('SELECT max_procedure_uses AS cap FROM scheduling_policies WHERE is_active'))
    .rows[0].cap
  const visit = await prepare()
  const initial = await proposal()
  const oldVisit = id(),
    order = id(),
    session = id()
  const c = await runtime.connect()
  try {
    await c.query('BEGIN')
    const patient = (
      await c.query(
        `SELECT p.id FROM patients p JOIN visits v ON v.patient_id=p.id
      WHERE v.id=$1 FOR UPDATE OF p`,
        [visit]
      )
    ).rows[0].id
    const response = commit(initial)
    await waitsFor(c)
    await c.query(
      `INSERT INTO visits(id,patient_id,course_id,status,session_number_target,checked_in_by_user_id,
      is_retroactive_backfill,arrived_at) SELECT $1,patient_id,course_id,'COMPLETED',1,$2,true,now()-interval '1 day'
      FROM visits WHERE id=$3`,
      [oldVisit, operator, visit]
    )
    await c.query(
      `INSERT INTO treatment_orders(id,visit_id,confirmed_by_user_id,ordered_items)
      SELECT $1,$2,$3,ordered_items FROM treatment_orders WHERE visit_id=$4`,
      [order, oldVisit, operator, visit]
    )
    await c.query(
      `INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,status)
      VALUES($1,$2,$3,$4,'RETROACTIVE','COMPLETED')`,
      [session, oldVisit, order, employee]
    )
    const method = (
      await c.query(`SELECT id,procedure_id FROM procedure_versions WHERE required_device_type IS NOT NULL
      AND status='ACTIVE' LIMIT 1`)
    ).rows[0]
    await c.query(
      `INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,method_snapshot,
      procedure_execution_id,order_item_id,sequence_no,step_kind,historical_participants,actual_started_at,actual_ended_at,status)
      SELECT uuidv4(),$1,$2,$3,'{}',uuidv4(),uuidv4(),n,'HISTORICAL',$4,now()-make_interval(days=>n),
        now()-make_interval(days=>n)+interval '30 minutes','COMPLETED' FROM generate_series(1,$5::int) n`,
      [session, method.procedure_id, method.id, JSON.stringify([{ employeeId: employee }]), limit]
    )
    await c.query('COMMIT')
    expect((await response).status).toBe(409)
    const eligibility = await auth(api.get('/api/v1/patients/' + patient + '/method-eligibility'))
      .query({ procedureId: method.procedure_id })
      .expect(200)
    expect(eligibility.body.value[0]).toMatchObject({ allowed: false, methodCount: limit, limit })
    expect((await runtime.query('SELECT FROM treatment_sessions WHERE visit_id=$1', [visit])).rowCount).toBe(0)
    expect((await runtime.query('SELECT FROM resource_reservations')).rowCount).toBe(0)
  } finally {
    c.release(true)
  }
}, 18000)

it('DSP-06/07 late contact wins against release-unused waiting on the actual bed row', async () => {
  const leader = await sessionFor('release', 'TEAM_LEAD')
  const visit = await prepare()
  const r = await proposal()
  expect((await commit(r)).status).toBe(200)
  const data = (
    await runtime.query(
      `SELECT v.patient_id AS "patientId",v.course_id AS "courseId",v.version,c.version AS "courseVersion",
    s.id AS "sessionId",s.bed_id AS "bedId" FROM visits v JOIN treatment_courses c ON c.id=v.course_id
    JOIN treatment_sessions s ON s.visit_id=v.id WHERE v.id=$1`,
      [visit]
    )
  ).rows[0]
  const c = await runtime.connect()
  try {
    await c.query('BEGIN')
    const hold = await c.query(
      `UPDATE resource_reservations SET bed_contact_at=clock_timestamp()
      WHERE session_id=$1 AND resource_kind='BED' AND reservation_phase='ACTUAL' RETURNING id`,
      [data.sessionId]
    )
    expect(hold.rowCount).toBe(1)
    const response = leader(post('/visits/' + visit + '/release-unused'))
      .set('Idempotency-Key', id())
      .send({
        expectedConfigVersion: r.configVersion,
        expectedRecoveryEpoch: db.epoch,
        reason: 'Kiểm tra tại quầy',
        data: { ...data, unused: true, action: 'CANCEL' }
      })
      .then((x) => ({ status: x.status, code: x.body.error?.code }))
    await Promise.race([
      waitsFor(c),
      response.then((x) => {
        throw new Error('No lock: ' + JSON.stringify(x))
      })
    ])
    await c.query('COMMIT')
    expect((await response).status).toBe(409)
    const status = await runtime.query(
      `SELECT r.status,b.operational_status,s.status AS session,r.bed_contact_at IS NOT NULL AS contact
      FROM resource_reservations r JOIN beds b ON b.id=r.resource_id JOIN treatment_sessions s ON s.id=r.session_id
      WHERE r.id=$1`,
      [hold.rows[0].id]
    )
    expect(status.rows[0]).toEqual({
      status: 'ACTIVE',
      operational_status: 'RESERVED',
      session: 'RESERVED',
      contact: true
    })
  } finally {
    c.release(true)
  }
}, 18000)
