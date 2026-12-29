import { expect, it } from 'vitest'
import { auth, api, db, id, operator, runtime } from './clinic-api.js'
import { employee } from './scheduling-fixture.js'
import { board, reserve } from './execution-fixture.js'

it('EXE-02/04 after allocation rechecks retirement and a concurrent cap, then requires a completed alternative and the configured interval', async () => {
  const { steps, command, visit, sessionId } = await reserve()
  const { cap: limit, days } = (
    await runtime.query(
      'SELECT max_procedure_uses AS cap,procedure_return_days AS days FROM scheduling_policies WHERE is_active'
    )
  ).rows[0]
  const start = () => command(steps[0] + 'start', 1, { employeeId: employee })
  await db.pool.query("UPDATE procedures SET status='RETIRED'")
  await start().expect(409)
  await db.pool.query("UPDATE procedures SET status='ACTIVE'")
  const oldVisit = id(),
    order = id(),
    session = id()
  const c = await runtime.connect()
  try {
    await c.query('BEGIN')
    const patient = (
      await c.query('SELECT p.id FROM patients p JOIN visits v ON v.patient_id=p.id WHERE v.id=$1 FOR UPDATE OF p', [
        visit
      ])
    ).rows[0].id
    const attempt = start().then((r) => r.status)
    await expect
      .poll(
        async () =>
          (
            await c.query(
              'SELECT EXISTS(SELECT FROM pg_locks WHERE pg_backend_pid()=ANY(pg_blocking_pids(pid))) AS waiting'
            )
          ).rows[0].waiting,
        { timeout: 3000 }
      )
      .toBe(true)
    await c.query(
      `INSERT INTO visits(id,patient_id,course_id,status,session_number_target,checked_in_by_user_id,
      is_retroactive_backfill,arrived_at,diagnosis_snapshot)
      SELECT $1,patient_id,course_id,'COMPLETED',1,$2,true,now()-interval '1 day',diagnosis_snapshot
      FROM visits WHERE id=$3`,
      [oldVisit, operator, visit]
    )
    await c.query(
      `INSERT INTO treatment_orders(id,visit_id,confirmed_by_user_id,ordered_items)
      SELECT $1,$2,$3,ordered_items FROM treatment_orders WHERE visit_id=$4`,
      [order, oldVisit, operator, visit]
    )
    await c.query(
      `INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,status,actual_treatment_end_at)
      VALUES($1,$2,$3,$4,'RETROACTIVE','COMPLETED',now()-interval '1 hour')`,
      [session, oldVisit, order, employee]
    )
    const method = (
      await c.query(
        'SELECT procedure_version_id AS id,procedure_id FROM treatment_session_steps WHERE session_id=$1 LIMIT 1',
        [sessionId]
      )
    ).rows[0]
    await c.query(
      `INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,method_snapshot,
      procedure_execution_id,order_item_id,sequence_no,step_kind,historical_participants,actual_started_at,actual_ended_at,status)
      SELECT uuidv4(),$1,$2,$3,'{}',uuidv4(),uuidv4(),n,'HISTORICAL',$4,now()-make_interval(days=>n+$6::int),
        now()-make_interval(days=>n+$6::int)+interval '30 minutes','COMPLETED' FROM generate_series(1,$5::int) n`,
      [session, method.procedure_id, method.id, JSON.stringify([{ employeeId: employee }]), limit, days]
    )
    await c.query('COMMIT')
    expect(await attempt).toBe(409)
    const check = async () =>
      (
        await auth(api.get('/api/v1/patients/' + patient + '/method-eligibility'))
          .query({ procedureId: method.procedure_id })
          .expect(200)
      ).body.value[0]
    expect(await check()).toMatchObject({ allowed: false, methodCount: limit, reason: 'ALTERNATIVE_REQUIRED' })
    const other = (
      await runtime.query(
        "SELECT id,procedure_id FROM procedure_versions WHERE status='ACTIVE' AND procedure_id<>$1 LIMIT 1",
        [method.procedure_id]
      )
    ).rows[0]
    const segment = id()
    await c.query(
      `INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,method_snapshot,
      procedure_execution_id,order_item_id,sequence_no,step_kind,historical_participants,actual_started_at,actual_ended_at,status)
      VALUES($1,$2,$3,$4,'{}',uuidv4(),uuidv4(),$5,'HISTORICAL',$6,now()-interval '2 hours',now()-interval '1 hour','COMPLETED')`,
      [segment, session, other.procedure_id, other.id, limit + 1, JSON.stringify([{ employeeId: employee }])]
    )
    expect(await check()).toMatchObject({ allowed: false, reason: 'WAIT_AFTER_ALTERNATIVE' })
    await start().expect(409)
    expect((await board()).active[0]).toMatchObject({ status: 'RESERVED', contact: false, version: 1 })
    await db.pool.query(
      `UPDATE treatment_session_steps SET actual_started_at=actual_started_at-make_interval(days=>$2::int),
      actual_ended_at=actual_ended_at-make_interval(days=>$2::int) WHERE id=$1`,
      [segment, days]
    )
    expect(await check()).toMatchObject({ allowed: true, opensNextCycle: true })
    const after = await start()
    expect(after.status, JSON.stringify(after.body)).toBe(200)
    const live = (await board()).active[0]
    expect(live).toMatchObject({ status: 'IN_PROGRESS', contact: true, version: 2 })
    expect(live.beds[0].contact).toBe(live.steps[0].start)
  } finally {
    c.release(true)
  }
}, 18000)
