import assert from 'node:assert/strict'
import { capture } from './workspace-readiness.mjs'
import { showStation } from './browser.mjs'

// POS-24-S1 / LAN-04-S5. Freeze the actual write at the browser boundary.
// The request has already left the form, so SSE cannot refresh its configuration stamp.
export async function checkDraftSwitchRace({ a, station, id, fixture, password, read, confirm, duty }) {
  const page = a.page
  const admin = await station(0)
  await admin.page.goto(admin.origin + '/settings')
  await admin.page.locator('[name=username]').fill('owner')
  await admin.page.locator('[name=password]').fill(password)
  await admin.page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  const toggle = admin.page.getByRole('switch', { name: 'Nháp qua Hồ sơ' })
  await toggle.waitFor()
  const settings = async () => (await admin.get('system/settings')).json()
  const before = await settings()
  assert.equal(before.drafts, true)
  assert.equal(before.pendingDrafts, 0)
  const current = await read(a)
  assert.ok(current.draftRecipients.length > 0)
  const url = a.origin + '/api/v1/visits/' + id + '/drafts'
  const blocked = Promise.withResolvers()
  const release = Promise.withResolvers()
  await page.route(url, async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    blocked.resolve()
    await release.promise
    await route.continue()
  })
  const response = page.waitForResponse((r) => r.url() === url && r.request().method() === 'POST', { timeout: 45000 })
  try {
    await confirm(a, 'Gửi yêu cầu')
    await Promise.race([
      blocked.promise,
      response.then(() => {
        throw Error('Draft write escaped hold')
      })
    ])
    await showStation(admin.page)
    await toggle.click()
    await capture(admin.page, '618-before', admin.page.getByRole('alertdialog'))
    await confirm(admin, 'Tắt chức năng')
    await admin.page.getByRole('switch', { name: 'Nháp qua Hồ sơ', checked: false }).waitFor()
    const off = await settings()
    assert.equal(off.drafts, false)
    assert.equal(off.version, before.version + 1)
    assert.equal(off.pendingDrafts, 0)
    await capture(admin.page, '618-off', toggle)
  } finally {
    release.resolve()
  }
  const result = await response
  assert.equal(result.status(), 409, await result.text())
  assert.equal((await result.json()).error.code, 'STALE_REVISION')
  const unchanged = await read(a)
  assert.deepEqual(unchanged.draftRecipients, [])
  assert.equal(unchanged.configVersion, before.version + 1)
  assert.equal(unchanged.examVersion, current.examVersion)
  assert.equal(
    (await fixture.pool.query('SELECT visit_id FROM visit_order_drafts WHERE visit_id=$1', [id])).rowCount,
    0
  )
  assert.equal((await fixture.pool.query('SELECT visit_id FROM treatment_orders WHERE visit_id=$1', [id])).rowCount, 0)
  assert.equal((await settings()).pendingDrafts, 0)
  assert.equal(await duty.page.getByRole('button', { name: /CF7-01/ }).count(), 0)
  await showStation(page)
  const refresh = page.getByRole('button', { name: 'Chọn lại danh mục', exact: true })
  await refresh.waitFor()
  await capture(page, '618-stale', refresh)
  await refresh.click()
  assert.equal(await page.getByLabel('Nhận định của bác sĩ').inputValue(), 'Khám thử tại bàn')
  assert.equal(await page.getByRole('button', { name: 'Nhờ Hồ sơ nhập' }).count(), 0)
  await capture(page, '618-doctor', page.getByLabel('Nhận định của bác sĩ'))
  console.info(
    '4.35 · 6.18 · 7.40 · stale draft blocked after switch, no draft or order, same exam and physician notes'
  )
}
