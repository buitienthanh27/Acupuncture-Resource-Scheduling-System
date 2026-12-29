import { it, expect } from 'vitest'
import { db, runtime, id } from './clinic-api.js'
import { employee } from './scheduling-fixture.js'
import { advance, board, reserve, simulateTime } from './execution-fixture.js'

it('EXE-02/03/10 old contact stays attached to its bed through shift rotation and concurrent cleanup', async () => {
  const { command, bed, segment, bedId, sessionId } = await reserve()
  simulateTime()
  const contact = () => command(bed + 'contact', 1)
  expect((await Promise.all([contact(), contact()])).map((r) => r.status).sort()).toEqual([200, 409])
  await command(bed + 'verify-unused', 2).expect(409)
  const key = '2026-12-18/NEXT'
  await db.pool.query(
    `UPDATE clinic_operational_state SET active_window_key=$1::text,
    active_window_snapshot=active_window_snapshot||jsonb_build_object('key',$1::text)`,
    [key]
  )
  expect(await board()).toMatchObject({ windowKey: key, active: [{ id: sessionId, bed: bedId, contact: true }] })
  await command(bed + 'vacate', 2, { startCleanup: true, employeeId: employee }).expect(200)
  advance(3)
  await command('confirm-cleanup', 3, { reservationId: id() }).expect(409)
  await command('confirm-cleanup', 2, { reservationId: segment }).expect(409)
  const confirm = () => command('confirm-cleanup', 3, { reservationId: segment })
  expect((await Promise.all([confirm(), confirm()])).map((r) => r.status).sort()).toEqual([200, 409])
  expect((await runtime.query('SELECT status FROM resource_reservations WHERE id=$1', [segment])).rows[0].status).toBe(
    'RELEASED'
  )
  expect((await board()).active).toHaveLength(0)
}, 15000)
