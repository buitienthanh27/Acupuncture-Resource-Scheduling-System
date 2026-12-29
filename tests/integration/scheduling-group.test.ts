import { expect, it } from 'vitest'
import { auth, db, id, operator, post, runtime } from './clinic-api.js'
import { employee, prepare } from './scheduling-fixture.js'

it('rechecks the whole two-bed group on policy, history, pending leave and concurrent commit', async () => {
  const first = await prepare(),
    second = await prepare()
  const other = (await runtime.query('SELECT id FROM employees WHERE can_treat_on_bed AND id<>$1 LIMIT 1', [employee]))
    .rows[0].id
  await db.pool.query(
    `INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,can_perform_setup,
    can_monitor,can_perform_closeout,approved_by_user_id,approved_at)
    SELECT $1,id,true,true,true,true,$2,now() FROM procedures`,
    [other, operator]
  )
  const read = async () => (await auth(post('/dispatch/evaluate')).send({}).expect(200)).body.value
  const original = await read()
  expect(original.proposal.schedule).toHaveLength(2)
  const request = (v: typeof original, key = id(), reason = 'Duyệt') =>
    auth(post('/dispatch/commit'))
      .set('Idempotency-Key', key)
      .send({
        reason,
        expectedConfigVersion: v.configVersion,
        expectedRecoveryEpoch: db.epoch,
        data: { ...v.proposal, source: 'RECOMMENDED_APPROVED', signature: v.signature }
      })
  await db.pool.query(
    "UPDATE clinic_operational_state SET tie_break_mode='BALANCE_LOAD',config_version=config_version+1"
  )
  await request(original).expect(409)
  const next = await read()
  await db.pool.query(
    'UPDATE patients SET history_review_required=true WHERE id=(SELECT patient_id FROM visits WHERE id=$1)',
    [second]
  )
  await request(next).expect(409)
  expect((await read()).proposal.schedule).toHaveLength(1)
  await db.pool.query(
    'UPDATE patients SET history_review_required=false WHERE id=(SELECT patient_id FROM visits WHERE id=$1)',
    [second]
  )
  await db.pool.query("UPDATE employees SET pending_duty_status='OFF_DUTY' WHERE id=$1", [other])
  await request(next).expect(409)
  expect((await runtime.query('SELECT FROM treatment_sessions')).rowCount).toBe(0)
  expect((await runtime.query('SELECT FROM resource_reservations')).rowCount).toBe(0)
  await db.pool.query('UPDATE employees SET pending_duty_status=NULL WHERE id=$1', [other])
  await db.pool.query("UPDATE employee_qualifications SET valid_to=now()+interval '1 minute' WHERE employee_id=$1", [
    other
  ])
  await request(next).expect(409)
  await db.pool.query('UPDATE employee_qualifications SET valid_to=NULL WHERE employee_id=$1', [other])
  // Force rejection only after the first bed, steps and holds have been written.
  const lastVisit = next.proposal.schedule[1].visit
  expect(lastVisit).toMatch(/^[a-f0-9-]{36}$/)
  await db.pool.query(
    `ALTER TABLE treatment_sessions ADD CONSTRAINT fail_second CHECK(visit_id<>'${lastVisit}') NOT VALID`
  )
  try {
    const failed = await request(next)
    expect(failed.status).toBeGreaterThanOrEqual(400)
    for (const table of ['treatment_sessions', 'treatment_session_steps', 'resource_reservations'])
      expect((await runtime.query('SELECT FROM ' + table)).rowCount).toBe(0)
    expect((await runtime.query("SELECT FROM beds WHERE operational_status='RESERVED'")).rowCount).toBe(0)
    expect((await runtime.query("SELECT FROM audit_logs WHERE action_code='DISPATCH_COMMIT'")).rowCount).toBe(0)
  } finally {
    await db.pool.query('ALTER TABLE treatment_sessions DROP CONSTRAINT fail_second')
  }
  const key = id()
  const race = await Promise.all([request(next, key), request(next, key, 'Khác'), request(next)])
  expect(race.map((x) => x.status).sort()).toEqual([200, 409, 409])
  const sessions = await runtime.query('SELECT visit_id,bed_id FROM treatment_sessions')
  expect(sessions.rows.map((x) => x.visit_id).sort()).toEqual([first, second].sort())
  expect(new Set(sessions.rows.map((x) => x.bed_id)).size).toBe(2)
  expect((await runtime.query("SELECT FROM audit_logs WHERE action_code='DISPATCH_COMMIT'")).rowCount).toBe(1)
}, 20000)

it('does not commit a suggestion after retirement of its procedure', async () => {
  await prepare()
  // Preserve active holds. Use a fresh qualified employee for this new immediate proposal.
  await db.pool.query(
    `INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,can_perform_setup,
    can_monitor,can_perform_closeout,approved_by_user_id,approved_at)
    SELECT e.id,p.id,true,true,true,true,$1,now() FROM employees e CROSS JOIN procedures p
    WHERE NOT EXISTS (SELECT FROM employee_qualifications q WHERE q.employee_id=e.id)`,
    [operator]
  )
  const r = (await auth(post('/dispatch/evaluate')).send({}).expect(200)).body.value
  expect(r.proposal).toBeTruthy()
  const before = await runtime.query('SELECT FROM treatment_sessions')
  await db.pool.query("UPDATE procedures SET status='RETIRED'")
  await auth(post('/dispatch/commit'))
    .set('Idempotency-Key', id())
    .send({
      reason: 'Duyệt',
      expectedConfigVersion: r.configVersion,
      expectedRecoveryEpoch: db.epoch,
      data: { ...r.proposal, source: 'RECOMMENDED_APPROVED', signature: r.signature }
    })
    .expect(409)
  expect((await runtime.query('SELECT FROM treatment_sessions')).rowCount).toBe(before.rowCount)
}, 15000)
