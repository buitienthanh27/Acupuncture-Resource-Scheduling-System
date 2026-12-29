import { expect, it } from 'vitest'
import { auth, db, id, post, runtime } from './clinic-api.js'
import { medic, packageId, prepare, employee } from './scheduling-fixture.js'
import type { Selection } from '../../src/backend/application/ports/clinical/scheduling.js'

interface Proposal {
  proposal: Omit<Selection, 'source' | 'exceptions'>
  signature: string
  configVersion: number
  revision: string
  epoch: string
}
async function evaluate(): Promise<Proposal> {
  return (await auth(post('/dispatch/evaluate')).send({}).expect(200)).body.value
}
function commit(r: Proposal, key = id(), reason = 'Duyệt đề xuất') {
  return auth(post('/dispatch/commit'))
    .set('Idempotency-Key', key)
    .send({
      expectedConfigVersion: r.configVersion,
      expectedRecoveryEpoch: r.epoch,
      reason,
      data: { ...r.proposal, signature: r.signature, source: 'RECOMMENDED_APPROVED' }
    })
}

it('checks actor, rejects a forged queue and never writes when forecasting', async () => {
  await medic(post('/dispatch/evaluate')).send({}).expect(200)
  await auth(post('/dispatch/evaluate')).send({ actor: 'SYSTEM', queue: [] }).expect(422)
  const profile = { mix: [{ packageId, weight: 1 }], initialExamRatio: 0 }
  const res = await auth(post('/dispatch/shift-capacity/evaluate')).send({ profile }).expect(200)
  expect(res.body.value).toMatchObject({ waiting: 0, additionalNew: 2, epoch: db.epoch, profile })
  expect((await runtime.query('SELECT FROM resource_reservations')).rowCount).toBe(0)
  await auth(post('/dispatch/shift-capacity/evaluate'))
    .send({ profile: { ...profile, initialExamRatio: -1 } })
    .expect(422)
})

it('revalidates a clinical order, rolls back on failure, commits only once and retains actual bed occupancy', async () => {
  const visit = await prepare()
  const r = await evaluate()
  expect(r.proposal?.schedule.map((p) => p.visit)).toEqual([visit])
  const fake = structuredClone(r)
  fake.proposal.schedule[0]!.parts.pop()
  await commit(fake).expect(409)
  await db.pool.query("UPDATE employees SET duty_status='OFF_DUTY' WHERE id=$1", [employee])
  await commit(r).expect(409)
  await db.pool.query("UPDATE employees SET duty_status='ON_DUTY' WHERE id=$1", [employee])
  await db.pool.query('UPDATE treatment_orders SET version=version+1 WHERE visit_id=$1', [visit])
  await commit(r).expect(409)
  const next = await evaluate()
  const key = id()
  await db.pool.query("ALTER TABLE treatment_session_steps ADD CONSTRAINT test_rollback CHECK(step_kind<>'CLOSEOUT')")
  await commit(next, key).expect(500)
  expect((await runtime.query("SELECT FROM beds WHERE operational_status='RESERVED'")).rowCount).toBe(0)
  expect((await runtime.query('SELECT FROM treatment_sessions')).rowCount).toBe(0)
  expect((await runtime.query('SELECT FROM idempotency_keys WHERE key=$1', [key])).rowCount).toBe(0)
  await db.pool.query('ALTER TABLE treatment_session_steps DROP CONSTRAINT test_rollback')
  const results = await Promise.all([commit(next, key), commit(next, key)])
  expect(results.map((r) => r.status)).toEqual([200, 200])
  expect(results[0]?.body).toEqual(results[1]?.body)
  await commit(next, key, 'Another request').expect(409)
  await commit(next).expect(409)
  expect((await runtime.query('SELECT status FROM treatment_sessions')).rows).toEqual([{ status: 'RESERVED' }])
  expect((await runtime.query("SELECT FROM treatment_session_steps WHERE status='PLANNED'")).rowCount).toBe(3)
  expect(
    (
      await runtime.query(
        "SELECT FROM resource_reservations WHERE reservation_phase='ACTUAL' AND resource_kind='BED' AND upper_inf(occupied_range)"
      )
    ).rowCount
  ).toBe(1)
  expect((await runtime.query("SELECT FROM audit_logs WHERE action_code='DISPATCH_COMMIT'")).rowCount).toBe(1)
}, 15000)
