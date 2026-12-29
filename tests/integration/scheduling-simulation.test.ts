import { createHash } from 'node:crypto'
import { expect, it } from 'vitest'
import { auth, id, post, runtime, sessionFor } from './clinic-api.js'
import { at, demand, fixture, staff } from '../unit/scheduling-fixture.js'

it('only runs synthetic paired simulations with reproducible hashes and no live allocation', async () => {
  const front = await sessionFor('front', 'TEAM_LEAD')
  const visits = ['S1', 'S2'].map((id) => ({ ...demand(id), patient: id, orderId: id }))
  const snapshot = fixture(visits, 17)
  snapshot.beds = [...snapshot.beds, { ...snapshot.beds[0]!, id: 'G2' }]
  snapshot.policy.budgetMs = 2000
  const before = { dataset: 'SYNTHETIC', seed: 'trial', snapshot, horizon: at(17) }
  const after = { ...before, snapshot: { ...snapshot, employees: [staff('A'), staff('B')] } }
  const run = () => auth(post('/simulations/run'))
  const compare = () => auth(post('/simulations/compare'))
  await front(post('/simulations/run')).send(before).expect(200)
  await run()
    .send({ ...before, dataset: 'ACTUAL' })
    .expect(422)
  await run()
    .send({ ...before, snapshot: { ...snapshot, queue: [{ ...visits[0], patient: id() }] } })
    .expect(422)
  await run()
    .send({ ...before, snapshot: { ...snapshot, policy: { ...snapshot.policy, budgetMs: 2001 } } })
    .expect(422)
  await run()
    .send({ ...before, horizon: at(18) })
    .expect(422)
  const solo = (await run().send(before).expect(200)).body.value
  const pair = (await compare().send({ before, after }).expect(200)).body.value
  expect(solo).toEqual(pair.before)
  const hash = createHash('sha256')
    .update(
      JSON.stringify({
        dataset: solo.manifest.dataset,
        seed: solo.manifest.seed,
        snapshot: solo.manifest.snapshot,
        horizon: solo.manifest.horizon
      })
    )
    .digest('hex')
  expect(solo.manifest.inputHash).toBe(hash)
  expect(pair.after.manifest.inputHash).not.toBe(hash)
  expect(pair.comparison).toMatchObject({ completedDelta: 1, waitingDelta: -17 * 60000 })
  await compare()
    .send({ before, after: { ...after, horizon: at(16) } })
    .expect(422)
  const policy = { ...snapshot.policy, tieBreakMode: 'BALANCE_LOAD' }
  const balanced = { ...before, snapshot: { ...snapshot, configVersion: snapshot.configVersion + 1, policy } }
  await compare().send({ before, after: balanced }).expect(200)
  await compare()
    .send({ before, after: { ...balanced, snapshot: { ...balanced.snapshot, employees: after.snapshot.employees } } })
    .expect(422)
  await compare()
    .send({ before, after: { ...balanced, snapshot: { ...balanced.snapshot, policy: { ...policy, cleanup: 10 } } } })
    .expect(422)
  for (const table of ['resource_reservations', 'visits', 'treatment_sessions', 'treatment_session_steps']) {
    expect((await runtime.query('SELECT FROM ' + table)).rowCount).toBe(0)
  }
}, 15000)
