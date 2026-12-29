/* global CSSSupportsRule:readonly, devicePixelRatio:readonly, document:readonly, getComputedStyle:readonly, location:readonly, matchMedia:readonly */
// Browser globals used inside Playwright page callbacks.
import assert from 'node:assert/strict'
import { showStation } from './browser.mjs'

const desks = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 }
]
const phone = { width: 390, height: 844 }
const shots = process.env.CLINICFLOW_SHOTS
const active = (locator) => locator.evaluate((node) => node === document.activeElement)
const ok = async (locator) => assert.ok(await active(locator), 'Sai focus · ' + locator)
const action = (root, name) => root.getByRole('button', { name, exact: true })

async function capture(page, name) {
  await page.evaluate(() => document.fonts.ready)
  assert.deepEqual(
    await page.evaluate(() =>
      [document.documentElement, ...document.querySelectorAll('main,dialog[open],dialog form')]
        .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
        .map((e) => [e.tagName, e.clientWidth, e.scrollWidth])
    ),
    [],
    name
  )
  if (shots) await page.screenshot({ path: shots + '/' + name + '-' + page.viewportSize().width + '.png' })
}

// Compare resolved colors on the browser's opaque surface, including the non-text control boundary.
async function checkColors(locator, border = false) {
  const colors = await locator.evaluate((node) => {
    const style = getComputedStyle(node)
    return [style.color, style.backgroundColor, style.borderTopColor, style.backdropFilter]
  })
  const luminance = (color) => {
    assert.match(color, /^rgb\(/, color + ' must be opaque')
    const [r, g, b] = color
      .match(/\d+/g)
      .map((n) => Number(n) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  const surface = luminance(colors[1])
  assert.equal(colors[3], 'none')
  assert.ok(contrast(luminance(colors[0]), surface) >= 4.5, colors.join(' / '))
  if (border) assert.ok(contrast(luminance(colors[2]), surface) >= 3, colors.join(' / '))
}

async function reduced(page) {
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-reduced-motion', value: 'reduce' },
      { name: 'prefers-reduced-transparency', value: 'reduce' }
    ]
  })
  assert.ok(
    await page.evaluate(
      () =>
        matchMedia('(prefers-reduced-motion: reduce)').matches &&
        matchMedia('(prefers-reduced-transparency: reduce)').matches
    )
  )
  return session
}

// Exercise the CSS fallback on Chromium, which normally supports the enhancement.
async function withoutGlass(page) {
  const removed = await page.evaluate(() => {
    let count = 0
    for (const sheet of document.styleSheets) {
      if (sheet.href && new URL(sheet.href).origin !== location.origin) continue
      for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
        const rule = sheet.cssRules[i]
        if (rule instanceof CSSSupportsRule && rule.conditionText.includes('backdrop-filter:')) {
          sheet.deleteRule(i)
          count++
        }
      }
    }
    return count
  })
  assert.ok(removed > 0, 'Missing guarded glass rules')
}

async function modalKeys(page, trigger) {
  const modal = page.getByRole('alertdialog')
  await modal.waitFor()
  const safe = modal.getByRole('button').first()
  await ok(safe)
  await page.keyboard.press('Shift+Tab')
  await ok(modal.getByRole('button').last())
  await page.keyboard.press('Tab')
  await ok(safe)
  await checkColors(modal)
  assert.equal(await modal.evaluate((n) => n.getAnimations().length), 0)
  await page.keyboard.press('Escape')
  await modal.waitFor({ state: 'detached' })
  await ok(trigger)
}

