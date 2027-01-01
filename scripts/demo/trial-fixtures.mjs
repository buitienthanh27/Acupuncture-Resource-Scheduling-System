// Only for the isolated web sandbox. Keep the ordinary demo and deployed roles unchanged.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PgUnitOfWork } from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'

export const testNumber = '000000000736'
export async function seedQrPatients(client, withManual = false) {
  const {
    rows: [{ patient }]
  } = await client.query(`INSERT INTO patients(id,internal_code,display_name,birth_year,birth_date)
    VALUES(uuidv4(),'BN-QR-01','Trần An Bình',1986,'1986-03-19') RETURNING id AS patient`)
  await client.query('INSERT INTO patient_national_ids VALUES($1,$2)', [patient, testNumber])
  if (withManual) {
    await client.query(`INSERT INTO patients(id,internal_code,display_name,birth_year,birth_date)
      VALUES(uuidv4(),'BN-QR-02','Người thử không thẻ',1986,'1986-03-19')`)
  }
  return patient
}

export async function seedRecordCases(client, midnight, periods) {
  if (periods) assert.ok(midnight)
  if (midnight) await client.query("SET LOCAL clinicflow.test_midnight='on'")
  for (const name of ['oc07-ready-records', 'oc07-record-recheck']) {
    await client.query(await readFile('tests/integration/fixtures/' + name + '.sql', 'utf8'))
  }
  if (!periods) return
  // First visit on day seven, final record on day eight. Pin local dates even on night runs.
  const { rowCount } = await client.query(`UPDATE treatment_courses c SET
    started_at=((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date-14+time '08:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    completed_at=((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date-7+time '12:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'
    FROM patients p WHERE c.patient_id=p.id AND p.internal_code='POS15-SEPARATE'
    AND current_schema() ~ '^cf_demo_[0-9a-f]{32}$'`)
  assert.equal(rowCount, 1)
  await client.query(`UPDATE visits v SET arrived_at=c.completed_at-interval '1 hour',course_counted_at=c.completed_at
    FROM treatment_courses c JOIN patients p ON p.id=c.patient_id WHERE c.id=v.course_id
    AND v.session_number_target=2 AND p.internal_code='POS15-SEPARATE'`)
}

export async function prepareMixedTrial(pool) {
  const uow = new PgUnitOfWork(pool)
  await uow.run(async (tx) => {
    const client = uow.resolve(tx)
    const {
      rows: [scope]
    } = await client.query(`SELECT current_database()='clinicflow_test'
      AND current_schema() ~ '^cf_demo_[0-9a-f]{32}$' AS disposable`)
    if (!scope?.disposable) throw Error('Cần bộ dữ liệu thử tách biệt')
    await seedQrPatients(client, true)
    await seedRecordCases(client, true, true)
    // Explicit W9 fixture, not a default permission or a substitute for checking assignment.
    const delivery = [
      'ENTRY_METHOD_READ',
      'ENTRY_METHOD_CONFIRM',
      'ENTRY_EMPLOYEE_READ',
      'ENTRY_EMPLOYEE_CONFIRM',
      'ENTRY_TIME_READ',
      'ENTRY_TIME_CONFIRM',
      'PERIOD_LIST',
      'PERIOD_ISSUE',
      'PERIOD_DOWNLOAD'
    ]
    const result = await client.query(
      `UPDATE user_positions p SET permissions=p.permissions || $1::text[]
      FROM users u WHERE p.user_id=u.id AND u.username='discharge' AND p.position='RECORDS'
      AND p.template_id IS NULL AND NOT p.permissions && $1::text[]`,
      [delivery]
    )
    assert.equal(result.rowCount, 1)
  })
}
