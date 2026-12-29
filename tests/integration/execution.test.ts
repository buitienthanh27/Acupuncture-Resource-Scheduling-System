import { expect, it } from 'vitest'
import { id, runtime, sessionFor, operator } from './clinic-api.js'
import { employee } from './scheduling-fixture.js'
import { advance, board, reserve, simulateTime } from './execution-fixture.js'

it('EXE-02/03/05 contact, actual phases, closeout, explicit turnover and one durable count', async () => {
  const { visit, sessionId, bed, command, segment, steps } = await reserve()
  const desk = await sessionFor('coord', 'TEAM_LEAD')
  const key = id()
  const contact = () => command(bed + 'contact', 1, {}, key, desk).expect(200)
  const [one, two] = await Promise.all([contact(), contact()])
  expect(one.body).toEqual(two.body)
  await command(bed + 'verify-unused', 2).expect(409)
  const start = steps[0] + 'start'
  await command(start, 1, { employeeId: employee }).expect(409)
  await command(start, 2, { employeeId: id() }).expect(409)
  await command(start, 2, { employeeId: employee, effectiveAt: Date.now() + 60000 }).expect(409)
  simulateTime()
  let v = 2
  for (const step of steps) {
    const result = await command(step + 'start', v++, { employeeId: employee })
    expect(result.status, 'v' + v + ' ' + JSON.stringify(result.body)).toBe(200)
    const live = (await board()).active.find((x: { id: string }) => x.id === sessionId)
    expect(live).toMatchObject({ version: v, contact: true, status: 'IN_PROGRESS' })
    expect(live.steps.some((s: { status: string }) => s.status === 'IN_PROGRESS')).toBe(true)
    await command('finish-treatment', v).expect(409)
    advance(v === 5 ? 20 : 3)
    await command(step + 'complete', v++, { employeeId: employee }).expect(200)
  }
  expect(steps).toHaveLength(3)
  const rows = await runtime.query('SELECT * FROM treatment_session_steps WHERE session_id=$1', [sessionId])
  expect(new Set(rows.rows.map((x) => x.procedure_execution_id)).size).toBe(1)
  for (const row of rows.rows) {
    expect(row.confirmed_by_user_id).toBe(operator)
    expect(row.effective_segments.some((p: { employeeId?: string }) => p.employeeId === employee)).toBe(true)
  }
  await command('finish-treatment', v++).expect(200)
  await command(bed + 'vacate', v++, { startCleanup: true, employeeId: employee }).expect(200)
  await command('confirm-cleanup', v, { reservationId: segment }).expect(409)
  const progress = async () =>
    (
      await runtime.query(
        `SELECT v.status,v.counted_in_course,c.completed_sessions
    FROM visits v JOIN treatment_courses c ON c.id=v.course_id WHERE v.id=$1`,
        [visit]
      )
    ).rows[0]
  expect(await progress()).toMatchObject({ completed_sessions: 0, counted_in_course: true })
  expect((await board()).active[0].status).toBe('AWAITING_CLEANUP')
  advance(2)
  const once = id()
  const clean = () => command('confirm-cleanup', v, { reservationId: segment }, once).expect(200)
  const confirmations = await Promise.all([clean(), clean()])
  expect(confirmations[1].body).toEqual(confirmations[0].body)
  await command('confirm-cleanup', v + 1, { reservationId: segment }).expect(409)
  expect(await progress()).toMatchObject({ status: 'COMPLETED', completed_sessions: 1, counted_in_course: true })
  expect((await board()).active).toHaveLength(0)
}, 18000)