export async function checkReception({ station, button, errors, demo }) {
  const desk = await station(3)
  const { page } = desk
  page.on('pageerror', (e) => errors.push(e.message))
  await desk.login('reception', 'RECEPTION')
  const media = await reduced(page)
  await page.getByRole('tab', { name: 'Danh sách bệnh nhân' }).click()
  const open = button(desk, 'Tạo hồ sơ')
  const dialog = page.getByRole('dialog', { name: 'Tạo hồ sơ bệnh nhân' })
  const patient = dialog.getByLabel('Họ và tên')
  const year = dialog.getByLabel('Năm sinh', { exact: true })
  const save = dialog.locator('button[type=submit]')
  const modal = page.getByRole('alertdialog')
  const cancel = action(dialog, 'Hủy')
  for (const size of desks) {
    await page.setViewportSize(size)
    await open.press('Enter')
    await dialog.waitFor()
    await ok(patient)
    const ring = await patient.evaluate((el) => ({
      visible: el.matches(':focus-visible'),
      focused: document.hasFocus(),
      size: getComputedStyle(el).outlineWidth,
      outline: getComputedStyle(el).outline,
      dpr: devicePixelRatio
    }))
    assert.ok(ring.visible && parseFloat(ring.size) >= 2, JSON.stringify(ring))
    assert.equal(await dialog.evaluate((el) => el.getAnimations().length), 0)
    await checkColors(dialog)
    await checkColors(patient, true)
    await patient.fill('Nháp kiểm bàn phím')
    const phoneField = dialog.locator('input[type=tel]')
    await phoneField.fill('123x')
    await phoneField.press('Tab')
    assert.equal(await phoneField.getAttribute('aria-invalid'), 'true')
    await phoneField.fill('')
    await year.fill('1800')
    await year.press('Tab')
    await capture(page, 'quay-loi')
    assert.equal(await year.getAttribute('aria-invalid'), 'true')
    assert.ok(
      await year.evaluate((el) =>
        document.getElementById(el.getAttribute('aria-describedby'))?.innerText.includes('1900')
      )
    )
    await year.fill('1985')
    assert.notEqual(await year.getAttribute('aria-invalid'), 'true')
    await checkColors(save)
    await cancel.press('Enter')
    await modalKeys(page, cancel)
    await page.keyboard.press('Escape')
    await modal.waitFor()
    await capture(page, 'quay-xac-nhan')
    await page.mouse.click(8, 8)
    await modal.waitFor({ state: 'detached' })
    await ok(cancel)
    assert.equal(await year.inputValue(), '1985')
    await page.mouse.click(8, 8)
    await action(modal, 'Bỏ thay đổi').press('Enter')
    await dialog.waitFor({ state: 'detached' })
    await ok(open)
    console.info('7.20 · Quầy', size.width, '· lỗi tại trường, Tab hai chiều, Escape, nhấp ngoài, nền đặc và trả focus')
  }

  await media.detach()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await open.press('Enter')
  await patient.fill('Mẫu kiểm thao tác bàn phím')
  await year.fill('1985')
  const hold = Promise.withResolvers(),
    pending = Promise.withResolvers()
  let writes = 0
  await page.route('**/api/v1/flow', async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    writes++
    pending.resolve()
    await hold.promise
    await route.continue()
  })
  try {
    await save.press('Enter')
    await page.keyboard.press('Enter')
    await Promise.race([pending.promise, page.waitForTimeout(4000)])
    assert.equal(writes, 1)
    await page.keyboard.press('Escape')
    await page.mouse.click(8, 8)
    assert.equal(await dialog.isVisible(), true)
    assert.equal(await cancel.isDisabled(), true)
    assert.equal(await save.isDisabled(), true)
  } finally {
    hold.resolve()
  }
  const toast = page.locator('[data-toast-stack] [role=status]')
  await toast.waitFor()
  assert.equal(await toast.count(), 1)
  assert.equal(await toast.innerText(), 'Đã lưu hồ sơ.')
  assert.equal(await toast.evaluate((n) => n.contains(document.activeElement)), false)
  await checkColors(toast)
  console.info('7.20 · Nhấn Enter lặp và thử đóng khi lưu · đúng một lệnh, một thông báo')
  await checkExpiry(desk, demo, dialog, patient, open, toast)
  assert.equal(writes, 1)
  await page.context().close()
}

