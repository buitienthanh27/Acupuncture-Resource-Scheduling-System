import { it, expect } from 'vitest'
import { api, auth, id, db, post, beginRecovery } from './clinic-api.js'

it('OPS-05 restore ledger pauses intake, rotates epoch only once, revokes sessions and gates release on individual proofs', async () => {
  const username = 'owner_after',
    password = id()
  // The fixture owner has a random password. Set an isolated test credential before simulating restore.
  const old = (await auth(api.get('/api/v1/ops/status')).expect(200)).body
  const savedKey = id()
  const setting = {
    epoch: old.epoch,
    expectedBackupConfigVersion: old.version,
    minimumFreeGB: 15,
    reason: 'Trước phục hồi'
  }
  const patch = () =>
    api
      .patch('/api/v1/ops/backup-space-threshold')
      .set('Origin', 'https://127.0.0.1:4100')
      .set('Idempotency-Key', savedKey)
  await auth(patch()).send(setting).expect(200)
  const who = (await db.pool.query("SELECT id FROM users WHERE username='operator'")).rows[0].id
  const { secrets } = await import('../../src/backend/infrastructure/security/argon.js')
  await db.pool.query('UPDATE users SET username=$1,password_hash=$2 WHERE id=$3', [
    username,
    await secrets.hash(password),
    who
  ])
  const lead = id()
  await db.pool.query(
    "INSERT INTO users(id,username,password_hash,must_change_password,display_name) SELECT $1,'desk_review',password_hash,false,'Test' FROM users WHERE id=$2",
    [lead, who]
  )
  await db.pool.query("INSERT INTO user_roles(user_id,role_code) VALUES ($1,'TEAM_LEAD')", [lead])
  const now = Date.now()
  const marker = { epoch: id(), datasetId: db.dataset, startedAt: now - 34 * 60000, point: now - 40 * 60000 }
  await expect(beginRecovery.execute({ ...marker, datasetId: id() })).rejects.toThrow('CATALOG_UNAVAILABLE')
  await beginRecovery.execute(marker)
  await beginRecovery.execute(marker)
  expect(marker.epoch).not.toBe(old.epoch)
  const state = async () => (await db.pool.query('SELECT * FROM clinic_operational_state')).rows[0]
  expect(await state()).toMatchObject({
    intake_gate_status: 'PAUSED',
    auto_resume_required: true,
    recovery_review_required: true,
    recovery_epoch: marker.epoch
  })
  await auth(api.get('/api/v1/auth/me')).expect(401)
  const signInLead = () => post('/auth/login').send({ username: 'desk_review', password })
  await signInLead().expect(401)
  const login = await post('/auth/login').send({ username, password }).expect(200)
  expect(login.body.recovery).toBe(true)
  const cookie = login.get('Set-Cookie')![0]!.split(';')[0]!
  const session = (r: ReturnType<typeof post>) => r.set('Cookie', cookie).set('X-CSRF-Token', login.body.csrfToken)
  const get = async () => (await session(api.get('/api/v1/ops/recovery')).expect(200)).body
  const record = (path: string, body: object) => session(post('/ops/recovery/' + path)).send(body)
  await session(api.get('/api/v1/ops/status')).expect(503)
  const first = await get()
  const proof = (v: { version: string }) => ({ epoch: marker.epoch, version: v.version, reason: 'Đối chiếu trực tiếp' })
  await record('release', proof(first)).expect(409)
  const entry = first.rows[0]
  const input = { ...proof(first), item: { key: entry.key, match: false, evidence: 'Lệch thực tế' } }
  await record('reconcile', input).expect(200)
  await record('reconcile', input).expect(409)
  expect((await get()).blocked).toBe(first.blocked)
  for (const row of first.rows) {
    const next = await get()
    await record('reconcile', {
      ...proof(next),
      item: { key: row.key, match: true, evidence: 'Đã kiểm bản giấy' }
    }).expect(200)
  }
  const checked = await signInLead().expect(200)
  const leadSession = (r: ReturnType<typeof post>) =>
    r.set('Cookie', checked.get('Set-Cookie')![0]!.split(';')[0]!).set('X-CSRF-Token', checked.body.csrfToken)
  const restricted = (await leadSession(api.get('/api/v1/ops/recovery')).expect(200)).body
  expect(restricted.rows.some((row: { category: string }) => row.category === 'USER')).toBe(false)
  await leadSession(post('/ops/recovery/reconcile'))
    .send({ ...proof(restricted), item: { key: 'USER-' + lead, match: true, evidence: 'Test' } })
    .expect(403)
  await leadSession(post('/ops/recovery/reconcile'))
    .send({ ...proof(restricted), item: { key: entry.key, match: true, evidence: 'Checked' } })
    .expect(200)
  const done = await get()
  expect(done.blocked).toBe(0)
  const release = await record('release', proof(done)).expect(200)
  expect(release.body.elapsed).toBeGreaterThanOrEqual(34 * 60000)
  await beginRecovery.execute(marker)
  expect(await state()).toMatchObject({
    intake_gate_status: 'PAUSED',
    recovery_review_required: false,
    auto_resume_required: true
  })
  await session(api.get('/api/v1/auth/me')).expect(401)
  const renewed = await post('/auth/login').send({ username, password }).expect(200)
  const newRequest = () =>
    patch().set('Cookie', renewed.get('Set-Cookie')![0]!.split(';')[0]!).set('X-CSRF-Token', renewed.body.csrfToken)
  await newRequest().send(setting).expect(409)
  await newRequest()
    .send({ ...setting, epoch: marker.epoch, expectedBackupConfigVersion: old.version + 1, minimumFreeGB: 19 })
    .expect(200)
  expect((await state()).backup_min_free_gb).toBe(19)
}, 30000)
