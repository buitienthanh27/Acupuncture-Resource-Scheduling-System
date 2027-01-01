// Synthetic acceptance desk. Real login, permissions, files and database. Block OS clipboard in automation.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { mobileStation } from './demo/browser.mjs'
import { startLocalWeb } from './web.mjs'
import { isolatedTrialDatabase } from './demo/trial-database.mjs'
import { prepareMixedTrial, testNumber } from './demo/trial-fixtures.mjs'

const button = (where, name) => where.getByRole('button', { name, exact: true })
const output = process.env.CLINICFLOW_SHOTS ?? 'tmp/oc07-mixed-trial'
const shot = (page, name) => page.screenshot({ path: output + '/' + name + '.png', animations: 'disabled' })
const record = (page) =>
  page.getByRole('region', { name: 'Danh sách công việc' }).getByRole('button', { name: /POS15-SEPARATE/ })
const review = process.argv.includes('--review')
const errors = []
let pool, browser, web

async function login(account, mobile) {
  const page = await (mobile?.browser ?? browser).newPage({
    locale: 'vi-VN',
    viewport: review ? null : { width: 1366, height: 768 },
    hasTouch: !review,
    ...mobile?.options,
    reducedMotion: review ? 'no-preference' : 'reduce'
  })
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => errors.push(e.name))
  page.on('request', (r) => {
    if (
      r.url().includes(testNumber) ||
      r.postData()?.includes('NO-RAW-QR-ADDRESS') ||
      r.url().includes('/patient-images/')
    )
      errors.push('Unexpected identity request')
  })
  if (!review)
    await page.route('**/*', async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue()
      const response = await route.fetch()
      await route.fulfill({
        response,
        headers: { ...response.headers(), 'permissions-policy': 'clipboard-write=(), clipboard-read=()' }
      })
    })
  await page.goto(web.origin + '/login')
  await page.fill('[name=username]', account)
  await page.fill('[name=password]', web.password)
  await button(page, 'Đăng nhập').click()
  await page.waitForURL((u) => !u.pathname.endsWith('/login'))
  return page
}

// Hold only the response. The app and temporary database handle the original request.
async function holdResponse(page, path, submit, inspect, discard = false) {
  const received = Promise.withResolvers()
  const release = Promise.withResolvers()
  const completed = Promise.withResolvers()
  const url = '**/' + path
  await page.route(
    url,
    async (route) => {
      try {
        const response = await route.fetch({ timeout: 10000 })
        received.resolve(response.status())
        await release.promise
        if (discard) await route.abort('failed')
        else await route.fulfill({ response })
        completed.resolve()
      } catch (error) {
        received.reject(error)
        completed.resolve(error)
      }
    },
    { times: 1 }
  )
  try {
    const [, status] = await Promise.all([page.waitForRequest(url), received.promise, submit()])
    assert.equal(status, 200)
    await inspect()
  } finally {
    release.resolve()
  }
  assert.equal(await completed.promise, undefined)
}

async function compact(page, name) {
  const original = page.viewportSize()
  for (const [width, height] of [
    [1024, 768],
    [390, 844],
    [320, 680]
  ]) {
    await page.setViewportSize({ width, height })
    await shot(page, name + '-' + width)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const dialog = page.locator('dialog[open], [role="dialog"]:visible').last()
    await dialog.waitFor()
    assert.ok(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth + 1))
  }
  await page.setViewportSize(original)
}

