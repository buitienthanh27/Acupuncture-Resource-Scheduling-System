import { daily } from './report-fixture.js'
import { PgExecution } from '../../src/backend/infrastructure/repositories/clinical/execution.js'
import { PgUnitOfWork } from '../../src/backend/infrastructure/database/pg-unit-of-work.js'
import { expect, it } from 'vitest'
import { db, id, runtime } from './clinic-api.js'
import { employee } from './scheduling-fixture.js'
import { advance, board, reserve, simulateTime } from './execution-fixture.js'

it('EXE-04/09/12 pause and acknowledge keep actual holds, resume requires scoped approval, count interruption once', async () => {
  const { steps, command, segment, bed, sessionId } = await reserve()
  simulateTime()
  const staff = { employeeId: employee }
  await command(steps[0] + 'start', 1, { ...staff, actor: id() }).expect(422)
  await db.pool.query("UPDATE employees SET duty_status='OFF_DUTY' WHERE id=$1", [employee])
  await command(steps[0] + 'start', 1, staff).expect(409)
  await db.pool.query("UPDATE employees SET duty_status='ON_DUTY' WHERE id=$1", [employee])
  await command(steps[0] + 'start', 1, staff).expect(200)
  advance(3)
  await command(steps[0] + 'complete', 2, staff).expect(200)
  const step = steps[1]
  await command(step + 'start', 3, staff).expect(200)
  advance(28)
  const running = async () => (await board()).active[0].steps[1]
  const alarmId = (await running()).reminder.id
  const uow = new PgUnitOfWork(runtime)
  const notifications = () => uow.run((tx) => new PgExecution(uow.resolve).deadlines(tx))
  expect(await notifications()).toMatchObject([{ alarm: alarmId }])
  await command(step + 'ack-overdue', 4, { alarmId: 'incorrect' }).expect(409)
  await command(step + 'ack-overdue', 4, { alarmId }).expect(200)
  expect(await notifications()).toHaveLength(0)
  expect(await running()).toMatchObject({ acknowledged: true, reminder: null, status: 'IN_PROGRESS' })
  await command(step + 'pause', 5, staff).expect(200)
  const { pauseId } = await running()
  await command(step + 'complete', 6, staff).expect(409)
  await command(step + 'resume', 6, { pauseId, ...staff }).expect(409)
  await command(step + 'resume-approval', 6, { pauseId: id(), ...staff, source: 'Test' }).expect(409)
  await command(step + 'resume-approval', 6, { pauseId, ...staff, source: 'Test' }).expect(200)
  advance(1)
  await command(step + 'resume', 7, { pauseId, ...staff }).expect(200)
  advance(1)
  await db.pool.query(
    "UPDATE clinic_operational_state SET active_window_snapshot=jsonb_set(active_window_snapshot,'{end}',to_jsonb($1::bigint))",
    [Date.now() - 1]
  )
  expect(await board()).toMatchObject({ gate: 'PAUSED', accepting: false, active: [{ status: 'IN_PROGRESS' }] })
  const row = await runtime.query(
    "SELECT effective_segments FROM treatment_session_steps WHERE session_id=$1 AND step_kind='MACHINE_RUN'",
    [sessionId]
  )
  expect(row.rows[0].effective_segments.map((x: { kind: string }) => x.kind)).toEqual([
    'MACHINE_RUN',
    'MONITOR',
    'PAUSE',
    'MACHINE_RUN'
  ])
  await command('interrupt', 8, { decision: 'COUNT' }).expect(200)
  await command(bed + 'vacate', 9, { startCleanup: true, ...staff }).expect(200)
  advance(2)
  await command('confirm-cleanup', 10, { reservationId: segment }).expect(200)
  await command('confirm-cleanup', 10, { reservationId: segment }).expect(409)
  expect((await runtime.query('SELECT completed_sessions FROM treatment_courses')).rows[0].completed_sessions).toBe(1)
  expect((await runtime.query('SELECT status,treatment_outcome FROM treatment_sessions')).rows[0]).toEqual({
    status: 'INTERRUPTED',
    treatment_outcome: 'INTERRUPTED_COUNTED'
  })
  const day = (
    await runtime.query(
      "SELECT to_char(max(actual_ended_at) AT TIME ZONE 'Asia/Ho_Chi_Minh','YYYY-MM-DD') AS date FROM treatment_session_steps"
    )
  ).rows[0].date
  const result = await daily(day)
  expect(result.rows).toHaveLength(1)
  expect(result.rows[0]).toContain('INTERRUPTED')
  expect(result.rows[0]).not.toContain('PAUSE')
}, 15000)
