// Disposable local rehearsal. No policy on ordinary web or station startup.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { sandbox } from './demo/database.mjs'
import { sanitize } from './demo/identity-images.mjs'
import sharp from 'sharp'
import { startLocalWeb } from './web.mjs'

const root = resolve(process.env.CLINICFLOW_SHOTS ?? 'tmp/oc07-identity-ui')
await mkdir(root, { recursive: true })
let browser, web, db, page, subject, grants
const button = (p, name) => p.getByRole('button', { name, exact: true })
const sql = async (q, a) => (await db.pool.query(q, a)).rows
const id = '000000000736'
const raw = (name, date, number = id) => [number, '', name, date, 'Nữ', 'NO-RAW-QR-ADDRESS', '02022023'].join('|')
const failures = []
async function seedPatient() {
  const [{ patient }] = await sql(`INSERT INTO patients(id,internal_code,display_name,birth_year,birth_date)
  VALUES(uuidv4(),'BN-QR-01','Trần An Bình',1986,'1986-03-19') RETURNING id AS patient`)
  await sql('INSERT INTO patient_national_ids VALUES($1,$2)', [patient, id])
  return patient
}
async function login(account) {
  const p = await browser.newPage({ locale: 'vi-VN', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  p.setDefaultTimeout(12000)
  p.on('pageerror', (err) => failures.push(err.name))
  p.on('request', (r) => {
    if (r.url().includes(id) || r.postData()?.includes('NO-RAW-QR-ADDRESS')) failures.push('Raw identifier leak')
  })
  p.on('console', (msg) => {
    if (msg.text().includes('Content Security Policy')) failures.push('CSP blocked a resource')
  })
  p.on('response', (r) => {
    if (r.status() >= 400) console.log(new URL(r.url()).pathname.split('/').slice(0, 5).join('/'), r.status())
  })
  await p.goto(web.origin + '/login')
  await p.fill('[name=username]', account)
  await p.fill('[name=password]', web.password)
  await button(p, 'Đăng nhập').click()
  await p.waitForURL((u) => !u.pathname.endsWith('/login'))
  return p
}
async function shot(p, key) {
  await p.evaluate(() => document.fonts.ready)
  const width = p.viewportSize().width
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    true,
    key + ' page width'
  )
  const bad = await p
    .locator('dialog[open]')
    .evaluateAll((dialogs) => dialogs.filter((el) => el.scrollWidth > el.clientWidth + 1).length)
  assert.equal(bad, 0, key + ' dialog width')
  await p.screenshot({ path: join(root, key + '-' + width + '.png'), animations: 'disabled' })
  console.log(key, width)
}
try {
  const policy = { maxBytes: 100000, retainUntil: Date.now() + 3600000 }
  const imagePolicy = {
    sanitize,
    async authorize(_tx, actor, _station, patientId, epoch) {
      return actor.accountId === subject?.actor && patientId === subject.patient && epoch === db.epoch
        ? { grants, policy }
        : null
    }
  }
  web = await startLocalWeb({ port: 0, createDb: async () => (db = await sandbox()), imagePolicy })
  const patient = await seedPatient()
  const [{ actor }] = await sql("SELECT id AS actor FROM users WHERE username='reception'")
  subject = { actor, patient }
  const full = ['ADD', 'REPLACE', 'DELETE', 'HISTORY', 'VIEW', 'FULL_NUMBER']
  grants = full
  const baseline = () =>
    sql(
      'SELECT p.version,p.display_name,p.birth_date,n.national_id,(SELECT count(*) FROM patients) AS people,(SELECT count(*) FROM visits) AS visits FROM patients p JOIN patient_national_ids n ON n.patient_id=p.id WHERE p.id=$1',
      [patient]
    )
  const before = await baseline()
  browser = await chromium.launch({
    channel: 'chrome',
    headless: process.env.CLINICFLOW_HEADLESS === '1',
    args: ['--window-size=1500,1000']
  })
  page = await login('reception')
  const p = page,
    qr = button(p, 'Quét QR'),
    reader = p.getByRole('textbox', { name: 'Đầu đọc QR' })
  const form = p.locator('dialog[open]').first()
  const scan = async (text) => {
    await qr.click()
    await reader.fill(text)
    await reader.press('Enter')
  }
  const dismiss = async () => {
    await p.keyboard.press('Escape')
    await form.waitFor({ state: 'hidden' })
  }
  const a = button(p, 'Ảnh căn cước')
  const open = async () => {
    await a.click()
    await form.waitFor()
  }
  const confirm = async (name) => button(p.getByRole('alertdialog'), name).click()
  const upload = async (text, color) => {
    // Distinct test pattern for each revision. No real document or photograph.
    const mark = text === 'Lưu ảnh' ? 'A' : 'B'
    const chart = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300">
      <rect width="480" height="300" fill="${color}"/>
      <g fill="#ffffff" font-family="Arial">
        <text x="30" y="52" font-size="20">ClinicFlow   /   Kiểm thử</text>
        <text x="30" y="151" font-size="44" font-weight="bold">Ảnh mẫu ${mark}</text>
        <text x="32" y="193" font-size="20">480 × 300 px</text>
        <rect x="32" y="243" width="98" height="25"/>
        <rect x="138" y="243" width="98" height="25" opacity=".7"/>
        <rect x="244" y="243" width="98" height="25" opacity=".45"/>
        <rect x="350" y="243" width="98" height="25" opacity=".2"/>
      </g></svg>`)
    await p
      .locator('input[type=file]')
      .setInputFiles({ name: 'anh-thu.jpg', mimeType: 'image/jpeg', buffer: await sharp(chart).jpeg().toBuffer() })
    await button(p, text).click()
    await confirm(text)
    await form.waitFor({ state: 'hidden' })
  }
  await qr.waitFor()
  await shot(p, '01-quay')
  const lookup = p.locator('[data-lookup]')
  await lookup.pressSequentially('000000000736||Name|29022000|F|NO-RAW-QR-ADDRESS|02022023')
  await lookup.press('Enter')
  assert.equal(await lookup.inputValue(), '')
  await qr.focus()
  await p.keyboard.press('Enter')
  await reader.waitFor()
  assert.equal(await reader.evaluate((el) => el === document.activeElement), true)
  await shot(p, '02-dau-doc')
  await reader.fill(raw('Sai ngày', '31022000'))
  await reader.press('Enter')
  await form.getByRole('alert').waitFor()
  assert.equal(await reader.inputValue(), '')
  await shot(p, '03-loi')
  await button(p, 'Nhập tay').click()
  await p.getByLabel('Họ và tên', { exact: true }).waitFor()
  await dismiss()
  const firstScan = p.waitForRequest((r) => r.url().endsWith('/patients/duplicate-review'))
  await scan(raw('Lê Minh An', '29022000', '000000000737'))
  await p.getByText(/Đã đọc QR/).waitFor()
  assert.equal(await p.getByLabel('Họ và tên', { exact: true }).inputValue(), 'Lê Minh An')
  await shot(p, '04-dien-truoc')
  await p.getByLabel('Họ và tên', { exact: true }).press('Enter')
  assert.equal(await form.isVisible(), true)
  const original = await firstScan
  const fields = original.postDataJSON()
  assert.deepEqual(Object.keys(fields).sort(), ['birthDate', 'displayName', 'nationalId', 'qrVersion'])
  const headers = {
    Origin: web.origin,
    'X-CSRF-Token': await original.headerValue('x-csrf-token'),
    'X-ClinicFlow-Viewer': actor
  }
  const repeat = async (qrVersion) => p.request.post(original.url(), { headers, data: { ...fields, qrVersion } })
  assert.equal((await repeat(fields.qrVersion)).status(), 200)
  assert.equal((await repeat(fields.qrVersion + 1)).status(), 409)
  await dismiss()
  await scan(raw('Trần An Bình', '19031986'))
  await p.getByText('Trùng số căn cước', { exact: true }).waitFor()
  await shot(p, '05-khop')
  await dismiss()
  await scan(raw('Trần An Nhiên', '20031985'))
  await p.getByText(/Có 2 thông tin khác nhau/).waitFor()
  await shot(p, '06-sai-lech')
  await button(p, 'Kiểm tra hồ sơ đã có').click()
  await p.getByRole('alertdialog').waitFor()
  await confirm('Đã xác minh, mở hồ sơ')
  await button(p, 'Mở hồ sơ BN-QR-01').click()
  await open()
  await shot(p, '07-them')
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'khong-phai-anh.txt', mimeType: 'text/plain', buffer: Buffer.from('test') })
  await form.getByRole('alert').waitFor()
  assert.equal(await button(p, 'Lưu ảnh').count(), 0)
  await upload('Lưu ảnh', '#13756a')
  await open()
  await button(p, 'Xem ảnh nhỏ').click()
  await form.getByRole('img').waitFor()
  await p.waitForFunction(() => document.querySelector('dialog canvas')?.width === 160)
  await shot(p, '08-anh-nho')
  await button(p, 'Xem ảnh lớn').click()
  await p.waitForFunction(() => document.querySelector('dialog canvas')?.width === 480)
  await shot(p, '09-anh-lon')
  grants = ['HISTORY']
  await form.getByRole('img').waitFor({ state: 'detached', timeout: 10000 })
  assert.equal(await button(p, 'Xem ảnh nhỏ').count(), 0)
  await shot(p, '09b-da-thu-hoi')
  grants = full
  await dismiss()
  await open()
  await upload('Thay ảnh', '#28527c')
  await open()
  await button(p, 'Xem ảnh nhỏ').click()
  await p.waitForFunction(() => document.querySelector('dialog canvas')?.width === 160)
  const pixel = await form
    .getByRole('img')
    .evaluate((el) => Array.from(el.getContext('2d').getImageData(5, 5, 1, 1).data))
  assert.ok(pixel[2] > pixel[1])
  await shot(p, '09c-thay-anh')
  await button(p, 'Xóa ảnh').click()
  assert.equal(await button(p, 'Xác nhận xóa').isDisabled(), true)
  await p.getByLabel('Lý do xóa').fill('Đã đối chiếu ảnh thử')
  await button(p, 'Xác nhận xóa').click()
  await p.getByRole('alertdialog').waitFor()
  await shot(p, '10-xoa')
  await confirm('Xóa ảnh')
  await form.waitFor({ state: 'hidden' })
  await open()
  await button(p, 'Lịch sử ảnh').click()
  const events = p.getByRole('list', { name: 'Lịch sử ảnh' })
  await events.waitFor()
  assert.equal(await events.locator('li').count(), 3)
  await shot(p, '11-lich-su')
  await dismiss()
  for (const [width, height] of [
    [1024, 768],
    [390, 844],
    [320, 680]
  ]) {
    await p.setViewportSize({ width, height })
    if (width < 901 && (await button(p, 'Đóng hồ sơ').isVisible())) await button(p, 'Đóng hồ sơ').click()
    await qr.waitFor()
    await shot(p, '01-quay')
    await qr.click()
    await shot(p, '02-dau-doc')
    await reader.fill(raw('Trần An Nhiên', '20031985'))
    await reader.press('Enter')
    await p.getByText(/Có 2 thông tin khác nhau/).waitFor()
    await shot(p, '06-sai-lech')
    await dismiss()
    await button(p, 'Mở hồ sơ BN-QR-01').click()
    await open()
    await button(p, 'Lịch sử ảnh').click()
    await events.waitFor()
    await shot(p, '11-lich-su')
    await dismiss()
  }
  await p.setViewportSize({ width: 1440, height: 900 })
  await open()
  await upload('Lưu ảnh', '#13756a')
  await a.waitFor()
  const checked = p.waitForResponse((r) => r.url().endsWith('/patient-images/access') && r.ok())
  await open()
  await (await checked).finished()
  const denied = p.waitForResponse((r) => r.url().endsWith('/patient-images/read'))
  grants = ['HISTORY']
  await button(p, 'Xem ảnh nhỏ').click()
  assert.equal((await denied).status(), 403)
  await form.waitFor({ state: 'hidden' })
  assert.equal(await p.locator('dialog canvas').count(), 0)
  await p.reload()
  await p.locator('[data-lookup]').fill('BN-QR-01')
  await button(p, 'Mở hồ sơ BN-QR-01').click()
  await open()
  assert.equal(await button(p, 'Xem ảnh nhỏ').count(), 0)
  assert.equal(await p.locator('input[type=file]').count(), 0)
  await button(p, 'Lịch sử ảnh').click()
  await events.waitFor()
  await shot(p, '12-chi-lich-su')
  await dismiss()
  const admin = await login('owner')
  await admin.goto(web.origin + '/settings')
  const toggle = admin.getByRole('switch', { name: 'Quét QR căn cước' })
  await toggle.waitFor()
  await toggle.scrollIntoViewIfNeeded()
  await shot(admin, '13-cau-hinh')
  await toggle.click()
  await button(admin, 'Tắt chức năng').click()
  await admin.locator('button[aria-label="Quét QR căn cước"][aria-checked=false]').waitFor()
  assert.equal((await repeat(fields.qrVersion)).status(), 403)
  await p.bringToFront()
  await p.reload()
  await button(p, 'Tạo và tiếp nhận').waitFor()
  assert.equal(await qr.count(), 0)
  await shot(p, '14-nhap-tay')
  assert.deepEqual(await baseline(), before)
  assert.deepEqual(failures, [])
  console.log('PASS identity, no patient write, no raw QR, separate grants and configuration')

  // 5.14A. Use the ordinary web entry point with neither policy nor SQL access to images.
  await admin.close()
  await p.close()
  await web.close()
  web = await startLocalWeb({ port: 0, createDb: async () => (db = await sandbox()) })
  const ordinary = await seedPatient()
  await sql(`INSERT INTO patients(id,internal_code,display_name,birth_year,birth_date)
    VALUES(uuidv4(),'BN-QR-02','Người thử không thẻ',1986,'1986-03-19')`)
  const baselineIds = () =>
    sql(`SELECT p.id,p.version,p.display_name,p.birth_date,n.national_id,
         (SELECT count(*) FROM patients) AS people,(SELECT count(*) FROM visits) AS visits
         FROM patients p LEFT JOIN patient_national_ids n ON n.patient_id=p.id
         WHERE p.internal_code IN ('BN-QR-01','BN-QR-02') ORDER BY p.internal_code`)
  const identifiers = await baselineIds()
  assert.equal(identifiers[0].id, ordinary)
  assert.deepEqual(
    identifiers.map((row) => row.national_id),
    [id, null]
  )
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
    [320, 680]
  ]) {
    page = await login('reception')
    let reviews = 0
    page.on('request', (r) => {
      if (r.url().endsWith('/patients/duplicate-review')) reviews++
      if (r.url().includes('/patient-images/')) failures.push('Image request in ordinary web')
    })
    await page.setViewportSize({ width, height })
    await button(page, 'Quét QR').click()
    const entry = page.getByRole('textbox', { name: 'Đầu đọc QR' })
    // POS-17-S1. Simulate a keyboard reader stopping before the final fields.
    await entry.pressSequentially(id + '||Tran An Binh|1903')
    await entry.press('Enter')
    await page.getByText('Không đọc được mã. Quét lại hoặc nhập tay.', { exact: true }).waitFor()
    assert.equal(await entry.inputValue(), '')
    assert.equal(await entry.evaluate((el) => el === document.activeElement), true)
    await shot(page, '17-doc-thieu')
    await page.keyboard.press('Escape')
    await page.locator('dialog[open]').first().waitFor({ state: 'hidden' })
    await page.locator('[data-lookup]').fill('BN-QR-02')
    await button(page, 'Mở hồ sơ BN-QR-02').click()
    const manual = page.locator('aside[aria-label="Hồ sơ bệnh nhân"]')
    await manual.getByText('19/03/1986', { exact: true }).waitFor()
    assert.match(await manual.innerText(), /BN-QR-02/)
    assert.equal(reviews, 0)
    await shot(page, '18-khong-the')
    await page.reload()
    await button(page, 'Quét QR').click()
    await entry.fill(raw('Trần An Bình', '19031986'))
    await entry.press('Enter')
    await page.getByText('Trùng số căn cước', { exact: true }).waitFor()
    assert.equal(reviews, 1)
    await shot(page, '15-doi-chieu')
    await page.keyboard.press('Escape')
    await page.locator('dialog[open]').first().waitFor({ state: 'hidden' })
    await page.locator('[data-lookup]').fill('BN-QR-01')
    await button(page, 'Mở hồ sơ BN-QR-01').click()
    const panel = page.locator('aside[aria-label="Hồ sơ bệnh nhân"]')
    await panel.getByText('19/03/1986', { exact: true }).waitFor()
    assert.equal(await button(page, 'Ảnh căn cước').count(), 0)
    assert.equal(await panel.locator('input[type=file],canvas').count(), 0)
    await shot(page, '16-ho-so-khong-anh')
    await page.close()
  }
  assert.deepEqual(await baselineIds(), identifiers)
  assert.deepEqual(failures, [])
  console.log('PASS 5.14A QR and manual lookup, no image action, request or change of identity')
} catch (e) {
  if (page && !page.isClosed()) await page.screenshot({ path: join(root, 'error.png') }).catch(() => {})
  throw e
} finally {
  await browser?.close()
  await web?.close()
}