async function reception(page, mobile) {
  const before = () =>
    pool
      .query(
        `SELECT p.id,p.version,p.display_name,p.birth_date,n.national_id,
    (SELECT count(*) FROM patients) AS patients, (SELECT count(*) FROM visits) AS visits
    FROM patients p LEFT JOIN patient_national_ids n ON n.patient_id=p.id
    WHERE p.internal_code IN ('BN-QR-01','BN-QR-02') ORDER BY p.internal_code`
      )
      .then((r) => r.rows)
  const original = await before()
  assert.deepEqual(
    original.map((p) => p.national_id),
    [testNumber, null]
  )
  const reader = page.getByRole('textbox', { name: 'Đầu đọc QR' })
  const qr = (name, dob, id = testNumber) => [id, '', name, dob, 'Nữ', 'NO-RAW-QR-ADDRESS', '02022023'].join('|')
  let calls = 0
  page.on('request', (r) => {
    if (r.url().endsWith('/patients/duplicate-review')) calls++
  })
  for (const [code, scan, expected] of [
    ['a', qr('Lê Minh An', '29022000', '000000000737'), /Đã đọc QR/],
    ['b', qr('Trần An Bình', '19031986'), /Trùng số căn cước/],
    ['c', qr('Trần An Nhiên', '20031985'), /Có 2 thông tin khác nhau/],
    ['d', testNumber + '||Tran An Binh|1903', /Không đọc được mã/]
  ]) {
    await button(page, 'Quét QR').click()
    await reader.pressSequentially(scan)
    await reader.press('Enter')
    await page.getByText(expected).first().waitFor()
    if (code === 'a') assert.equal(await page.getByLabel('Họ và tên', { exact: true }).inputValue(), 'Lê Minh An')
    if (code === 'd') {
      assert.equal(await reader.inputValue(), '')
      if (!mobile) await compact(page, 'qr-d')
      await shot(page, 'qr-d')
      await button(page, 'Tìm hồ sơ').tap()
      await page.locator('[data-lookup]:focus').waitFor()
      assert.equal(await page.locator('[data-lookup]').inputValue(), '')
      assert.equal(await page.locator('dialog[open]').count(), 0)
      assert.deepEqual(await before(), original)
      continue
    }
    await shot(page, 'qr-' + code)
    await page.keyboard.press('Escape')
    await page.locator('dialog[open]').first().waitFor({ state: 'hidden' })
    assert.deepEqual(await before(), original)
  }
  assert.equal(calls, 3)
  // A response already read by the server must not revive a cancelled scan above a new lookup.
  await button(page, 'Quét QR').click()
  await reader.fill(qr('Trần An Bình', '19031986'))
  await holdResponse(
    page,
    'patients/duplicate-review',
    () => reader.press('Enter'),
    async () => {
      assert.equal(await reader.inputValue(), '')
      await page.keyboard.press('Escape')
      await button(page, 'Quét QR').tap()
      await reader.fill(qr('Lê Minh An', '29022000', '000000000737'))
      await reader.press('Enter')
      await page
        .getByText(/Đã đọc QR/)
        .first()
        .waitFor()
    }
  )
  assert.equal(await page.getByLabel('Họ và tên', { exact: true }).inputValue(), 'Lê Minh An')
  assert.equal(await page.getByText(/Trùng số căn cước/).count(), 0)
  assert.equal(calls, 5)
  await shot(page, 'qr-switched')
  if (!mobile) await compact(page, 'qr-switched')
  await page.keyboard.press('Escape')
  await page.locator('dialog[open]').first().waitFor({ state: 'hidden' })
  // Same name and date, no number on file. Neither a second Enter nor a cancelled choice may link it.
  await button(page, 'Quét QR').click()
  await reader.fill(qr('Người thử không thẻ'.normalize('NFD'), '19031986', '000000000738'))
  if (mobile) await button(page, 'Đối chiếu').tap()
  else await reader.press('Enter')
  const existing = page.getByRole('region', { name: 'Đối chiếu hồ sơ nghi trùng' })
  await existing.getByText(/BN-QR-02/).waitFor()
  assert.equal(await existing.getByText(/BN-QR-01/).count(), 0)
  assert.ok(await existing.evaluate((node) => node === document.activeElement))
  await page.keyboard.press('Enter')
  assert.ok(await existing.isVisible())
  assert.deepEqual(await before(), original)
  await shot(page, 'qr-no-number')
  await button(existing, 'Chọn hồ sơ').click()
  const confirm = page.getByRole('alertdialog', { name: 'Mở hồ sơ đã có?' })
  await button(confirm, 'Quay lại').click()
  await existing.getByText(/BN-QR-02/).waitFor()
  assert.deepEqual(await before(), original)
  await button(existing, 'Chọn hồ sơ').click()
  await button(confirm, 'Mở hồ sơ').click()
  await button(page, 'Mở hồ sơ BN-QR-02').waitFor()
  assert.equal(await page.locator('[data-lookup]').inputValue(), 'BN-QR-02')
  assert.equal(calls, 6)
  // Abandon an in-flight lookup for a different person. The manual search takes precedence.
  await button(page, 'Quét QR').click()
  await reader.fill(qr('Trần An Bình', '19031986'))
  const search = page.locator('[data-lookup]')
  await holdResponse(
    page,
    'patients/duplicate-review',
    () => reader.press('Enter'),
    async () => {
      await button(page, 'Tìm hồ sơ').tap()
      await page.locator('[data-lookup]:focus').waitFor()
      assert.equal(await search.inputValue(), '')
      await search.fill('BN-QR-02')
    }
  )
  assert.equal(calls, 7)
  await button(page, 'Mở hồ sơ BN-QR-02').click()
  await page.locator('aside[aria-label="Hồ sơ bệnh nhân"]').getByText('19/03/1986', { exact: true }).waitFor()
  assert.equal(await button(page, 'Ảnh căn cước').count(), 0)
  assert.deepEqual(await before(), original)
  await shot(page, 'manual')
  assert.equal(await page.locator('dialog[open]').count(), 0)
  console.log(
    'QR A–D, cancelled lookup, rescan, unnumbered match, search during lookup. 7 checks, no patient/visit change'
  )
}

