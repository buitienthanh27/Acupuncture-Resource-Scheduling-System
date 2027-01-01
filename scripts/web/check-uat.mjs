import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { Pool } from 'pg'
import { certificates, hostConfig, call } from '../../tests/web-certificates.ts'
import { batchSha256, physicalTables } from '../web-migrations.mjs'
import { composeWebAccess } from '../../dist/backend/bootstrap/web-access.js'
import { PgUnitOfWork } from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import { secrets } from '../../dist/backend/infrastructure/security/argon.js'
import { disableDemoImages, sandbox } from '../demo/database.mjs'
import { demoFixture } from '../demo/seed.mjs'
import { seedPositions } from '../demo/positions.mjs'
import { openStream } from '../demo/renew-station.mjs'
import { serveUat, verifyDatabase, target, trialTarget, uatPool, uatListenerPort } from './uat.mjs'

test('A trial alias requires an explicit operator pin and accepts exactly one HTTPS origin', () => {
  const origin = 'https://www.clinic.test:18444'
  const config = {
    environment: 'synthetic-uat',
    origin,
    datasetId: randomUUID(),
    epoch: randomUUID(),
    migrationBatch: batchSha256
  }
  assert.equal(trialTarget().safeParse(config).success, false)
  const pinned = trialTarget(origin)
  assert.deepEqual(pinned.parse(config), config)
  assert.equal(pinned.safeParse({ ...config, environment: 'production' }).success, false)
  assert.equal(pinned.safeParse({ ...config, origin: 'https://www.other.test:18444' }).success, false)
  assert.equal(pinned.safeParse({ ...config, origin: 'https://uat.clinic.test:18444' }).success, false)
  for (const invalid of [
    '',
    'https://clinic.test:18444',
    'http://www.clinic.test:18444',
    'https://www.clinic.test',
    'https://www.clinic.test:18443',
    'https://www.clinic.test@bad.test:18444',
    'https://www.clinic.test.bad.test:18444',
    origin + '/phong-kham',
    origin + '?target=other',
    origin + '#other'
  ]) {
    assert.throws(() => trialTarget(invalid), /UAT_ALIAS_REFUSED/)
    assert.equal(pinned.safeParse({ ...config, origin: invalid }).success, false)
  }
})

test('UAT requires synthetic environment, HTTPS test host, pinned batch and exact DB role', async () => {
  const good = {
    environment: 'synthetic-uat',
    origin: 'https://uat.clinic.test',
    datasetId: randomUUID(),
    epoch: randomUUID(),
    migrationBatch: batchSha256
  }
  assert.deepEqual(target.parse(good), good)
  assert.equal(uatListenerPort(good), 18444)
  assert.equal(uatListenerPort({ ...good, origin: good.origin + ':18443' }), 18443)
  assert.equal(uatListenerPort({ ...good, origin: good.origin + ':18444' }), 18444)
  assert.throws(() => uatListenerPort({ ...good, origin: good.origin + ':18445' }))
  assert.equal(uatPool.max, 8)
  assert.equal(uatPool.port, 55439)
  assert.equal(uatPool.host, '/run/clinicflow-pg')
  for (const change of [
    { origin: good.origin + ':5432' },
    { environment: 'production' },
    { origin: 'https://clinic.test' },
    { origin: 'http://uat.clinic.test' },
    { origin: 'https://uat.clinic.test/path' },
    { migrationBatch: 'other' },
    { password: 'unexpected' }
  ])
    assert.equal(target.safeParse({ ...good, ...change }).success, false)
  const info = {
    db: 'clinicflow_uat',
    actor: 'clinicflow_uat_web',
    namespace: 'clinicflow',
    safe: true,
    version: 180000,
    tables: physicalTables
  }
  const check = (change) => verifyDatabase({ query: async () => ({ rows: [{ ...info, ...change }] }) })
  await check({})
  for (const change of [
    { db: 'production' },
    { actor: 'postgres' },
    { safe: false },
    { namespace: 'public' },
    { version: 170001 },
    { tables: 26 }
  ])
    await assert.rejects(check(change), /DATABASE_REFUSED/)
})

