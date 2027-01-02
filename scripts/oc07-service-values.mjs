import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright-core'
import { unzipSync, strFromU8 } from 'fflate'
import { sandbox } from './demo/database.mjs'
import { startLocalWeb } from './web.mjs'
import { addDays } from '../dist/backend/domain/shared/clinic-date.js'
import { PgUnitOfWork } from '../dist/backend/infrastructure/database/pg-unit-of-work.js'
import { PgServiceRates } from '../dist/backend/infrastructure/repositories/resources/service-rates.js'
import { PgServiceLedger } from '../dist/backend/infrastructure/repositories/reporting/service-ledger.js'
import { serviceCompletion } from '../dist/backend/application/use-cases/reporting/service-completion.js'
import { composeServiceCapture } from '../dist/backend/bootstrap/service-capture.js'
import { PgServiceValues } from '../dist/backend/infrastructure/repositories/reporting/service-values.js'

const root = resolve(process.env.CLINICFLOW_SHOTS ?? 'tmp/oc07-prices')
await mkdir(root, { recursive: true })
let db, browser, web
const sql = async (q, a) => (await db.pool.query(q, a)).rows
const button = (p, name) => p.getByRole('button', { name, exact: true })
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(Date.now())
const month = today.slice(0, 8) + '01',
  midnight = Date.parse(today + 'T00:00+07:00')
