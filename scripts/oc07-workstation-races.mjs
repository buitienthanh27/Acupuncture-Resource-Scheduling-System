import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { startLocalWeb } from './web.mjs'
import { sandbox } from './demo/database.mjs'
import { launchBrowser, showStation } from './demo/browser.mjs'

const shift = process.argv.includes('--shift')
const shots = process.env.CLINICFLOW_SHOTS
if (shots) mkdirSync(shots, { recursive: true })
let db, browser
const app = await startLocalWeb({ port: 0, dispatch: shift, createDb: async () => (db = await sandbox()) })
const failures = []
const button = (page, name) => page.getByRole('button', { name, exact: true })
const hit = (p, n) => button(p, n).click()
async function shot(page, name) {
  if (!shots) return
  await showStation(page)
  await page.screenshot({ path: shots + '/' + name + '.png', animations: 'disabled' })
}
async function login(username, path, width) {
  const context = await browser.newContext({
    baseURL: app.origin,
    viewport: { width, height: width === 390 ? 844 : width === 1024 ? 768 : 900 },
    hasTouch: width === 390
  })
  const p = await context.newPage()
  p.setDefaultTimeout(18000)
  p.on('pageerror', (e) => failures.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 500) failures.push(r.status() + ' ' + new URL(r.url()).pathname)
  })
  await p.goto(path)
  await p.locator('[name=username]').fill(username)
  await p.locator('[name=password]').fill(app.password)
  await hit(p, 'Đăng nhập')
  if (username === 'doctor2') await hit(p, 'Chọn Thực hiện thủ thuật')
  await p.waitForURL(path)
  await p.locator('h1').waitFor()
  return p
}
async function read(page, path) {
  const res = await page.request.get('/api/v1/' + path)
  assert.equal(res.status(), 200)
  return res.json()
}
async function templates() {
  const path = '/role-templates'
  const peerAdmins = process.argv.includes('--two-admins')
  // Only the disposable demo schema. Reuse its generated login secret inside PostgreSQL.
  if (peerAdmins) {
    const created = await db.pool.query(`WITH peer AS (
   INSERT INTO users(id,username,display_name,password_hash,must_change_password)
   SELECT uuidv4(),'admin2','Quản trị viên mẫu B',password_hash,false FROM users WHERE username='admin'
   RETURNING id
  ) INSERT INTO user_roles(user_id,role_code) SELECT id,'ADMIN' FROM peer`)
    assert.equal(created.rowCount, 1)
  }
  const a = await login(peerAdmins ? 'admin2' : 'owner', path, 1440)
  const name = 'Hướng dẫn tại quầy'
  await hit(a, 'Tạo mẫu mới')
  const dialog = a.getByRole('dialog')
  await dialog.getByLabel('Tên mẫu').fill(name)
  await dialog.getByRole('combobox', { name: 'Vị trí', exact: true }).selectOption('GUIDE')
  await dialog.getByLabel('Xem chi tiết được giao').check()
  await hit(dialog, 'Tạo mẫu')
  await a.getByText('Đã tạo mẫu phân quyền.').waitFor()
  const b = await login('admin', path, 1024)
  const actors = await Promise.all([a, b].map((p) => read(p, 'auth/me')))
  assert.notEqual(actors[0].id, actors[1].id)
  if (peerAdmins)
    for (const actor of actors)
      assert.deepEqual(
        actor.roles.map((r) => r.toUpperCase()),
        ['ADMIN']
      )
  const original = (await read(a, 'role-templates')).templates.find((t) => t.name === name)
  assert.ok(original)
  const endpoint = app.origin + '/api/v1/role-templates/' + original.id
  const labels = ['Nhận hướng dẫn', 'Hoàn tất hướng dẫn']
  const pages = [a, b]
  for (const [i, p] of pages.entries()) {
    await showStation(p)
    await p.getByRole('row').filter({ hasText: name }).getByRole('button').click()
    await hit(p.getByRole('dialog'), 'Chỉnh sửa')
    await p.getByRole('dialog').getByLabel(labels[i]).check()
    await shot(p, 'mau-' + i)
    await hit(p.getByRole('dialog'), 'Lưu thay đổi')
    await button(p, 'Áp dụng thay đổi').waitFor()
  }
  // Release both PATCHes together after the two real forms have committed their choices.
  let entered = 0
  const gate = Promise.withResolvers()
  const pending = pages.map(async (p) => {
    await p.route(endpoint, async (route) => {
      if (route.request().method() !== 'PATCH') return route.continue()
      if (++entered === 2) gate.resolve()
      await gate.promise
      await route.continue()
    })
    const [r] = await Promise.all([
      p.waitForResponse((r) => r.url() === endpoint && r.request().method() === 'PATCH'),
      hit(p, 'Áp dụng thay đổi')
    ])
    return r
  })
  const results = await Promise.all(pending).finally(() => gate.resolve())
  assert.equal(entered, 2)
  assert.deepEqual(results.map((r) => r.status()).sort(), [200, 409])
  console.log(peerAdmins ? 'ADMIN / ADMIN' : 'OWNER / ADMIN')
  const winner = results.findIndex((r) => r.status() === 200)
  const loser = 1 - winner
  const inputs = results.map((r) => r.request().postDataJSON())
  for (const input of inputs) assert.equal(input.expectedVersion, original.version)
  assert.notDeepEqual(inputs[0].actions, inputs[1].actions)
  assert.equal((await results[loser].json()).error.code, 'STALE_REVISION')
  await pages[loser]
    .getByRole('dialog')
    .getByText(/Dữ liệu đã thay đổi/)
    .waitFor()
  assert.ok(await pages[loser].getByRole('dialog').getByLabel(labels[loser]).isChecked())
  await shot(pages[loser], 'mau-xung-dot')
  const updates = await db.pool.query(
    "SELECT actor_user_id FROM audit_logs WHERE entity_id=$1 AND action_code='ROLE_TEMPLATE_UPDATED'",
    [original.id]
  )
  assert.equal(updates.rowCount, 1)
  assert.equal(updates.rows[0].actor_user_id, actors[winner].id)
  for (const p of pages) {
    const saved = (await read(p, 'role-templates')).templates.find((t) => t.id === original.id)
    assert.equal(saved.version, original.version + 1)
    assert.deepEqual([...saved.actions].sort(), [...inputs[winner].actions].sort())
  }
  const losing = pages[loser]
  await losing.keyboard.press('Escape')
  await hit(losing.getByRole('alertdialog'), 'Bỏ thay đổi')
  await losing.getByRole('row').filter({ hasText: name }).getByRole('button').click()
  await losing
    .getByRole('dialog')
    .getByText(new RegExp('Phiên bản ' + (original.version + 1)))
    .waitFor()
  await shot(losing, 'mau-doc-lai')
  console.log(
    'OK · Mẫu v' +
      original.version +
      ' → v' +
      (original.version + 1) +
      ', cả hai gửi từ cùng bản, HTTP 200/409, giữ nháp trạm thua và đúng một nhật ký.'
  )
}

