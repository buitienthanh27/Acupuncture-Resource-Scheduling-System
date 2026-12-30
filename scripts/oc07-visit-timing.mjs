/* global document:readonly, innerWidth:readonly */
// Browser globals used inside Playwright page callbacks.
// OC-07 · local UX measurement. Only fixture data in a disposable schema, all visit writes via UI.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'
import { buildInventory } from './web/candidate.mjs'
import { sandbox } from './demo/database.mjs'
import { startLocalWeb } from './web.mjs'
import { prepareVisitCase } from './demo/visit-cases.mjs'

const scenario =
  ['multi', 'returning', 'crowded', 'standard', 'quick', 'picker'].find((x) => process.argv.includes('--' + x)) ??
  'single'
const templateCase = ['standard', 'quick', 'picker'].includes(scenario)
const multi = scenario === 'multi'
const returning = scenario === 'returning',
  crowded = scenario === 'crowded'
const out = process.env.CLINICFLOW_SHOTS || 'tmp/oc07-visit-' + scenario
await mkdir(out, { recursive: true })
const patient = 'Người bệnh mẫu An'
const headed = process.argv.includes('--headed')
const now = () => performance.now()
const events = [],
  photos = [],
  issues = [],
  stations = []
let db, browser, demo, screen, start, end, code
const sql = async (query) => (await db.pool.query(query)).rows
async function setup() {
  demo = await startLocalWeb({
    port: 0,
    emptyQueue: true,
    createDb: async () => {
      db = await sandbox()
      try {
        const versions = await sql(`UPDATE procedure_versions v SET total_minutes=1,
        steps_definition=jsonb_set(steps_definition,'{0,durationMinutes}','1')
        FROM procedures p WHERE p.id=v.procedure_id AND p.code IN ('MASSAGE','MOXIBUSTION') AND v.status='DRAFT' RETURNING v.id`)
        assert.equal(versions.length, 2)
      } catch (error) {
        await db.close()
        throw error
      }
      return db
    }
  })
  assert.equal((await sql('SELECT id FROM visits')).length, 0)
  await sql(`UPDATE employees SET accepts_exam=false,accepts_treatment=false WHERE code IN ('CF7-D2','CF7-T1');
    WITH prior AS (UPDATE scheduling_policies SET ended_at=now(),is_active=false WHERE is_active RETURNING *)
    INSERT INTO scheduling_policies SELECT (jsonb_populate_record(NULL::scheduling_policies,to_jsonb(prior)||
      jsonb_build_object('id',uuidv4(),'version_no',version_no+1,'ended_at',NULL,'is_active',true,
        'approved_at',now(),'staff_transition_minutes',0,'bed_cleanup_turnover_minutes',1))).* FROM prior`)
  if (returning || crowded) await prepareVisitCase(db.pool, returning)
  if (templateCase)
    await sql(`WITH template AS (
      INSERT INTO condition_templates(id,group_id,version,fields,sessions,notes,created_by)
      SELECT uuidv4(),g.id,1,'{}',10,'Mẫu thử',u.id FROM condition_groups g CROSS JOIN users u
      WHERE g.code IN ('NHOM_CO'${scenario === 'picker' ? ",'NHOM_LUNG'" : ''}) AND u.username='owner' RETURNING id)
    INSERT INTO condition_template_items(template_id,item_order,procedure_version_id,diagnosis_id)
      SELECT t.id,1,v.id,NULL::uuid FROM template t JOIN procedures p ON p.code='MASSAGE'
        JOIN procedure_versions v ON v.procedure_id=p.id AND v.status='ACTIVE'
      UNION ALL SELECT t.id,2,NULL::uuid,d.id FROM template t JOIN diagnosis_codes d ON d.code='DEMO-01'`)
  browser = await chromium.launch({
    headless: !headed,
    executablePath: process.env.CLINICFLOW_BROWSER || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  })
}
function button(p, name) {
  return p.getByRole('button', { name, exact: true })
}
const dialog = (p) => p.getByRole('alertdialog')
const visible = (locator) => () => locator.waitFor()
const hidden = (locator) => () => locator.waitFor({ state: 'hidden' })
async function op(p, kind, label, run, ready, post) {
  const step = { role: p.role, phase: p.phase, kind, label }
  const t = now()
  const [reply] = await Promise.all([
    post
      ? p.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/' + post))
      : null,
    run()
  ])
  if (reply) {
    await reply.finished()
    assert.equal(reply.status(), 200, label + ' ' + reply.status())
    const timing = reply.request().timing()
    assert.ok(timing.responseEnd >= 0)
    step.http = timing.responseEnd
  }
  if (ready) await ready()
  step.ms = now() - t
  events.push(step)
  console.info(step.role, step.label, Math.round(step.ms))
}
function click(p, name, ready, post, root = p) {
  const el = typeof name === 'object' && !(name instanceof RegExp) ? name.el : button(root, name)
  return op(
    p,
    p.phone ? 'tap' : 'click',
    name.label || String(name),
    () => (p.phone ? el.tap() : el.click()),
    ready,
    post
  )
}
async function fill(p, el, value, label) {
  if (!(await el.evaluate((n) => n === document.activeElement))) await click(p, { el, label: 'Chọn ô ' + label })
  await op(p, 'fill', label, () => el.fill(value))
}
async function choose(p, name, option) {
  const el = p.getByLabel(name)
  const old = await el.inputValue()
  const value = await el.evaluate(
    (n, opt) => Array.from(n.options).find((o) => o.label === opt || o.value === opt)?.value,
    option
  )
  assert.ok(value, name + ' · ' + option)
  if (value === old) return
  if ((await el.getAttribute('data-search-select')) !== null) {
    const list = p.getByRole('listbox')
    const group = await el.evaluate(
      (n, v) => Array.from(n.options).find((o) => o.value === v)?.parentElement?.label,
      value
    )
    await click(p, { el, label: 'Mở ' + name }, visible(list))
    await click(
      p,
      {
        el: list.getByRole('option', { name: group ? group + ' ' + option : option, exact: true }),
        label: 'Chọn ' + option
      },
      hidden(list)
    )
  } else await op(p, 'select', name, () => el.selectOption({ value }))
  if (await el.isVisible()) assert.equal(await el.inputValue(), value)
}
async function shot(p, title, target) {
  if (target) await target.scrollIntoViewIfNeeded()
  const filename = String(photos.length + 1).padStart(2, '0') + '.png'
  await p.evaluate(() => document.fonts.ready)
  await delay(headed ? 850 : 260)
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  await p.screenshot({ path: out + '/' + filename, animations: 'disabled' })
  photos.push({ role: p.role, phase: p.phase, title, filename, ...p.viewportSize() })
}
async function focus(p, phase) {
  screen = p
  p.phase = phase
  await p.bringToFront()
}
async function login(role, user, position, phone = false) {
  const context = await browser.newContext({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: phone || scenario === 'picker',
    isMobile: phone,
    locale: 'vi-VN'
  })
  const p = await context.newPage()
  p.setDefaultTimeout(8500)
  p.on('pageerror', (err) => issues.push(err.name))
  p.on('response', (r) => {
    if (r.request().method() === 'POST' && r.status() >= 400) issues.push(role + ' ' + r.status())
  })
  Object.assign(p, { phone, role })
  await focus(p, 'Đăng nhập')
  await p.goto(demo.origin + '/login')
  await fill(p, p.locator('[name=username]'), user, 'Tên đăng nhập')
  await fill(p, p.locator('[name=password]'), demo.password, 'Mật khẩu')
  const pending = p
    .waitForResponse((r) => r.url() === demo.origin + '/api/v1/worklist')
    .then((r) => r.json())
    .catch(() => null)
  await click(p, 'Đăng nhập', visible(user === 'doctor' ? button(p, 'Chọn Bàn khám') : p.locator('h1')))
  if (user === 'doctor') await click(p, 'Chọn Bàn khám', visible(p.locator('h1')))
  assert.equal((await pending)?.position, position)
  stations.push({ role, user, position, phone })
  return p
}
async function journey() {
  const r = await login('Tiếp nhận', 'nurse', 'RECEPTION')
  const d = await login('Bàn khám', 'doctor', 'DOCTOR')
  const a = await login('Điều phối', 'dispatch', 'DISPATCH')
  const g = await login('Hướng dẫn', 'guide', 'GUIDE', true)
  const t = await login('KTV', 'tech2', 'TECHNICIAN', true)
  const h = await login('Hồ sơ', 'discharge', 'RECORDS')
  const row = (p) => p.getByRole('button', { name: new RegExp(code) })
  await focus(r, 'Tiếp nhận')
  const form = r.getByRole('dialog', { name: 'Tạo và tiếp nhận' })
  const bp = button(r, 'Xác nhận đã đo')
  await button(r, 'Tạo và tiếp nhận').waitFor()
  start = now()
  if (returning) {
    code = 'RE-001'
    const open = button(r, 'Đối chiếu sổ ' + code)
    const accept = button(r, 'Tiếp nhận theo sổ')
    const field = r.getByRole('searchbox', { name: 'Tìm bệnh nhân' })
    await fill(r, field, code, 'Tìm mã tái khám')
    await open.waitFor()
    await shot(r, 'Tìm lại người có sổ', open)
    await click(r, { el: open, label: 'Đối chiếu sổ' }, visible(accept))
    const review = r.getByRole('region', { name: 'Chỉ định để đối chiếu' })
    assert.match(await review.innerText(), /1\s*\/\s*2/)
    await shot(r, 'Đối chiếu sổ còn hiệu lực', accept)
    await click(r, { el: accept, label: 'Tiếp nhận theo sổ' }, visible(bp), 'intake')
  } else {
    await click(r, 'Tạo và tiếp nhận', visible(form))
    await fill(r, form.getByRole('textbox', { name: 'Họ và tên' }), patient, 'Họ và tên')
    await fill(r, form.getByRole('spinbutton', { name: 'Năm sinh' }), '1988', 'Năm sinh')
    await shot(r, 'Tạo hồ sơ và nhận lượt')
    await click(r, 'Kiểm tra và lưu', visible(bp), 'intake', form)
    const [person] = await sql("SELECT internal_code FROM patients WHERE internal_code LIKE 'BN-%'")
    code = person.internal_code
  }
  await shot(r, 'Đối chiếu lượt vừa nhận', bp)
  await click(r, 'Xác nhận đã đo', hidden(bp), 'measurement')

  if (returning) {
    const [reused] = await sql(`SELECT count(*)::int AS reused FROM treatment_orders copy
      JOIN treatment_orders original ON original.id::text=copy.clinical_review->>'sourceOrder'
      JOIN visits v ON v.id=copy.visit_id JOIN visits old ON old.id=original.visit_id
      JOIN users r ON r.id::text=copy.clinical_review->>'checkedBy'
      WHERE r.username='nurse' AND old.id<>v.id AND old.course_id=v.course_id AND old.patient_id=v.patient_id
      AND original.version::text=copy.clinical_review->>'sourceVersion'
      AND original.confirmed_by_user_id=copy.confirmed_by_user_id AND v.status='QUEUED_FOR_BED'`)
    assert.equal(reused.reused, 1)
    assert.equal((await sql('SELECT id FROM initial_examinations')).length, 0)
  } else {
    await focus(d, 'Khám và ký')
    await row(d).first().waitFor()
    if (!(await button(d, 'Bắt đầu khám').isVisible()))
      await click(d, { el: row(d).first(), label: 'Mở lượt khám' }, visible(button(d, 'Bắt đầu khám')))
    const result = d.getByLabel('Nhận định của bác sĩ')
    await click(d, 'Bắt đầu khám', visible(result), 'flow')
    if (scenario === 'picker') {
      assert.equal(await result.evaluate((n) => n === document.activeElement), false)
    } else {
      await result.and(d.locator(':focus')).waitFor({ timeout: 2500 })
    }
    if (process.argv.includes('--exam-only')) {
      await shot(d, 'Bắt đầu sau khi đo', result)
      assert.equal(await result.evaluate((n) => n === document.activeElement), true)
    }
    await fill(d, result, 'Nhận định mẫu tại bàn khám', 'Nhận định')
    if (scenario === 'picker') {
      const field = d.getByLabel('Chọn nhóm và áp dụng mẫu').first()
      const search = d.locator('dialog input[type=search]')
      const codes = d.getByLabel('Mã bệnh')
      const suggested = button(d, 'Chọn mã DEMO-01 · Mã minh họa')
      await field.waitFor()
      await d.emulateMedia({ reducedMotion: 'reduce' })
      for (const [width, height] of [
        [1440, 900],
        [1024, 768],
        [390, 844],
        [320, 680]
      ]) {
        await d.setViewportSize({ width, height })
        await field.scrollIntoViewIfNeeded()
        if (width < 700) await field.tap()
        else await field.press('Enter')
        await search.fill('lung')
        const result = d.getByRole('listbox').getByRole('option', { name: /Lưng/ })
        await result.waitFor()
        assert.equal(await d.getByRole('listbox').getByRole('option').count(), 1)
        await shot(d, 'Tìm mẫu không dấu · ' + width, result)
        await search.press('Escape')
        await search.waitFor({ state: 'hidden' })
        assert.equal(await field.inputValue(), '')
        assert.equal(await field.evaluate((n) => document.activeElement === n), true)
      }
      await d.setViewportSize({ width: 390, height: 844 })
      await field.tap()
      await search.fill('co')
      await d
        .getByRole('listbox')
        .getByRole('option', { name: /^Cổ · v1/ })
        .tap()
      await suggested.waitFor()
      assert.equal(await codes.inputValue(), '')
      await shot(d, 'Mã chờ bác sĩ chọn trên điện thoại', suggested)
      await suggested.tap()
      assert.ok(await codes.inputValue())
      assert.equal(await d.getByLabel('Tổng số buổi').evaluate((n) => n === document.activeElement), false)
      assert.equal(await d.getByLabel('Căn cứ chỉ định').inputValue(), '')
      assert.equal((await sql('SELECT id FROM treatment_orders')).length, 0)
      return { layoutOnly: true }
    } else if (scenario === 'quick') {
      const template = button(d, /^Cổ · v1/)
      await template.waitFor()
      await shot(d, 'Chọn nhóm và mẫu trên cùng một dòng', template)
      const code = button(d, 'Chọn mã DEMO-01 · Mã minh họa')
      await click(d, { el: template, label: 'Chọn nhóm và áp dụng mẫu Cổ' }, visible(code))
      assert.equal(await d.getByLabel('Mã bệnh').inputValue(), '')
      assert.equal(await d.getByLabel('Tổng số buổi').inputValue(), '10')
      assert.equal(await d.getByRole('checkbox', { name: 'Cho phép chồng thủ thuật' }).count(), 0)
      await shot(d, 'Chưa chọn mã, chờ bác sĩ đối chiếu', code)
      await click(d, 'Chọn mã DEMO-01 · Mã minh họa', hidden(code))
    } else {
      await choose(d, 'Nhóm bệnh chính', 'Cổ')
      await choose(d, 'Mã bệnh', 'DEMO-01 · Mã minh họa')
      if (templateCase) await click(d, 'Áp dụng mẫu')
      else await choose(d, 'Gói điều trị', multi ? 'Cứu + Xoa bóp · PKG_CM' : 'Xoa bóp · PKG_M')
    }
    await button(d, 'Điều chỉnh liệu trình').waitFor()
    assert.equal(await d.getByLabel('Tổng số buổi').isEditable(), true)
    if (scenario !== 'standard') await d.getByLabel('Tổng số buổi').and(d.locator(':focus')).waitFor({ timeout: 2500 })
    await fill(d, d.getByLabel('Tổng số buổi'), '1', 'Số buổi')
    assert.equal(await d.getByText(/Xếp tuần tự\./).count(), multi ? 1 : 0)
    if (process.argv.includes('--exam-only')) {
      await d.getByLabel('Tổng số buổi').press('Enter')
      assert.equal(await d.getByLabel('Căn cứ chỉ định').evaluate((n) => n === document.activeElement), true)
    }
    await fill(d, d.getByLabel('Căn cứ chỉ định'), 'Sổ thử nghiệm', 'Căn cứ chỉ định')
    await shot(d, 'Nhận định và chọn một buổi', button(d, 'Ký chỉ định'))
    await click(d, 'Ký chỉ định', visible(dialog(d)))
    await shot(d, 'Đối chiếu nội dung trước khi ký')
    if (process.argv.includes('--exam-only')) {
      await d.keyboard.press('Escape')
      await dialog(d).waitFor({ state: 'hidden' })
      assert.equal(await result.inputValue(), 'Nhận định mẫu tại bàn khám')
      assert.equal((await sql('SELECT id FROM treatment_orders')).length, 0)
      return { layoutOnly: true }
    }
    await click(d, 'Ký chỉ định', hidden(dialog(d)), 'confirm-order', dialog(d))
    if (templateCase) {
      const signed = await sql(`SELECT g.code AS grp,t.version,d.code,c.total_sessions AS sessions
        FROM treatment_orders o JOIN visits v ON v.id=o.visit_id JOIN treatment_courses c ON v.course_id=c.id
        JOIN condition_templates t ON t.id::text=o.clinical_review->'template'->>'id'
        JOIN condition_groups g ON t.group_id=g.id AND g.id::text=o.clinical_review->'template'->>'groupId'
        JOIN patient_diagnoses pd ON pd.id=v.patient_diagnosis_id JOIN diagnosis_codes d ON d.id=pd.diagnosis_code_id
        WHERE t.version::text=o.clinical_review->'template'->>'version'`)
      assert.deepEqual(signed, [{ grp: 'NHOM_CO', version: 1, code: 'DEMO-01', sessions: 1 }])
    }
  }
  await focus(a, 'Giao hướng dẫn')
  const q = a.getByRole('region', { name: 'Hàng chờ' })
  await button(a, /^Chờ phân giường/).waitFor()
  const group = button(a, /^Chờ phân giường/)
  if ((await group.getAttribute('aria-pressed')) !== 'true')
    await click(a, { el: group, label: 'Lọc chờ phân giường' }, visible(button(q, new RegExp(code))))
  if (crowded) {
    const count = (value) => q.getByRole('heading', { name: 'Chờ phân giường · ' + value, exact: true })
    await count(17).waitFor()
    await shot(a, '25 lượt đang chờ, 17 lượt chờ giường')
    await fill(a, q.getByRole('searchbox'), code, 'Tìm mã trong hàng chờ')
    await count(1).waitFor()
    await shot(a, 'Chỉ còn đúng một kết quả')
  }
  await button(q, new RegExp(code)).waitFor()
  if (!(await button(a, 'Giao hướng dẫn').isVisible()))
    await click(a, { el: button(q, new RegExp(code)), label: 'Chọn lượt chờ' })
  const assign = a.getByRole('dialog')
  const recipient = assign.getByRole('radio', { name: /^Hướng dẫn \d/ })
  await click(a, 'Giao hướng dẫn', visible(recipient))
  await click(a, { el: recipient, label: 'Chọn người hướng dẫn' })
  await shot(a, 'Giao đích danh nhân viên hướng dẫn')
  await click(a, 'Xác nhận giao', hidden(assign), 'referrals', assign)
  await focus(g, 'Hướng dẫn')
  await click(g, 'Đón người bệnh', visible(button(g, 'Hoàn tất hướng dẫn')), 'referrals')
  await shot(g, 'Đang hướng dẫn')
  await click(g, 'Hoàn tất hướng dẫn', visible(dialog(g)))
  await click(g, 'Hoàn tất hướng dẫn', hidden(dialog(g)), 'referrals', dialog(g))

  await focus(a, 'Phân giường')
  const proposal = button(a, /^Phân giường G/)
  await proposal.waitFor()
  await shot(a, 'Đề xuất sau hướng dẫn', proposal)
  await click(a, { el: proposal, label: 'Phân giường đề xuất' }, visible(dialog(a)))
  await shot(a, 'Đối chiếu giường và người thực hiện')
  await click(a, 'Xác nhận phân giường', hidden(dialog(a)), 'flow', dialog(a))
  await focus(t, 'Thực hiện')
  await click(t, { el: row(t).first(), label: 'Mở lượt thực hiện' }, visible(button(t, /^Bắt đầu/)))
  await shot(t, 'Chuẩn bị thực hiện')
  const vacate = 'Đã rời giường · Bắt đầu vệ sinh'
  const methods = multi ? ['Cứu', 'Xoa bóp'] : ['Xoa bóp']
  const begin = button(t, /^(Bắt đầu|Kiểm lại và bắt đầu)/)
  for (const method of methods) {
    if (!(await begin.isVisible()) || (await begin.isDisabled()))
      await op(t, 'wait', 'Chờ đệm giữa hai thủ thuật', () =>
        t.locator('button[aria-label*="ắt đầu"]:enabled').waitFor({ timeout: 75000 })
      )
    await click(
      t,
      {
        el: begin,
        label: (await begin.innerText()).includes('Kiểm lại') ? 'Kiểm lại và bắt đầu ' + method : 'Bắt đầu ' + method
      },
      visible(button(t, 'Hoàn tất Trực tiếp')),
      'flow'
    )
    await t.getByRole('timer', { name: method }).waitFor()
    await shot(t, 'Theo dõi ' + method)
    await op(t, 'wait', 'Chờ đến hạn ' + method, () =>
      t.getByText('Đến hạn · Kiểm tra thực tế').waitFor({ timeout: 75000 })
    )
    await shot(t, method + ' đến hạn, chưa tự hoàn tất')
    await click(
      t,
      'Hoàn tất Trực tiếp',
      method === methods.at(-1) ? visible(button(t, vacate)) : hidden(button(t, 'Hoàn tất Trực tiếp')),
      'flow'
    )
    if (method !== methods.at(-1)) {
      await shot(t, 'Đệm giữa hai thủ thuật')
      assert.ok(await begin.isDisabled())
      const state = await sql(`SELECT s.status,u.username,s.sequence_no,t.status AS session
        FROM treatment_session_steps s JOIN treatment_sessions t ON t.id=s.session_id
        LEFT JOIN users u ON u.employee_id=s.assigned_employee_id ORDER BY s.sequence_no`)
      console.info('Giữa hai bước', JSON.stringify(state))
    }
  }
  const clean = button(t, 'Xác nhận sạch')
  await click(t, vacate, visible(clean), 'flow')
  assert.ok(await clean.isDisabled())
  await shot(t, 'Chờ vệ sinh giường')
  await op(t, 'wait', 'Chờ đủ thời gian vệ sinh', () =>
    t.locator('button:enabled').filter({ hasText: 'Xác nhận sạch' }).waitFor({ timeout: 75000 })
  )
  await click(t, 'Xác nhận sạch', hidden(clean), 'flow')
  await focus(d, 'Kết thúc đợt')
  const closure = d.getByLabel('Hình thức kết thúc')
  await row(d).first().waitFor()
  if (!(await closure.isVisible())) await click(d, { el: row(d).first(), label: 'Mở đợt đã đủ buổi' }, visible(closure))
  await choose(d, 'Hình thức kết thúc', 'COMPLETE')
  const recipients = d.getByRole('group', { name: 'Người nhận hồ sơ', exact: true })
  const handoff = 'Hồ sơ có quyền ra viện'
  if (await recipients.isVisible()) {
    assert.equal(await recipients.locator('[aria-pressed=true]').count(), 0)
    await click(d, { el: button(recipients, handoff), label: 'Chọn ' + handoff })
    await recipients.locator('button[aria-pressed=true]').filter({ hasText: handoff }).waitFor()
  } else await choose(d, 'Người nhận hồ sơ', handoff)
  if (await recipients.isVisible())
    await d.getByLabel('Căn cứ kết thúc đợt').and(d.locator(':focus')).waitFor({ timeout: 2500 })
  assert.equal(await d.getByLabel('Căn cứ kết thúc đợt').inputValue(), '')
  assert.equal(await button(d, 'Kết thúc và giao hồ sơ').isDisabled(), true)
  await fill(d, d.getByLabel('Căn cứ kết thúc đợt'), 'Đã đủ buổi theo quyết định mẫu', 'Căn cứ kết thúc đợt')
  await shot(d, 'Đợt đã đủ buổi và người nhận hồ sơ')
  const close = 'Kết thúc và giao hồ sơ'
  await click(d, close, visible(dialog(d)))
  await dialog(d)
    .getByText(/Giao hồ sơ cho Hồ sơ có quyền ra viện/)
    .waitFor()
  await shot(d, 'Kiểm đúng người nhận trước khi giao')
  await click(d, close, hidden(dialog(d)), 'close', dialog(d))
  await focus(h, 'Ghi ra viện')
  const combined = 'Hoàn thiện và ghi ra viện'
  await row(h).first().waitFor()
  if (!(await button(h, combined).isVisible()))
    await click(h, { el: row(h).first(), label: 'Mở hồ sơ được giao' }, visible(button(h, combined)))
  await shot(h, 'Hồ sơ nhận đủ căn cứ', button(h, combined))
  await click(h, combined, visible(dialog(h)))
  await shot(h, 'Đối chiếu trước khi ghi ra viện')
  await click(
    h,
    'Xác nhận hoàn thiện và ra viện',
    visible(h.getByText('Đã hoàn thiện hồ sơ và ghi ra viện.', { exact: true })),
    'complete-record',
    dialog(h)
  )
  end = now()
  await row(h).first().waitFor({ state: 'hidden' })
  await shot(h, 'Ghi thành công và rời danh sách')

  await focus(r, 'Đối chiếu')
  if (await button(r, 'Đóng lượt').isVisible()) await click(r, 'Đóng lượt')
  await fill(r, r.getByRole('searchbox', { name: 'Tìm bệnh nhân' }), code, 'Tìm theo mã')
  await click(r, 'Mở hồ sơ ' + code, visible(button(r, 'Xem theo khoảng ngày')))
  const history = r.getByRole('dialog', { name: 'Lịch sử đến và thực hiện' })
  await click(r, 'Xem theo khoảng ngày', visible(history.getByText('Đợt 1 · Đã ghi ra viện').first()), 'activity')
  assert.ok((await history.innerText()).includes(code))
  assert.ok((await history.innerText()).includes('Hồ sơ có quyền ra viện'))
  await shot(r, 'Kiểm tra lịch sử ở Tiếp nhận')
  const rows =
    await sql(`SELECT p.internal_code AS code,b.code AS bed,b.operational_status AS status,c.completed_sessions AS sessions,
    c.record_completed_at=c.discharge_recorded_at AND c.record_completed_by=c.discharge_recorded_by AS combined,
    round(extract(epoch FROM s.actual_ended_at-s.actual_started_at)::numeric,2)::float8 AS duration,
    u.username AS recorder,v.bp_measured_at IS NOT NULL AS measured,
    (SELECT count(*)::int FROM visits x WHERE x.patient_id=p.id) AS visits,
    (SELECT count(*)::int FROM treatment_orders x WHERE x.visit_id=v.id) AS orders,
    (SELECT count(*)::int FROM treatment_sessions x WHERE x.visit_id=v.id) AS treatments,
    (SELECT count(*)::int FROM audit_logs WHERE action_code='WEB_COMPLETE_RECORD' AND entity_id=v.id::text
      AND actor_user_id=u.id AND after_state->>'status'='DISCHARGED') AS confirmations
    FROM visits v JOIN patients p ON p.id=v.patient_id JOIN treatment_courses c ON c.id=v.course_id AND c.patient_id=p.id
    JOIN treatment_sessions t ON t.visit_id=v.id JOIN beds b ON b.id=t.bed_id
    JOIN treatment_session_steps s ON s.session_id=t.id AND s.status='COMPLETED'
    JOIN treatment_orders o ON o.id=t.order_id AND o.visit_id=v.id
    LEFT JOIN initial_examinations e ON e.visit_id=v.id AND e.course_id=c.id
    JOIN users u ON u.id=c.discharge_recorded_by
    JOIN users doctor ON doctor.id=o.confirmed_by_user_id AND doctor.username='doctor'
    JOIN users tech ON tech.employee_id=s.assigned_employee_id AND tech.username='tech2'
    JOIN users nurse ON nurse.id=v.bp_actor_id AND nurse.id=v.checked_in_by_user_id AND nurse.username='nurse'
    JOIN visit_work_assignments a ON a.visit_id=v.id AND a.position='GUIDE' AND a.status='DONE'
    JOIN users guide ON guide.id=a.recipient_id AND guide.username='guide'
    JOIN users desk ON desk.id=a.assigned_by AND desk.username='dispatch'
    JOIN visit_work_assignments file ON file.visit_id=v.id AND file.position='RECORDS' AND file.status='DONE'
      AND file.recipient_id=u.id AND file.assigned_by=doctor.id
    WHERE (e.id IS NULL AND o.clinical_review ? 'sourceOrder')
      OR (doctor.id=e.confirmed_by_user_id AND doctor.employee_id=e.examiner_employee_id)`)
  assert.equal(rows.length, methods.length, 'One completed step per direct procedure')
  for (const row of rows) assert.ok(row.duration >= 60 && row.bed === rows[0].bed)
  const performed = await sql(`SELECT p.display_name AS method,s.procedure_execution_id AS execution,
    s.actual_started_at AS start,s.actual_ended_at AS finish FROM treatment_session_steps s
    JOIN procedures p ON p.id=s.procedure_id WHERE s.status='COMPLETED' ORDER BY s.actual_started_at`)
  assert.deepEqual(
    performed.map((x) => x.method),
    methods
  )
  assert.equal(new Set(performed.map((x) => x.execution)).size, methods.length)
  const gap = multi ? (performed[1].start - performed[0].finish) / 1000 : null
  if (multi) assert.ok(gap >= 60, 'Không rút ngắn đệm một phút')
  const { duration, bed, ...fixed } = rows[0]
  assert.ok(duration >= 60 && bed)
  const sessions = returning ? 2 : 1
  assert.deepEqual(fixed, {
    code,
    status: 'READY',
    sessions,
    combined: true,
    recorder: 'discharge',
    measured: true,
    visits: sessions,
    orders: 1,
    treatments: 1,
    confirmations: 1
  })
  const queue =
    await sql(`SELECT v.id FROM visits v JOIN patients p ON p.id=v.patient_id WHERE p.internal_code LIKE 'WAIT-%'
    AND v.status='QUEUED_FOR_BED' AND NOT EXISTS(SELECT FROM treatment_sessions t WHERE t.visit_id=v.id)`)
  assert.equal(queue.length, crowded ? 24 : 0)
  assert.equal((await sql('SELECT id FROM initial_examinations')).length, returning ? 0 : 1)
  return { ...rows[0], methods, durations: rows.map((x) => x.duration), gap, waiting: queue.length }
}

