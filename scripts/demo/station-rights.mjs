/* global document:readonly */
// OC-07 8.11 / 8.16 / 8.19 / 8.25. All listeners and credentials belong to this disposable test.
import assert from 'node:assert/strict'
import { importAccess } from './import-access.mjs'

async function prepareChange({ origin, password }, dataset, subject, position, grant) {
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
  const account = directory.accounts.find((a) => a.username === subject)
  const { id, username, displayName, employeeId, roles, active, version, grants } = account
  assert.equal(grants.length, 1)
  assert.equal(grants[0].position, position)
  assert.ok(grants[0].permissions.includes(grant))
  const profile = {
    username,
    displayName,
    employeeId,
    roles,
    active,
    expectedVersion: version,
    grants: [{ ...grants[0], permissions: grants[0].permissions.filter((key) => key !== grant) }]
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

// A second station loses connectivity twice, first with valid access and then with a revoked certificate.
export async function rehearseOfflineStation({ page, start, capture, revoke, pool, fingerprint }) {
  const context = page.context()
  const receive = page.getByRole('button', { name: 'Đón người bệnh', exact: true })
  const finish = page.getByRole('button', { name: 'Hoàn tất hướng dẫn', exact: true })
  const disconnect = async () => {
    await context.setOffline(true)
    await page.getByText('Chưa thể kiểm tra phiên').waitFor()
    await checkHidden(page)
    assert.equal(await page.getByRole('alertdialog').count(), 0)
  }
  let posts = 0
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/referrals')) posts++
  })
  try {
    await receive.waitFor()
    await disconnect()
    await start.tap()
    await start.page().getByRole('button', { name: 'Hoàn tất hướng dẫn', exact: true }).waitFor()
    await context.setOffline(false)
    await finish.waitFor()
    assert.equal(await receive.count(), 0)
    assert.match(await page.locator('body').innerText(), /CF7-03/)
    await capture('noi-lai-da-nhan-', page)
    await finish.tap()
    await page.getByRole('alertdialog', { name: 'Hoàn tất hướng dẫn?' }).waitFor()
    await disconnect()
    await revoke()
    await context.setOffline(false)
    await page.getByRole('alert').filter({ hasText: 'Thiết bị chưa được cấp quyền' }).waitFor()
    await checkHidden(page)
    await capture('noi-lai-thu-hoi-', page)
    const denied = await page.reload()
    assert.equal(denied.status(), 403)
    assert.equal(denied.headers()['cache-control'], 'no-store')
    assert.doesNotMatch(await denied.text(), /CF7-|clinicflow-dataset|<script/i)
    assert.equal(posts, 0)
    const revoked = await pool.query(
      `SELECT 1 FROM workstations w JOIN audit_logs a ON a.entity_id=w.id::text
       WHERE w.fingerprint=$1 AND w.revoked_at IS NOT NULL AND a.action_code='STATION_REVOKED'`,
      [fingerprint]
    )
    assert.equal(revoked.rowCount, 1)
    console.info(
      '8.13/19 · Trạm nối lại thấy đúng việc mới, khi bị thu hồi nhận 403, một nhật ký và không phát lệnh cũ'
    )
  } finally {
    await context.close()
  }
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
      return { streamMs: ended - start, hiddenMs: hidden - start }
    } finally {
      page.off('requestfinished', mark)
      page.off('requestfailed', mark)
    }
  }
}

