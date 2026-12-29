import { it, expect, vi } from 'vitest'
import { api, auth, id, db, post, sessionFor } from './clinic-api.js'
import { OperationalStatusReader } from '../../src/backend/infrastructure/repositories/identity/status.js'

it('OPS-03/10 read access, no-store, missing source, management write, version, audit and retry', async () => {
  const url = '/api/v1/ops/status',
    path = '/api/v1/ops/backup-space-threshold'
  await api.get(url).expect(401)
  const desk = await sessionFor('opdesk', 'TEAM_LEAD')
  const before = (
    await desk(api.get(url))
      .expect('Cache-Control', /no-store/)
      .expect(200)
  ).body
  expect(before).toMatchObject({ space: 'UNKNOWN', disk: null, minimumFreeGB: null, version: 1 })
  const body = { epoch: before.epoch, expectedBackupConfigVersion: 1, minimumFreeGB: 20, reason: 'Đối chiếu ổ' }
  const patch = (key = id()) => api.patch(path).set('Origin', 'https://127.0.0.1:4100').set('Idempotency-Key', key)
  await desk(patch()).send(body).expect(403)
  await auth(patch())
    .send({ ...body, epoch: id() })
    .expect(409)
  for (const v of [0, -2, 1.5])
    await auth(patch())
      .send({ ...body, minimumFreeGB: v })
      .expect(422)
  const admin = await sessionFor('opadmin', 'ADMIN'),
    key = id()
  for (let i = 0; i < 2; i++) await admin(patch(key)).send(body).expect(200)
  await auth(patch()).send(body).expect(409)
  expect((await desk(api.get(url))).body).toMatchObject({ minimumFreeGB: 20, version: 2 })
  expect((await db.pool.query("SELECT after_state FROM audit_logs WHERE action_code='BACKUP_THRESHOLD'")).rows).toEqual(
    [{ after_state: { minimumFreeGB: 20, version: 2 } }]
  )
  const since = Date.now() - 300000
  const spy = vi.spyOn(OperationalStatusReader.prototype, 'read').mockImplementation(async (datasetId, epoch, now) => ({
    datasetId,
    epoch,
    asOf: now - 1,
    app: 'UP',
    postgres: 'UP',
    backup: 'DOWN',
    offsite: 'UNKNOWN',
    wal: 'UNKNOWN',
    walAt: null,
    disk: { freeBytes: 25e9, requiredBytes: 30e9, missing: false },
    generations: [],
    maintenance: null,
    incidents: { backup: { since, last: now - 1, acknowledged: false, sent: 1 } }
  }))
  try {
    const previous = await new OperationalStatusReader().read(db.dataset, before.epoch, Date.now())
    spy.mockResolvedValueOnce({ ...previous!, asOf: Date.now() - 61000 })
    expect((await auth(api.get(url)).expect(200)).body).toMatchObject({
      stale: true,
      disk: null,
      wal: 'STALE',
      app: 'STALE',
      incidents: {}
    })
    expect((await auth(api.get(url))).body.space).toBe('NO_SPACE')
    const ack = () => post('/ops/acknowledge').set('Idempotency-Key', id())
    const event = { since, channel: 'backup', epoch: before.epoch }
    await desk(ack()).send(event).expect(403)
    await admin(ack())
      .send({ ...event, since: since + 1 })
      .expect(409)
    await admin(ack()).send(event).expect(200)
    expect((await desk(api.get(url))).body).toMatchObject({
      backup: 'DOWN',
      incidents: { backup: { acknowledged: true } }
    })
  } finally {
    spy.mockRestore()
  }
})
