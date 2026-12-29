import { expect, it } from 'vitest'
import { ReadStartup } from '../../src/backend/application/use-cases/system/startup.js'
import { api, auth, auto, db, id, post, runtime, sessionFor, startup } from './clinic-api.js'
import { prepare, windowKey } from './scheduling-fixture.js'

async function command(path: string, data: object, authenticated: typeof auth = auth) {
  const {
    rows: [state]
  } = await runtime.query('SELECT config_version,board_revision FROM clinic_operational_state')
  const r = path === 'mode' ? api.patch('/api/v1/dispatch/mode') : post('/dispatch/' + path)
  return authenticated(r)
    .set('Origin', 'https://127.0.0.1:4100')
    .set('Idempotency-Key', id())
    .send({
      expectedConfigVersion: state.config_version,
      expectedRecoveryEpoch: db.epoch,
      reason: 'Test',
      data: { windowKey, revision: state.board_revision, ...data }
    })
}

it('suspends Auto across role or mode changes after crash, enforces recovery, then assigns once as SYSTEM while paused', async () => {
  const visit = await prepare()
  const front = await sessionFor('front', 'TEAM_LEAD')
  await front(post('/auth/logout')).expect(204)
  const count = async () => (await runtime.query('SELECT FROM treatment_sessions WHERE visit_id=$1', [visit])).rowCount
  const run = () => auto.execute(new AbortController().signal)
  await run()
  expect(await count()).toBe(0)
  expect((await command('mode', { mode: 'AUTO_ASSIGN' }, front)).status).toBe(401)
  expect((await command('mode', { mode: 'AUTO_ASSIGN' })).status).toBe(200)
  await db.pool.query("UPDATE clinic_operational_state SET intake_gate_status='PAUSED'")
  const crash = new ReadStartup(async () => true, startup, true)
  expect(await crash.read()).toEqual({ status: 'READY' })
  crash.cancel()
  const clean = new ReadStartup(async () => true, startup, false)
  expect(await clean.read()).toEqual({ status: 'READY' })
  expect((await startup.inspect(new AbortController().signal)).autoResumeRequired).toBe(true)
  clean.cancel()
  await run()
  expect(await count()).toBe(0)
  expect((await command('mode', { mode: 'RECOMMEND_ONLY' })).status).toBe(200)
  expect((await command('mode', { mode: 'AUTO_ASSIGN' })).status).toBe(200)
  expect((await command('resume-auto', {}, front)).status).toBe(401)
  await run()
  expect(await count()).toBe(0)
  await db.pool.query('UPDATE clinic_operational_state SET recovery_review_required=true')
  await expect(run()).rejects.toThrow('RECOVERY_REQUIRED')
  expect((await command('resume-auto', {})).status).not.toBe(200)
  await db.pool.query('UPDATE clinic_operational_state SET recovery_review_required=false')
  const attempts = await Promise.all([command('resume-auto', {}), command('resume-auto', {})])
  expect(attempts.map((r) => r.status).sort()).toEqual([200, 409])
  expect((await startup.inspect(new AbortController().signal)).autoResumeRequired).toBe(false)
  expect(await count()).toBe(0)
  for (const role of ['ADMIN', 'TEAM_LEAD']) {
    const active = await sessionFor('desk' + role.toLowerCase().replace('_', ''), role)
    const restart = new ReadStartup(async () => true, startup, true)
    expect(await restart.read()).toEqual({ status: 'READY' })
    restart.cancel()
    expect((await command('resume-auto', {}, active)).status).toBe(200)
    expect(await count()).toBe(0)
  }
  await db.pool.query('UPDATE user_sessions SET revoked_at=clock_timestamp()')
  await run()
  await run()
  expect(await count()).toBe(1)
  expect((await runtime.query('SELECT status,dispatch_source,actual_started_at FROM treatment_sessions')).rows).toEqual(
    [{ status: 'RESERVED', dispatch_source: 'AUTO_ASSIGN', actual_started_at: null }]
  )
  expect(
    (await runtime.query("SELECT actor_kind,actor_user_id FROM audit_logs WHERE action_code='DISPATCH_AUTO'")).rows
  ).toEqual([{ actor_kind: 'SYSTEM', actor_user_id: null }])
}, 20000)
