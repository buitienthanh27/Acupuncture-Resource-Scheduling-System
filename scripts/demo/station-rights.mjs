/* global document:readonly */
// OC-07 8.11 / 8.16 / 8.19. All listeners and credentials belong to this disposable test.
import assert from 'node:assert/strict'
import { importAccess } from './import-access.mjs'

async function prepareChange({ origin, password }, dataset) {
  const headers = {
    Origin: origin,
    'Content-Type': 'application/json',
    'X-ClinicFlow-Dataset': dataset,
    'X-ClinicFlow-Protocol': '1'
  }
  const request = async (path, method = 'GET', body) => {
    const result = await fetch(origin + '/api/v1/' + path, {
      headers,
      method,
      body: body && JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(12000)
    })
    assert.equal(result.status, 200, method + ' ' + path.split('/')[0] + ' ' + result.status)
    return result
  }
  const login = await request('auth/login', 'POST', { username: 'owner', password })
  headers.Cookie = login.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ')
  headers['X-CSRF-Token'] = (await login.json()).csrfToken
  const directory = await (await request('system/accounts')).json()
  const account = directory.accounts.find((a) => a.username === 'guide')
  const { id, username, displayName, employeeId, roles, active, version, grants } = account
  assert.equal(grants.length, 1)
  assert.equal(grants[0].position, 'GUIDE')
  assert.ok(grants[0].permissions.includes('MEASURE'))
  const profile = {
    username,
    displayName,
    employeeId,
    roles,
    active,
    expectedVersion: version,
    grants: [{ ...grants[0], permissions: grants[0].permissions.filter((key) => key !== 'MEASURE') }]
  }
  return async () => {
    const response = await request('system/accounts/' + id, 'PATCH', profile)
    assert.equal((await response.json()).id, id)
  }
}

const measure = (page) => page.getByRole('button', { name: 'Xác nhận đã đo', exact: true })
const hasPatient = /CF7-|Người bệnh mẫu/

async function checkHidden(page) {
  assert.doesNotMatch(await page.locator('body').innerText(), hasPatient)
  assert.equal(await page.getByRole('dialog').count(), 0)
  assert.equal(
    await page.evaluate(() =>
      [...Object.values(localStorage), ...Object.values(sessionStorage)].some((v) => /CF7-|Người bệnh mẫu/.test(v))
    ),
    false
  )
}

function track(page) {
  let ended
  const mark = (req) => {
    if (new URL(req.url()).pathname === '/api/v1/auth/events') ended ??= performance.now()
  }
  page.on('requestfinished', mark)
  page.on('requestfailed', mark)
  return async (start) => {
    try {
      await page.waitForFunction(() => !document.body.innerText.includes('CF7-03'), null, { timeout: 12000 })
      const hidden = performance.now()
      await page
        .locator('h1')
        .filter({ hasText: /Cần đăng nhập lại|Đăng nhập/ })
        .waitFor()
      assert.ok(ended && ended >= start, 'Expected old SSE connection to end')
      await checkHidden(page)
      return { streamMs: Math.round(ended - start), hiddenMs: Math.round(hidden - start) }
    } finally {
      page.off('requestfinished', mark)
      page.off('requestfailed', mark)
    }
  }
}

