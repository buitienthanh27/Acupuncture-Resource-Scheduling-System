import { beforeAll } from 'vitest'
import { api, auth, db, id, operator, post, runtime, sessionFor } from './clinic-api.js'

const windowKey = '2026-12-18/TEST'
let medic: Awaited<ReturnType<typeof sessionFor>>
let employee: string
let packageId: string
beforeAll(async () => {
  medic = await sessionFor('medic', 'ADMIN')
  const now = Date.now()
  await db.pool.query(
    `UPDATE clinic_operational_state SET active_window_key=$1,active_window_snapshot=$2,
    intake_gate_status='OPEN' WHERE id=1`,
    [
      windowKey,
      {
        key: windowKey,
        start: now - 60000,
        end: now + 3600000,
        cutoff: now + 2400000,
        calendarVersion: 1,
        openedAt: now - 1000,
        openedBy: operator
      }
    ]
  )
  await db.pool.query(`
    UPDATE procedures SET status='ACTIVE';
    UPDATE procedure_versions SET status='ACTIVE',approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1);
    UPDATE service_packages SET status='ACTIVE',default_sessions=10,approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1);
    INSERT INTO diagnosis_codes(id,code,display_name,status,approved_by_user_id,approved_at)
      SELECT uuidv4(),'D-DEMO','Test','ACTIVE',id,now() FROM users LIMIT 1;
    UPDATE scheduling_policies SET is_active=true,approved_at=now(),search_budget_ms=2000,
      approved_by_user_id=(SELECT id FROM users LIMIT 1);
    UPDATE employees SET duty_status='ON_DUTY',max_concurrent_monitored_beds=1,
      monitor_limit_approved_at=now(),monitor_limit_approved_by=(SELECT id FROM users LIMIT 1);
    INSERT INTO employee_qualifications (employee_id,procedure_id,can_perform_direct,can_perform_setup,
        can_monitor,can_perform_closeout,approved_by_user_id,approved_at)
      SELECT e.id,p.id,true,true,true,true,(SELECT id FROM users LIMIT 1),now()
      FROM employees e CROSS JOIN procedures p WHERE e.can_examine;
  `)
  employee = (await runtime.query('SELECT id FROM employees WHERE can_examine')).rows[0].id
  packageId = (await runtime.query("SELECT id FROM service_packages WHERE code='PKG_E'")).rows[0].id
})

async function prepare(pkg = packageId) {
  const p = id()
  await runtime.query('INSERT INTO patients(id,internal_code,display_name) VALUES ($1,$2,$3)', [
    p,
    p.slice(0, 16),
    'Test'
  ])
  const config = (await runtime.query('SELECT config_version FROM clinic_operational_state')).rows[0].config_version
  const envelope = { expectedConfigVersion: config, expectedRecoveryEpoch: db.epoch, reason: 'Test' }
  const checkIn = await auth(post('/intake/check-in'))
    .set('Idempotency-Key', id())
    .send({
      ...envelope,
      data: {
        patientId: p,
        patientVersion: 1,
        present: true,
        windowKey,
        courseId: null,
        courseVersion: null,
        external: true
      }
    })
    .expect(200)
  const { visitId, courseId } = checkIn.body.value
  const path = '/visits/' + visitId + '/'
  const options = await medic(api.get('/api/v1' + path + 'order-options').query({ patientId: p })).expect(200)
  await medic(post(path + 'confirm-order'))
    .set('Idempotency-Key', id())
    .send({
      ...envelope,
      data: {
        patientId: p,
        courseId,
        courseVersion: 1,
        version: 1,
        historyRevision: options.body.value.historyRevision,
        employeeId: employee,
        diagnosisId: options.body.value.diagnoses[0].id,
        packageId: pkg,
        total: 10,
        clinicalReason: 'Test',
        source: 'EXT-TEST',
        externalVerified: true,
        allowReorder: false,
        review: null
      }
    })
    .expect(200)
  return visitId as string
}

export { prepare, medic, windowKey, employee, packageId }