async function checkExpiry({ page, origin }, demo, dialog, patient, open, toast) {
  const owner = await page.context().browser().newContext()
  try {
    const login = await owner.request.post(origin + '/api/v1/auth/login', {
      headers: { Origin: origin },
      data: { username: 'owner', password: demo.password }
    })
    assert.equal(login.status(), 200)
    const headers = { Origin: origin, 'X-CSRF-Token': (await login.json()).csrfToken }
    const sessions = origin + '/api/v1/system/sessions'
    const session = (await (await owner.request.get(sessions)).json()).sessions.find((s) => s.username === 'reception')
    assert.ok(session)
    // Freeze a real in-progress animation. Even a paused transition must not delay revocation.
    await page.evaluate(() => {
      document.addEventListener('animationstart', function watch(e) {
        if (!e.target.matches('dialog[open]')) return
        document.removeEventListener('animationstart', watch)
        for (const animation of e.target.getAnimations()) animation.pause()
      })
    })
    assert.equal(await toast.isVisible(), true)
    await open.press('Enter')
    await patient.fill('Nháp thử nghiệm chưa gửi')
    // pause() resolves on the animation frame after the listener runs.
    await page.waitForFunction(() =>
      document
        .querySelector('dialog[open]')
        ?.getAnimations()
        .some((a) => a.playState === 'paused')
    )
    await toast.waitFor({ state: 'detached' })
    const result = await owner.request.delete(sessions + '/' + session.id, { headers, data: {} })
    assert.equal(result.status(), 204)
    await page.getByRole('heading', { name: 'Cần đăng nhập lại' }).waitFor({ timeout: 4000 })
    const layers = page.locator('dialog,[data-toast-stack],main input')
    assert.equal(await layers.count(), 0)
    assert.doesNotMatch(await page.locator('body').innerText(), /CF7-|Nháp thử nghiệm|Mẫu kiểm thao tác/)
    await capture(page, 'quay-thu-hoi')
    await page.getByRole('link', { name: 'Đăng nhập lại' }).click()
    await page.locator('[name=username]').fill('nurse')
    await page.locator('[name=password]').fill(demo.password)
    await action(page, 'Đăng nhập').click()
    await page.getByRole('tab', { name: 'Danh sách bệnh nhân' }).click()
    await open.press('Enter')
    assert.equal(await patient.inputValue(), '')
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'detached' })
    assert.equal(await toast.count(), 0)
    console.info(
      '7.21 · Thu hồi thật khi drawer đang chuyển động, nháp và toast cũ đã gỡ, đăng nhập tiếp không phát lại'
    )
  } finally {
    await owner.close()
  }
}

