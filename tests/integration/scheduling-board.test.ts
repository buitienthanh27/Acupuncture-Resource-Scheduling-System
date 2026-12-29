import { expect, it } from 'vitest'
import { api, auth, db, id, post, runtime, sessionFor } from './clinic-api.js'
import { prepare, employee } from './scheduling-fixture.js'

it('binds the board to its actor and rechecks the actual roster, priority and clock for manual selection', async () => {
  const first = await prepare(),
    second = await prepare()
  const front = await sessionFor('agent', 'TEAM_LEAD')
  const read = () => api.get('/api/v1/dispatch/board')
  const view = (await front(read()).expect(200)).body.value
  expect(view.visits.map((v: { id: string }) => v.id)).toEqual([first, second])
  expect(view.visits[0]).not.toHaveProperty('phoneTail')
  expect(view.visits[0].items[0].name).toBeTruthy()
  expect(view.packages.length).toBeGreaterThan(0)
  const regular = (await auth(post('/dispatch/evaluate')).send({}).expect(200)).body.value
  const bed = regular.proposal.schedule[0].bed
  const manual = { visit: second, bed, employee, monitor: null, closer: null, mover: null, machine: null }
  const preview = () => auth(post('/dispatch/evaluate')).send({ manual })
  await front(post('/dispatch/evaluate')).send({ manual }).expect(200)
  const r = (await preview().expect(200)).body.value
  expect(r.earlier).toEqual([first])
  expect(r.signature).toBeNull()
  expect(r.proposal.schedule[0]).toMatchObject({ visit: second, bed })
  const commit = () =>
    auth(post('/dispatch/commit'))
      .set('Idempotency-Key', id())
      .send({
        expectedConfigVersion: r.configVersion,
        expectedRecoveryEpoch: db.epoch,
        reason: 'Test',
        data: { ...r.proposal, source: 'MANUAL_OVERRIDE' }
      })
  await commit().expect(409)
  await db.pool.query("UPDATE employees SET duty_status='OFF_DUTY' WHERE id=$1", [employee])
  await preview().expect(409)
  expect((await runtime.query('SELECT FROM treatment_sessions')).rowCount).toBe(0)
  expect((await auth(read()).expect(200)).body.value.actorId).not.toBe(view.actorId)
}, 15000)
