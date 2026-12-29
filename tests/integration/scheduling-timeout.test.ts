import { expect, it, vi } from 'vitest'
import { SchedulingExecutor } from '../../src/backend/infrastructure/workers/scheduling/executor.js'
import { auto, auth, db, id, post, runtime } from './clinic-api.js'
import { prepare } from './scheduling-fixture.js'

it('DSP-17 limited Recommend waits for approval, switching to Auto leaves one commit path and one SYSTEM record', async () => {
  await prepare()
  const delayed = new SchedulingExecutor(1, new URL('./fixtures/scheduling-stalled.mjs', import.meta.url))
  const run = delayed.run.bind(delayed)
  const spy = vi.spyOn(SchedulingExecutor.prototype, 'run').mockImplementation(run)
  try {
    const read = async () => (await auth(post('/dispatch/evaluate')).send({}).expect(200)).body.value
    const plan = await read()
    expect(plan.termination).toBe('BEST_FOUND_TIME_LIMIT')
    expect(plan.signature).toBeTruthy()
    expect(plan.proposal.schedule).toHaveLength(1)
    expect((await runtime.query('SELECT FROM resource_reservations')).rowCount).toBe(0)
    await db.pool.query("UPDATE clinic_operational_state SET dispatch_mode='AUTO_ASSIGN'")
    await auth(post('/dispatch/commit'))
      .set('Idempotency-Key', id())
      .send({
        expectedConfigVersion: plan.configVersion,
        expectedRecoveryEpoch: db.epoch,
        reason: 'Test',
        data: { ...plan.proposal, signature: plan.signature, source: 'RECOMMENDED_APPROVED' }
      })
      .expect(409)
    const automatic = await read()
    expect(automatic.termination).toBe('BEST_FOUND_TIME_LIMIT')
    expect(automatic.proposal).toBeNull()
    expect(automatic.signature).toBeNull()
    expect((await runtime.query('SELECT FROM resource_reservations')).rowCount).toBe(0)
    const entered = Promise.withResolvers<void>()
    spy.mockImplementationOnce((job, signal) => {
      const result = run(job, signal)
      entered.resolve()
      return result
    })
    const pending = auto.execute(new AbortController().signal)
    await entered.promise
    await db.pool.query(
      "UPDATE clinic_operational_state SET dispatch_mode='RECOMMEND_ONLY',board_revision=board_revision+1"
    )
    await expect(pending).rejects.toThrow('STALE_REVISION')
    expect((await runtime.query('SELECT FROM resource_reservations')).rowCount).toBe(0)
    await db.pool.query(
      "UPDATE clinic_operational_state SET dispatch_mode='AUTO_ASSIGN',board_revision=board_revision+1"
    )
    await auto.execute(new AbortController().signal)
    await auto.execute(new AbortController().signal)
    expect(
      (await runtime.query('SELECT status,actual_started_at,dispatch_source FROM treatment_sessions')).rows
    ).toEqual([{ status: 'RESERVED', actual_started_at: null, dispatch_source: 'AUTO_ASSIGN' }])
    expect((await runtime.query("SELECT actor_kind FROM audit_logs WHERE action_code='DISPATCH_AUTO'")).rows).toEqual([
      { actor_kind: 'SYSTEM' }
    ])
  } finally {
    spy.mockRestore()
  }
}, 20000)
