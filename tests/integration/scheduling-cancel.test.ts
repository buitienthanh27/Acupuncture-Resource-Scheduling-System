import { expect, it, vi } from 'vitest'
import { SchedulingExecutor } from '../../src/backend/infrastructure/workers/scheduling/executor.js'
import { api, auth, db, post, runtime } from './clinic-api.js'
import { medic, packageId, prepare } from './scheduling-fixture.js'
import { at, demand, fixture } from '../unit/scheduling-fixture.js'

const forecast = '/dispatch/shift-capacity/evaluate'
it('DSP-11/SIM-04 aborts a running HTTP job, leaves the board responsive and releases its only worker', async () => {
  await prepare()
  const profile = { mix: [{ packageId, weight: 1 }], initialExamRatio: 0 }
  const snapshot = fixture([{ ...demand('S1'), patient: 'S1', orderId: 'S1' }], 17)
  snapshot.policy.budgetMs = 2000
  const scenario = { dataset: 'SYNTHETIC', seed: 'trial', snapshot, horizon: at(17) }
  // Delay the final worker message only. The ordinary HTTP connection, abort propagation,
  // PG snapshot, worker capacity and termination code all run as in the app.
  const pool = new SchedulingExecutor(1, new URL('./fixtures/scheduling-stalled.mjs', import.meta.url))
  const run = pool.run.bind(pool)
  const spy = vi.spyOn(SchedulingExecutor.prototype, 'run')
  try {
    for (const [path, body] of [
      [forecast, { profile }],
      ['/simulations/compare', { before: scenario, after: scenario }]
    ] as const) {
      const entered = Promise.withResolvers<AbortSignal>(),
        ended = Promise.withResolvers<unknown>()
      spy.mockImplementation(run).mockImplementationOnce((job, signal) => {
        const pending = run(job, signal)
        entered.resolve(signal)
        void pending.then(ended.resolve, ended.resolve)
        return pending
      })
      const req = auth(post(path)).send(body)
      req.end(() => {})
      const signal = await entered.promise
      expect(signal.aborted).toBe(false)
      await auth(api.get('/api/v1/dispatch/board')).expect(200)
      const busy = await auth(post(forecast)).send({ profile }).expect(503)
      expect(busy.body.error.code).toBe('DISPATCH_BUSY')
      req.abort()
      expect(await ended.promise).toMatchObject({ code: 'CANCELLED' })
      expect(signal.aborted).toBe(true)
    }
  } finally {
    spy.mockRestore()
  }
  await auth(post(forecast)).send({ profile }).expect(200)
  await auth(post('/simulations/run')).send(scenario).expect(200)
  expect((await runtime.query('SELECT FROM resource_reservations')).rowCount).toBe(0)
}, 15000)

it('DSP-11 returns the snapshot revision and unknown detail on clinical hold, without reserving', async () => {
  const visit = await prepare()
  const read = () => auth(post(forecast)).send({ profile: null }).expect(200)
  await medic(post(forecast)).send({ profile: null }).expect(200)
  const previous = (await read()).body.value
  await db.pool.query(
    'UPDATE patients SET history_review_required=true WHERE id=(SELECT patient_id FROM visits WHERE id=$1)',
    [visit]
  )
  await db.pool.query('UPDATE clinic_operational_state SET board_revision=board_revision+1')
  const next = (await read()).body.value
  expect(next.revision).not.toBe(previous.revision)
  expect(next.unknown).toBe(1)
  expect(next.details).toContainEqual({ visit, start: null, release: null, status: 'UNKNOWN' })
  expect(next.additionalNew).toBeNull()
  expect((await runtime.query('SELECT FROM resource_reservations')).rowCount).toBe(0)
}, 15000)
