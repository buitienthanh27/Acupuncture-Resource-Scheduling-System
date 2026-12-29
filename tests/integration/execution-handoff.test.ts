import { daily } from './report-fixture.js'
import { it, expect } from 'vitest'
import { db, runtime, operator, id } from './clinic-api.js'
import { employee } from './scheduling-fixture.js'
import { advance, board, reserve, simulateTime } from './execution-fixture.js'

it('EXE-04/09 direct handoff locks both people, rejects missing skill and keeps one execution', async () => {
  const pkg = (await runtime.query("SELECT id FROM service_packages WHERE code='PKG_M'")).rows[0].id
  const { steps, command, sessionId } = await reserve(pkg)
  const person = (await runtime.query('SELECT id FROM employees WHERE can_treat_on_bed AND id<>$1 LIMIT 1', [employee]))
    .rows[0].id
  simulateTime()
  const start = (await command(steps[0] + 'start', 1, { employeeId: employee }).expect(200)).body.value.at
  advance(1)
  const handoff = () => command(steps[0] + 'handoff', 2, { employeeId: employee, recipientId: person })
  await handoff().expect(409)
  await db.pool.query(
    `INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,
    approved_by_user_id,approved_at) SELECT $1,procedure_id,true,$2,now() FROM treatment_session_steps LIMIT 1`,
    [person, operator]
  )
  const conflict = id()
  await db.pool.query(
    `INSERT INTO resource_reservations(id,session_id,resource_kind,resource_id,reservation_phase,
    occupied_range,work_ended_at,status) VALUES ($1,$2,'STAFF_DIRECT',$3,'ACTUAL',tstzrange($4,$5),$5,'RELEASED')`,
    [conflict, sessionId, person, new Date(start + 10000), new Date(start + 45000)]
  )
  const late = await command(steps[0] + 'handoff', 2, {
    employeeId: employee,
    recipientId: person,
    effectiveAt: start + 15000
  }).expect(409)
  expect(late.body.error.code).toBe('EMPLOYEE_UNAVAILABLE')
  expect((await board()).active[0].steps[0]).toMatchObject({ employee, status: 'IN_PROGRESS' })
  await handoff().expect(200)
  await handoff().expect(409)
  advance(1)
  await command(steps[0] + 'complete', 3, { employeeId: employee }).expect(409)
  await command(steps[0] + 'complete', 3, { employeeId: person }).expect(200)
  const result = (await runtime.query('SELECT effective_segments FROM treatment_session_steps')).rows
  expect(result).toHaveLength(1)
  const [a, b] = result[0].effective_segments
  expect([a.employeeId, b.employeeId, a.end]).toEqual([employee, person, b.start])
  expect((await board()).active[0].steps[0].employee).toBe(person)
  const date = new Date(b.end + 7 * 3600000).toISOString().slice(0, 10)
  const book = await daily(date)
  expect(book.rows).toHaveLength(1)
  expect(book.meta).toMatch(/distinctExecutions.*?<v>1<\/v>/)
  for (const worker of [employee, person]) {
    const view = await daily(date, { employeeId: worker })
    expect(view.rows).toHaveLength(1)
    expect(view.rows[0]).toContain(sessionId)
    expect(view.rows).toEqual(book.rows)
  }
}, 15000)