export async function rehearseRights({ management, db, tls, enroll, login, signIn, desk, capture, browser }) {
  const change = await prepareChange(management, db.datasetId)
  const c = await tls.issue('staff-c.test')
  const d = await tls.issue('staff-d.test')
  await enroll(c)
  await enroll(d)
  const a = await login(tls.a, 'guide', 1440, 900)
  const b = await login(c, 'guide', 390, 844)
  const offline = await login(d, 'guide', 1024, 768)
  const sessions = async () =>
    (
      await db.pool.query(
        `SELECT count(*)::int AS n FROM user_sessions s JOIN users u ON u.id=s.user_id
      WHERE u.username='guide' AND s.revoked_at IS NULL`
      )
    ).rows[0].n
  const state = async () =>
    (
      await db.pool.query(
        `SELECT v.id,v.version,v.bp_measured_at,w.status,w.version AS assignment
      FROM visits v JOIN visit_work_assignments w ON v.id=w.visit_id WHERE w.position='GUIDE'`
      )
    ).rows
  for (const page of [a, b, offline]) {
    await measure(page).waitFor()
    assert.match(await page.locator('body').innerText(), /CF7-03/)
  }
  const before = await state()
  assert.equal(before.length, 1)
  assert.equal(before[0].bp_measured_at, null)
  assert.equal(await sessions(), 3)
  await measure(a).click()
  await capture('quyen-truoc-', a)
  await offline.context().setOffline(true)
  await offline.getByText('Chưa thể kiểm tra phiên').waitFor()
  await checkHidden(offline)
  await capture('quyen-mat-mang-', offline)

  // Hold a genuine, already composed command at the network boundary until the change commits.
  const held = Promise.withResolvers()
  const release = Promise.withResolvers()
  const masked = Promise.withResolvers()
  const outcome = Promise.withResolvers()
  const route = '**/api/v1/visits/*/measurement'
  let sent = 0
  await b.route(route, async (request) => {
    sent++
    held.resolve()
    await release.promise
    try {
      const response = await request.fetch({ maxRetries: 0, maxRedirects: 0, timeout: 8000 })
      try {
        // Keep the pending HTTP result from masking the page. Measure SSE independently.
        await masked.promise
        await request.fulfill({ response })
        outcome.resolve({ status: response.status(), private: hasPatient.test(await response.text()) })
      } finally {
        await response.dispose()
      }
    } catch (err) {
      outcome.resolve({ failure: err.name })
    }
  })
  await measure(b).tap()
  const waitA = track(a),
    waitB = track(b)
  try {
    await b.getByRole('button', { name: 'Đã đo', exact: true }).tap()
    await Promise.race([held.promise, b.waitForTimeout(5000).then(() => assert.fail('No command in flight'))])
    const start = performance.now()
    const [first, second, apiMs] = await Promise.all([
      waitA(start),
      waitB(start),
      change().then(() => {
        release.resolve()
        return Math.round(performance.now() - start)
      })
    ])
    masked.resolve()
    assert.deepEqual(await outcome.promise, { status: 401, private: false })
    assert.equal(await sessions(), 0)
    await capture('quyen-da-thu-hoi-', a)
    const reconnect = performance.now()
    await offline.context().setOffline(false)
    await offline
      .locator('h1')
      .filter({ hasText: /Cần đăng nhập lại|Đăng nhập/ })
      .waitFor()
    await checkHidden(offline)
    const reconnectMs = Math.round(performance.now() - reconnect)
    await capture('quyen-noi-lai-', offline)
    assert.equal(sent, 1)
    assert.deepEqual(await state(), before)
    const [other] = await Promise.all([
      desk.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/worklist'),
      desk.reload()
    ])
    assert.equal(other.status(), 200)
    assert.equal((await other.json()).position, 'DISPATCH')
    console.info(
      '8.11/16/19 · change, SSE and mask from PATCH start',
      JSON.stringify({ apiMs, first, second, reconnectMs })
    )
  } finally {
    release.resolve()
    masked.resolve()
    await Promise.all([a, b, offline].map((page) => page.context().close()))
  }
  const next = await login(c, 'guide', 390, 844)
  await next.getByRole('button', { name: 'Đón người bệnh', exact: true }).waitFor()
  assert.equal(await measure(next).count(), 0)
  await capture('quyen-sau-dang-nhap-', next)
  await next.context().close()
  await sharedStation({ management, db, login, signIn, peer: d, capture, browser })
}

async function sharedStation({ management, db, login, signIn, peer, capture, browser }) {
  const { admin, assign } = await importAccess(browser, management)
  try {
    const remove = await assign('records', 'RECORDS', ['HISTORY_TEMPLATE'])
    const page = await login(peer, 'records', 1440, 900)
    const home = new URL(page.url()).origin
    const headers = { 'X-ClinicFlow-Dataset': db.datasetId, 'X-ClinicFlow-Protocol': '1', Origin: home }
    const get = (path, more = {}) =>
      page.request.get(home + '/api/v1/' + path, {
        headers: { ...headers, ...more },
        timeout: 5000,
        maxRedirects: 0
      })
    const path = 'intake/history/template'
    const file = await get(path)
    assert.equal(file.status(), 200)
    assert.match(file.headers()['content-disposition'], /ClinicFlow-History-v1.xlsx/)
    assert.match(file.headers()['cache-control'], /no-store/)
    assert.equal((await file.body()).subarray(0, 2).toString(), 'PK')
    await file.dispose()

    // The back entry belongs to the previous operator, in this exact browser profile.
    const old = await page.context().newPage()
    old.setDefaultTimeout(12000)
    await old.goto(home + '/worklist')
    await old
      .getByText(/Người bệnh mẫu/)
      .first()
      .waitFor()
    await old.goto('about:blank')
    await remove()
    for (const [route, more] of [
      [path],
      ['worklist'],
      ['auth/csrf'],
      ['auth/events', { Accept: 'text/event-stream' }]
    ]) {
      const result = await get(route, more)
      assert.equal(result.status(), 401, route + ' stale access ' + result.status())
      assert.match(result.headers()['cache-control'], /no-store/)
      assert.equal(result.headers()['content-disposition'], undefined)
      assert.doesNotMatch(await result.text(), /CF7-|Người bệnh mẫu|TEMPLATE_V1/)
      await result.dispose()
    }
    await signIn(page, 'guide2')
    const rejected = await get(path)
    assert.equal(rejected.status(), 403)
    assert.equal(rejected.headers()['content-disposition'], undefined)
    assert.match(rejected.headers()['cache-control'], /no-store/)
    await rejected.dispose()
    await old.goBack()
    await old
      .getByRole('heading', { name: /Hướng dẫn/i })
      .first()
      .waitFor()
    await checkHidden(old)
    await capture('may-chung-quay-lai-', old)
    await page.context().close()
    console.info(
      '8.16/19 · template received once, old file, worklist, refresh and SSE denied, new user denied file, Back clean'
    )
  } finally {
    await admin.close()
  }
}
