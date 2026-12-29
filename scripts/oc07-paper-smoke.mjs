import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { importAccess } from './demo/import-access.mjs'
import { startLocalWeb } from './web.mjs'
import { launchBrowser, showStation } from './demo/browser.mjs'
import { sandbox } from './demo/database.mjs'
let db, browser
const local = await startLocalWeb({ port: 0, createDb: async () => (db = await sandbox()) })
try {
  browser = await launchBrowser()
  const ctx = await browser.newContext({
    baseURL: local.origin,
    viewport: { width: 1440, height: 900 },
    hasTouch: true
  })
  let page = await ctx.newPage()
  await showStation(page)
  page.setDefaultTimeout(18000)
  const failures = []
  page.on('pageerror', (e) => failures.push(e.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const check = async (name) => {
    const original = page.viewportSize()
    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [390, 844],
      [320, 680]
    ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => document.fonts.ready.then(() => undefined))
      assert.deepEqual(
        await page.evaluate(() =>
          [document.documentElement, ...document.querySelectorAll('main,fieldset,article,dialog[open]')]
            .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
            .map((e) => [e.tagName, e.clientWidth, e.scrollWidth])
        ),
        [],
        name + ' ' + width
      )
      if (process.env.CLINICFLOW_SHOTS)
        await page.screenshot({
          path: process.env.CLINICFLOW_SHOTS + '/' + name + width + '.png',
          animations: 'disabled'
        })
    }
    await page.setViewportSize(original)
  }

  const { admin, login, manage, assign, denied, request } = await importAccess(browser, local)
  const { options } = await manage('GET')
  const paper = (p) => options[p].filter((key) => key.startsWith('PAPER_')).sort()
  assert.deepEqual(paper('DOCTOR'), ['PAPER_CONFIRM', 'PAPER_PREVIEW', 'PAPER_PRINT', 'PAPER_VERIFY'])
  for (const p of ['RECEPTION', 'RECORDS']) {
    assert.deepEqual(paper(p), ['PAPER_CONFIRM', 'PAPER_PREVIEW', 'PAPER_PRINT'])
    await manage('POST', '', { name: 'Sai quyền giấy ' + p, position: p, actions: ['PAPER_VERIFY'] }, 403)
  }
  for (const p of ['TECHNICIAN', 'GUIDE', 'DISPATCH']) assert.deepEqual(paper(p), [])
  const url = '/api/v1/intake/paper/'
  const agent = async (username, position, context) => {
    const session = context ?? (await browser.newContext({ baseURL: local.origin }))
    const csrf = await login(session, username, position)
    const me = await (await session.request.get('/api/v1/auth/me')).json()
    const call = (op, data, id = randomUUID(), viewer = me.id) =>
      session.request.fetch(url + op, {
        method: data ? 'POST' : 'GET',
        headers: { Origin: local.origin, 'X-CSRF-Token': csrf, 'Idempotency-Key': id, 'X-ClinicFlow-Viewer': viewer },
        data
      })
    return { call, me, session, csrf }
  }
  const read = async (req) => {
    const r = await req
    assert.equal(r.status(), 200, await r.text())
    return r.json()
  }
  assert.equal((await admin.request.get('/api/v1/ops/print-sheet')).status(), 403)
  await denied((await agent('reception', 'RECEPTION')).call('print'))
  await assign('reception', 'RECEPTION', ['PAPER_PRINT', 'PAPER_PREVIEW'])
  await assign('doctor', 'DOCTOR', ['PAPER_PREVIEW', 'PAPER_VERIFY'])
  const revoke = await assign('records', 'RECORDS', ['PAPER_PREVIEW', 'PAPER_CONFIRM'])
  await db.pool.query('UPDATE clinic_operational_state SET history_import_enabled=false WHERE id=1')
  const reception = await agent('reception', 'RECEPTION', ctx)
  const doctor = await agent('doctor', 'DOCTOR')
  const writer = await agent('records', 'RECORDS')
  const other = await agent('doctor', 'RECORDS')
  await denied(other.call('preview', {}))
  await denied(doctor.call('print'))
  await denied(doctor.call('confirm', {}))
  await denied(writer.call('verify', {}))
  await denied(reception.call('confirm', {}))
  await denied(reception.call('print', undefined, undefined, randomUUID()))
  await denied(request(ctx, reception.csrf, 'template'))
  assert.deepEqual(await read(reception.call('print')), { format: 'A4', template: 'CLINICFLOW-PAPER-1', lines: 6 })
  const open = async () => {
    await page.goto('/worklist')
    await page.getByRole('button', { name: /Menu tài khoản/ }).click()
  }
  await open()
  await page.getByRole('menuitem', { name: 'In phiếu dự phòng' }).click()
  await button('In phiếu A4').waitFor()
  await check('01-phieu-')
  await page.emulateMedia({ media: 'print' })
  const pdf = await page.pdf({ preferCSSPageSize: true })
  assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, 1)
  await page.emulateMedia({ media: 'screen' })
  await page.getByRole('link', { name: 'Nhập bù từ phiếu giấy' }).click()
  const code = 'CF7-03'
  const { value } = await read(reception.call('patients?q=' + code))
  const patientId = value.find((p) => p.internalCode === code).id
  const opts = await read(reception.call('options?patientId=' + patientId))
  const courseId = opts.courses[0].id
  const visit = {
    patientId,
    courseId,
    reference: 'P-019',
    originalConfirmer: 'Xác nhận thử',
    sourceRef: 'Sổ giấy thử',
    diagnosis: 'DEMO-01',
    outcome: 'Hoàn tất',
    items: [
      {
        method: 'MASSAGE',
        start: '2025-12-01T08:00',
        end: '2025-12-01T08:30',
        outcome: 'Hoàn tất',
        people: [{ code: 'CF7-T2', role: 'Trực tiếp' }]
      }
    ]
  }
  const preview = (who, v = visit) => read(who.call('preview', { op: 'preview', visit: v }))
  const initial = await preview(reception)
  assert.deepEqual(initial.groups[0].problems, [])
  assert.equal(initial.reviewers.length, 0)
  const resources = async () => (await db.pool.query('SELECT count(*)::int n FROM resource_reservations')).rows[0].n
  const before = await resources()
  async function fill() {
    await page.getByRole('searchbox', { name: 'Tìm bệnh nhân' }).fill(code)
    await button('Chọn hồ sơ').click()
    const form = page.locator('#paper-form')
    await form.getByLabel('Mã phiếu').fill(visit.reference)
    await form.getByLabel('Người xác nhận trên phiếu').fill(visit.originalConfirmer)
    await form.getByLabel('Căn cứ xác nhận').fill(visit.sourceRef)
    const selects = form.locator('select')
    assert.equal(await selects.count(), 7)
    for (const [i, value] of [
      courseId,
      visit.diagnosis,
      visit.outcome,
      'MASSAGE',
      'Hoàn tất',
      'CF7-T2',
      'Trực tiếp'
    ].entries())
      await selects.nth(i).selectOption(value)
    for (const [i, value] of [visit.items[0].start, visit.items[0].end].entries())
      await form.locator('input[inputmode=numeric]').nth(i).fill(value)
    if (page.context() === ctx) await check('02-nhap-')
    await button('Kiểm tra phiếu').click()
    await form.getByText(/Người xác nhận gốc/).waitFor()
  }
  await fill()
  await page.getByText('Chờ bác sĩ xác minh phiếu gốc.').waitFor()
  await check('03-doi-chieu-')
  const command = (p, v, verify = false) => {
    const g = p.groups[0]
    const mapping = {
      employeeId: doctor.me.employeeId,
      steps: [],
      data: [{ row: 0, id: g.courses[0].packageId, status: 'ACTIVE', courseId }]
    }
    return {
      op: verify ? 'verify' : 'confirm',
      visit: v,
      reason: 'Đã so với phiếu gốc',
      expectedConfigVersion: p.configVersion,
      expectedRecoveryEpoch: p.epoch,
      decisions: [{ token: g.token, group: g.group, acknowledgeOverrun: false, ...(verify ? { mapping } : {}) }]
    }
  }
  const status = async (req) => (await read(req)).results[0].status
  assert.equal(await status(writer.call('confirm', command(initial, visit))), 'VERIFICATION_REQUIRED')
  const clinical = await preview(doctor)
  assert.deepEqual(
    clinical.reviewers.map((r) => r.id),
    [doctor.me.employeeId]
  )
  const spoof = command(clinical, visit, true)
  spoof.decisions[0].mapping.employeeId = randomUUID()
  await denied(doctor.call('verify', spoof))
  const front = page
  const workstation = async (station) => {
    page = await station.session.newPage()
    page.setDefaultTimeout(12000)
    page.on('pageerror', (e) => failures.push(e.message))
    await showStation(page)
    await open()
    await page.getByRole('menuitem', { name: 'Nhập bù phiếu giấy' }).click()
    await fill()
    await page.getByLabel('Lý do nhập bù').fill('Đã so với phiếu gốc')
  }
  await workstation(doctor)
  await page
    .locator('#paper-form label')
    .filter({ hasText: 'Người đối chiếu chuyên môn' })
    .locator('select')
    .selectOption(doctor.me.employeeId)
  await button('Xác minh chứng từ').click()
  await button('Xác minh phiếu').waitFor()
  await check('04-bac-si-')
  await button('Xác minh phiếu').click()
  await page.getByText('Đã xác minh. Chờ người có quyền ghi phiếu.').waitFor()
  page = front
  await showStation(page)
  await button('Đối chiếu lại').click()
  await page.getByText('Đã xác minh. Chờ người có quyền ghi phiếu.').waitFor()
  await check('04-da-kiem-')
  const fresh = command(await preview(writer), visit)
  assert.equal(await status(writer.call('confirm', command(initial, visit))), 'STALE_PREVIEW')
  await workstation(writer)
  let key, actual, stored
  await page.route(
    '**/intake/paper/confirm',
    async (route) => {
      const request = route.request()
      key = request.headers()['idempotency-key']
      actual = request.postDataJSON()
      const res = await route.fetch()
      stored = await res.json()
      await route.abort('failed')
    },
    { times: 1 }
  )
  await button('Ghi nhập bù').click()
  await button('Xác nhận nhập bù').waitFor()
  await check('05-ho-so-')
  await button('Xác nhận nhập bù').click()
  await button('Đối chiếu lại').waitFor()
  assert.equal(stored.results[0].status, 'IMPORTED')
  assert.equal(actual.decisions[0].token, fresh.decisions[0].token)
  await check('06-mat-phan-hoi-')
  await button('Đối chiếu lại').click()
  await page.getByText(/Đã có trong lịch sử/).waitFor()
  for (const name of ['Đối chiếu lại', 'Ghi nhập bù', 'Xác minh chứng từ', 'Sửa phiếu'])
    assert.equal(await button(name).count(), 0)
  await check('07-da-ghi-')
  assert.equal(await status(writer.call('confirm', actual, key)), 'IMPORTED')
  assert.equal((await preview(writer)).groups[0].pending, 0)
  const revised = { ...visit, reference: 'P-020' }
  assert.ok((await preview(writer, revised)).groups[0].problems.some((p) => p.code === 'DUPLICATE_INTERVAL'))
  revised.items = [{ ...visit.items[0], start: '2025-12-02T08:00', end: '2025-12-02T08:30' }]
  assert.equal(await status(doctor.call('verify', command(await preview(doctor, revised), revised, true))), 'VERIFIED')
  const second = command(await preview(writer, revised), revised)
  await revoke()
  await denied(writer.call('confirm', second))
  const proof = (
    await db.pool.query("SELECT actor_user_id,after_state FROM audit_logs WHERE action_code='PAPER_IMPORTED'")
  ).rows
  assert.equal(proof.length, 1)
  assert.equal(proof[0].actor_user_id, writer.me.id)
  assert.equal(proof[0].after_state.approvedBy, doctor.me.id)
  assert.deepEqual(proof[0].after_state.dates, ['2025-12-01'])
  const source = proof[0].after_state.source
  const entries = (
    await db.pool.query("SELECT distinct action_code FROM audit_logs WHERE after_state->>'source'=$1", [source])
  ).rows.map((x) => x.action_code)
  for (const op of ['WEB_PAPER_PREVIEW', 'WEB_PAPER_VERIFY', 'WEB_PAPER_CONFIRM', 'HISTORY_VERIFIED', 'PAPER_IMPORTED'])
    assert.ok(entries.includes(op), op)
  page = await admin.newPage()
  await showStation(page)
  page.setDefaultTimeout(12000)
  await page.goto('/audit')
  await page.getByRole('row').filter({ hasText: 'Nhập bù phiếu giấy' }).first().getByRole('button').click()
  const log = page.getByRole('dialog', { name: 'Chi tiết nhật ký' })
  await log.getByText('Người xác minh', { exact: true }).waitFor()
  await log.getByText(source.slice(0, 16), { exact: true }).waitFor()
  const text = await log.innerText()
  assert.match(text, /Hồ sơ/)
  assert.match(text, /Bác sĩ mẫu A/)
  assert.doesNotMatch(text, /P-019|CF7-03|Người bệnh mẫu|Sổ giấy thử|Xác nhận thử/)
  await check('08-nhat-ky-')
  assert.equal(await resources(), before)
  assert.deepEqual(failures, [])
  console.info(
    'POS-24-S6 · A4 một trang, Excel tắt, hai phiếu, phân quyền, đối chiếu, chống lặp, thu hồi, nhật ký và ngày báo cáo OK'
  )
} catch (e) {
  const pages = browser?.contexts().flatMap((c) => c.pages()) ?? []
  if (process.env.CLINICFLOW_SHOTS)
    await pages[0]?.screenshot({ path: process.env.CLINICFLOW_SHOTS + '/debug.png' }).catch(() => {})
  throw e
} finally {
  await browser?.close()
  await local.close()
}
