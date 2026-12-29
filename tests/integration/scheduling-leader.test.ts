import { expect, it } from 'vitest'
import { auth, db, id, post, runtime, sessionFor } from './clinic-api.js'
import { prepare, windowKey } from './scheduling-fixture.js'

it('preserves queue age on a Leader wait, rejects undocumented bypass and commits a documented exception only once', async () => {
  const lead = await sessionFor('leader', 'TEAM_LEAD')
  const first = await prepare(),
    second = await prepare()
  const read = async () => (await auth(post('/dispatch/evaluate')).send({}).expect(200)).body.value
  const info = async () =>
    (await runtime.query('SELECT version,bypass_count,queued_for_bed_at FROM visits WHERE id=$1', [first])).rows[0]
  const original = await info(),
    initial = await read()
  const wait = (until: number, actor = lead, reason = 'Xét lại') =>
    actor(post('/visits/' + first + '/wait'))
      .set('Idempotency-Key', id())
      .send({
        reason,
        expectedConfigVersion: initial.configVersion,
        expectedRecoveryEpoch: db.epoch,
        data: { revision: initial.revision, windowKey, expectedVersion: original.version, reviewAt: until }
      })
  await wait(Date.now() + 20000, auth, '').expect(422)
  await wait(Date.now() - 1).expect(422)
  await wait(Date.now() + 3600000).expect(422)
  await wait(Date.now() + 20000, lead, ' ').expect(422)
  expect(await info()).toEqual(original)
  await wait(Date.now() + 20000).expect(200)
  expect((await info()).queued_for_bed_at).toEqual(original.queued_for_bed_at)
  const current = await read()
  expect(current.proposal).toBeNull()
  expect(current.skipped).toContainEqual({ visit: first, reason: 'WAIT_REVIEW' })
  expect((await runtime.query('SELECT FROM resource_reservations')).rowCount).toBe(0)
  const later = { ...initial.proposal.schedule[0], visit: second }
  const item = (await runtime.query('SELECT ordered_items FROM treatment_orders WHERE visit_id=$1', [second])).rows[0]
    .ordered_items[0]
  later.parts = later.parts.map((p: object) => ({ ...p, item: item.orderItemId }))
  const key = id()
  const send = (exceptions: object[], actor = lead, reason = 'Xếp tay') =>
    actor(post('/dispatch/commit'))
      .set('Idempotency-Key', key)
      .send({
        reason,
        expectedConfigVersion: current.configVersion,
        expectedRecoveryEpoch: db.epoch,
        data: {
          windowKey,
          revision: current.revision,
          mode: current.mode,
          asOf: current.asOf,
          source: 'MANUAL_OVERRIDE',
          expected: current.expected,
          schedule: [
            {
              ...later,
              start: current.asOf,
              treatmentEnd: later.treatmentEnd + current.asOf - later.start,
              release: later.release + current.asOf - later.start,
              parts: later.parts.map((p: { start: number; end: number; busyUntil: number }) => ({
                ...p,
                start: p.start + current.asOf - later.start,
                end: p.end + current.asOf - later.start,
                busyUntil: p.busyUntil + current.asOf - later.start
              }))
            }
          ],
          exceptions
        }
      })
  await send([]).expect(409)
  const exceptions = [{ earlier: first, later: second, reason: 'Xác nhận ngoại lệ' }]
  await send(exceptions, auth, '').expect(422)
  await send(exceptions, lead, ' ').expect(422)
  await send(exceptions).expect(200)
  await send(exceptions).expect(200)
  expect((await info()).bypass_count).toBe(1)
  expect((await runtime.query('SELECT visit_id FROM treatment_sessions')).rows).toEqual([{ visit_id: second }])
}, 15000)
