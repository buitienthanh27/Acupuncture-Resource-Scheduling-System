import { daily } from './report-fixture.js'
import { it, expect } from 'vitest'
import { db, runtime, id, api, sessionFor } from './clinic-api.js'
import { employee } from './scheduling-fixture.js'
import { advance, simulateTime, board, reserve } from './execution-fixture.js'

it('EXE-07/10 monitor gap, fault, transfer checks the destination and keeps the old bed unavailable after cleanup', async () => {
  const { command, steps, bed, bedId, sessionId } = await reserve()
  const worker = { employeeId: employee }
  const current = async () => (await board()).active[0]
  simulateTime()
  await command(steps[0] + 'start', 1, worker).expect(200)
  advance(3)
  await command(steps[0] + 'complete', 2, worker).expect(200)
  await command(steps[1] + 'start', 3, worker).expect(200)
  advance(2)
  const s = (await current()).steps[1]
  await command('incidents', 4, { stepId: s.id, incident: 'MONITOR', ...worker }).expect(200)
  const other = (await runtime.query('SELECT id FROM employees WHERE id<>$1 LIMIT 1', [employee])).rows[0].id
  await command(steps[1] + 'handoff', 5, { ...worker, recipientId: other }).expect(409)
  expect((await current()).steps[1].employee).toBeNull()
  await command(steps[1] + 'handoff', 5, { ...worker, recipientId: employee }).expect(200)
  await command('incidents', 6, { incident: 'MACHINE', machineId: s.machine, stepId: s.id }).expect(200)
  expect((await current()).steps[1].status).toBe('PAUSED')
  await command('swap-machine', 7, { machineId: s.machine, stepId: s.id, replacementId: s.machine }).expect(409)
  await command('incidents', 7, { incident: 'BED' }).expect(200)
  const snapshot = await board()
  for (const role of ['TEAM_LEAD', 'ADMIN']) {
    const desk = await sessionFor(role.toLowerCase(), role)
    const result = (await desk(api.get('/api/v1/dispatch/board')).expect(200)).body.value
    expect(result.active[0].incidents).toEqual(snapshot.active[0].incidents)
    expect(result.active[0].incidents.map((x: { kind: string }) => x.kind)).toEqual(['MONITOR', 'MACHINE', 'BED'])
  }
  const replacement = snapshot.machines.find(
    (m: { location: string; admin: string }) => m.location && m.location !== bedId && m.admin === 'ACTIVE'
  )
  const target = snapshot.beds.find((b: { id: string }) => b.id === replacement.location)
  const incidentId = snapshot.active[0].incidents.at(-1).id
  const dest = { targetBedId: target.id, targetVersion: target.version, incidentId, ...worker }
  const transfer = { ...dest, replacementId: replacement.id }
  await command('transfer-bed', 8, transfer).expect(409)
  await command('transfer-approval', 8, { ...dest, source: 'Clinical test' }).expect(200)
  await db.pool.query("UPDATE beds SET operational_status='RESERVED' WHERE id=$1", [target.id])
  const refused = await command('transfer-bed', 9, transfer).expect(409)
  expect(refused.body.error.code).toBe('BED_NOT_READY')
  expect((await current()).beds).toHaveLength(1)
  await db.pool.query("UPDATE beds SET operational_status='READY',version=version+1 WHERE id=$1", [target.id])
  const latest = { ...transfer, targetVersion: target.version + 1 }
  await command('transfer-bed', 9, latest).expect(409)
  await command('transfer-approval', 9, {
    ...dest,
    targetVersion: latest.targetVersion,
    source: 'Review changed bed'
  }).expect(200)
  advance(1)
  const accepted = await command('transfer-bed', 10, latest)
  expect(accepted.status, JSON.stringify(accepted.body)).toBe(200)
  expect(await current()).toMatchObject({
    id: sessionId,
    bed: target.id,
    steps: expect.arrayContaining([
      expect.objectContaining({ id: s.id, execution: s.execution, status: 'PAUSED', machine: replacement.id })
    ])
  })
  await command(bed + 'start-cleanup', 11, { bedId: target.id, employeeId: other }).expect(200)
  advance(3)
  await command(bed + 'confirm-cleanup', 12, { bedId: target.id }, id()).expect(200)
  const old = (await runtime.query('SELECT admin_status,operational_status FROM beds WHERE id=$1', [bedId])).rows[0]
  expect(old).toEqual({ admin_status: 'MAINTENANCE', operational_status: 'READY' })
  expect((await runtime.query('SELECT completed_sessions FROM treatment_courses')).rows[0].completed_sessions).toBe(0)
  expect((await current()).status).toBe('IN_PROGRESS')
  const done = await command('interrupt', 13, { decision: 'COUNT', bedId: target.id }).expect(200)
  const date = new Date(done.body.value.at + 7 * 3600000).toISOString().slice(0, 10)
  const actual = await daily(date)
  expect(actual.rows).toHaveLength(1)
  expect(actual.rows[0]).toContain(s.execution)
  expect(actual.rows[0]).toContain('INTERRUPTED')
  expect((await daily(date, { employeeId: other })).rows).toHaveLength(0)
}, 18000)