test('Loopback UAT on PostgreSQL 18 refuses unregistered station and stale state, then restarts on same port', async (t) => {
  const db = await sandbox()
  const pool = new Pool({ ...db.restricted.db, max: uatPool.max })
  const listeners = new Set()
  t.after(async () => {
    for (const listener of listeners) await listener.close()
    await pool.end()
    await db.close()
  })
  const password = randomUUID()
  await demoFixture(db).seed(password)
  await seedPositions(db, false, true)
  const tls = await certificates()
  const endpoint = { ...hostConfig, datasetId: db.datasetId }
  const cfg = { ...endpoint, epoch: db.epoch }
  await assert.rejects(verifyDatabase(pool), /DATABASE_REFUSED/)
  let reminders = 0,
    lost = 0
  const clients = new Map()
  pool.on('acquire', (client) => clients.set(client.processID, client))
  pool.on('release', (_error, client) => clients.delete(client.processID))
  const start = async (change = {}, port = 0) => {
    const listener = await serveUat(pool, { ...cfg, ...change }, tls.server, tls.a, port, {
      onReminder: () => reminders++,
      onLoss: () => lost++
    })
    listeners.add(listener)
    return listener
  }
  assert.throws(
    () =>
      composeWebAccess(
        new PgUnitOfWork(pool),
        endpoint,
        { failureLimit: 5, cooldownMs: 60000, attemptsPerMinute: 20 },
        undefined,
        undefined,
        undefined,
        { authorize: async () => null }
      ),
    /IDENTITY_IMAGES_DISABLED/
  )
  await assert.rejects(start(), /IMAGE_PRIVILEGES_REFUSED/)
  await disableDemoImages(db)
  await assert.rejects(pool.query('SELECT thumbnail FROM patient_identity_images'), { code: '42501' })
  await assert.rejects(pool.query('SELECT actor_id FROM patient_image_events'), { code: '42501' })
  await db.pool.query(`GRANT SELECT(thumbnail) ON patient_identity_images TO ${db.role}`)
  await assert.rejects(start(), /IMAGE_PRIVILEGES_REFUSED/)
  await disableDemoImages(db)
  await db.pool.query(`GRANT INSERT ON patient_image_events TO ${db.role}`)
  await assert.rejects(start(), /IMAGE_PRIVILEGES_REFUSED/)
  await disableDemoImages(db)
  await assert.rejects(start({ datasetId: randomUUID() }), /STATE_REFUSED/)
  await assert.rejects(start({ epoch: randomUUID() }), /STATE_REFUSED/)
  await assert.rejects(start({}, 65536), /listener port/)
  await assert.rejects(start(), /PROBE_FAILED/)
  const web = composeWebAccess(new PgUnitOfWork(pool), endpoint, {
    failureLimit: 5,
    cooldownMs: 60000,
    attemptsPerMinute: 20
  })
  t.after(() => web.events.close())
  const digest = secrets.digest(randomUUID())
  await db.pool.query(
    `INSERT INTO user_sessions (id,recovery_epoch,user_id,token_sha256,expires_at)
      SELECT uuidv4(),$1,id,$2,clock_timestamp()+interval '1 hour' FROM users WHERE username='owner'`,
    [db.epoch, digest]
  )
  await web.administration.register.execute(digest, tls.a.fingerprint, Date.now() + 3600000)
  const readMode = async () =>
    (
      await db.pool.query(
        'SELECT dispatch_mode,auto_resume_required,board_revision FROM clinic_operational_state WHERE id=1'
      )
    ).rows[0]
  const initial = await readMode()
  assert.notEqual(initial.dispatch_mode, 'AUTO_ASSIGN')
  const tunnel = await start({ origin: endpoint.origin + ':18444' })
  assert.deepEqual(await readMode(), initial)
  try {
    assert.equal((await call(tunnel.port, tls.a, '/login')).status, 403)
    const hostname = new URL(endpoint.origin).hostname
    for (const [hostPort, originPort] of [
      [18443, 18444],
      [18444, 18443]
    ]) {
      const response = await call(tunnel.port, tls.a, '/login', {
        Host: hostname + ':' + hostPort,
        Origin: endpoint.origin + ':' + originPort
      })
      assert.equal(response.status, 403)
    }
    assert.equal(
      (
        await call(tunnel.port, tls.a, '/login', {
          Host: hostname + ':18444',
          Origin: endpoint.origin + ':18444'
        })
      ).status,
      200
    )
  } finally {
    await tunnel.close()
  }
  const first = await start()
  const { port } = first
  for (const path of ['/phong-kham', '/phong-kham/', '/phong-kham?next=https://other.test']) {
    const entry = await call(port, tls.a, path)
    assert.equal(entry.status, 302)
    assert.equal(entry.headers.location, '/login')
    assert.equal(entry.headers['cache-control'], 'no-store')
    assert.equal(entry.headers['referrer-policy'], 'no-referrer')
    assert.equal(entry.headers['set-cookie'], undefined)
  }
  assert.equal((await call(port, tls.a, '/phong-kham/subpath')).status, 404)
  assert.equal((await call(port, tls.a, '/phong-kham', {}, {})).status, 404)
  assert.equal((await call(port, tls.b, '/phong-kham')).status, 403)
  assert.equal((await call(port, tls.a, '/phong-kham', { Host: 'wrong.test' })).status, 403)
  await assert.rejects(call(port, { ca: tls.server.ca }, '/phong-kham'))
  await assert.rejects(start(), /Dispatch already running/)
  assert.deepEqual(await readMode(), initial)
  await assert.rejects(start({}, port), /EADDRINUSE/)
  await assert.rejects(call(port, { ca: tls.server.ca }, '/login'))
  assert.equal((await call(port, tls.b, '/login')).status, 403)
  assert.equal((await call(port, tls.a, '/login', { Host: 'wrong.test' })).status, 403)
  const headers = { 'X-ClinicFlow-Dataset': db.datasetId, 'X-ClinicFlow-Protocol': '1' }
  const login = await call(port, tls.a, '/api/v1/auth/login', headers, {
    username: 'guide',
    password,
    position: 'GUIDE'
  })
  assert.equal(login.status, 200)
  const Cookie = login.headers['set-cookie'][0].split(';')[0]
  const list = await call(port, tls.a, '/api/v1/worklist', { ...headers, Cookie })
  assert.equal(list.status, 200)
  assert.equal(JSON.parse(list.text).position, 'GUIDE')
  for (const path of ['access', 'read', 'change', 'history']) {
    const response = await call(
      port,
      tls.a,
      '/api/v1/patient-images/' + path,
      {
        ...headers,
        Cookie,
        'X-CSRF-Token': JSON.parse(login.text).csrfToken
      },
      { patientId: randomUUID(), patientVersion: 1 }
    )
    assert.equal(response.status, 404, path)
  }
  // LAN-05-S2. A running shift survived, but the host lost its process-local sessions.
  const readShift = async () =>
    (
      await db.pool.query(`
    SELECT dispatch_mode AS mode, auto_resume_required AS paused, board_revision::text AS revision,
      (SELECT count(*)::int FROM audit_logs WHERE action_code='DISPATCH_AUTO_HELD') AS holds,
      (SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM treatment_sessions t WHERE status='IN_PROGRESS') AS ongoing
    FROM clinic_operational_state WHERE id=1`)
    ).rows[0]
  await db.pool.query(
    "UPDATE clinic_operational_state SET dispatch_mode='AUTO_ASSIGN',auto_resume_required=false WHERE id=1"
  )
  const running = await readShift()
  assert.ok(running.ongoing?.length)
  await assert.rejects(start({}, port), /EADDRINUSE/)
  await assert.rejects(start({ epoch: randomUUID() }), /STATE_REFUSED/)
  await assert.rejects(serveUat(pool, cfg, tls.server, tls.b, 0), /PROBE_FAILED/)
  assert.deepEqual(await readShift(), running)
  const stream = await openStream(port, tls.a, db.datasetId, Cookie, tls.server.fingerprint)
  stream.destroy()
  await first.close()
  // A failed audit must roll back the hold and release the listener. Check the state again after the probe.
  await db.pool.query(`REVOKE INSERT ON audit_logs FROM ${db.role}`)
  try {
    await assert.rejects(start({}, port), { code: '42501' })
    assert.deepEqual(await readShift(), running)
  } finally {
    await db.pool.query(`GRANT INSERT ON audit_logs TO ${db.role}`)
  }
  await assert.rejects(web.checkHost(randomUUID(), 'activate'), /STATE_REFUSED/)
  assert.deepEqual(await readShift(), running)
  const second = await start({}, port)
  assert.equal(second.port, port)
  assert.equal((await call(port, tls.a, '/login')).status, 200)
  assert.equal((await call(port, tls.a, '/api/v1/worklist', { ...headers, Cookie })).status, 401)
  const held = { ...running, paused: true, revision: String(BigInt(running.revision) + 1n), holds: running.holds + 1 }
  assert.deepEqual(await readShift(), held)
  const again = await call(port, tls.a, '/api/v1/auth/login', headers, {
    username: 'guide',
    password,
    position: 'GUIDE'
  })
  assert.equal(again.status, 200)
  assert.deepEqual(await readShift(), held)
  await second.close()
  const third = await start({}, port)
  assert.deepEqual(await readShift(), held)
  const desk = await call(port, tls.a, '/api/v1/auth/login', headers, {
    username: 'dispatch',
    password,
    position: 'DISPATCH'
  })
  assert.equal(desk.status, 200)
  const auth = {
    ...headers,
    Cookie: desk.headers['set-cookie'][0].split(';')[0],
    'X-CSRF-Token': JSON.parse(desk.text).csrfToken,
    'Idempotency-Key': randomUUID()
  }
  const board = JSON.parse((await call(port, tls.a, '/api/v1/flow', auth)).text)
  assert.equal(board.plan.autoPaused, true)
  const assigned = async () =>
    (
      await db.pool.query(
        "SELECT visit_id, actual_started_at FROM treatment_sessions WHERE dispatch_source='AUTO_ASSIGN'"
      )
    ).rows
  const holder = await db.pool.connect()
  let before
  try {
    await holder.query('BEGIN')
    await holder.query('SELECT id FROM beds ORDER BY id FOR UPDATE')
    const alarm = await db.pool.query(`UPDATE treatment_session_steps SET planned_range=tstzrange(lower(planned_range),
      lower(planned_range)+(date_trunc('milliseconds',now())+interval '4 seconds'-actual_started_at),'[)')
      WHERE status='IN_PROGRESS'`)
    assert.ok(alarm.rowCount > 0)
    const resume = await call(port, tls.a, '/api/v1/flow', auth, {
      command: { action: 'RESUME_AUTO', revision: board.plan.revision },
      expectedConfigVersion: board.configVersion,
      expectedRecoveryEpoch: board.epoch
    })
    assert.equal(resume.status, 200)
    assert.deepEqual(await assigned(), [])
    before = reminders
  } finally {
    await holder.query('ROLLBACK')
    holder.release()
  }
  // LAN-01-S2. No more HTTP requests or SSE connections. Only the host can do this work.
  for (let i = 0; i < 100 && (reminders === before || (await assigned()).length < 2); i++) await delay(150)
  const rows = await assigned()
  assert.equal(rows.length, 2)
  assert.equal(new Set(rows.map((row) => row.visit_id)).size, 2)
  assert.ok(rows.every((row) => row.actual_started_at === null))
  assert.equal((await db.pool.query("SELECT 1 FROM audit_logs WHERE action_code='DISPATCH_AUTO'")).rowCount, 1)
  assert.ok(reminders > before)
  // Drop only the dedicated client in this disposable pool. No administrative connection termination.
  const owners = await db.pool.query(
    `SELECT pid FROM pg_locks WHERE locktype='advisory'
    AND granted AND objsubid=1 AND database=(SELECT oid FROM pg_database WHERE datname=current_database())
    AND (classid::bigint<<32 | objid::bigint)=hashtextextended($1,0)`,
    ['clinicflow:dispatch:' + db.datasetId]
  )
  assert.equal(owners.rowCount, 1)
  const owner = clients.get(owners.rows[0].pid)
  assert.ok(owner)
  await owner.end()
  for (let i = 0; i < 50 && !lost; i++) await delay(100)
  assert.equal(lost, 1)
  await assert.rejects(call(port, tls.a, '/login'), { code: 'ECONNREFUSED' })
  await third.close()
  const restarted = await start({}, port)
  assert.equal((await readShift()).paused, true)
  assert.equal((await assigned()).length, 2)
  await restarted.close()
})
