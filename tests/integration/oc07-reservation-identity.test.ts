import { it, expect } from 'vitest'
import { db, id, operator } from './clinic-api.js'
import { readMigration } from '../migrations.js'

it('5.27 repairs only a proven swapped pair, rejects conflicting upgrades, mismatched resources and cross-course deferrals', async () => {
  const migration = await readMigration('069_reservation_identity')
  const patient = id(),
    course = id(),
    previous = id(),
    visit = id(),
    source = id(),
    exam = id()
  const sql = (query: string, args: unknown[] = []) => db.pool.query(query, args)
  const { doctor, desk, bed } = (
    await sql(`SELECT (SELECT id FROM employees LIMIT 1) AS doctor,
    (SELECT id FROM beds WHERE station_kind='EXAM_DESK' LIMIT 1) AS desk,
    (SELECT id FROM beds WHERE station_kind='TREATMENT_BED' LIMIT 1) AS bed`)
  ).rows[0]
  await sql("INSERT INTO patients(id,internal_code,display_name) VALUES($1,'UPGRADE-069','Mẫu nâng cấp')", [patient])
  await sql(
    `INSERT INTO treatment_courses(id,patient_id,course_no,status)
    VALUES($1,$2,1,'CANCELLED'),($3,$2,2,'PENDING_INITIAL_EXAM')`,
    [previous, patient, course]
  )
  await sql(
    `INSERT INTO visits(id,patient_id,course_id,session_number_target,status,checked_in_by_user_id,intake_window_snapshot)
    VALUES($1,$2,$3,1,'LEFT_WAITING',$4,'{"windowKey":"AM"}'),($5,$2,$6,1,'WAITING_INITIAL_EXAM',$4,'{"windowKey":"PM"}')`,
    [source, patient, previous, operator, visit, course]
  )
  await sql(
    `INSERT INTO initial_examinations(id,visit_id,course_id,exam_desk_id,examiner_employee_id,planned_range)
    VALUES($1,$2,$3,$4,$5,tstzrange(now(),now()+interval '5 minutes'))`,
    [exam, visit, course, desk, doctor]
  )
  const hold = (kind: string, resource: string, status = 'ACTIVE') =>
    sql(
      `INSERT INTO resource_reservations
    (id,initial_exam_id,resource_kind,resource_id,reservation_phase,status,occupied_range)
    VALUES(uuidv4(),$1,$2,$3,'PLANNED',$4,tstzrange(now(),now()+interval '6 minutes'))`,
      [exam, kind, resource, status]
    )
  const repairs = async () =>
    (await sql("SELECT before_state,after_state FROM audit_logs WHERE action_code='EXAM_HOLD_REPAIRED'")).rows
  const state = async () =>
    (
      await sql(
        `SELECT id,status,resource_kind,resource_id,occupied_range FROM resource_reservations
    WHERE initial_exam_id=$1 ORDER BY id`,
        [exam]
      )
    ).rows
  await hold('EXAM_DESK', doctor, 'RELEASED')
  await hold('EXAM_DESK', doctor)
  const partial = await state()
  await expect(sql(migration)).rejects.toMatchObject({ code: '23514' })
  expect(await state()).toEqual(partial)
  expect(await repairs()).toEqual([])
  await hold('STAFF_DIRECT', desk)
  const before = await state()
  // A different exam already owns the real interval. No repair or audit may survive the failed upgrade.
  const other = id()
  await sql(
    `INSERT INTO initial_examinations(id,visit_id,course_id,exam_desk_id,examiner_employee_id)
    VALUES($1,$2,$3,$4,$5)`,
    [other, source, previous, desk, doctor]
  )
  await sql(
    `INSERT INTO resource_reservations(id,initial_exam_id,resource_kind,resource_id,reservation_phase,occupied_range)
    VALUES(uuidv4(),$1,'STAFF_DIRECT',$2,'ACTUAL',tstzrange(now(),NULL))`,
    [other, doctor]
  )
  await expect(sql(migration)).rejects.toMatchObject({ code: '23514' })
  expect(await state()).toEqual(before)
  expect(await repairs()).toEqual([])
  await sql("UPDATE resource_reservations SET status='RELEASED' WHERE initial_exam_id=$1", [other])
  await sql(migration)
  expect(await state()).toEqual(
    before.map((r) =>
      r.status === 'RELEASED'
        ? r
        : {
            ...r,
            resource_id: r.resource_kind === 'STAFF_DIRECT' ? doctor : desk
          }
    )
  )
  expect(await repairs()).toEqual(
    expect.arrayContaining([
      {
        before_state: { kind: 'STAFF_DIRECT', resource: desk },
        after_state: { kind: 'STAFF_DIRECT', resource: doctor }
      },
      { before_state: { kind: 'EXAM_DESK', resource: doctor }, after_state: { kind: 'EXAM_DESK', resource: desk } }
    ])
  )
  await expect(hold('STAFF_DIRECT', desk)).rejects.toMatchObject({ code: '23503' })
  await expect(hold('STAFF_DIRECT', id())).rejects.toMatchObject({ code: '23503' })
  await expect(hold('EXAM_DESK', bed)).rejects.toMatchObject({ code: '23503' })
  await expect(sql('UPDATE visits SET deferred_from_visit_id=$1 WHERE id=$2', [source, visit])).rejects.toMatchObject({
    code: '23503',
    constraint: 'fk_deferred_course'
  })
  expect(
    (await sql('SELECT deferred_from_visit_id FROM visits WHERE id=$1', [visit])).rows[0].deferred_from_visit_id
  ).toBeNull()
})
