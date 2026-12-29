import { expect, it } from 'vitest'
import { db, runtime } from './clinic-api.js'
import { employee } from './scheduling-fixture.js'
import { board, reserve } from './execution-fixture.js'

it('EXE-04 amend a reserved order only after cumulative guard and regenerate pending phases on the same bed', async () => {
  await db.pool.query(
    "UPDATE clinic_operational_state SET active_window_snapshot=jsonb_set(active_window_snapshot,'{end}',to_jsonb($1::bigint))",
    [Date.now() + 7200000]
  )
  const { command, sessionId, bedId, steps } = await reserve()
  const version = (await runtime.query('SELECT procedure_version_id AS id FROM treatment_session_steps LIMIT 1'))
    .rows[0].id
  const data = { orderVersion: 1, employeeId: employee, source: 'Review', appendVersionIds: [version] }
  const cap = (await runtime.query('SELECT max_procedure_uses FROM scheduling_policies WHERE is_active')).rows[0]
    .max_procedure_uses
  const denied = await command('amend-order', 1, { ...data, appendVersionIds: Array(cap).fill(version) })
  expect(denied.body.error.code).toBe('PROCEDURE_LIMIT')
  expect((await board()).active[0].version).toBe(1)
  const response = await command('amend-order', 1, data)
  expect(response.status, JSON.stringify(response.body)).toBe(200)
  const active = (await board()).active[0]
  expect(active).toMatchObject({ id: sessionId, bed: bedId, version: 2 })
  const pending = active.steps.filter((s: { status: string }) => s.status === 'PLANNED')
  expect(pending).toHaveLength(6)
  expect(new Set(pending.map((s: { execution: string }) => s.execution)).size).toBe(2)
  await command(steps[0] + 'start', 2, { employeeId: employee }).expect(409)
  await command('steps/' + pending[0].id + '/start', 2, { employeeId: pending[0].employee }).expect(200)
  const remove = (item: string) =>
    command('amend-order', 3, { ...data, appendVersionIds: [], orderVersion: 2, removeItemIds: [item] })
  await remove(pending[0].item).expect(422)
  const mutate = async (depends: string[]) =>
    db.pool.query("UPDATE treatment_orders SET ordered_items=jsonb_set(ordered_items,'{0,dependsOn}',$1::jsonb)", [
      JSON.stringify(depends)
    ])
  await mutate([pending[3].item])
  await remove(pending[3].item).expect(409)
  await mutate([])
  await remove(pending[3].item).expect(200)
  const actual = (await board()).active[0].steps.filter((s: { status: string }) => s.status !== 'SKIPPED')
  expect(actual).toHaveLength(3)
  expect(actual[0]).toMatchObject({ status: 'IN_PROGRESS', id: pending[0].id })
}, 15000)
