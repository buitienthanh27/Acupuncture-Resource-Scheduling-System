import { daily } from './report-fixture.js'
import { expect, it } from 'vitest'
import { db, id, runtime } from './clinic-api.js'
import { advance, board, reserve, simulateTime } from './execution-fixture.js'

it('EXE-02/05 actual portable move has two matching holds and no treatment or performer credited', async () => {
  await db.pool.query("UPDATE machines SET admin_status='MAINTENANCE' WHERE mobility_mode='FIXED_TO_STATION'")
  const { command, bedId } = await reserve()
  simulateTime()
  const pair = (await board()).active[0].moves
  expect(pair).toHaveLength(2)
  const move = 'moves/' + pair[0].move + '/'
  const data = {
    machineId: pair.find((r: { kind: string }) => r.kind === 'MACHINE').resource,
    employeeId: pair.find((r: { kind: string }) => r.kind === 'STAFF_DIRECT').resource
  }
  const key = id()
  await command(move + 'start', 1, data, key).expect(200)
  await command(move + 'start', 1, data, key).expect(200)
  await command(move + 'complete', 2, data).expect(409)
  advance(2)
  await command(move + 'complete', 2, data).expect(200)
  const result = await runtime.query(
    `SELECT count(*)::int AS n,count(distinct occupied_range)::int AS intervals
    FROM resource_reservations WHERE reservation_phase='ACTUAL' AND portable_move_id=$1 AND status='RELEASED'`,
    [pair[0].move]
  )
  expect(result.rows[0]).toEqual({ n: 2, intervals: 1 })
  expect(
    (await runtime.query('SELECT current_bed_id FROM machines WHERE id=$1', [data.machineId])).rows[0].current_bed_id
  ).toBe(bedId)
  expect((await runtime.query("SELECT FROM treatment_session_steps WHERE status<>'PLANNED'")).rowCount).toBe(0)
  expect((await daily(new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10))).rows).toHaveLength(0)
}, 15000)
