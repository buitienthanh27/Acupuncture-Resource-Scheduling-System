// Test-only policy. Never pass patient data or keys as script arguments.
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { chromium } from 'playwright-core'
import { sandbox } from './demo/database.mjs'
import { startLocalWeb } from './web.mjs'
import { sampleImage, sanitize, checkBackupImage } from './demo/identity-images.mjs'

let db, browser, web, allowed, station
let grants = [],
  policy = null,
  revokeDuringConversion = false
const fakeId = '000000000001'
const sql = async (q, a) => (await db.pool.query(q, a)).rows
const imagePolicy = {
  async sanitize(bytes, limit) {
    const result = await sanitize(bytes, limit)
    if (revokeDuringConversion) grants = []
    return result
  },
  async authorize(_tx, user, stationId, patientId, epoch) {
    if (
      user.accountId !== allowed?.id ||
      user.position !== 'RECEPTION' ||
      patientId !== allowed?.patientId ||
      epoch !== db.epoch
    )
      return null
    station ??= stationId
    return station === stationId ? { grants, policy } : null
  }
}
async function login(account) {
  const p = await browser.newPage({ locale: 'vi-VN', viewport: { width: 1440, height: 900 } })
  await p.goto(web.origin + '/login')
  await p.fill('[name=username]', account)
  await p.fill('[name=password]', web.password)
  const reply = p.waitForResponse((r) => r.url().endsWith('/auth/login'))
  await p.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  const { csrfToken } = await (await reply).json()
  await p.waitForURL((u) => !u.pathname.endsWith('/login'))
  const [{ id }] = await sql('SELECT id FROM users WHERE username=$1', [account])
  const headers = { Origin: web.origin, 'X-CSRF-Token': csrfToken, 'X-ClinicFlow-Viewer': id }
  const post = async (path, data, status = 200, extra = {}) => {
    const r = await p.request.post(web.origin + '/api/v1/patient-images/' + path, {
      headers: { ...headers, ...extra },
      data
    })
    assert.match(r.headers()['cache-control'] ?? '', /no-store/)
    assert.equal(r.status(), status, path + ' expected ' + status + ' received ' + r.status())
    if (status !== 200) assert.deepEqual(Object.keys((await r.json()).error), ['code'])
    return r
  }
  return { p, id, post, headers }
}