export async function checkClinical({ a, b, c, station, fixture, id, button, errors }) {
  const { page } = a
  await showStation(page)
  const media = await reduced(page)
  const edit = button(a, 'Điều chỉnh liệu trình')
  const sheet = page.getByRole('dialog', { name: 'Điều chỉnh liệu trình' })
  const total = sheet.getByLabel('Tổng số buổi')
  const sign = button(a, 'Ký chỉ định')
  const modal = page.getByRole('alertdialog')
  const note = page.getByLabel('Nhận định của bác sĩ')
  for (const size of desks) {
    await page.setViewportSize(size)
    if (size.width === 1024) {
      await withoutGlass(page)
      await media.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
      })
    }
    const inline = page.getByLabel('Tổng số buổi')
    const before = await inline.inputValue()
    assert.equal(await inline.isEditable(), true)
    await inline.fill('0')
    assert.equal(await inline.getAttribute('aria-invalid'), 'true')
    assert.equal(await sign.count(), 0)
    await button(a, 'Nhập số buổi').press('Enter')
    assert.equal(await inline.evaluate((n) => document.activeElement === n), true)
    assert.equal(await sheet.count(), 0)
    await inline.fill(before)
    await edit.press('Enter')
    await sheet.waitFor()
    await checkColors(sheet)
    assert.equal(await sheet.evaluate((n) => n.getAnimations().length), 0)
    await checkColors(total, true)
    const original = await total.inputValue()
    assert.equal(original, before)
    assert.equal(await page.getByLabel('Tổng số buổi').count(), 1)
    await total.fill('0')
    await sheet.getByRole('alert').waitFor()
    assert.equal(await total.getAttribute('aria-invalid'), 'true')
    assert.equal(await action(sheet, 'Xong').isDisabled(), true)
    await capture(page, 'kham-dieu-chinh')
    await total.fill(original)
    await action(sheet, 'Xong').press('Enter')
    await sheet.waitFor({ state: 'detached' })
    await ok(edit)
    await checkColors(sign)
    await checkColors(page.locator('footer').filter({ has: sign }))
    await sign.press('Enter')
    await modalKeys(page, sign)
    await capture(page, 'kham-kiem-tra')
    console.info('7.20 · Bàn khám', size.width, '· điều chỉnh, sửa lỗi, nền đặc, xác nhận, bàn phím và trả focus')
  }

  // Add an earlier assigned visit in the isolated fixture. Only the server sorts the list.
  await fixture.pool.query(`
    UPDATE visits SET arrived_at=arrived_at-interval '1 minute' FROM patients p
      WHERE p.id=visits.patient_id AND p.internal_code='CF7-02';
    UPDATE initial_examinations SET examiner_employee_id=(SELECT id FROM employees WHERE code='CF7-D1')
      FROM visits v JOIN patients p ON p.id=v.patient_id
      WHERE v.id=initial_examinations.visit_id AND p.internal_code='CF7-02'`)
  await button(a, 'Cập nhật danh sách').press('Enter')
  const list = page.getByRole('region', { name: 'Danh sách công việc' })
  await list.getByRole('button', { name: /CF7-02/ }).waitFor()
  assert.match(await list.getByRole('button').first().innerText(), /CF7-02/)
  assert.match(await list.locator('[aria-current=true]').innerText(), /CF7-01/)
  assert.equal(await note.inputValue(), 'Khám thử tại bàn')
  const signed = []
  page.on('request', (r) => {
    if (r.url().endsWith('/confirm-order') && r.method() === 'POST') signed.push(r.postDataJSON().command)
  })
  // Delay a real refresh until the modal opens, then let it expose a newer revision.
  const hold = Promise.withResolvers(),
    waiting = Promise.withResolvers()
  await page.route(
    '**/api/v1/worklist',
    async (r) => {
      waiting.resolve()
      await hold.promise
      await r.continue()
    },
    { times: 1 }
  )
  try {
    await button(a, 'Cập nhật danh sách').press('Enter')
    await Promise.race([waiting.promise, page.waitForTimeout(4000)])
    await sign.press('Enter')
    await modal.waitFor()
    assert.match(await modal.innerText(), /CF7-01/)
    assert.equal((await fixture.pool.query('UPDATE visits SET version=version+1 WHERE id=$1', [id])).rowCount, 1)
  } finally {
    hold.resolve()
  }
  await modal.waitFor({ state: 'detached' })
  await button(a, 'Đã đối chiếu lượt khám').waitFor()
  assert.equal(await sign.isDisabled(), true)
  assert.equal(signed.length, 0)
  assert.equal(await note.inputValue(), 'Khám thử tại bàn')
  await capture(page, 'kham-phien-ban')
  await button(a, 'Đã đối chiếu lượt khám').press('Enter')
  await sign.press('Enter')
  await modal.waitFor()
  assert.match(await modal.innerText(), /CF7-01/)
  const written = page.waitForResponse((r) => r.url().endsWith('/confirm-order') && r.request().method() === 'POST')
  await page.keyboard.press('Tab')
  await ok(action(modal, 'Ký chỉ định'))
  await page.keyboard.press('Enter')
  assert.equal((await written).status(), 200)
  assert.deepEqual(
    signed.map((x) => x.visitId),
    [id]
  )
  const result = page
    .locator('[data-toast-stack] [role=status]')
    .filter({ hasText: 'Đã ký và chuyển sang chờ phân giường.' })
  await result.waitFor()
  assert.equal(await result.count(), 1)
  assert.doesNotMatch(await result.innerText(), /CF7-|Người bệnh/)
  await checkColors(result)
  console.info('POS-06-S1 · CF7-02 lên đầu, giữ nháp CF7-01, vô hiệu xác nhận cũ, đối chiếu và ký đúng CF7-01')
  await checkStations({ b, c, station, button, errors })
}

