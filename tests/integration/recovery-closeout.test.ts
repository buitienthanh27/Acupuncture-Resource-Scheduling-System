import { it, expect } from 'vitest'
import { api, db, post, id, beginRecovery, startup } from './clinic-api.js'
import { reserve, advance, simulateTime } from './execution-fixture.js'
import { employee } from './scheduling-fixture.js'
import { secrets } from '../../src/backend/infrastructure/security/argon.js'

it('OPS-05 permits real completion and cleanup while rejecting all starts, intake and dispatch', async () => {
  const { steps, visit, bed, bedId, sessionId, command, segment } = await reserve()
  const password = id()
  await db.pool.query("UPDATE users SET password_hash=$1 WHERE username='operator'", [await secrets.hash(password)])
  await command(bed + 'contact', 1).expect(200)
  simulateTime()
  let v = 2
  for (const step of steps) {
    await command(step + 'start', v++, { employeeId: employee }).expect(200)
    advance(v === 5 ? 20 : 3)
    if (step !== steps.at(-1)) await command(step + 'complete', v++, { employeeId: employee }).expect(200)
  }
  const now = Date.now(),
    epoch = id()
  await beginRecovery.execute({ datasetId: db.dataset, epoch, startedAt: now - 5000, point: now - 10000 })
  expect((await startup.inspect(new AbortController().signal)).recovery).toBe(true)
  const login = await post('/auth/login').send({ username: 'operator', password }).expect(200)
  const request = (path: string) =>
    post(path)
      .set('Cookie', login.get('Set-Cookie')![0]!.split(';')[0]!)
      .set('X-CSRF-Token', login.body.csrfToken)
      .set('Idempotency-Key', id())
  const config = (await db.pool.query('SELECT config_version FROM clinic_operational_state')).rows[0].config_version
  const run = (path: string, data: object = {}) =>
    request('/sessions/' + sessionId + '/' + path).send({
      expectedConfigVersion: config,
      expectedRecoveryEpoch: epoch,
      reason: 'Đối chiếu tại giường',
      data: { visitId: visit, bedId, expectedSessionVersion: v, ...data }
    })
  await request('/dispatch/commit').send({}).expect(503)
  await request('/patients').send({}).expect(503)
  await run(steps[0] + 'start', { employeeId: employee }).expect(409)
  for (const [path, params] of [
    [steps.at(-1) + 'complete', { employeeId: employee }],
    ['finish-treatment', {}],
    [bed + 'vacate', { startCleanup: true, employeeId: employee }],
    ['confirm-cleanup', { reservationId: segment }]
  ] as const) {
    if (path === 'confirm-cleanup') advance(3)
    const res = await run(path, params)
    expect(res.status, path + ' ' + JSON.stringify(res.body)).toBe(200)
    v++
  }
  expect((await db.pool.query('SELECT status FROM visits WHERE id=$1', [visit])).rows[0].status).toBe('COMPLETED')
  await api.get('/api/v1/ops/recovery').expect(401)
}, 30000)