try {
  web = await startLocalWeb({ port: 0, createDb: async () => (db = await sandbox()), imagePolicy })
  browser = await chromium.launch({ headless: process.env.CLINICFLOW_HEADLESS === '1', channel: 'chrome' })
  const { p, id, post, headers } = await login('reception')
  const [target] = await sql(
    `SELECT id AS "patientId",version AS "patientVersion" FROM patients WHERE internal_code='CF7-01'`
  )
  allowed = { id, ...target }
  const patient = target.patientId
  await sql(
    'INSERT INTO patient_national_ids(patient_id,national_id) VALUES ($1,$2) ON CONFLICT (patient_id) DO NOTHING',
    [patient, fakeId]
  )
  const snapshot = () =>
    sql(
      `SELECT p.version,p.internal_code,x.national_id FROM patients p
     JOIN patient_national_ids x ON x.patient_id=p.id WHERE p.id=$1`,
      [patient]
    )
  const before = await snapshot()
  assert.equal(before.length, 1)
  const image = await sampleImage()
  const add = { ...target, action: 'ADD', imageVersion: 0, bytes: image.toString('base64') }
  const read = { ...target, imageVersion: 1, size: 'VIEW' }
  const small = { ...read, size: 'THUMBNAIL' }
  const change = (value, status) => post('change', value, status)
  const check = (value, status) => post('read', value, status)
  const received = []
  const cdp = await p.context().newCDPSession(p)
  await cdp.send('Network.enable')
  cdp.on('Network.eventSourceMessageReceived', (event) => received.push(event.data))
  await p.reload()
  await p.waitForFunction(() => !!document.querySelector('main'))
  grants = ['ADD']
  await change(add, 403)
  await post('access', target, 403)
  policy = { maxBytes: 100000, retainUntil: Date.now() + 3600000 }
  const access = async () => (await post('access', target)).json()
  await post('access', { ...target, patientId: randomUUID() }, 403)
  await post('access', { ...target, patientVersion: target.patientVersion + 1 }, 409)
  await post('access', { ...target, grants: ['VIEW'] }, 422)
  assert.deepEqual(await access(), {
    imageVersion: 0,
    add: true,
    view: false,
    replace: false,
    remove: false,
    history: false,
    maxBytes: policy.maxBytes,
    validForMs: null
  })
  await post('change', add, 403, { 'X-CSRF-Token': 'missing' })
  await post('change', add, 401, { 'X-ClinicFlow-Viewer': randomUUID() })
  await change({ ...add, patientId: randomUUID() }, 403)
  await change({ ...add, patientVersion: target.patientVersion + 1 }, 409)
  await change({ ...add, grants: ['ADD'] }, 422)
  for (const bytes of [Buffer.from('<svg/>'), image.subarray(0, 20), Buffer.alloc(100001)])
    await change({ ...add, bytes: bytes.toString('base64') }, 422)
  revokeDuringConversion = true
  await change(add, 403)
  assert.equal((await sql('SELECT * FROM patient_image_events')).length, 0)
  assert.equal((await sql('SELECT version FROM patient_identity_images')).length, 0)
  revokeDuringConversion = false
  grants = ['ADD']
  const parallel = await Promise.all(
    [0, 1].map(() =>
      p.request.post(web.origin + '/api/v1/patient-images/change', {
        data: add,
        headers
      })
    )
  )
  assert.deepEqual(parallel.map((r) => r.status()).sort(), [200, 409])
  await checkBackupImage(db.pool, false)
  console.log(
    'ADD single commit under concurrency, CSRF, wrong viewer, mismatched patient, stale record, invalid files denied'
  )
  for (const rights of [['ADD'], ['FULL_NUMBER'], ['VIEW'], ['HISTORY']]) {
    grants = rights
    if (rights.includes('FULL_NUMBER') || rights.includes('VIEW')) await post('access', target, 403)
    else assert.equal((await access()).view, false)
    await check(read, 403)
    await check(small, 403)
  }
  grants = ['FULL_NUMBER', 'VIEW']
  const boundStation = station
  station = randomUUID()
  await post('access', target, 403)
  await check(small, 403)
  station = boundStation
  const visible = await access()
  assert.ok(visible.validForMs > 0 && visible.validForMs <= 3600000)
  assert.equal(visible.imageVersion, 1)
  assert.equal(visible.view, true)
  assert.equal(visible.history, false)
  for (const input of [read, small]) {
    const r = await check(input)
    assert.equal(r.headers()['content-type'], 'image/png')
    assert.equal(r.headers().etag, undefined)
    assert.equal(r.headers()['x-content-type-options'], 'nosniff')
    const meta = await sharp(await r.body()).metadata()
    assert.equal(meta.width, input === read ? 480 : 160)
    assert.equal(meta.exif, undefined)
  }
  const other = await login('doctor')
  await other.post('read', small, 403)
  await other.post('access', target, 403)
  await check({ ...read, imageVersion: 0 }, 409)
  await check({ ...read, patientId: randomUUID() }, 403)
  await post('history', target, 403)
  grants = []
  await check(small, 403)
  console.log('VIEW + FULL_NUMBER on both sizes, PNG metadata removed, doctor and revoked grants denied')
  const replace = {
    ...add,
    action: 'REPLACE',
    imageVersion: 1,
    bytes: (await sampleImage('#1d4964')).toString('base64')
  }
  grants = ['ADD']
  await change(replace, 403)
  grants = ['REPLACE']
  await sql("ALTER TABLE patient_image_events ADD CONSTRAINT test_failure CHECK (action<>'REPLACE')")
  await change(replace, 503)
  const [rollback] = await sql(
    `SELECT i.version,ARRAY(SELECT action FROM patient_image_events WHERE patient_id=i.patient_id ORDER BY id) AS actions FROM patient_identity_images i WHERE patient_id=$1`,
    [patient]
  )
  assert.deepEqual(rollback, { version: 1, actions: ['ADD', 'VIEW', 'THUMBNAIL'] })
  await sql('ALTER TABLE patient_image_events DROP CONSTRAINT test_failure')
  assert.deepEqual(await (await change(replace)).json(), { version: 2 })
  await change(replace, 409)
  const del = { ...target, imageVersion: 2, action: 'DELETE', reason: 'Hủy ảnh thử' }
  await change(del, 403)
  grants = ['DELETE']
  await change({ ...del, reason: '  ' }, 409)
  await change({ ...del, reason: fakeId }, 422)
  await change(del)
  await change(del, 409)
  assert.deepEqual(before, await snapshot())
  const [row] = await sql(
    'SELECT version,original IS NULL AND thumbnail IS NULL AND expires_at IS NULL AS cleared FROM patient_identity_images WHERE patient_id=$1',
    [patient]
  )
  assert.deepEqual(row, { version: 3, cleared: true })
  grants = ['HISTORY']
  const audit = await (await post('history', target)).json()
  assert.deepEqual(
    audit.map((e) => [e.action, e.version]),
    [
      ['ADD', 1],
      ['REPLACE', 2],
      ['DELETE', 3]
    ]
  )
  assert.ok(audit.every((e) => e.actor === id && e.at > 0))
  await check(read, 403)
  grants = ['ADD']
  await change(add, 409)
  await change({ ...add, imageVersion: 3 })
  grants = ['VIEW', 'FULL_NUMBER']
  await check({ ...read, imageVersion: 4 })
  const events = await sql('SELECT * FROM patient_image_events WHERE patient_id=$1', [patient])
  assert.ok(events.every((e) => e.actor_id === id && e.station_id === station))
  const payload = JSON.stringify({ events, received, audit })
  for (const fragment of [fakeId, add.bytes.slice(0, 40), 'CF-FAKE-IMAGE-METADATA', 'iVBORw0KGgo'])
    assert.ok(!payload.includes(fragment))
  assert.ok(received.length > 0, 'Expected live SSE observations')
  console.log(
    'REPLACE rollback on audit failure, DELETE tombstone and HISTORY, identity intact, SSE count',
    received.length
  )
  await sql('UPDATE patient_identity_images SET recovery_epoch=uuidv4() WHERE patient_id=$1', [patient])
  await check({ ...read, imageVersion: 4 }, 403)
  await sql(
    "UPDATE patient_identity_images SET recovery_epoch=$2,expires_at=now()-interval '1 second' WHERE patient_id=$1",
    [patient, db.epoch]
  )
  assert.equal((await access()).view, false)
  assert.equal((await access()).validForMs, null)
  await check({ ...small, imageVersion: 4 }, 409)
  grants = ['REPLACE']
  await change({ ...replace, imageVersion: 4 }, 409)
  grants = ['DELETE']
  await change({ ...del, imageVersion: 4 })
  const [locks] = await sql(
    `SELECT has_table_privilege($1,'patient_image_events','DELETE') AS erase,
    has_table_privilege($1,'patient_image_events','UPDATE') AS edit,
    has_column_privilege($1,'patient_identity_images','recovery_epoch','UPDATE') AS rebind`,
    [db.role]
  )
  assert.deepEqual(locks, { erase: false, edit: false, rebind: false })
  await p.context().clearCookies()
  await check(read, 401)
  console.log('Unreconciled epoch, expiry, expired replacement, audit mutation and missing session denied')
} finally {
  await browser?.close()
  await web?.close()
}