export async function rehearseRights({ management, db, tls, enroll, login, signIn, desk, capture, browser, record }) {
  const change = await prepareChange(management, db.datasetId, 'guide', 'GUIDE', 'MEASURE')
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
        return performance.now() - start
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
    const reconnectMs = performance.now() - reconnect
    await capture('quyen-noi-lai-', offline)
    assert.equal(sent, 1)
    assert.deepEqual(await state(), before)
    const [other] = await Promise.all([
      desk.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/worklist'),
      desk.reload()
    ])
    assert.equal(other.status(), 200)
    assert.equal((await other.json()).position, 'DISPATCH')
    record?.('server/rights/patch', [apiMs])
    record?.('browser/rights/stream-end', [first.streamMs, second.streamMs])
    record?.('browser/rights/hide', [first.hiddenMs, second.hiddenMs])
    record?.('browser/rights/reconnect', [reconnectMs])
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
  await modeRights({ management, db, login, peer: tls.a, desk, capture })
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
    const original = await file.body()
    assert.equal(original.subarray(0, 2).toString(), 'PK')
    await file.dispose()

    // Exercise the control itself. A bare anchor cannot send the station binding.
    const form = await page.context().newPage()
    form.setDefaultTimeout(12000)
    await form.goto(home + '/worklist?history=1')
    const template = form.getByRole('button', { name: 'Tải mẫu Excel v1', exact: true })
    await template.waitFor()
    assert.equal(await form.getByRole('button', { name: 'Chọn tệp Excel' }).count(), 0)
    assert.equal(await form.locator('input[type=file]').count(), 0)
    await form.emulateMedia({ reducedMotion: 'reduce' })
    await capture('mau-excel-', form)
    const endpoint = home + '/api/v1/' + path
    const downloads = []
    form.on('download', (d) => downloads.push(d))
    await form.route(endpoint, (route) => route.fulfill({ status: 503, json: {} }), { times: 1 })
    await form.setViewportSize({ width: 390, height: 844 })
    await template.tap()
    await form.getByRole('alert').filter({ hasText: 'Chưa tải được mẫu Excel' }).waitFor()
    assert.equal(downloads.length, 0)
    await capture('loi-mau-excel-', form)
    const [download, response] = await Promise.all([
      form.waitForEvent('download'),
      form.waitForResponse(endpoint),
      template.press('Enter')
    ])
    assert.equal(response.status(), 200)
    assert.equal(response.request().headers()['x-clinicflow-dataset'], db.datasetId)
    assert.equal(response.request().headers()['x-clinicflow-protocol'], '1')
    assert.ok(response.request().headers()['x-clinicflow-viewer'])
    assert.equal(downloads.length, 1)
    assert.equal(await download.failure(), null)
    assert.equal(download.suggestedFilename(), 'ClinicFlow-History-v1.xlsx')
    const chunks = []
    for await (const part of await download.createReadStream()) chunks.push(part)
    assert.ok(original.equals(Buffer.concat(chunks)), 'Tải mẫu từ giao diện trạm')
    assert.equal(new URL(form.url()).search, '?history=1')
    const otherViewer = await get(path, { 'X-ClinicFlow-Viewer': 'previous-operator' })
    assert.equal(otherViewer.status(), 401)
    assert.equal(otherViewer.headers()['content-disposition'], undefined)
    assert.match(otherViewer.headers()['cache-control'], /no-store/)
    await otherViewer.dispose()
    console.info('6.15 · Excel template downloaded via keyboard, original bytes, no upload or stale viewer')
    await form.close()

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

// LAN-04-S7. Revoke the operator's grant after the browser has composed the command.
// A paused board keeps this test independent of automatic allocation and room capacity.
async function modeRights({ management, db, login, peer, desk, capture }) {
  const { pool } = db
  const snapshot = async () =>
    (
      await pool.query(`
    SELECT (SELECT jsonb_agg(to_jsonb(e) ORDER BY e.id) FROM initial_examinations e) exams,
           (SELECT jsonb_agg(to_jsonb(t) ORDER BY t.id) FROM treatment_sessions t) treatments,
           (SELECT jsonb_agg(to_jsonb(h) ORDER BY h.id) FROM resource_reservations h) holds`)
    ).rows[0]
  const audit = async () =>
    (
      await pool.query(`
    SELECT u.username,a.before_state->>'mode' AS previous,a.after_state->>'mode' AS mode
      FROM audit_logs a JOIN users u ON u.id=a.actor_user_id WHERE a.action_code='WEB_DISPATCH_MODE'`)
    ).rows
  const button = (page, name) => page.getByRole('button', { name, exact: true })
  const flow = (r) => new URL(r.url()).pathname === '/api/v1/flow'
  const readOnly = (page, label) => page.locator('strong[aria-label="Chế độ phân công"]').filter({ hasText: label })
  // Only this disposable rights fixture grants both operators a mode control initially.
  await db.pool.query(`
      UPDATE user_positions SET permissions=array_append(permissions,'DISPATCH_MODE')
        WHERE position='DISPATCH' AND user_id=(SELECT id FROM users WHERE username='proxy');
      UPDATE clinic_operational_state SET auto_resume_required=true WHERE id=1`)
  const before = await snapshot()
  assert.ok(before.holds?.length && before.treatments?.length)
  const revoke = await prepareChange(management, db.datasetId, 'proxy', 'DISPATCH', 'DISPATCH_MODE')
  const a = await login(peer, 'proxy', 1024, 768)
  const stale = Promise.withResolvers()
  let attempts = 0
  try {
    await button(a, 'Tự động').click()
    await button(a, 'Bật tự động').waitFor()
    await capture('doi-che-do-cho-', a)
    await a.route('**/api/v1/flow', async (route) => {
      if (route.request().method() !== 'POST') return route.continue()
      attempts++
      try {
        const cmd = route.request().postDataJSON().command
        assert.equal(cmd.action, 'DISPATCH_MODE')
        assert.equal(cmd.mode, 'AUTO_ASSIGN')
        await revoke()
        const response = await route.fetch({ maxRedirects: 0, maxRetries: 0, timeout: 8000 })
        try {
          assert.equal(response.status(), 401)
          assert.doesNotMatch(await response.text(), hasPatient)
          await route.fulfill({ response })
          stale.resolve(true)
        } finally {
          await response.dispose()
        }
      } catch (error) {
        stale.resolve(error)
        await route.abort()
      }
    })
    await button(a, 'Bật tự động').click()
    const result = await Promise.race([
      stale.promise,
      a.waitForTimeout(12000).then(() => new Error('No stale command'))
    ])
    if (result !== true) throw result
    await a
      .locator('h1')
      .filter({ hasText: /Cần đăng nhập lại|Đăng nhập/ })
      .waitFor()
    await checkHidden(a)
    await capture('doi-che-do-thu-hoi-', a)
    assert.equal(attempts, 1)
    assert.deepEqual(await audit(), [])
    assert.deepEqual(await snapshot(), before)
  } finally {
    await a.context().close()
  }

  // A can still observe changes after a fresh login but cannot send a second command.
  const observer = await login(peer, 'proxy', 1024, 768)
  try {
    await readOnly(observer, 'Gợi ý').waitFor()
    assert.equal(await button(observer, 'Tự động').count(), 0)
    await desk.reload()
    await button(desk, 'Tự động').click()
    // Observe the real SSE signal separately from HTTP refresh and persistence after reload.
    const cdp = await observer.context().newCDPSession(observer)
    await cdp.send('Network.enable')
    const updates = new Set()
    cdp.on('Network.eventSourceMessageReceived', ({ data }) => {
      const message = JSON.parse(data)
      if (message.type === 'invalidate') updates.add(message.boardRevision)
    })
    const [posted, refresh] = await Promise.all([
      desk.waitForResponse((r) => flow(r) && r.request().method() === 'POST'),
      observer.waitForResponse(
        async (r) => flow(r) && r.request().method() === 'GET' && r.ok() && (await r.json()).plan.mode === 'AUTO_ASSIGN'
      ),
      button(desk, 'Bật tự động').click()
    ])
    assert.equal(posted.status(), 200)
    const changed = await refresh.json()
    assert.equal(changed.mayChangeMode, false)
    assert.equal(changed.plan.autoPaused, true)
    const state = await pool.query('SELECT board_revision FROM clinic_operational_state WHERE id=1')
    assert.ok(updates.has(String(state.rows[0].board_revision)), 'Expected committed board revision on SSE')
    await cdp.detach()
    await readOnly(observer, 'Tự động').waitFor()
    await button(desk, 'Tiếp tục sau sự cố').waitFor()
    // Playwright APIRequestContext needs the original browser origin for this replay.
    const request = posted.request()
    assert.ok(request.headers()['idempotency-key'])
    const duplicate = await desk.request.fetch(request, {
      headers: { ...request.headers(), origin: new URL(desk.url()).origin },
      maxRedirects: 0,
      maxRetries: 0
    })
    assert.equal(duplicate.status(), 200)
    assert.deepEqual(await duplicate.json(), await posted.json())
    await duplicate.dispose()
    await capture('doi-che-do-da-ghi-', desk)
    await capture('doi-che-do-chi-xem-', observer)
    await Promise.all([observer.reload(), desk.reload()])
    await readOnly(observer, 'Tự động').waitFor()
    await button(desk, 'Tiếp tục sau sự cố').waitFor()
    assert.equal(await button(observer, 'Gợi ý').count(), 0)
    assert.deepEqual(await audit(), [{ username: 'dispatch', previous: 'RECOMMEND_ONLY', mode: 'AUTO_ASSIGN' }])
    assert.deepEqual(await snapshot(), before)
    console.info(
      '8.25 · LAN-04-S7 · revoked A 401, B 200 + replay 200, one mode audit, SSE revision, A read-only refresh and reload, holds unchanged'
    )
  } finally {
    await observer.context().close()
  }
}
