import { it, expect } from 'vitest'
import { daily } from './report-fixture.js'
import { db, id, runtime, sessionFor, operator } from './clinic-api.js'
import { employee } from './scheduling-fixture.js'
import { advance, reserve, simulateTime } from './execution-fixture.js'

it('POS-32-S1 one patient, two procedures, two people and two execution rows after effective closeout correction', async () => {
  const pkg = (await runtime.query("SELECT id FROM service_packages WHERE code='PKG_EM'")).rows[0].id
  const { steps, command, bed, segment } = await reserve(pkg)
  const desk = await sessionFor('exportdesk', 'TEAM_LEAD')
  simulateTime()
  let version = 1
  for (const path of steps) {
    await command(path + 'start', version++, { employeeId: employee }, id(), desk).expect(200)
    advance(3)
    await command(path + 'complete', version++, { employeeId: employee }, id(), desk).expect(200)
    advance(2)
  }
  await command('finish-treatment', version++).expect(200)
  await command(bed + 'vacate', version++, { startCleanup: true, employeeId: employee }).expect(200)
  advance(3)
  await command('confirm-cleanup', version++, { reservationId: segment }).expect(200)
  const step = (await runtime.query("SELECT * FROM treatment_session_steps WHERE step_kind='CLOSEOUT'")).rows[0]
  const { start, end, id: segmentId } = step.effective_segments[0]
  const other = (await runtime.query('SELECT id,code FROM employees WHERE id<>$1 LIMIT 1', [employee])).rows[0]
  await db.pool.query(
    `INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,can_perform_setup,
    can_monitor,can_perform_closeout,approved_by_user_id,approved_at,valid_from)
    VALUES ($1,$2,true,true,true,true,$3,now(),now()-interval '1 day')`,
    [other.id, step.procedure_id, operator]
  )
  await command(
    'corrections',
    version,
    { employeeId: other.id, stepId: step.id, start, end, segmentId, evidence: 'Test' },
    id(),
    desk
  ).expect(200)
  const date = new Date(end + 7 * 3600000).toISOString().slice(0, 10)
  const { rows, meta } = await daily(date, {}, desk)
  expect(rows).toHaveLength(2)
  expect(meta).toMatch(/distinctExecutions.*?<v>2<\/v>/)
  const first = rows.filter((row) => row.includes(step.procedure_execution_id))
  expect(first).toHaveLength(1)
  expect(first[0]).toContain(other.code)
  expect(first[0]).toContain('SETUP_DIRECT, MONITOR, CLOSEOUT')
  const filtered = await daily(date, { employeeId: other.id }, desk)
  expect(filtered.rows).toHaveLength(1)
  expect(filtered.rows[0]).toContain('SETUP_DIRECT, MONITOR, CLOSEOUT')
  expect(rows.find((row) => !row.includes(step.procedure_execution_id))).toContain('>DIRECT<')
  expect((await daily(date, { employeeId: employee })).rows).toHaveLength(2)
}, 18000)