async function forbidden(page, response) {
  const { csrfToken } = await (await page.request.get(web.origin + '/api/v1/auth/me')).json()
  const denied = await page.request.post(response.url(), {
    headers: { Origin: web.origin, 'X-CSRF-Token': csrfToken },
    data: response.request().postDataJSON()
  })
  assert.equal(denied.status(), 403)
  assert.doesNotMatch(await denied.text(), /POS15-SEPARATE|CF7-T1|Xoa bóp/)
}

async function records(page, other) {
  const counters = async () =>
    (
      await pool.query(`SELECT
    (SELECT count(*)::int FROM legacy_entry_receipts) AS entries,
    (SELECT count(*)::int FROM record_period_files) AS issued,
    (SELECT count(*)::int FROM record_period_saves) AS saved,
    c.discharge_recorded_at AS discharged
    FROM treatment_courses c JOIN patients p ON p.id=c.patient_id WHERE p.internal_code='POS15-SEPARATE'`)
    ).rows[0]
  const counts = (entries, issued = 0) => ({ entries, issued, saved: 0, discharged: null })
  const post = (path) => page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/' + path))
  const ask = page.getByRole('alertdialog')
  await record(page).click()
  await button(page, 'Chỉ hoàn thiện').click()
  await button(ask, 'Xác nhận hoàn thiện').click()
  await button(page, 'Ghi nhận ra viện').waitFor()
  assert.deepEqual(await counters(), counts(0))
  const sheet = page.getByRole('dialog', { name: 'Nhập sang phần mềm cũ' })
  const [fields] = await Promise.all([post('legacy-entry/fields'), button(page, 'Sao chép dữ liệu').click()])
  assert.equal(fields.status(), 200)
  const { day } = await fields.json()
  assert.match(day, /^\d{4}-\d{2}-\d{2}$/)
  const date = day.split('-').reverse().join('/')
  await sheet.getByText('POS15-SEPARATE', { exact: true }).waitFor()
  await sheet.getByText(date, { exact: true }).waitFor()
  await other.getByRole('region', { name: 'Danh sách công việc' }).waitFor()
  assert.equal(await record(other).count(), 0)
  await forbidden(other, fields)
  assert.equal(await page.evaluate(() => document.featurePolicy.allowsFeature('clipboard-write')), false)
  await sheet.getByText('0/3 đã đối chiếu').waitFor()
  let submissions = 0
  page.on('request', (r) => {
    if (r.url().endsWith('/legacy-entry/confirm')) submissions++
  })
  // Transfer only the actual selection into a separate, memory-only form. Never touch the system clipboard.
  const expected = [
    ['Thủ thuật', 'Xoa bóp'],
    ['Mã nhân viên', 'CF7-T1'],
    ['Thời gian', '23:41:00 – 00:01:00']
  ]
  const destination = await browser.newPage({ viewport: { width: 510, height: 420 } })
  await destination.context().setOffline(true)
  await destination.setContent(`<html lang="vi"><meta charset="utf-8">
    <style>body{font:16px system-ui;margin:24px;color:#133a36}input{display:block;width:100%;padding:10px;
    border:1px solid #65827e;border-radius:6px;margin:5px 0 14px;font:inherit}small{color:#49635f}</style>
    <small>PHIẾU GIẢ LẬP · NGOẠI TUYẾN · KHÔNG LƯU</small><h3>POS15-SEPARATE · ${date}</h3>
    ${expected.map(([name]) => '<label>' + name + '<input autocomplete="off"></label>').join('')}</html>`)
  async function transfer(from, to) {
    await page.bringToFront()
    await button(sheet, 'Chép và kiểm ' + from).click()
    await ask.getByText('POS15-SEPARATE · ' + date, { exact: false }).waitFor()
    const source = ask.getByRole('textbox', { name: 'Chép thủ công ' + from })
    await source.waitFor()
    await page.waitForFunction(
      (el) => el.value.length && el.selectionStart === 0 && el.selectionEnd === el.value.length,
      await source.elementHandle()
    )
    const selected = await source.evaluate((el) => el.value.slice(el.selectionStart, el.selectionEnd))
    await destination.bringToFront()
    const target = destination.getByLabel(to)
    await target.focus()
    await destination.keyboard.insertText(selected)
    await page.bringToFront()
    return target.inputValue()
  }
  assert.equal(await transfer('Thủ thuật', 'Mã nhân viên'), 'Xoa bóp')
  await shot(destination, 'w9-wrong')
  await button(ask, 'Quay lại').click()
  await sheet.getByText('0/3 đã đối chiếu').waitFor()
  assert.equal(submissions, 0)
  assert.deepEqual(await counters(), counts(0))
  await destination.getByLabel('Mã nhân viên').fill('')
  console.log('W9 deliberate field mismatch cancelled by operator, no submission or receipt')
  let n = 0
  for (const [label, value] of expected) {
    assert.equal(await transfer(label, label), value)
    if (n === 0) await shot(page, 'w9-before-confirm')
    assert.deepEqual(await counters(), counts(n))
    if (n === 0) {
      // Lose the response after a real commit. Neither the network returning nor the operator reopening may retry.
      try {
        await holdResponse(
          page,
          'legacy-entry/confirm',
          () => button(ask, 'Xác nhận đã nhập').tap(),
          async () => {
            assert.deepEqual(await counters(), counts(1))
            await page.context().setOffline(true)
            await page.getByRole('heading', { name: 'Chưa thể kiểm tra phiên' }).waitFor()
            assert.equal(await sheet.count(), 0)
            assert.doesNotMatch(await page.locator('body').innerText(), /POS15-|Xoa bóp|CF7-T1|23:41/)
            await shot(page, 'w9-offline')
          },
          true
        )
      } finally {
        await page.context().setOffline(false)
      }
      await record(page).click()
      await button(page, 'Sao chép dữ liệu').click()
      await sheet.getByText('1/3 đã đối chiếu').waitFor()
      assert.equal(submissions, 1)
      assert.deepEqual(await counters(), counts(1))
      await shot(page, 'w9-recovered')
      await compact(page, 'w9-recovered')
      console.log('W9 committed before network loss. Data hidden offline, one receipt and one POST after reopening')
      n++
      continue
    }
    const [confirmed, loaded] = await Promise.all([
      post('legacy-entry/confirm'),
      post('legacy-entry/fields'),
      button(ask, 'Xác nhận đã nhập').click()
    ])
    assert.ok(confirmed.ok() && loaded.ok())
    await sheet.getByText(++n + '/3 đã đối chiếu').waitFor()
  }
  assert.deepEqual(
    await destination.locator('input').evaluateAll((inputs) => inputs.map((field) => field.value)),
    expected.map(([, value]) => value)
  )
  await shot(destination, 'w9-target')
  await destination.close()
  await page.reload()
  await record(page).click()
  await button(page, 'Sao chép dữ liệu').click()
  await sheet.getByText('3/3 đã đối chiếu').waitFor()
  assert.deepEqual(await counters(), counts(3))
  assert.equal(submissions, 3)
  await shot(page, 'w9')
  await page.keyboard.press('Escape')
  await sheet.waitFor({ state: 'detached' })
  // Compare against the completed step, independently of the app's day/visit selection.
  const receipts = await pool.query(
    `SELECT r.field_code
       FROM legacy_entry_receipts r
       JOIN patients p ON p.id=r.patient_id
       JOIN visits v ON v.id=r.visit_id AND v.course_id=r.course_id AND v.patient_id=p.id
       JOIN treatment_sessions t ON t.visit_id=v.id
       JOIN treatment_session_steps s ON s.session_id=t.id AND s.procedure_execution_id=r.source_id
       JOIN users u ON u.id=r.actor_id
      WHERE p.internal_code='POS15-SEPARATE' AND u.username='discharge' AND r.active_position='RECORDS'
        AND r.clinic_day=$1::date AND s.status='COMPLETED'
        AND (s.actual_started_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date=r.clinic_day-1
        AND (s.actual_ended_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date=r.clinic_day`,
    [day]
  )
  assert.deepEqual(receipts.rows.map((r) => r.field_code).sort(), ['employee', 'method', 'time'])
  console.log('W9 3/3 after reload, correct patient, visit, completion day, operator and source, other account denied')
  const [list] = await Promise.all([post('record-periods/list'), button(page, 'Đối chiếu kỳ').click()])
  assert.equal(list.status(), 200)
  assert.deepEqual(
    (await list.json()).map((row) => row.services.length),
    [0, 1]
  )
  await forbidden(other, list)
  const periods = page.getByRole('dialog', { name: 'Đối chiếu hồ sơ theo kỳ' })
  const save = async (name, action) => {
    const [file, response] = await Promise.all([
      page.waitForEvent('download'),
      post('record-periods/' + action),
      button(periods, name).click()
    ])
    assert.equal(response.status(), 200)
    assert.match(file.suggestedFilename(), /^ClinicFlow-Ky-.*\.xlsx$/)
    return readFile(await file.path())
  }
  const original = await save('Xuất Excel', 'issue')
  await periods.getByText('Chờ xác nhận lưu', { exact: true }).waitFor()
  assert.equal(original.subarray(0, 2).toString(), 'PK')
  assert.ok(original.equals(await save('Tải lại tệp', 'download')))
  assert.deepEqual(await counters(), counts(3, 1))
  await shot(page, 'periods')
  console.log('Two periods, XLSX replay identical, no save receipt or discharge, other account denied')
}

