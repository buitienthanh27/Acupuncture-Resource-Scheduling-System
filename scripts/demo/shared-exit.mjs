/* global document:readonly */
// Browser globals used inside Playwright page callbacks.
import assert from 'node:assert/strict'
import { showStation } from './browser.mjs'

export async function exerciseSharedExit({ fixture, station, c, id, click, confirm, patient, read, write, layout }) {
  const other = await station(1)
  await other.login('tech2', 'TECHNICIAN')
  const step = (await read(c)).steps.find((s) => s.kind === 'SETUP_DIRECT')
  assert.equal(step.status, 'IN_PROGRESS')
  const load = async () =>
    (
      await fixture.pool.query(
        `
    SELECT p.status,p.actual_ended_at,p.effective_segments,t.bed_id,t.version
    FROM treatment_session_steps p JOIN treatment_sessions t ON t.id=p.session_id WHERE p.id=$1`,
        [step.id]
      )
    ).rows[0]
  let original = await load()
  const loginTitle = c.page.getByRole('heading', { name: 'Đăng nhập hệ thống' })
  const header = c.page.getByRole('banner')
  const exit = header.getByRole('button', { name: 'Đăng xuất', exact: true })
  const choice = c.page.getByRole('alertdialog', { name: 'Đăng xuất?' })
  const stay = choice.getByRole('button', { name: 'Ở lại', exact: true })
  const checkCancel = async () => {
    await choice.waitFor({ state: 'detached' })
    assert.ok(await exit.evaluate((el) => document.activeElement === el), 'Phải trả tiêu điểm về Đăng xuất')
    assert.deepEqual(await load(), original)
  }
  assert.equal(await c.page.getByRole('button', { name: 'Xác nhận và đăng xuất' }).count(), 0)
  await layout(c, 'ktv-cong-doan')
  await exit.tap()
  await choice.getByRole('button', { name: 'Chỉ đăng xuất' }).waitFor()
  assert.equal(await choice.getByLabel('Lý do hoàn tất sớm').count(), 0)
  await layout(c, 'chon-dang-xuat')
  await c.page.keyboard.press('Escape')
  await checkCancel()
  await header.getByRole('button', { name: /Menu tài khoản/ }).focus()
  await exit.tap()
  await stay.and(c.page.locator(':focus')).waitFor()
  await stay.tap()
  await checkCancel()
  await exit.press('Enter')
  await stay.and(c.page.locator(':focus')).waitFor()
  await c.page.keyboard.press('Escape')
  await checkCancel()
  if (process.env.CLINICFLOW_SHOTS) await layout(c, 'tra-tieu-diem')
  console.info('8.16 · Chạm + Escape, chạm + Ở lại, Enter + Escape đều trả tiêu điểm và giữ nguyên công đoạn')
  await exit.click()
  await confirm(c, 'Chỉ đăng xuất')
  await loginTitle.waitFor()
  assert.deepEqual(await load(), original)
  await c.login('tech2', 'TECHNICIAN')
  await patient(c).tap()
  await c.page.getByRole('button', { name: 'Hoàn tất Thiết lập', disabled: false }).waitFor()
  console.info('POS-14-S1 · Đăng xuất riêng giữ nguyên công đoạn đang chạy')

  await exit.click()
  const staleSheet = choice
  await staleSheet.getByRole('button', { name: /Hoàn tất sớm và đăng xuất/ }).waitFor()
  const originalDetail = await read(other)
  const report = await write(other, originalDetail, {
    action: 'REPORT_ISSUE',
    visitId: id,
    sessionVersion: originalDetail.sessionVersion,
    stepId: step.id,
    category: 'TIME',
    reason: 'Đối chiếu mốc thử tại máy khác'
  })
  assert.equal(report.status(), 200, await report.text())
  await staleSheet.getByRole('alert').filter({ hasText: 'Công đoạn hoặc phân công đã thay đổi' }).waitFor()
  assert.ok(await staleSheet.getByRole('button', { name: 'Xác nhận và đăng xuất' }).isDisabled())
  await layout(c, 'roi-may-ban-cu')
  await staleSheet.getByRole('button', { name: 'Xem dữ liệu mới' }).click()
  await staleSheet.waitFor({ state: 'detached' })
  const changed = await load()
  assert.deepEqual(changed, { ...original, version: original.version + 1 })
  original = changed
  console.info('POS-14-S1 · Phiên bản công đoạn đổi từ máy khác, xác nhận cũ bị khóa')

  const path = '**/api/v1/flow/completion-exit/*/confirm'
  // A tab opened *before* leaving must hide the task even without another round trip.
  const sibling = await c.page.context().newPage()
  await sibling.goto(c.origin + '/worklist')
  await patient({ page: sibling }).click()
  await sibling.getByRole('button', { name: 'Hoàn tất Thiết lập', disabled: false }).waitFor()
  await sibling.route('**/api/v1/**', (route) => route.abort('internetdisconnected'))
  await showStation(c.page)
  let release
  const lost = new Promise((resolve) => {
    release = resolve
  })
  await c.page.route(
    path,
    async (route) => {
      await lost
      await route.abort('connectionreset')
    },
    { times: 1 }
  )
  const reason = 'Công đoạn mẫu thực tế đã hoàn tất'
  // A visible task may still be disabled until the requested fresh revision arrives.
  await c.page.getByRole('button', { name: 'Hoàn tất Thiết lập', disabled: false }).waitFor()
  await exit.click()
  const sheet = choice
  const reference = await sheet.getByText(/^Mã đối chiếu [A-F0-9]{8}$/).innerText()
  await sheet.getByRole('button', { name: /Hoàn tất sớm và đăng xuất/ }).tap()
  assert.ok(await sheet.getByLabel('Lý do hoàn tất sớm').evaluate((el) => document.activeElement === el))
  assert.ok(await sheet.getByRole('button', { name: 'Xác nhận và đăng xuất' }).isDisabled())
  await sheet.getByLabel('Lý do hoàn tất sớm').fill(reason)
  await layout(c, 'xac-nhan-va-dang-xuat')
  const auth = await (await c.get('auth/me')).json()
  const cookies = await c.page.context().cookies(c.origin)
  const atCommit = c.page.waitForRequest(
    (request) =>
      request.method() === 'POST' &&
      new URL(request.url()).pathname.startsWith('/api/v1/flow/completion-exit/') &&
      request.url().endsWith('/confirm')
  )
  await sheet.getByRole('button', { name: 'Xác nhận và đăng xuất' }).click()
  let firstUrl
  try {
    firstUrl = (await atCommit).url()
    await c.page.getByText('Đang xác nhận và đăng xuất…', { exact: true }).waitFor()
    await c.page.getByText(/đăng nhập lại bằng tài khoản vừa thao tác để đối chiếu/).waitFor()
    assert.equal(await c.page.locator('[data-clinical-workspace]').count(), 0)
    assert.equal(await c.page.getByText(reason, { exact: true }).count(), 0)
    await sibling.getByRole('heading', { name: 'Đăng nhập hệ thống' }).waitFor({ timeout: 5000 })
    assert.equal(await sibling.locator('[data-clinical-workspace]').count(), 0)
    assert.doesNotMatch(await sibling.locator('body').innerText(), /CF7-01|Người bệnh mẫu|Hoàn tất Thiết lập/)
    console.info('8.16 · Tab cũ đã ẩn lượt và về đăng nhập khi không thể đọc lại API')
    await layout({ page: sibling }, 'roi-may-tab-cu')
    await layout(c, 'roi-may-an-du-lieu')
    assert.equal((await c.get('flow/' + id)).status(), 401)
    assert.equal((await c.get('auth/csrf')).status(), 401)
    assert.equal((await c.post('refresh', {}, auth.csrfToken)).status(), 401)
    assert.deepEqual(await load(), original)
    assert.equal((await other.get('auth/me')).status(), 200)
    const tab = await c.page.context().newPage()
    try {
      await tab.goto(c.origin + '/worklist')
      await tab.getByRole('heading', { name: 'Đăng nhập hệ thống' }).waitFor()
      assert.equal(await tab.locator('[data-clinical-workspace]').count(), 0)
    } finally {
      await tab.close()
    }
  } finally {
    release()
    await sibling.close()
  }
  await loginTitle.waitFor()

  const key = new URL(firstUrl).pathname.split('/').at(-2)
  assert.equal(reference, 'Mã đối chiếu ' + key.slice(-8).toUpperCase())
  const resultPath = 'flow/completion-exit/' + key
  async function successor(expectedStatus) {
    await c.login('tech', 'TECHNICIAN')
    assert.equal((await c.get(resultPath)).status(), 404)
    const { csrfToken } = await (await c.get('auth/me')).json()
    const denied = await c.request.post(firstUrl, {
      headers: { Origin: c.origin, 'X-CSRF-Token': csrfToken },
      data: {}
    })
    assert.equal(denied.status(), 404)
    assert.doesNotMatch(await denied.text(), /CF7-01|earlyReason|visitId|stepId/)
    await c.page.reload()
    await c.page.getByRole('heading', { name: 'Thực hiện thủ thuật' }).waitFor()
    assert.equal(await patient(c).count(), 0)
    assert.equal(await c.page.getByText(/Chưa ghi nhận công đoạn|Đã ghi nhận công đoạn/).count(), 0)
    assert.equal(await c.page.getByText(reference, { exact: true }).count(), 0)
    const browserState = await c.page.evaluate(() => JSON.stringify({ localStorage, sessionStorage }))
    const privateData = new RegExp(reason + '|CF7-01|' + step.id + '|' + id)
    assert.doesNotMatch(browserState, privateData)
    assert.doesNotMatch(await c.page.locator('body').innerText(), privateData)
    await layout(c, expectedStatus === 'PENDING' ? 'nguoi-sau-chua-ghi' : 'nguoi-sau-da-ghi')
    await c.login('tech2', 'TECHNICIAN')
    const status = await c.get(resultPath)
    assert.equal(status.status(), 200)
    assert.deepEqual(await status.json(), { status: expectedStatus })
    await c.page.getByText(reference, { exact: true }).waitFor()
  }
  await successor('PENDING')
  await c.page.getByRole('button', { name: 'Gửi lại và đăng xuất' }).waitFor()
  await layout(c, 'roi-may-chua-ghi')
  console.info(
    'LAN-03-S4 · Mất kết nối trước khi gửi lệnh ghi. Người sau không đọc hoặc gửi lại được. Tài khoản ban đầu thấy chưa ghi'
  )

  // Fail the last database write of the combined operation in this disposable schema.
  await fixture.pool.query(`
    CREATE FUNCTION test_fail_exit_revoke() RETURNS trigger LANGUAGE plpgsql AS $test$
    BEGIN
      IF OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL AND OLD.user_id =
        (SELECT id FROM users WHERE username='tech2') THEN RAISE EXCEPTION 'synthetic logout failure'; END IF;
      RETURN NEW;
    END;
    $test$;
    CREATE TRIGGER test_fail_exit_revoke BEFORE UPDATE ON user_sessions
      FOR EACH ROW EXECUTE FUNCTION test_fail_exit_revoke()`)
  async function retryExit() {
    await showStation(c.page)
    await click(c, 'Gửi lại và đăng xuất')
    await confirm(c, 'Gửi lại và đăng xuất')
    await loginTitle.waitFor()
  }
  try {
    const denied = c.page.waitForResponse((r) => r.url() === firstUrl && r.request().method() === 'POST')
    await retryExit()
    assert.equal((await denied).status(), 503)
    assert.deepEqual(await load(), original)
    const saved = await fixture.pool.query('SELECT completed_at FROM completion_exits WHERE id=$1', [key])
    assert.equal(saved.rows[0].completed_at, null)
    assert.equal(
      (
        await fixture.pool.query("SELECT 1 FROM audit_logs WHERE entity_id=$1 AND action_code='WEB_COMPLETE_STEP'", [
          id
        ])
      ).rowCount,
      0
    )
    assert.equal((await fixture.pool.query('SELECT 1 FROM idempotency_keys WHERE key=$1', [key])).rowCount, 0)
  } finally {
    await fixture.pool.query(
      'DROP TRIGGER test_fail_exit_revoke ON user_sessions; DROP FUNCTION test_fail_exit_revoke()'
    )
  }
  console.info('LAN-03-S4 · Lỗi thu hồi phiên hoàn tác công đoạn, nhật ký và biên nhận')
  await c.login('tech2', 'TECHNICIAN')
  const retryCookies = await c.page.context().cookies(c.origin)
  let committed
  await c.page.route(
    path,
    async (route) => {
      assert.equal(route.request().url(), firstUrl)
      committed = await route.fetch()
      await route.abort('connectionreset')
    },
    { times: 1 }
  )
  await retryExit()
  assert.equal(committed?.status(), 204)
  const final = await load()
  assert.equal(final.status, 'COMPLETED')
  assert.ok(final.actual_ended_at instanceof Date)
  assert.equal(final.bed_id, original.bed_id)
  assert.equal(final.version, original.version + 1)
  const stage = (await fixture.pool.query('SELECT command,completed_at FROM completion_exits WHERE id=$1', [key]))
    .rows[0]
  assert.equal(stage.command, null)
  assert.ok(stage.completed_at instanceof Date)
  const audit = (
    await fixture.pool.query(
      `
    SELECT action_code FROM audit_logs WHERE entity_id=$1 AND action_code='WEB_COMPLETE_STEP'`,
      [id]
    )
  ).rows
  assert.equal(audit.length, 1)
  for (const previous of [cookies, retryCookies]) {
    const old = await c.request.get(c.origin + '/api/v1/flow/' + id, {
      headers: { Cookie: previous.map((item) => item.name + '=' + item.value).join('; ') }
    })
    assert.equal(old.status(), 401)
  }
  assert.equal((await other.get('auth/me')).status(), 200)
  await successor('RECORDED')
  await c.page.getByText('Đã ghi nhận công đoạn', { exact: true }).waitFor()
  assert.equal(await c.page.getByRole('button', { name: 'Gửi lại và đăng xuất' }).count(), 0)
  await layout(c, 'roi-may-da-ghi')
  const reopened = await c.page.context().newPage()
  try {
    await reopened.goto(c.origin + '/worklist')
    await reopened.getByText('Đã ghi nhận công đoạn', { exact: true }).waitFor()
    await reopened.getByRole('button', { name: 'Đã xem', exact: true }).click()
  } finally {
    await reopened.close()
  }
  assert.deepEqual(await load(), final)
  console.info(
    'LAN-03-S4 · Mất phản hồi sau commit. Chỉ có một công đoạn được ghi, phiên máy khác còn hiệu lực và người ban đầu đối chiếu được biên nhận'
  )
}
