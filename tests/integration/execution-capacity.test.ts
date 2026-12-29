import { daily } from './report-fixture.js'
import { it, expect } from 'vitest'
import { db, runtime, operator, id, sessionFor } from './clinic-api.js'
import { employee } from './scheduling-fixture.js'
import { advance, board, reserve, simulateTime } from './execution-fixture.js'

it('EXE-04/09 refuses a monitor at capacity, serializes transfer and resolves pending leave only after release', async () => {
  const first = await reserve()
  const desk = await sessionFor('lead', 'TEAM_LEAD')
  const other = (await runtime.query('SELECT id FROM employees WHERE id<>$1 AND can_treat_on_bed LIMIT 1', [employee]))
    .rows[0].id
  await db.pool.query(
    `INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_setup,can_monitor,
    can_perform_closeout,approved_by_user_id,approved_at) SELECT $1,id,true,true,true,$2,now() FROM procedures`,
    [other, operator]
  )
  const second = await reserve()
  simulateTime()
  const one = { employeeId: employee },
    two = { employeeId: other }
  await first.command(first.steps[0] + 'start', 1, one).expect(200)
  await second.command(second.steps[0] + 'start', 1, two).expect(200)
  advance(4)
  for (const [session, worker] of [
    [first, one],
    [second, two]
  ] as const) {
    await session.command(session.steps[0] + 'complete', 2, worker).expect(200)
    await session.command(session.steps[1] + 'start', 3, worker).expect(200)
  }
  advance(2)
  const handoff = () => first.command(first.steps[1] + 'handoff', 4, { ...one, recipientId: other }, id(), desk)
  await db.pool.query("UPDATE employees SET pending_duty_status='OFF_DUTY' WHERE id=$1", [employee])
  const duty = async () =>
    (await runtime.query('SELECT duty_status,pending_duty_status FROM employees WHERE id=$1', [employee])).rows[0]
  await handoff().expect(409)
  expect(await duty()).toEqual({ duty_status: 'ON_DUTY', pending_duty_status: 'OFF_DUTY' })
  await second.command(second.steps[1] + 'complete', 4, two).expect(200)
  advance(1)
  const results = await Promise.all([handoff(), handoff()])
  expect(results.map((x) => x.status).sort(), JSON.stringify(results.map((x) => x.body))).toEqual([200, 409])
  expect(await duty()).toEqual({ duty_status: 'OFF_DUTY', pending_duty_status: null })
  const active = (await board()).active.find((x: { id: string }) => x.id === first.sessionId)
  expect(active.steps[1]).toMatchObject({ employee: other, status: 'IN_PROGRESS' })
  expect(active.steps[1].segments.filter((s: { kind: string }) => s.kind === 'MONITOR')).toMatchObject([
    { employeeId: employee, end: expect.any(Number) },
    { employeeId: other, end: null }
  ])
  advance(2)
  const completed = await first.command('interrupt', 5, { decision: 'COUNT' }).expect(200)
  const day = new Date(completed.body.value.at + 7 * 3600000).toISOString().slice(0, 10)
  const report = await daily(day, {}, desk)
  expect(report.rows).toHaveLength(1)
  const monitor = await daily(day, { employeeId: other }, desk)
  expect(monitor.rows).toHaveLength(1)
  expect(monitor.rows).toEqual(report.rows)
  expect(monitor.rows[0]).toContain('>SETUP_DIRECT, MONITOR<')
  expect(monitor.rows[0]).toContain('>INTERRUPTED<')
  expect(monitor.rows[0]).not.toContain('CLOSEOUT')
  const { code } = (await runtime.query('SELECT code FROM employees WHERE id=$1', [other])).rows[0]
  expect(monitor.rows[0]).toContain(code + ' · ')
}, 20000)