// Keep operator actions separate from the fixture timer, screenshots and sign-in.
// Wall time still includes those waits. The history check happens after discharge.
function operatorMeasurements() {
  return stations.map(({ role, position }) => {
    const activity = events.filter((e) => e.role === role && e.phase !== 'Đăng nhập' && e.phase !== 'Đối chiếu')
    const work = activity.filter((e) => e.kind !== 'wait')
    const totalMs = (rows) => Math.round(rows.reduce((ms, e) => ms + e.ms, 0))
    assert.ok(work.length, 'No recorded actions for ' + position)
    return {
      position,
      actions: work.length,
      presses: work.filter((e) => e.kind === 'tap' || e.kind === 'click').length,
      inputs: work.filter((e) => e.kind === 'select' || e.kind === 'fill').length,
      activeMs: totalMs(work),
      waitMs: totalMs(activity.filter((e) => e.kind === 'wait'))
    }
  })
}

try {
  const { sha256: candidateSha256 } = await buildInventory()
  await setup()
  const check = await journey()
  assert.equal(new Set(stations.map((s) => s.position)).size, 6)
  assert.equal((await buildInventory()).sha256, candidateSha256, 'Build changed during the UAT rehearsal')
  assert.deepEqual(issues, [])
  console.info('OK', events.length, photos.length)
  await writeFile(
    out + '/measurements.json',
    JSON.stringify(
      {
        scenario,
        candidateSha256,
        operatorMeasurements: check.layoutOnly ? [] : operatorMeasurements(),
        chrome: browser.version(),
        date: new Date(),
        headed,
        code,
        stations,
        events,
        photos,
        elapsed: end - start,
        check
      },
      null,
      2
    )
  )
} catch (error) {
  if (screen && !screen.isClosed() && screen.phase !== 'Đăng nhập') {
    console.log((await screen.locator('body').innerText()).slice(0, 1400))
    await screen.screenshot({ path: out + '/failure.png' })
  }
  console.error(
    error.message.slice(0, 380),
    error.stack
      .split('\n')
      .filter((l) => l.includes('visit-timing'))
      .slice(0, 4)
  )
  process.exitCode = 1
} finally {
  await browser?.close()
  await demo?.close()
}
