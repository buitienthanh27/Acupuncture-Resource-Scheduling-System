import { expect, it } from 'vitest'
import { db, id, runtime } from './clinic-api.js'
import { employee } from './scheduling-fixture.js'
import { advance, board, reserve, simulateTime } from './execution-fixture.js'

it('EXE-03 no treatment means no count, including retry after a failed audit and separate cleaning', async () => {
  const { command, bed, segment, sessionId } = await reserve()
  simulateTime()
  await command(bed + 'contact', 1).expect(200)
  await command('interrupt', 2, { decision: 'COUNT' }).expect(409)
  await command(bed + 'vacate', 2).expect(200)
  advance(5)
  await command('confirm-cleanup', 3, { reservationId: segment }).expect(409)
  await command(bed + 'start-cleanup', 3, { employeeId: employee }).expect(200)
  await command('confirm-cleanup', 4, { reservationId: segment }).expect(409)
  advance(1)
  await command('incidents', 4, { incident: 'CLEANER', reservationId: segment, employeeId: employee }).expect(200)
  advance(3)
  await command('confirm-cleanup', 5, { reservationId: segment }).expect(409)
  const other = (await runtime.query('SELECT id FROM employees WHERE id<>$1 LIMIT 1', [employee])).rows[0].id
  const busy = id()
  await db.pool.query(
    "INSERT INTO resource_reservations(id,session_id,resource_kind,resource_id,reservation_phase,occupied_range) VALUES($1,$2,'STAFF_DIRECT',$3,'ACTUAL',tstzrange(now(),NULL))",
    [busy, sessionId, other]
  )
  await command(bed + 'reassign-cleanup', 5, { employeeId: other }).expect(409)
  expect((await board()).active[0].beds[0]).toMatchObject({ cleaner: employee, pausedAt: expect.any(Number) })
  await db.pool.query(
    "UPDATE resource_reservations SET status='RELEASED',occupied_range=tstzrange(lower(occupied_range),now()),work_ended_at=now() WHERE id=$1",
    [busy]
  )
  await command(bed + 'reassign-cleanup', 5, { employeeId: other }).expect(200)
  await command('confirm-cleanup', 6, { reservationId: segment }).expect(409)
  advance(1)
  await command(bed + 'confirm-cleanup', 6).expect(409)
  await db.pool.query(
    "ALTER TABLE audit_logs ADD CONSTRAINT test_rollback CHECK(action_code<>'EXECUTION_CONFIRM_CLEANUP')"
  )
  const key = id()
  const confirm = () => command('confirm-cleanup', 6, { reservationId: segment }, key)
  try {
    await confirm().expect(500)
    expect((await board()).active[0]).toMatchObject({ version: 6, status: 'AWAITING_CLEANUP' })
    expect(
      (await runtime.query('SELECT status FROM resource_reservations WHERE id=$1', [segment])).rows[0].status
    ).toBe('ACTIVE')
  } finally {
    await db.pool.query('ALTER TABLE audit_logs DROP CONSTRAINT test_rollback')
  }
  await confirm().expect(200)
  const row = (
    await runtime.query(`SELECT v.status,counted_in_course,course_counted_at,completed_sessions
    FROM visits v JOIN treatment_courses c ON c.id=v.course_id`)
  ).rows[0]
  expect(row).toEqual({
    status: 'INTERRUPTED',
    counted_in_course: false,
    course_counted_at: null,
    completed_sessions: 0
  })
}, 15000)