async function openStations(stop) {
  const files = await login('discharge')
  await record(files).click()
  await button(files, 'Chỉ hoàn thiện').waitFor()
  const desk = await login('reception')
  await button(desk, 'Quét QR').click()
  await desk.getByRole('textbox', { name: 'Đầu đọc QR' }).focus()
  await desk.bringToFront()
  console.log(web.origin + ' · Chỉ thử dữ liệu giả, không nhập thẻ thật.')
  console.log('Tiếp nhận · QR A–D hoặc tìm BN-QR-02. Hồ sơ · POS15-SEPARATE, dừng trước khi ghi ra viện.')
  console.log('Đóng cả hai cửa sổ thử hoặc nhấn Ctrl+C để dọn phiên. Tự dừng sau 60 phút.')
  const closed = (page) => new Promise((resolve) => (page.isClosed() ? resolve() : page.once('close', resolve)))
  const timer = setTimeout(stop.resolve, 60 * 60 * 1000)
  try {
    await Promise.race([Promise.all([closed(desk), closed(files)]), stop.promise])
  } finally {
    clearTimeout(timer)
  }
}

const stop = Promise.withResolvers()
process.once('SIGINT', stop.resolve)
process.once('SIGTERM', stop.resolve)
try {
  const port = review ? Number(process.env.CLINICFLOW_WEB_PORT ?? 5173) : 0
  web = await startLocalWeb({
    port,
    createDb: isolatedTrialDatabase,
    prepareSample: async (db) => {
      pool = db
      await prepareMixedTrial(db)
    }
  })
  browser = await chromium.launch({
    channel: 'chrome',
    headless: !review && !process.argv.includes('--headed'),
    handleSIGINT: false,
    handleSIGTERM: false
  })
  if (review) await openStations(stop)
  else {
    const mobile = await mobileStation(browser)
    try {
      await reception(await login('reception', mobile), mobile)
    } finally {
      await mobile?.close()
    }
    // Phone runs only vary the reader station. The standard run covers the two desktop records accounts.
    if (!mobile) await records(await login('discharge'), await login('records'))
    assert.deepEqual(errors, [])
  }
} finally {
  try {
    await browser?.close()
  } finally {
    await web?.close()
  }
}
