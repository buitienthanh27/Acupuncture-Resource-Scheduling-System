import { expect, it } from 'vitest'
import { ReadStartup } from '../../src/backend/application/use-cases/system/startup.js'
import { api, auth, auto, db, id, post, runtime, sessionFor, startup } from './clinic-api.js'
import { prepare, windowKey } from './scheduling-fixture.js'

it('DSP-16 a due wait survives startup and a mode change, respects crash suspension and preserves the original queue', async () => {
  const lead = await sessionFor('timer', 'TEAM_LEAD')
  const visit = await prepare()
  const board = async () => (await auth(api.get('/api/v1/dispatch/board')).expect(200)).body.value
  const run = () => auto.execute(new AbortController().signal, true)
  const initial = await board()
  const request = (b: typeof initial, data: object) => ({
    expectedRecoveryEpoch: db.epoch,
    expectedConfigVersion: b.configVersion,
    reason: 'Test',
    data: { windowKey, revision: b.revision, ...data }
  })
  const reviewAt = Date.now() + 60000
  await lead(post('/visits/' + visit + '/wait'))
    .set('Idempotency-Key', id())
    .send(request(initial, { reviewAt, expectedVersion: initial.visits[0].version }))
    .expect(200)
  expect(await run()).toContain(reviewAt)
  const held = await board()
  expect(held.visits[0]).toMatchObject({ waitUntil: reviewAt, queued: initial.visits[0].queued })
  await auth(api.patch('/api/v1/dispatch/mode'))
    .set('Idempotency-Key', id())
    .send(request(held, { mode: 'AUTO_ASSIGN' }))
    .expect(200)
  expect(await run()).toContain(reviewAt)
  const crash = new ReadStartup(async () => true, startup, true)
  expect(await crash.read()).toEqual({ status: 'READY' })
  crash.cancel()
  // Move only the review timestamp to a point after queue entry but before now.
  await db.pool.query("UPDATE visits SET wait_review_at=queued_for_bed_at+interval '1 millisecond' WHERE id=$1", [
    visit
  ])
  await run()
  const resumed = await board()
  expect(resumed.autoResumeRequired).toBe(true)
  expect(resumed.visits[0].queued).toBe(initial.visits[0].queued)
  expect((await runtime.query('SELECT FROM resource_reservations')).rowCount).toBe(0)
  await auth(post('/dispatch/resume-auto')).set('Idempotency-Key', id()).send(request(resumed, {})).expect(200)
  await run()
  const final = await board()
  expect(final.active).toMatchObject([{ visit, source: 'AUTO_ASSIGN', status: 'RESERVED', contact: false }])
  expect(final.visits[0].queued).toBe(initial.visits[0].queued)
}, 15000)