async function hours() {
  const [desk, worker] = await Promise.all([login('dispatch', '/worklist', 1440), login('doctor2', '/worklist', 390)])
  const original = await read(desk, 'flow')
  const id = (await read(desk, 'worklist')).items.find((j) => j.kind === 'VISIT' && j.patientCode === 'CF7-06').visitId
  const bed = original.beds.find((b) => b.code === 'G03').id
  const employee = original.doctors.find((d) => d.name === 'Bác sĩ mẫu B').id
  const choice = { visit: id, bed, employee, monitor: null, machine: null, mover: null, closer: null }
  const session = await read(desk, 'auth/me')
  const headers = { Origin: app.origin, 'X-CSRF-Token': session.csrfToken }
  const preview = await desk.request.post('/api/v1/flow/manual-preview', {
    headers,
    data: { revision: original.plan.revision, choice }
  })
  assert.equal(preview.status(), 200)
  const reason = 'Kiểm tra giờ làm thay đổi trên dữ liệu giả'
  const old = {
    expectedRecoveryEpoch: original.epoch,
    expectedConfigVersion: original.configVersion,
    command: {
      action: 'MANUAL',
      revision: original.plan.revision,
      proposal: (await preview.json()).proposal,
      choice,
      reason
    }
  }
  let posted = 0
  desk.on('request', (r) => {
    if (r.url().endsWith('/flow') && r.method() === 'POST') posted++
  })
  await showStation(desk)
  await desk
    .getByRole('region', { name: 'Hàng chờ' })
    .getByRole('button', { name: /CF7-06/ })
    .click()
  await hit(desk, 'Phân thủ công')
  const sheet = desk.getByRole('dialog')
  await sheet.getByLabel('Phòng và giường').selectOption(bed)
  await sheet.getByLabel('Bác sĩ trực tiếp').selectOption(employee)
  await sheet.getByLabel('Lý do phân thủ công').fill(reason)
  let previous = original
  for (const delta of [1, 2]) {
    await sheet.getByText(/Dự kiến trả giường/).waitFor()
    await hit(desk, 'Xem lại phân công')
    await desk.getByRole('alertdialog').getByText(/G03/).waitFor()
    await shot(desk, 'lich-truoc-' + delta)
    await showStation(worker)
    const ends = original.end - delta * 60000
    await hit(worker, 'Giờ của tôi')
    const [h, m] = new Date(ends + 7 * 3600000).toISOString().slice(11, 16).split(':')
    await worker.getByLabel('Giờ · Làm đến').selectOption(h)
    await worker.getByLabel('Phút · Làm đến').selectOption(m)
    await shot(worker, 'gio-' + delta)
    const [change] = await Promise.all([
      worker.waitForResponse((r) => r.url().endsWith('/shift/current') && r.request().method() === 'POST'),
      hit(worker, 'Lưu giờ làm')
    ])
    assert.equal(change.status(), 200, await change.text())
    await button(worker, 'Lưu giờ làm').waitFor({ state: 'detached' })
    const fresh = await read(desk, 'flow')
    assert.notEqual(fresh.plan.revision, previous.plan.revision)
    assert.equal((await read(worker, 'flow')).personal.end, ends)
    await showStation(desk)
    await button(desk, 'Xác nhận phân công').waitFor({ state: 'detached' })
    await sheet.getByText(/Lịch đã thay đổi/).waitFor()
    assert.equal(await sheet.getByLabel('Lý do phân thủ công').inputValue(), reason)
    assert.equal(await sheet.getByLabel('Phòng và giường').inputValue(), bed)
    assert.equal(await sheet.getByLabel('Bác sĩ trực tiếp').inputValue(), employee)
    assert.equal(fresh.visits.find((v) => v.visitId === id).bed, null)
    assert.ok(await button(desk, 'Xem lại phân công').isDisabled())
    assert.equal(posted, 0)
    await shot(desk, 'lich-sau-' + delta)
    await hit(sheet, 'Tính lại')
    previous = fresh
  }
  const stale = await desk.request.post('/api/v1/flow', {
    headers: { ...headers, 'Idempotency-Key': crypto.randomUUID() },
    data: old
  })
  assert.equal(stale.status(), 409)
  assert.equal((await stale.json()).error.code, 'STALE_REVISION')
  assert.equal((await read(desk, 'flow')).visits.find((v) => v.visitId === id).bed, null)
  await hit(desk, 'Xem lại phân công')
  const [apply] = await Promise.all([
    desk.waitForResponse((r) => r.url().endsWith('/flow') && r.request().method() === 'POST'),
    hit(desk, 'Xác nhận phân công')
  ])
  assert.equal(apply.status(), 200, await apply.text())
  await sheet.waitFor({ state: 'detached' })
  const final = (await read(desk, 'flow')).visits.find((v) => v.visitId === id)
  assert.equal(final.bed, bed)
  assert.equal(final.state, 'ALLOCATED')
  assert.equal(posted, 1)
  const sessionRows = await db.pool.query('SELECT actual_started_at FROM treatment_sessions WHERE visit_id=$1', [id])
  assert.deepEqual(sessionRows.rows, [{ actual_started_at: null }])
  const updates = await db.pool.query(
    "SELECT 1 FROM audit_logs WHERE action_code='MY_HOURS' AND actor_user_id=(SELECT id FROM users WHERE username='doctor2')"
  )
  assert.equal(updates.rowCount, 2)
  await shot(desk, 'lich-da-giu')
  console.log(
    'OK · Hai lần sửa giờ liên tiếp đều đóng xác nhận, giữ nháp G03. HTTP 409 bản cũ. Tính lại và chỉ phân CF7-06 một lần, chưa bắt đầu.'
  )
}
try {
  browser = await launchBrowser()
  await (shift ? hours() : templates())
  assert.deepEqual(failures, [])
} finally {
  await browser?.close()
  await app.close()
}