async function checkStations({ b, c, station, button, errors }) {
  const [guide, tech, records] = await Promise.all([station(2), station(2), station(1)])
  for (const x of [guide, tech, records]) x.page.on('pageerror', (e) => errors.push(e.message))
  const { page } = tech
  const jobs = await tech.login('tech', 'TECHNICIAN')
  const task = jobs.find((j) => j.patientCode === 'CF7-04')
  assert.equal(task.reminder, true)
  const reminders = async (x) => (await (await x.get('worklist?reminders=true')).json()).items
  assert.deepEqual(await reminders(c), [])
  assert.equal((await c.get('flow/' + task.visitId)).status(), 404)
  assert.ok((await reminders(b)).some((j) => j.visitId === task.visitId))
  await c.page.setViewportSize(phone)
  await c.page.getByText('Chưa có công việc tại vị trí này.').waitFor()
  assert.doesNotMatch(await c.page.locator('body').innerText(), /CF7-04|Người bệnh mẫu 4/)
  await capture(c.page, 'ktv-khong-phan-cong')
  await showStation(page)
  await page.setViewportSize(phone)
  await reduced(page)
  await button(tech, /CF7-04/)
    .first()
    .tap()
  await page.getByRole('timer').waitFor()
  const bar = page.locator('[aria-label="Thao tác cho CF7-04"]')
  const more = button(tech, 'Thêm thao tác')
  const finish = button(tech, 'Hoàn tất Trực tiếp')
  for (const size of [...desks, phone]) {
    await page.setViewportSize(size)
    await checkColors(bar)
    await checkColors(finish)
    const box = await more.boundingBox()
    assert.ok(box && box.height >= 44 && box.y + box.height <= size.height + 1, JSON.stringify(box))
    await capture(page, 'ktv-den-han')
  }
  const before = await (await tech.get('flow/' + task.visitId)).json()
  await more.tap()
  const text = page.getByLabel('Nội dung báo cáo')
  await text.fill('Kiểm tra thiết bị mẫu')
  const close = button(tech, 'Đóng chi tiết')
  await close.tap()
  await modalKeys(page, close)
  assert.equal(await text.inputValue(), 'Kiểm tra thiết bị mẫu')
  await button(tech, 'Gửi Điều phối').tap()
  const notice = page.locator('[data-toast-stack] [role=status]')
  await notice.waitFor()
  assert.equal(await notice.innerText(), 'Đã gửi Điều phối.')
  await checkColors(notice)
  assert.ok(
    await notice.evaluate(
      (n) =>
        n.getBoundingClientRect().bottom <=
        document.querySelector('[aria-label="Thao tác cho CF7-04"]').getBoundingClientRect().top
    )
  )
  await capture(page, 'ktv-da-gui')
  await showStation(b.page)
  for (const size of desks) {
    await b.page.setViewportSize(size)
    const due = button(b, '1 cần kiểm tra')
    await due.press('Enter')
    const dialog = b.page.getByRole('dialog', { name: 'Đến hạn kiểm tra' })
    await dialog.getByRole('button', { name: /CF7-04/ }).waitFor()
    await capture(b.page, 'dieu-phoi-den-han')
    await b.page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'detached' })
    await ok(due)
  }
  await button(b, /^Cần nhận/).click()
  await b.page
    .getByRole('dialog')
    .getByRole('button', { name: /CF7-04/ })
    .click()
  await button(b, 'Nhận xử lý').click()
  await page.getByText(/Điều phối đã nhận lúc/).waitFor()
  const after = await (await tech.get('flow/' + task.visitId)).json()
  assert.equal(after.sessionStatus, 'IN_PROGRESS')
  assert.equal(after.bedCode, before.bedCode)
  assert.ok(after.bedCode && after.issues[0].ackAt)
  assert.deepEqual(after.steps, before.steps)
  assert.deepEqual(await reminders(c), [])
  assert.ok((await reminders(tech)).some((j) => j.visitId === task.visitId))
  console.info('POS-06-S3 · Nhắc đúng KTV và Điều phối. Nhận báo cáo vẫn giữ việc đến hạn, giường và pha')
  await guide.login('guide', 'GUIDE')
  const receive = button(guide, 'Đón người bệnh')
  await receive.waitFor()
  for (const size of [...desks, phone]) {
    await guide.page.setViewportSize(size)
    await checkColors(receive)
    await capture(guide.page, 'huong-dan')
  }
  await receive.tap()
  const complete = button(guide, 'Hoàn tất hướng dẫn')
  await complete.waitFor()
  await complete.tap()
  await modalKeys(guide.page, complete)
  await records.login('records', 'RECORDS')
  await button(records, /CF7-05/)
    .first()
    .press('Enter')
  await records.page.getByRole('heading', { name: 'Người bệnh mẫu 5' }).first().waitFor()
  for (const size of desks) {
    await records.page.setViewportSize(size)
    await capture(records.page, 'ho-so')
  }
  console.info('7.21 · Sáu vị trí · hai cỡ quầy, cảm ứng 390×844 và hộp xác nhận trên ngăn chi tiết')
}
