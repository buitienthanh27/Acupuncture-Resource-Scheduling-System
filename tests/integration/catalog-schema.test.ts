import { afterAll, beforeAll, expect, it } from 'vitest'
import { fixture } from './catalog-fixture.js'

const { pool, dataset, epoch, create, close } = fixture()
// With a direct autocommit INSERT, GiST can select a deadlock victim before checking
// the competing committed row. Retry that entire failed transaction and require exclusion.
async function raceInsert(insert: () => Promise<unknown>) {
  try {
    await insert()
  } catch (error) {
    if ((error as { code?: string }).code !== '40P01') throw error
    await insert()
  }
}

beforeAll(create)
afterAll(close)
it('CAT-01..09 installs exactly twelve tables with no invented clinical approvals', async () => {
  const data = await pool.query(`SELECT
    (SELECT count(*)::int FROM information_schema.tables WHERE table_schema=current_schema()) tables,
    (SELECT count(*)::int FROM beds WHERE station_kind='TREATMENT_BED') beds,
    (SELECT count(*)::int FROM employees WHERE duty_status='OFF_DUTY') staff,
    (SELECT count(*)::int FROM station_device_assignments) mounts,
    (SELECT count(*)::int FROM diagnosis_codes) diagnoses,
    (SELECT count(*)::int FROM service_packages WHERE status='DRAFT' AND default_sequence_mode='FIXED') packages,
    (SELECT count(*)::int FROM service_package_items) items,
    (SELECT array_agg(total_minutes ORDER BY total_minutes) FROM procedure_versions
      WHERE approved_by_user_id IS NULL AND status='DRAFT') durations,
    (SELECT count(*)::int FROM scheduling_policies WHERE is_active) policies,
    dataset_id, recovery_epoch, intake_gate_status FROM clinic_operational_state`)
  expect(data.rows).toEqual([
    {
      tables: 12,
      beds: 9,
      staff: 3,
      mounts: 9,
      diagnoses: 0,
      packages: 7,
      items: 12,
      durations: [15, 20, 27],
      policies: 0,
      dataset_id: dataset,
      recovery_epoch: epoch,
      intake_gate_status: 'PAUSED'
    }
  ])
  await expect(pool.query('UPDATE scheduling_policies SET bed_cleanup_turnover_minutes=0')).rejects.toMatchObject({
    code: '23514'
  })
  await expect(pool.query('UPDATE clinic_operational_state SET dataset_id=uuidv4()')).rejects.toMatchObject({
    code: '23514'
  })
})

it.each([
  ['machine', 'M10', 'M10', 'G01', 'G02'],
  ['bed', 'M10', 'M11', 'G01', 'G01']
])('CAT-02 enforces %s exclusion across competing connections', async (key, a, b, x, y) => {
  const start = key === 'bed' ? 100 : 1
  const insert = (machine: string, bed: string) =>
    pool.query(
      `INSERT INTO station_device_assignments
      (id,machine_id,bed_id,effective_range) SELECT uuidv4(),m.id,b.id,
      tstzrange(to_timestamp($3),to_timestamp($3 + 10::double precision),'[)')
      FROM machines m,beds b WHERE m.code=$1 AND b.code=$2`,
      [machine, bed, start]
    )
  const results = await Promise.allSettled([raceInsert(() => insert(a, x)), raceInsert(() => insert(b, y))])
  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
  expect(results.find((r) => r.status === 'rejected')).toMatchObject({ reason: { code: '23P01' } })
})

it('CAT-03 GiST rejects overlapping approvals, preserves adjacent skills', async () => {
  const grant = (from: number, to: number) =>
    pool.query(
      `INSERT INTO employee_qualifications
    (employee_id,procedure_id,can_monitor,approved_by_user_id,approved_at,valid_from,valid_to)
    SELECT e.id,p.id,true,uuidv4(),clock_timestamp(),to_timestamp($1),to_timestamp($2)
    FROM employees e,procedures p WHERE e.code='TEST-1' AND p.code='MASSAGE'`,
      [from, to]
    )
  const race = await Promise.allSettled([raceInsert(() => grant(10, 20)), raceInsert(() => grant(12, 20))])
  expect(race.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
  expect(race.find((r) => r.status === 'rejected')).toMatchObject({ reason: { code: '23P01' } })
  await grant(20, 40)
  expect((await pool.query('SELECT * FROM employee_qualifications')).rowCount).toBe(2)
})
