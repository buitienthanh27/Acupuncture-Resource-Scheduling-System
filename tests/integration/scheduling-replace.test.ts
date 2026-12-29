import { expect, it } from 'vitest'
import { auto, auth, db, id, operator, post, runtime } from './clinic-api.js'
import { employee, prepare, windowKey } from './scheduling-fixture.js'

it('changes only projected staff after explicit verification in Auto and keeps the bed and all original times', async () => {
  const visit = await prepare()
  await db.pool.query("UPDATE clinic_operational_state SET dispatch_mode='AUTO_ASSIGN'")
  await auto.execute(new AbortController().signal)
  const session = async () =>
    (await runtime.query('SELECT * FROM treatment_sessions WHERE visit_id=$1', [visit])).rows[0]
  const original = await session()
  expect(original.primary_employee_id).toBe(employee)
  const key = id()
  const replace = async (verifiedUnused: boolean, departed = employee, version = 1, replay = key) => {
    const state = (await runtime.query('SELECT board_revision,config_version FROM clinic_operational_state')).rows[0]
    return auth(post('/dispatch/recheck-staff'))
      .set('Idempotency-Key', replay)
      .send({
        expectedConfigVersion: state.config_version,
        expectedRecoveryEpoch: db.epoch,
        reason: 'Điều chỉnh người trực',
        data: {
          windowKey,
          revision: state.board_revision,
          visit,
          session: original.id,
          version,
          departed,
          verifiedUnused
        }
      })
  }
  await db.pool.query("UPDATE employees SET duty_status='OFF_DUTY' WHERE id=$1", [employee])
  expect((await replace(false)).status).toBe(422)
  expect((await replace(true)).status).toBe(409)
  const other = (await runtime.query('SELECT id FROM employees WHERE can_treat_on_bed AND id<>$1 LIMIT 1', [employee]))
    .rows[0].id
  await db.pool.query(
    `INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,can_perform_setup,
    can_monitor,can_perform_closeout,approved_by_user_id,approved_at,valid_from)
    SELECT $1,id,true,true,true,true,$2,now()-interval '1 hour',now()-interval '1 hour' FROM procedures`,
    [other, operator]
  )
  await db.pool.query("UPDATE clinic_operational_state SET dispatch_mode='RECOMMEND_ONLY'")
  expect((await replace(true)).status).toBe(409)
  await db.pool.query("UPDATE clinic_operational_state SET dispatch_mode='AUTO_ASSIGN'")
  const changed = await replace(true)
  expect(changed.status, JSON.stringify(changed.body)).toBe(200)
  const updated = await session()
  expect(updated).toMatchObject({
    id: original.id,
    bed_id: original.bed_id,
    order_id: original.order_id,
    planned_start_at: original.planned_start_at,
    planned_bed_release_at: original.planned_bed_release_at,
    status: 'RESERVED',
    actual_started_at: null,
    version: 2,
    primary_employee_id: other
  })
  expect(updated.dispatch_explanation.replacements).toMatchObject([
    { departed: employee, replacement: other, verifiedUnused: true, verifier: operator }
  ])
  expect(
    (await runtime.query("SELECT DISTINCT resource_id FROM resource_reservations WHERE resource_kind='STAFF_DIRECT'"))
      .rows
  ).toEqual([{ resource_id: other }])
  expect(
    (
      await runtime.query(
        'SELECT DISTINCT coalesce(assigned_employee_id,monitor_employee_id) AS person FROM treatment_session_steps'
      )
    ).rows
  ).toEqual([{ person: other }])
  await db.pool.query("UPDATE employees SET duty_status=CASE WHEN id=$1 THEN 'ON_DUTY' ELSE 'OFF_DUTY' END", [employee])
  await db.pool.query(
    "UPDATE resource_reservations SET bed_contact_at=clock_timestamp() WHERE reservation_phase='ACTUAL'"
  )
  expect((await replace(true, other, 2, id())).status).toBe(409)
  expect(await session()).toEqual(updated)
  expect(
    (
      await runtime.query(
        "SELECT FROM resource_reservations WHERE reservation_phase='ACTUAL' AND upper_inf(occupied_range)"
      )
    ).rowCount
  ).toBe(1)
}, 20000)