const from = midnight - 45 * 86400000
const range = { from: month, to: today }
async function signIn(account) {
  const p = await browser.newPage({ locale: 'vi-VN', viewport: { width: 1440, height: 900 } })
  p.setDefaultTimeout(6000)
  p.on('pageerror', (e) => console.log('Chrome', e.message))
  p.on('response', async (r) => {
    if (r.status() >= 400 && r.url().includes('/prices/'))
      console.log('Price HTTP', r.status(), (await r.text()).slice(0, 150))
  })
  await p.goto(web.origin + '/login')
  await p.fill('[name=username]', account)
  await p.fill('[name=password]', web.password)
  const reply = p.waitForResponse((r) => r.url().endsWith('/auth/login'))
  await button(p, 'Đăng nhập').click()
  const { csrfToken } = await (await reply).json()
  const [{ id }] = await sql('select id from users where username=$1', [account])
  const headers = { Origin: web.origin, 'X-CSRF-Token': csrfToken, 'X-ClinicFlow-Viewer': id }
  const api = (path, data, extra) =>
    p.request.fetch(web.origin + '/api/v1/' + path, {
      method: data ? 'POST' : 'GET',
      headers: { ...headers, ...extra },
      ...(data ? { data } : {})
    })
  await p.waitForURL((u) => !u.pathname.endsWith('/login'))
  return { p, api, id }
}
async function expectStatus(result, status = 200) {
  const response = await result
  if (response.status() !== status)
    throw Error(
      response.url() +
        ' HTTP ' +
        response.status() +
        ' expected ' +
        status +
        ' ' +
        (await response.text()).slice(0, 160)
    )
  return response
}
async function shot(p, name) {
  await wait(180)
  for (let i = 0; i < 3; i++) {
    const toast = button(p, 'Đóng thông báo').first()
    if (!(await toast.isVisible())) break
    await toast.click({ timeout: 650 }).catch(() => {})
  }
  await wait(350)
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await p.screenshot({ path: join(root, name + '.png'), animations: 'disabled' })
  console.log(name, 'OK')
}
try {
  web = await startLocalWeb({ port: 0, createDb: async () => (db = await sandbox()) })
  browser = await chromium.launch({
    headless: process.env.CLINICFLOW_HEADLESS === '1',
    channel: 'chrome',
    args: ['--window-size=1500,1000']
  })
  const { p, api, id } = await signIn('owner')
  const path = 'reports/services'
  const get = async () => (await expectStatus(api(path + '?' + new URLSearchParams(range)))).json()
  const book = (await get()).book
  const item = (code) => book.targets.find((t) => t.name.startsWith(code + ' · '))?.id
  const x = item('MASSAGE'),
    y = item('MOXIBUSTION'),
    z = item('ELECTRO_ACUPUNCTURE')
  assert.ok(x && y && z)
  const price = (target, amountVnd) =>
    expectStatus(
      api('prices/configure', {
        type: 'RATE',
        version: 0,
        kind: target ? 'PROCEDURE' : 'EXAM',
        target,
        amountVnd,
        from
      }),
      204
    )
  await price(null, '40000')
  await price(x, '80000')
  await price(y, '0')
  console.log('Price book OK')
  const uow = new PgUnitOfWork(db.pool),
    ledger = new PgServiceLedger(uow.resolve)
  const port = serviceCompletion(new PgServiceRates(uow.resolve, (tx, s) => ledger.policies(tx, s)), ledger)
  const team = new Map((await sql('SELECT code,id FROM employees')).map((r) => [r.code, r.id]))
  const [a, b, c] = ['CF7-D1', 'CF7-D2', 'CF7-T1'].map((code) => team.get(code))
  assert.ok(a && b && c)
  const visits = await sql(
    'SELECT v.id,v.course_id FROM visits v WHERE NOT EXISTS(SELECT 1 FROM initial_examinations e WHERE e.course_id=v.course_id) ORDER BY v.id'
  )
  const v = visits[0],
    exam = randomUUID()
  assert.ok(v)
  await sql(
    "INSERT INTO initial_examinations(id,visit_id,course_id,exam_desk_id,examiner_employee_id,actual_started_at,status) VALUES($1,$2,$3,(select id from beds limit 1),$4,clock_timestamp()-interval '5 min','IN_PROGRESS')",
    [exam, v.id, v.course_id, a]
  )
  await sql('UPDATE initial_examinations SET examiner_employee_id=$1,version=version+1 WHERE id=$2', [b, exam])
  await wait(15)
  await sql(
    "UPDATE initial_examinations SET actual_completed_at=clock_timestamp(),result_snapshot='{}',confirmed_by_user_id=$1,status='COMPLETED',version=version+1 WHERE id=$2",
    [id, exam]
  )
  const capture = composeServiceCapture(uow.resolve)
  await uow.run(async (tx) => {
    for (let n = 0; n < 2; n++) await capture(tx, { kind: 'EXAM', id: exam })
  })
  const [entry] = await sql("SELECT basis FROM service_value_entries WHERE kind='EXAM' AND source_id=$1", [exam])
  assert.deepEqual(
    entry.basis.source.work.map((w) => w.employeeId),
    [a, b]
  )
  assert.deepEqual(entry.basis.recipients, [b])
  console.log('Exam handoff OK')
  const source = (procedureId, index, ids = [a, b]) => {
    const actualStart = midnight + index * 1800000
    return {
      kind: 'PROCEDURE',
      id: randomUUID(),
      procedureId,
      visitId: visits[index % visits.length].id,
      status: 'COMPLETED',
      actualStart,
      completedAt: actualStart + 1200000,
      work: ids.map((employeeId, i) => ({
        role: 'DIRECT',
        phaseId: 'main',
        employeeId,
        start: actualStart + i * 600000,
        end: actualStart + (i + 1) * 600000
      })),
      primary: { phaseId: 'main', finishedBy: ids.at(-1) ?? null },
      gaps: []
    }
  }
  const facts = [source(x, 1), source(x, 2, []), source(y, 3, [c]), source(z, 4, [a])]
  await uow.run(async (tx) => {
    for (const fact of [...facts, facts[0]]) await port.completed(tx, fact)
  })
  const data = await get()
  console.log('Report', data.report.totals)
  assert.deepEqual(data.report.totals, { count: 5, priced: 4, missing: 1, knownVnd: '200000' })
  assert.equal(data.report.unassignedVnd, '80000')
  await p.goto(web.origin + '/reports/services')
  await p.getByText('Đã xác định', { exact: false }).first().waitFor()
  assert.equal(await p.getByRole('textbox', { name: 'Từ ngày' }).inputValue(), month.split('-').reverse().join('/'))
  await shot(p, '01-tong-quan')
  await button(p, 'Xem 1 dòng thiếu giá').click()
  assert.equal(await p.locator('article tbody tr').count(), 1)
  await shot(p, '02-thieu-gia')
  // Reconcile every displayed occurrence, including zero, missing, unallocated and exam handoff.
  const employees = new Map(
    (await sql('SELECT id,code,full_name FROM employees')).map((r) => [r.id, r.code + ' · ' + r.full_name])
  )
  const recorded = await sql(
    `SELECT e.source_id,e.kind,e.completed_day::text AS day,e.amount_vnd::text AS amount,
      p.display_name,e.basis FROM service_value_entries e LEFT JOIN procedures p ON p.id=e.service_id
      WHERE e.completed_day BETWEEN $1 AND $2`,
    [range.from, range.to]
  )
  await button(p, 'Từng lần').click()
  const rows = p.locator('article tbody tr')
  assert.equal(await rows.count(), recorded.length)
  assert.equal(recorded.length, data.report.details.length)
  for (const [i, row] of data.report.details.entries()) {
    const source = recorded.find((r) => r.source_id === row.id)
    assert.ok(source)
    const service = source.kind === 'EXAM' ? 'Công khám' : source.display_name
    const people = [...new Set(source.basis.source.work.map((w) => employees.get(w.employeeId)))]
    const recipients = source.basis.recipients.map((id) => employees.get(id))
    assert.deepEqual(
      [row.service, row.people, row.recipients, row.day, row.amountVnd],
      [service, people, recipients, source.day, source.amount]
    )
    const cells = await rows.nth(i).locator('td').allInnerTexts()
    assert.equal(cells[0], source.day.split('-').reverse().join('/'))
    assert.deepEqual(cells.slice(1, 4), [service, people.join('\n') || '—', recipients.join('\n') || '—'])
    assert.equal(cells[4].replace(/[^0-9]/g, ''), source.amount ?? '')
    if (source.amount === null) assert.equal(cells[4], 'Thiếu giá')
  }
  await shot(p, '02b-doi-chieu-bang')
  await button(p, 'Nhân viên').click()
  await shot(p, '03-phan-bo')
  const download = p.waitForEvent('download')
  await button(p, 'Tải Excel').click()
  const excel = unzipSync(await readFile(await (await download).path()))
  assert.equal(Object.keys(excel).filter((k) => /^xl\/worksheets\/sheet\d+.xml$/.test(k)).length, 7)
  assert.ok(strFromU8(excel['xl/worksheets/sheet1.xml']).includes('200000'))
  const other = { from: new Date(midnight - 86400000 * 45).toISOString().slice(0, 10), to: today }
  await expectStatus(api(path + '/export', other))
  console.log('Seven sheets, incomplete and overlapping periods OK')
  await button(p, 'Bảng giá').click()
  const field = p.locator('article select[data-search-select]')
  await field.selectOption(z)
  await p.getByLabel('Giá mới (đồng)').fill('70000')
  await p.getByRole('textbox', { name: 'Hiệu lực từ' }).fill(other.from.split('-').reverse().join('/') + ' 00:00')
  await button(p, 'Thêm phiên bản').click()
  async function confirm(url) {
    const reply = p.waitForResponse((r) => r.url().endsWith(url))
    await button(p, 'Xác nhận').click()
    await expectStatus(reply, url.endsWith('configure') ? 204 : 200)
    await p.getByRole('dialog').waitFor({ state: 'hidden' })
    await p.getByText('Đã xác định', { exact: false }).first().waitFor()
  }
  await confirm('prices/configure')
  await field.selectOption(z)
  await button(p, 'Xem trước điền thiếu').click()
  await p.getByRole('dialog').waitFor()
  await shot(p, '04-dien-thieu')
  await button(p, 'Hủy').click()
  assert.equal((await get()).report.totals.knownVnd, '200000')
  await button(p, 'Xem trước điền thiếu').click()
  await confirm('prices/confirm')
  const filled = await get()
  assert.equal(filled.report.totals.knownVnd, '270000')
  assert.ok(filled.report.details.some((t) => t.amountVnd === '0'))
  assert.equal(filled.report.totals.missing, 0)
  assert.equal(filled.pending.length, 2)
  await expectStatus(api(path + '/export', range))
  const [old] = await sql('SELECT id,period_id,revision FROM service_value_exports WHERE complete')
  await field.selectOption(x)
  await p.getByLabel('Giá đính chính (đồng)').fill('70000')
  await shot(p, '05-bang-gia')
  await button(p, 'Xem trước đính chính').click()
  await p.getByRole('dialog').waitFor()
  assert.ok(await button(p, 'Xác nhận').isDisabled())
  await p.getByLabel('Lý do đính chính').fill('Đối chiếu bảng giá đã duyệt')
  await shot(p, '06-doi-chieu')
  await confirm('prices/confirm')
  await button(p, 'Điều chỉnh').click()
  await p.locator('article summary').click()
  await shot(p, '07-nhac-ky')
  const changed = await get()
  assert.equal(changed.report.totals.knownVnd, '250000')
  assert.equal(changed.report.changes.length, 3)
  assert.ok(changed.pending.every((t) => t.count === 3 && t.deltaVnd === '50000'))
  await p.setViewportSize({ width: 1024, height: 768 })
  await shot(p, '08-lich-su-tablet')
  await p.setViewportSize({ width: 390, height: 844 })
  await button(p, 'Tổng quan').click()
  await p.locator('article summary').click()
  await wait(3900)
  await shot(p, '09-tong-quan-mobile')
  await p.setViewportSize({ width: 320, height: 680 })
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await shot(p, '16-mobile-320')
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.setViewportSize({ width: 1440, height: 900 })
  const store = new PgServiceValues(uow.resolve, 50000)
  // Same display name, independent codes. Roll the synthetic rename back before the next scenario.
  const rollback = new Error('rollback duplicate-name fixture')
  await assert.rejects(
    uow.run(async (tx) => {
      await uow.resolve(tx).query('UPDATE procedures SET display_name=$1 WHERE id=ANY($2::uuid[])', ['Tên thử', [x, z]])
      const duplicate = await store.load(tx, range.from, range.to, 50000)
      assert.equal(duplicate.names.procedures.get(x), 'MASSAGE · Tên thử')
      assert.equal(duplicate.names.procedures.get(z), 'ELECTRO_ACUPUNCTURE · Tên thử')
      assert.ok(duplicate.changes.some((row) => row.service === 'ELECTRO_ACUPUNCTURE · Tên thử'))
      throw rollback
    }),
    (error) => error === rollback
  )
  assert.equal((await sql('SELECT FROM procedures WHERE display_name=$1', ['Tên thử'])).length, 0)
  assert.equal(await uow.run((tx) => store.clear(tx, old.id, old.period_id, old.revision)), false)
  const target = {
    type: 'CORRECT',
    priceId: filled.book.rates.find((r) => r.target === x).id,
    version: 1,
    from: midnight,
    until: midnight + 86400000,
    amountVnd: '75000'
  }
  const preview = await (await expectStatus(api('prices/preview', target))).json()
  assert.equal(preview.count, 2)
  const body = { target, token: preview.token, reason: 'Sửa cùng lúc' }
  const race = await Promise.all([api('prices/confirm', body), api('prices/confirm', body)])
  console.log(
    'Race',
    race.map((r) => r.status())
  )
  assert.deepEqual(race.map((r) => r.status()).sort(), [200, 409])
  assert.equal((await get()).report.totals.knownVnd, '260000')
  console.log('Replay and stale receipt OK')
  const liveTarget = { ...target, amountVnd: '76000' }
  const live = await (await expectStatus(api('prices/preview', liveTarget))).json()
  const apply = { target: liveTarget, token: live.token, reason: 'Kiểm tra lỗi giữa nhóm' }
  const before = await get()
  await sql(
    "CREATE FUNCTION stop_test() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'TEST_ONLY'; END $$; CREATE TRIGGER test_fail BEFORE UPDATE ON service_value_periods FOR EACH ROW EXECUTE FUNCTION stop_test()"
  )
  try {
    await expectStatus(api('prices/confirm', apply), 503)
  } finally {
    await sql('DROP TRIGGER test_fail ON service_value_periods; DROP FUNCTION stop_test()')
  }
  assert.deepEqual((await get()).report, before.report)
  assert.deepEqual((await get()).pending, before.pending)
  console.log('Injected error rolled back entire group and history')
  const leader = await signIn('leader')
  for (const [route, data] of [
    [path + '?' + new URLSearchParams(range)],
    [path + '/export', range],
    ['prices/preview', liveTarget],
    ['prices/confirm', apply]
  ]) {
    const refused = await expectStatus(leader.api(route, data), 403)
    assert.doesNotMatch(await refused.text(), /amountVnd|deltaVnd|knownVnd|employeeId|\.xlsx/)
  }
  await leader.p.goto(web.origin + '/reports/daily')
  await leader.p
    .getByRole('link', { name: 'Báo cáo ngày' })
    .or(leader.p.getByRole('link', { name: 'Báo cáo ngày', exact: true }))
    .first()
    .waitFor()
  assert.equal(await leader.p.getByRole('link', { name: 'Giá trị dịch vụ' }).count(), 0)
  await shot(leader.p, '10-quyen-ngay')
  await leader.p.close()
  const admin = await signIn('admin')
  await admin.p.goto(web.origin + '/settings')
  const service = 'Báo cáo giá trị dịch vụ',
    allocation = 'Phân bổ theo nhân viên'
  const writes = []
  admin.p.on('request', (r) => {
    if (r.url().endsWith('/system/settings') && r.method() === 'PATCH') writes.push(r.postDataJSON())
  })
  const toggle = async (name, on) => {
    await admin.p.bringToFront()
    const changes = writes.length
    const field = admin.p.getByRole('switch', { name, exact: true })
    assert.equal(await field.getAttribute('aria-checked'), String(!on))
    await field.click()
    const dialog = admin.p.getByRole('alertdialog')
    await dialog.waitFor()
    if (name === allocation && on) {
      await dialog.getByText(/Phân bổ chỉ hiện khi bật báo cáo/).waitFor()
      await admin.p.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      assert.equal(writes.length, changes)
      assert.equal(await field.getAttribute('aria-checked'), 'false')
      await field.click()
    }
    if (name === service && on) {
      await dialog.getByText(/thấy cả phân bổ theo nhân viên/).waitFor()
      await shot(admin.p, '13b-xac-nhan')
    }
    const resp = admin.p.waitForResponse(
      (r) => r.url().endsWith('/system/settings') && r.request().method() === 'PATCH'
    )
    await button(admin.p, on ? 'Bật chức năng' : 'Tắt chức năng').click()
    const result = await resp
    assert.ok(result.ok(), 'setting ' + name + ' ' + result.status())
    await admin.p.locator('button[role=switch][aria-label="' + name + '"][aria-checked="' + on + '"]').waitFor()
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(writes.length, changes + 1)
    assert.equal(writes.at(-1)[name === allocation ? 'allocation' : 'services'], on)
    await p.bringToFront()
  }
  await toggle(allocation, false)
  const noShares = await get()
  assert.equal(noShares.report.people, undefined)
  assert.ok(noShares.report.details.every((r) => !('people' in r) && !('recipients' in r)))
  assert.equal(noShares.report.totals.knownVnd, '260000')
  await button(p, 'Nhân viên').waitFor({ state: 'hidden' })
  await shot(p, '11-an-phan-bo')
  await toggle(service, false)
  const hidden = source(x, 2, [b])
  hidden.actualStart -= 60 * 86400000
  hidden.completedAt -= 60 * 86400000
  hidden.work = hidden.work.map((w) => ({ ...w, start: w.start - 60 * 86400000, end: w.end - 60 * 86400000 }))
  await uow.run((tx) => port.completed(tx, hidden))
  assert.deepEqual(
    (await sql('SELECT basis FROM service_value_entries WHERE source_id=$1', [hidden.id]))[0].basis.recipients,
    [b]
  )
  await expectStatus(api('prices/confirm', apply), 403)
  await expectStatus(api(path + '/export', range), 403)
  await p.getByText(/Chức năng đang tắt/).waitFor()
  assert.doesNotMatch(await p.locator('body').innerText(), /260.000/)
  await shot(p, '12-da-tat')
  await toggle(allocation, true)
  await expectStatus(api(path + '?' + new URLSearchParams(range)), 403)
  await admin.p.getByText('Đã bật, chờ bật báo cáo giá trị dịch vụ.').waitFor()
  await admin.p.getByRole('switch', { name: allocation }).scrollIntoViewIfNeeded()
  await shot(admin.p, '13-cau-hinh')
  await toggle(service, true)
  await expectStatus(api('prices/confirm', apply), 409)
  assert.deepEqual((await get()).report, before.report)
  await admin.p.close()
  console.log('Daily-only denial, management permissions, 4 feature combinations and open tabs OK')
  await expectStatus(api(path + '/export', range))
  const [fresh] = await sql(
    'SELECT id,period_id,revision,sha256 FROM service_value_exports WHERE complete ORDER BY issued_at DESC LIMIT 1'
  )
  await expectStatus(
    api(path + '/' + fresh.id + '/saved', { sha256: fresh.sha256 }, { 'X-ClinicFlow-Save': '0'.repeat(64) }),
    403
  )
  assert.equal((await get()).pending.length, 2)
  assert.equal(await uow.run((tx) => store.clear(tx, fresh.id, fresh.period_id, fresh.revision)), true)
  const remaining = (await get()).pending
  assert.equal(remaining.length, 1)
  assert.equal(remaining[0].from, other.from)
  console.log('Browser download alone cannot clear reminders. Exact current revision only at storage boundary OK')
  await button(p, 'Bảng giá').click()
  await field.selectOption(x)
  await p.getByRole('combobox', { name: /Áp dụng toàn phòng khám/ }).selectOption('C')
  await p.getByRole('combobox', { name: /Pha chính/ }).selectOption('DIRECT')
  await button(p, 'Lưu phân bổ').click()
  await confirm('prices/configure')
  await expectStatus(api('prices/configure', { type: 'POLICY', mode: 'A', version: 0, phases: {} }), 409)
  const tomorrow = midnight + 86400000
  assert.equal((await uow.run((tx) => ledger.policies(tx, tomorrow - 1))).length, 0)
  assert.equal((await uow.run((tx) => ledger.policies(tx, tomorrow)))[0].mode, 'C')
  const tie = source(x, 5, [])
  tie.actualStart = tomorrow
  tie.completedAt = tomorrow + 22 * 60000
  tie.primary.finishedBy = c
  tie.work = [a, b, c].map((employeeId, i) => ({
    role: 'DIRECT',
    phaseId: 'main',
    employeeId,
    start: tomorrow + i * 600000,
    end: tomorrow + Math.min(22, (i + 1) * 10) * 60000
  }))
  await uow.run((tx) => port.completed(tx, tie))
  const [unassigned] = await sql('SELECT basis,allocation FROM service_value_entries WHERE source_id=$1', [tie.id])
  assert.deepEqual(unassigned.basis.recipients, [])
  assert.equal(unassigned.allocation.unassignedVnd, '80000')
  console.log('Mode C midnight and tie 10/10/2 OK')
  // Simulate a corrected start in the adjacent price band, after a separate price change.
  const serviceDone = source(x, 6, [a])
  await uow.run((tx) => port.completed(tx, serviceDone))
  const transition = midnight + 7 * 1800000
  await sql("UPDATE service_prices SET effective=tstzrange(lower(effective),$1,'[)') WHERE procedure_id=$2", [
    new Date(transition),
    x
  ])
  await sql(
    "INSERT INTO service_prices(id,kind,procedure_id,version,amount_vnd,effective,created_by) VALUES(gen_random_uuid(),'PROCEDURE',$1,2,90000,tstzrange($2,NULL,'[)'),$3)",
    [x, new Date(transition), id]
  )
  const moved = {
    ...serviceDone,
    actualStart: transition,
    completedAt: transition + 1200000,
    work: [{ ...serviceDone.work[0], start: transition, end: transition + 1200000 }]
  }
  await uow.run(async (tx) => {
    await uow.resolve(tx).query('SET LOCAL ROLE ' + db.role)
    await ledger.revise(tx, moved)
  })
  const priorMoney = (await get()).report
  assert.equal(priorMoney.totals.knownVnd, '340000')
  assert.equal(priorMoney.details.filter((d) => d.held).length, 1)
  assert.equal(priorMoney.details.find((d) => d.held).amountVnd, '80000')
  await p.goto(web.origin + '/reports/services')
  await button(p, 'Đối chiếu từng lần').click()
  await button(p, 'Đối chiếu 90.000 ₫').click()
  await p.getByLabel('Lý do đính chính').fill('Đã đối chiếu giờ thực hiện')
  await shot(p, '14-sua-gio')
  await confirm('prices/confirm')
  const latest = (await get()).report
  assert.equal(latest.totals.knownVnd, '350000')
  assert.ok(!latest.details.some((t) => t.held))
  assert.equal(latest.details.find((t) => t.id === serviceDone.id).amountVnd, '90000')
  assert.equal(
    (await sql('SELECT basis FROM service_value_entries WHERE source_id=$1', [serviceDone.id]))[0].basis.price
      .amountVnd,
    '80000'
  )
  console.log('Held at 80000 until explicit confirmation, now 90000 with original intact')
  // Exercise paging on a longer period, only after reconciling the fixed small example above.
  // Cross the month boundary when necessary. The first day of a month must also exercise page two.
  const days = 12
  await uow.run(async (tx) => {
    for (let i = 1; i <= 90; i++) {
      const event = source(x, 1, [a])
      const gap = (1 + (i % days)) * 86400000
      event.actualStart -= gap
      event.completedAt -= gap
      event.work = event.work.map((w) => ({ ...w, start: w.start - gap, end: w.end - gap }))
      await port.completed(tx, event)
    }
  })
  await p.goto(web.origin + '/reports/services')
  await p.getByText('Theo ngày hoàn thành').waitFor()
  const firstDay = addDays(today, -days)
  if (firstDay < month) {
    const field = p.getByRole('textbox', { name: 'Từ ngày' })
    await field.fill(firstDay.split('-').reverse().join('/'))
    await field.press('Tab')
    const loaded = p.waitForResponse((r) => r.url().endsWith('reports/services?from=' + firstDay + '&to=' + today))
    await button(p, 'Xem kỳ').click()
    const response = await loaded
    assert.equal(response.status(), 200)
    assert.equal((await response.json()).report.totals.count, 96)
    await p
      .locator('article header')
      .getByText('Nội bộ · ' + firstDay.split('-').reverse().join('/'), { exact: false })
      .waitFor()
  }
  await shot(p, '15-theo-ngay')
  await button(p, 'Từng lần').click()
  assert.equal(await p.locator('article tbody tr').count(), 80)
  await button(p, 'Trang sau').click()
  assert.equal(await p.locator('article tbody tr').count(), 16)
  console.log('96 rows, 80 + 16 across pages', firstDay, today)
  const bench = await db.pool.connect()
  try {
    await bench.query('BEGIN')
    const t0 = performance.now()
    await bench.query(
      `INSERT INTO service_value_entries(kind,source_id,visit_id,service_id,started_at,completed_day,basis,original_price,current_price,amount_vnd,allocation)
 SELECT e.kind,s.k,e.visit_id,e.service_id,e.started_at-(s.n*interval '1 day'),e.completed_day-s.n,
 jsonb_set(e.basis,'{source,id}',to_jsonb(s.k)),e.original_price,e.current_price,e.amount_vnd,e.allocation
 FROM service_value_entries e CROSS JOIN (SELECT gen_random_uuid() k,1+(i%730) n FROM generate_series(1,30000) i) s
 WHERE e.source_id=$1`,
      [facts[0].id]
    )
    const writeMs = Math.round(performance.now() - t0)
    await bench.query('ANALYZE service_value_entries')
    const measure = async (query, params) => {
      const { rows } = await bench.query('EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) ' + query, params)
      const stats = rows[0]['QUERY PLAN'][0],
        summary = stats.Plan
      return {
        ms: stats['Execution Time'],
        blocks: summary['Shared Hit Blocks'] + summary['Shared Read Blocks'],
        rows: summary['Actual Rows'],
        nodes: JSON.stringify(summary).match(/service_value_(day|target)/g)
      }
    }
    const dayQuery =
      'SELECT source_id,amount_vnd FROM service_value_entries WHERE completed_day=$1 ORDER BY kind,source_id'
    const groupQuery =
      "SELECT source_id FROM service_value_entries WHERE kind='PROCEDURE' AND service_id=$1 AND started_at >= $2 AND started_at<$3 ORDER BY started_at"
    const d = [today],
      group = [x, new Date(midnight), new Date(tomorrow)]
    const indexDay = await measure(dayQuery, d),
      indexGroup = await measure(groupQuery, group)
    const size = (await bench.query("SELECT pg_indexes_size('service_value_entries') AS bytes")).rows[0].bytes
    await bench.query(
      'SET LOCAL enable_bitmapscan=off;SET LOCAL enable_indexscan=off;SET LOCAL enable_indexonlyscan=off'
    )
    const scanDay = await measure(dayQuery, d),
      scanGroup = await measure(groupQuery, group)
    assert.equal(scanDay.rows, indexDay.rows)
    assert.equal(scanGroup.rows, indexGroup.rows)
    console.log('PG 30000 benchmark', JSON.stringify({ writeMs, size, scanDay, indexDay, scanGroup, indexGroup }))
  } finally {
    await bench.query('ROLLBACK')
    bench.release()
  }
} finally {
  await browser?.close()
  await web?.close()
}
