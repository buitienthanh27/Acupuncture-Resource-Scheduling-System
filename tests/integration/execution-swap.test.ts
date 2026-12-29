import { expect, it } from 'vitest'
import { db, runtime } from './clinic-api.js'
import { employee } from './scheduling-fixture.js'
import { advance, board, reserve, simulateTime } from './execution-fixture.js'

it('EXE-04/07 swapping a machine at the bed retains the old run and requires approval before resuming', async () => {
  const { command, steps, bedId } = await reserve()
  simulateTime()
  const worker = { employeeId: employee }
  await command(steps[0] + 'start', 1, worker).expect(200)
  advance(5)
  await command(steps[0] + 'complete', 2, worker).expect(200)
  await command(steps[1] + 'start', 3, worker).expect(200)
  advance(1)
  const phase = async () => (await board()).active[0].steps[1]
  const step = await phase()
  const portable = (
    await runtime.query("SELECT id FROM machines WHERE mobility_mode='PORTABLE_POOL' AND id<>$1 LIMIT 1", [
      step.machine
    ])
  ).rows[0].id
  const swap = () => command('swap-machine', 4, { machineId: step.machine, replacementId: portable, stepId: step.id })
  await swap().expect(409)
  expect((await phase()).status).toBe('IN_PROGRESS')
  await db.pool.query('UPDATE machines SET current_bed_id=$1,storage_zone=NULL WHERE id=$2', [bedId, portable])
  await swap().expect(200)
  const paused = await phase()
  expect(paused).toMatchObject({ status: 'PAUSED', machine: portable, execution: step.execution })
  advance(1)
  const resume = { ...worker, pauseId: paused.pauseId }
  await command(steps[1] + 'resume', 5, resume).expect(409)
  await command(steps[1] + 'resume-approval', 5, { ...resume, source: 'Test' }).expect(200)
  await command(steps[1] + 'resume', 6, resume).expect(200)
  const after = await phase()
  expect(
    after.segments
      .filter((x: { kind: string }) => x.kind === 'MACHINE_RUN')
      .map((x: { machineId: string }) => x.machineId)
  ).toEqual([step.machine, portable])
  expect(after.execution).toBe(step.execution)
  expect(
    (await runtime.query('SELECT admin_status FROM machines WHERE id=$1', [step.machine])).rows[0].admin_status
  ).toBe('MAINTENANCE')
}, 15000)
