/* global document:readonly, innerWidth:readonly, window:readonly */
// Browser globals used inside Playwright page callbacks.
// Only the disposable demo database and ephemeral loopback certificate authority are used.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { Pool } from 'pg'
import { certificates, hostConfig } from '../tests/web-certificates.ts'
import { composeWebAccess } from '../dist/backend/bootstrap/web-access.js'
import { startWebHost } from '../dist/backend/bootstrap/web-host.js'
import { secrets } from '../dist/backend/infrastructure/security/argon.js'
import { PgUnitOfWork } from '../dist/backend/infrastructure/database/pg-unit-of-work.js'
import { captureSizes, launchBrowser, mobileStation } from './demo/browser.mjs'
import { disableDemoImages, sandbox } from './demo/database.mjs'
import { verifyImagesDisabled } from './web/uat.mjs'
import { localProbe } from './web/nfr.mjs'
import { demoFixture } from './demo/seed.mjs'
import { baseline, verify } from './demo/schema-manifest.mjs'
import { seedPositions } from './demo/positions.mjs'

const samples = process.argv.includes('--samples')
if (samples && !process.argv.includes('--measure-station')) throw Error('SAMPLES_REQUIRE_STATION_MEASUREMENT')
const tls = await certificates()
const db = await sandbox()
const runtime = new Pool(db.restricted.db)
const output = process.env.CLINICFLOW_SHOTS
const interrupt = process.argv.includes('--disconnect')
// The rights scenario revokes MEASURE and must never re-enable it just to change the queue label.
const measureStation = process.argv.includes('--measure-station') && !process.argv.includes('--rights')
let withheldStatus, probe
let web, host, browser, management, mobile
try {
  const password = randomUUID()
  const upgrade = process.argv.includes('--upgrade')
  if (process.argv.includes('--rights')) {
    if (upgrade) throw Error('Run the upgrade and account revocation drills separately')
    const { startLocalWeb } = await import('./web.mjs')
    // The management listener and mTLS stations share only the synthetic database.
    // This script owns its cleanup, after both listeners have closed.
    management = await startLocalWeb({ port: 0, password, createDb: async () => ({ ...db, close: async () => {} }) })
  } else await demoFixture(db).seed(password, { keepLegacySessions: upgrade })
  const legacyBaseline = upgrade ? await baseline(db.pool, db) : undefined
  if (upgrade) assert.ok(legacyBaseline.active.length > 0 && legacyBaseline.data.treatment_session_steps.count > 0)
  if (!management) await seedPositions(db, false, false, { legacyBaseline })
  if (upgrade) {
    const manifest = await verify(db.pool, db, 'web')
    assert.equal(
      (
        await db.pool.query('SELECT 1 FROM user_sessions WHERE id=ANY($1::uuid[]) AND revoked_at IS NULL', [
          legacyBaseline.active
        ])
      ).rowCount,
      0
    )
    console.info(
      `8.3 · ${Object.keys(legacyBaseline.columns).length} -> ${manifest.tables.length}, legacy rows preserved, no implicit grants before fixture, revoked`,
      legacyBaseline.active.length
    )
  }
  if (!management) await disableDemoImages(db)
  await verifyImagesDisabled(runtime)
  host = await startWebHost(hostConfig, tls.server, (req, res) => {
    if (!web) return res.writeHead(503).end()
    web.app(req, res)
  })
  const origin = 'https://127.0.0.1:' + host.port
  web = composeWebAccess(
    new PgUnitOfWork(runtime),
    { ...hostConfig, origin, datasetId: db.datasetId },
    { failureLimit: 5, cooldownMs: 60000, attemptsPerMinute: 20 }
  )
  await web.serveClient('dist/web')
  const adminDigest = secrets.digest(randomUUID())
  await db.pool.query(
    `INSERT INTO user_sessions (id,recovery_epoch,user_id,token_sha256,expires_at)
      SELECT uuidv4(),$1,id,$2,clock_timestamp()+interval '1 hour' FROM users WHERE username='owner'`,
    [db.epoch, adminDigest]
  )
  const enroll = (peer) => web.administration.register.execute(adminDigest, peer.fingerprint, Date.now() + 3600000)
  for (const peer of [tls.a, tls.b]) await enroll(peer)
  if (process.argv.includes('--renew')) {
    const { rehearseRenewal } = await import('./demo/renew-station.mjs')
    await rehearseRenewal(runtime, db.datasetId, tls, password)
  }
  browser = await launchBrowser()
  mobile = await mobileStation(browser)
  if (samples) {
    probe = await localProbe({
      browser: browser.version(),
      scenario: {
        upgrade,
        interrupt,
        rights: !!management,
        renew: process.argv.includes('--renew'),
        headed: process.argv.includes('--headed')
      }
    })
  }
  async function login(peer, username, width, height, device = width === 390 ? mobile : undefined) {
    // The test CA has no public trust. Certificate validation is tested separately by the Node TLS suite.
    const profile = await (device?.browser ?? browser).newContext({
      ignoreHTTPSErrors: true,
      hasTouch: true,
      viewport: { width, height },
      ...device?.options,
      clientCertificates: [{ origin, cert: Buffer.from(peer.cert), key: Buffer.from(peer.key) }]
    })
    const page = await profile.newPage()
    page.setDefaultTimeout(12000)
    page.on('pageerror', (error) => console.warn('Page error', error.name))
    page.on('response', (res) => {
      if (res.status() >= 400) console.info(new URL(res.url()).pathname, res.status())
    })
    return signIn(page, username)
  }
  async function signIn(page, username) {
    await page.goto(origin + '/login')
    await page.locator('[name=username]').fill(username)
    await page.locator('[name=password]').fill(password)
    const route = ['owner', 'admin'].includes(username) ? 'system/accounts' : 'worklist'
    const [result] = await Promise.all([
      page.waitForResponse((r) => r.url() === origin + '/api/v1/' + route),
      page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
    ])
    assert.equal(result.status(), 200)
    assert.equal(result.headers()['cache-control'], 'no-store')
    return page
  }
  if (process.argv.includes('--management')) {
    const owner = await login(tls.a, 'owner', 1440, 900)
    await owner.waitForURL('**/users')
    await owner.getByRole('heading', { name: 'Quản lý tài khoản' }).waitFor()
    for (const link of ['Điều phối', 'Tiếp nhận', 'Mô phỏng']) {
      assert.equal(await owner.getByRole('link', { name: link, exact: true }).count(), 0)
    }
    for (const [name, label, path, endpoint] of [
      ['he-thong', 'Hệ thống', '/users', 'system/accounts'],
      ['danh-muc', 'Danh mục', '/catalog', 'catalog'],
      ['nguon-luc', 'Nguồn lực', '/resources', 'resources/stations'],
      ['bao-cao', 'Báo cáo', '/reports/kpis', 'reports/kpis']
    ]) {
      const [response] = await Promise.all([
        owner.waitForResponse((r) => {
          const url = new URL(r.url())
          return url.origin === origin && url.pathname === '/api/v1/' + endpoint && r.request().method() === 'GET'
        }),
        owner.goto(origin + path)
      ])
      assert.equal(response.status(), 200, name)
      await owner.getByRole('link', { name: label, exact: true }).waitFor()
      await owner.locator('main').first().waitFor()
      await owner.locator('[data-skeleton]').first().waitFor({ state: 'hidden' })
      await capture(name, owner)
    }
    const adminPeer = await tls.issue('management.test')
    await enroll(adminPeer)
    const admin = await login(adminPeer, 'admin', 390, 844, { browser })
    await admin.waitForURL('**/users')
    await admin.getByRole('heading', { name: 'Quản lý tài khoản' }).waitFor()
    await admin.locator('[data-skeleton]').first().waitFor({ state: 'hidden' })
    await admin.goto(origin + '/worklist')
    await admin.waitForURL('**/users')
    await admin.getByRole('heading', { name: 'Quản lý tài khoản' }).waitFor()
    await capture('quan-tri-mobile', admin)
    await web.administration.revoke.execute(adminDigest, adminPeer.fingerprint)
    await admin.reload()
    assert.equal(await admin.locator('body').innerText(), 'Forbidden')
    await admin.context().close()
    await owner.context().close()
    console.info('LAN-03 · HTTPS Owner, Admin, bốn nhóm quản lý, điều hướng và thu hồi trạm')
  }
  const desk = await login(tls.b, 'dispatch', 1440, 900)
  if (management) {
    const { rehearseRights } = await import('./demo/station-rights.mjs')
    await rehearseRights({ management, db, tls, enroll, login, signIn, desk, capture, browser, record: probe?.record })
  }
  const phone = await login(tls.a, 'guide', 390, 844)
  const start = phone.getByRole('button', { name: 'Đón người bệnh', exact: true })
  const finish = phone.getByRole('button', { name: 'Hoàn tất hướng dẫn', exact: true })
  async function capture(name, page = phone) {
    if (!output) return
    await mkdir(output, { recursive: true })
    const previous = page.viewportSize()
    for (const [width, height] of captureSizes(previous, mobile)) {
      await page.setViewportSize({ width, height })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.screenshot({ path: join(output, name + width + '.png'), animations: 'disabled' })
    }
    await page.setViewportSize(previous)
  }
  await start.waitFor()
  if (interrupt && !samples) {
    // Deliver both notifications in one turn, before the lost-session screen can mount.
    const [fresh] = await Promise.all([
      phone.waitForResponse((r) => r.url() === origin + '/api/v1/worklist'),
      phone.evaluate(() => {
        window.dispatchEvent(new Event('offline'))
        window.dispatchEvent(new Event('online'))
      })
    ])
    assert.equal(fresh.status(), 200)
    assert.equal((await fresh.json()).position, 'GUIDE')
    await start.waitFor()
    console.info('8.13 · Mạng trở lại ngay, kiểm lại phiên và danh sách trước khi nhận việc')
  }
  if (management) assert.equal(await phone.getByRole('button', { name: 'Xác nhận đã đo', exact: true }).count(), 0)
  if (measureStation) {
    // Make completion observable on the dispatch row, separate from the measurement gate.
    await phone.getByRole('button', { name: 'Xác nhận đã đo', exact: true }).tap()
    const [measurement] = await Promise.all([
      phone.waitForResponse((r) => r.url().endsWith('/measurement') && r.request().method() === 'POST'),
      phone.getByRole('button', { name: 'Đã đo', exact: true }).tap()
    ])
    assert.equal(measurement.status(), 200)
  }
  await capture('nhan-')
  if (interrupt && !samples) {
    const { rehearseOfflineStation } = await import('./demo/station-rights.mjs')
    const peer = await tls.issue('guide-offline.test')
    await enroll(peer)
    // Keep the second WebKit mTLS client in a separate browser process.
    const second = await mobileStation(browser)
    try {
      await rehearseOfflineStation({
        page: await login(peer, 'guide', 390, 844, second),
        start,
        capture,
        revoke: () => web.administration.revoke.execute(adminDigest, peer.fingerprint),
        pool: db.pool,
        fingerprint: peer.fingerprint
      })
    } finally {
      await second?.close()
    }
  } else await start.tap()
  await finish.waitFor()
  await phone.reload()
  await finish.waitFor()
  await capture('dang-')
  await finish.tap()
  const confirm = phone
    .locator('[role=alertdialog],[role=dialog],dialog')
    .getByRole('button', { name: 'Hoàn tất hướng dẫn', exact: true })
  await confirm.waitFor()
  // Wait out Chromium's native touch feedback before capturing the dialog.
  await phone.waitForTimeout(420)
  await capture('hoan-tat-')
  if (interrupt) {
    const offline = performance.now()
    await phone.context().setOffline(true)
    await phone.getByText('Chưa thể kiểm tra phiên').waitFor()
    assert.equal(await confirm.count(), 0)
    assert.doesNotMatch(await phone.locator('body').innerText(), /CF7-/)
    probe?.record('browser/guide/offline-mask', [performance.now() - offline])
    await capture('mat-mang-')
    const online = performance.now()
    await phone.context().setOffline(false)
    await finish.waitFor()
    probe?.record('browser/guide/reconnect', [performance.now() - online])
    assert.equal((await db.pool.query("SELECT 1 FROM audit_logs WHERE action_code='FINISH_GUIDE'")).rowCount, 0)
    await finish.tap()
    await confirm.waitFor()
  }
  const held = async () =>
    (
      await db.pool.query(`SELECT w.id,w.version,w.status,w.visit_id,w.recipient_id,
    s.dataset_id,s.recovery_epoch,(SELECT count(*)::int FROM audit_logs WHERE action_code='FINISH_GUIDE') AS finishes
    FROM visit_work_assignments w CROSS JOIN clinic_operational_state s WHERE w.position='GUIDE' AND s.id=1`)
    ).rows
  const before = await held()
  assert.equal(before.length, 1)
  assert.equal(before[0].dataset_id, db.datasetId)
  assert.equal(before[0].recovery_epoch, db.epoch)
  assert.equal(before[0].finishes, 0)
  const checkDesk = async () => {
    const [response] = await Promise.all([
      desk.waitForResponse((r) => r.url() === origin + '/api/v1/worklist'),
      desk.reload()
    ])
    assert.equal(response.status(), 200)
    assert.equal((await response.json()).position, 'DISPATCH')
    await desk.locator('h1').waitFor()
  }
  await checkDesk()
  // Model a stale tab on A. Use real middleware against the same server and leave B connected.
  let submitted = 0
  const referrals = '**/api/v1/visits/*/referrals'
  await phone.route(referrals, async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    submitted++
    if (submitted === 2 && interrupt) {
      // Forward once through the authorized TLS profile, withhold the successful response from the page.
      const response = await route.fetch({ maxRetries: 0, maxRedirects: 0 })
      const status = response.status()
      await response.dispose()
      withheldStatus = status
      return route.abort('connectionreset')
    }
    if (submitted !== 1) return route.continue()
    return route.continue({ headers: { ...route.request().headers(), 'x-clinicflow-protocol': '0' } })
  })
  const [rejected] = await Promise.all([
    phone.waitForResponse((r) => r.url().endsWith('/referrals') && r.request().method() === 'POST'),
    confirm.tap()
  ])
  assert.equal(rejected.status(), 409)
  assert.equal((await rejected.json()).error.code, 'INCOMPATIBLE_PROTOCOL')
  const reload = phone.getByRole('button', { name: 'Đã đối chiếu, tải lại' })
  await reload.waitFor()
  assert.doesNotMatch(await phone.locator('body').innerText(), /CF7-/)
  assert.deepEqual((await db.pool.query("SELECT version FROM visit_work_assignments WHERE position='GUIDE'")).rows, [
    { version: 2 }
  ])
  await capture('phien-ban-cu-')
  await reload.tap()
  await finish.waitFor()
  assert.equal(submitted, 1)
  assert.deepEqual(await held(), before)
  await checkDesk()
  await finish.tap()
  await confirm.waitFor()
  let returned = false
  const row = desk.locator('button[data-open-result]').filter({ hasText: 'CF7-03' })
  let sentAt
  if (measureStation) {
    await row.filter({ hasText: 'Chờ hướng dẫn xong' }).waitFor()
    phone.on('request', (request) => {
      if (request.method() === 'POST' && request.url().endsWith('/referrals')) sentAt ??= performance.now()
    })
  }
  phone.on('response', (r) => {
    if (!r.url().endsWith('/referrals') || !r.ok()) return
    if (r.request().method() === 'POST') returned = true
  })
  const [refresh, observedAt] = await Promise.all([
    desk.waitForResponse((r) => r.url() === origin + '/api/v1/worklist'),
    measureStation
      ? row
          .filter({ hasText: 'Thiếu dữ kiện' })
          .waitFor()
          .then(() => performance.now())
      : undefined,
    confirm.tap(),
    interrupt
      ? phone.waitForEvent('requestfailed', (r) => r.method() === 'POST' && r.url().endsWith('/referrals'))
      : Promise.resolve()
  ])
  assert.equal(refresh.status(), 200)
  const updated = await refresh.json()
  assert.equal(updated.position, 'DISPATCH')
  assert.deepEqual(await held(), [{ ...before[0], status: 'DONE', version: 3, finishes: 1 }])
  assert.ok(JSON.stringify(updated).includes('CF7-03'))
  if (interrupt) {
    assert.equal(withheldStatus, 200)
    // Reconnect explicitly after the simulated wire loss. No successful response may have reached A.
    await phone.context().setOffline(true)
    await phone.getByText('Chưa thể kiểm tra phiên').waitFor()
    assert.equal(returned, false)
    const [rechecked] = await Promise.all([
      phone.waitForResponse((r) => r.url() === origin + '/api/v1/worklist'),
      phone.context().setOffline(false)
    ])
    assert.equal(rechecked.status(), 200)
    const assignment = await db.pool.query("SELECT version,status FROM visit_work_assignments WHERE position='GUIDE'")
    assert.deepEqual(assignment.rows, [{ version: 3, status: 'DONE' }])
    assert.equal((await db.pool.query("SELECT 1 FROM audit_logs WHERE action_code='FINISH_GUIDE'")).rowCount, 1)
    console.info('8.13 · offline before submit, response dropped after commit, one completion and one audit')
  }
  await finish.waitFor({ state: 'hidden' })
  if (interrupt) {
    await capture('sau-ket-noi-')
    await capture('dieu-phoi-cap-nhat-', desk)
  }
  assert.equal(
    await phone.evaluate(() =>
      [...Object.values(localStorage), ...Object.values(sessionStorage)].some((v) => v.includes('CF7-'))
    ),
    false
  )
  assert.equal(submitted, 2)
  // Revoke the dispatch station while it is connected. Never send its session to A.
  const blocked = desk.getByRole('alert').filter({ hasText: 'Thiết bị chưa được cấp quyền' })
  if (measureStation) {
    assert.ok(observedAt > sentAt)
    await desk.bringToFront()
    await desk.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    assert.ok(await row.filter({ hasText: 'Thiếu dữ kiện' }).isVisible())
    probe?.record('browser/dispatch/send-to-visible', [observedAt - sentAt])
    console.info('1.6A · guide POST observed to dispatch row visible (ms)', Math.round(observedAt - sentAt))
    await capture('stable-', desk)
  }
  const began = performance.now()
  await web.administration.revoke.execute(adminDigest, tls.b.fingerprint)
  const revoked = performance.now()
  await blocked.waitFor()
  assert.doesNotMatch(await desk.locator('body').innerText(), /CF7-/)
  const hidden = performance.now()
  probe?.record('server/dispatch/revoke', [revoked - began])
  probe?.record('browser/dispatch/revoke-to-mask', [hidden - began])
  console.info('8.11 · revoked station hid worklist, ms including transaction', Math.round(hidden - began))
  await capture('thu-hoi-', desk)
  // After a hard reload the revoked station must not even receive the SPA.
  const denied = await desk.reload()
  assert.equal(denied.status(), 403)
  assert.equal(denied.headers()['cache-control'], 'no-store')
  assert.doesNotMatch(await denied.text(), /CF7-|clinicflow-dataset|<script/i)
  assert.equal(await desk.locator('[name=username]').count(), 0)
  assert.equal(
    await desk.evaluate(() =>
      [...Object.values(localStorage), ...Object.values(sessionStorage)].some((v) => v.includes('CF7-'))
    ),
    false
  )
  const [allowed] = await Promise.all([
    phone.waitForResponse((r) => r.url() === origin + '/api/v1/worklist'),
    phone.reload()
  ])
  assert.equal(allowed.status(), 200)
  assert.equal((await allowed.json()).position, 'GUIDE')
  await phone.close()
  console.info('8.3 · Old client blocked before write, no replay, manual retry observed on compatible station')
  const state = await db.pool.query("SELECT version,status FROM visit_work_assignments WHERE position='GUIDE'")
  assert.deepEqual(state.rows, [{ version: 3, status: 'DONE' }])
  console.info('6.19 · HTTPS · two mTLS stations · touch, reload, one completion and live dispatch refresh')
} finally {
  await mobile?.close()
  await browser?.close()
  web?.events.close()
  await host?.close()
  await runtime.end()
  await management?.close()
  await db.close()
  console.info('Station rehearsal · browser, local hosts and disposable database closed')
}
if (probe) console.info('1.6A · local station observations', await probe.save('tmp'))
