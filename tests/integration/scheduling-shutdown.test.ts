import { expect, it } from 'vitest'
import { ReadStartup } from '../../src/backend/application/use-cases/system/startup.js'
import { api, auto, auth, db, id, loop, post, runtime, sessionFor, startup } from './clinic-api.js'
import { prepare, windowKey } from './scheduling-fixture.js'

it('DSP-05/06 ignores absent sessions, drains the in-flight commit, and does not replay on restart', async () => {
  const visit = await prepare()
  const credentials = id()
  const lead = await sessionFor('newshift', 'TEAM_LEAD', credentials)
  const view = () => api.get('/api/v1/dispatch/board')
  const count = async () => (await runtime.query('SELECT FROM treatment_sessions')).rowCount
  const run = () => auto.execute(new AbortController().signal)
  const board = (await lead(view()).expect(200)).body.value
  await auth(post('/auth/logout')).send({}).expect(204)
  await auth(view()).expect(401)
  await run()
  expect(await count()).toBe(0)
  const other = (await lead(view()).expect(200)).body.value
  expect(other.mode).toBe('RECOMMEND_ONLY')
  const snap = (await runtime.query('SELECT active_window_snapshot AS s FROM clinic_operational_state')).rows[0].s
  await db.pool.query(`UPDATE clinic_operational_state SET dispatch_mode='AUTO_ASSIGN',intake_gate_status='PAUSED',
    active_window_snapshot=NULL,active_window_key=NULL`)
  await expect(run()).rejects.toThrow('OUTSIDE_WINDOW')
  await db.pool.query('UPDATE clinic_operational_state SET active_window_snapshot=$1,active_window_key=$2', [
    { ...snap, end: Date.now() - 1000, cutoff: Date.now() - 2000 },
    windowKey
  ])
  await expect(run()).rejects.toThrow('OUTSIDE_WINDOW')
  expect(await count()).toBe(0)
  await db.pool.query('UPDATE clinic_operational_state SET active_window_snapshot=$1', [snap])
  await db.pool.query("UPDATE user_sessions SET last_seen_at=now()-interval '31 min'")
  await lead(view()).expect(401)
  const blocker = await db.pool.connect()
  try {
    // Pause the real writer at the audit INSERT, after sessions, holds and revision.
    await blocker.query('BEGIN')
    await blocker.query('LOCK TABLE audit_logs IN SHARE MODE')
    loop.start()
    await expect
      .poll(
        async () =>
          (
            await blocker.query(`SELECT EXISTS(SELECT FROM pg_locks
      WHERE pg_backend_pid()=ANY(pg_blocking_pids(pid))) AS waiting`)
          ).rows[0].waiting,
        { timeout: 4000 }
      )
      .toBe(true)
    expect(await count()).toBe(0)
    const stopping = loop.stop()
    expect(stopping).toBeDefined()
    loop.changed()
    await blocker.query('COMMIT')
    await stopping
  } finally {
    blocker.release(true)
    await loop.stop()
  }
  const stored = async () =>
    (
      await runtime.query(`SELECT id,visit_id,status,actual_started_at,dispatch_source,version
    FROM treatment_sessions`)
    ).rows
  const original = await stored()
  expect(original).toMatchObject([
    { visit_id: visit, status: 'RESERVED', actual_started_at: null, dispatch_source: 'AUTO_ASSIGN' }
  ])
  for (const unclean of [true, false]) {
    const restart = new ReadStartup(async () => true, startup, unclean)
    expect(await restart.read()).toEqual({ status: 'READY' })
    restart.cancel()
    await run()
    expect((await startup.inspect(new AbortController().signal)).autoResumeRequired).toBe(true)
    expect(await stored()).toEqual(original)
  }
  // A new sign-in can see the committed assignment, but cannot start treatment by resuming Auto.
  const login = await post('/auth/login').send({ username: 'newshift', password: credentials }).expect(200)
  const cookie = login.get('Set-Cookie')![0]!.split(';')[0]!
  const after = (await view().set('Cookie', cookie).expect(200)).body.value
  expect(after.recoveryEpoch).toBe(board.recoveryEpoch)
  expect(after.active).toMatchObject([{ visit, status: 'RESERVED' }])
  const key = id()
  const resume = () =>
    post('/dispatch/resume-auto')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', login.body.csrfToken)
      .set('Idempotency-Key', key)
      .send({
        expectedConfigVersion: after.configVersion,
        expectedRecoveryEpoch: after.recoveryEpoch,
        reason: 'Đã đối chiếu',
        data: { windowKey, revision: after.revision }
      })
  const accepted = await resume().expect(200)
  expect((await resume().expect(200)).body).toEqual(accepted.body)
  await run()
  expect(await stored()).toEqual(original)
  expect(
    (await runtime.query("SELECT actor_kind,actor_user_id FROM audit_logs WHERE action_code='DISPATCH_AUTO'")).rows
  ).toEqual([{ actor_kind: 'SYSTEM', actor_user_id: null }])
}, 18000)
