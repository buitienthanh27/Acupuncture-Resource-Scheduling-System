import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { launchBrowser, showStation } from './browser.mjs'

// DELIBERATELY limited to the schema created by the shared-calendar sandbox.
async function seedDay(sql, visit) {
  await sql(
    `WITH earlier AS (
 INSERT INTO visits(id,patient_id,course_id,session_number_target,status,checked_in_by_user_id,arrived_at,intake_window_snapshot,counted_in_course)
 SELECT uuidv4(),patient_id,course_id,1,'COMPLETED',checked_in_by_user_id,arrived_at-interval '30 min',intake_window_snapshot,true
 FROM visits WHERE id=$1 RETURNING id,arrived_at
 ), signed AS (
 INSERT INTO treatment_orders(id,visit_id,service_package_id,package_snapshot,ordered_items,confirmed_by_user_id,clinical_review)
 SELECT uuidv4(),e.id,o.service_package_id,o.package_snapshot,o.ordered_items,o.confirmed_by_user_id,o.clinical_review
 FROM earlier e JOIN treatment_orders o ON o.visit_id=$1 RETURNING visit_id,id
 )
 INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,status,actual_started_at,actual_treatment_end_at,treatment_outcome)
 SELECT uuidv4(),e.id,s.id,t.id,'RETROACTIVE','COMPLETED',e.arrived_at,e.arrived_at+interval '15 min','NORMAL'
 FROM earlier e JOIN signed s ON s.visit_id=e.id JOIN employees t ON t.code='CF7-T3'`,
    [visit]
  )
  await sql('UPDATE treatment_courses SET completed_sessions=1 WHERE id=(SELECT course_id FROM visits WHERE id=$1)', [
    visit
  ])
  await sql('UPDATE visits SET session_number_target=2 WHERE id=$1', [visit])
}
const btn = (scope, name) => scope.getByRole('button', { name, exact: true })
const job = (p, code) => p.locator('[data-open-result]').filter({ hasText: code })
const seen = (l) => l.first().waitFor({ state: 'visible' })
const openBed = async (p) => {
  await showStation(p)
  const button = p.getByRole('button').filter({ hasText: 'G09' }).filter({ hasText: 'CF7-12' }).first()
  await button.click()
  return p.getByRole('dialog').last()
}
const dir = 'tmp/oc07-p1-web'
async function shot(page, name) {
  await showStation(page)
  await page.evaluate(() => document.fonts.ready)
  await delay(260)
  const dims = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
  assert.ok(dims[0] <= dims[1] + 1, name + ' overflow ' + dims)
  await page.screenshot({ path: dir + '/' + name + '.png', animations: 'disabled' })
  console.log('P1 · ' + name)
}
async function approve(page, label, action) {
  const res = page.waitForResponse(
    (r) =>
      r.url().endsWith('/flow') &&
      r.request().method() === 'POST' &&
      r.request().postDataJSON()?.command?.action === action
  )
  const [r] = await Promise.all([res, btn(page.getByRole('alertdialog'), label).click()])
  assert.equal(r.status(), 200, action + ' ' + (await r.text()))
  return r
}
export async function reviewP1({ station, sql, id, a, b, origin }) {
  const mode = process.argv.find((x) => x.startsWith('--case='))?.slice(7) ?? 'all'
  const browser = await launchBrowser()
  const errors = []
  const pages = []
  await mkdir(dir, { recursive: true })
  const open = async (client, width = 1440, height = 900) => {
    const context = await browser.newContext({
      storageState: await client.storage(),
      viewport: { width, height },
      hasTouch: width < 1100,
      reducedMotion: width === 320 ? 'reduce' : 'no-preference'
    })
    const page = await context.newPage()
    pages.push(page)
    page.setDefaultTimeout(6500)
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(origin + '/worklist')
    return page
  }
  try {
    const visitId = id(12)
    if (['all','move','settings'].includes(mode)) {
      const owner = await station('owner')
      const admin=await open(owner)
      await admin.goto(origin+'/settings')
      const policy=async()=>btn(admin,'Chính sách vận hành').click()
      await policy()
      await btn(admin,'Đặt thời hạn').click()
      const form=admin.getByRole('dialog').last()
      const input=form.getByLabel('Thời hạn giữ chỗ chuyển giường (phút)')
      assert.equal(await input.inputValue(),'')
      await input.fill('0')
      await form.getByLabel('Lý do thay đổi').fill('Thử nghiệm chuyển giường theo ca')
      assert.ok(await btn(form,'Lưu thời hạn').isDisabled())
      await input.fill('2')
      await shot(admin,'40-cau-hinh')
      await btn(form,'Lưu thời hạn').click()
      const change=admin.waitForResponse(r=>r.url().includes('operating-calendar')&&r.request().method()==='PATCH')
      await btn(admin.getByRole('alertdialog'),'Lưu thời hạn').click()
      const response=await change
      assert.equal(response.status(),200,await response.text())
      await seen(admin.getByText('2 phút để bắt đầu chuyển',{exact:true}))
      await admin.reload()
      await policy()
      await seen(admin.getByText('2 phút để bắt đầu chuyển',{exact:true}))
      await shot(admin,'41-da-luu')
      await admin.setViewportSize({width:390,height:844})
      await btn(admin,'Đặt thời hạn').click()
      assert.equal(await input.inputValue(),'2')
      await shot(admin,'42-cau-hinh-mobile')
      if(mode==='settings')return
    }
    const desk = await open(a)
    const visit = id(6)
    const doctor = await station('doctor', 'DOCTOR')
    if (['all', 'gate'].includes(mode)) {
      const reception = await station('reception', 'RECEPTION')
      const front = await open(reception, 1024, 768)
      await seen(front.getByText('Đang nhận bệnh', { exact: false }))
      await btn(front, 'Tạo và tiếp nhận').click()
      const field = front.getByRole('dialog').getByRole('textbox').first()
      await field.fill('THU-P1')
      const before = await a.read()
      const pause = { action: 'INTAKE_GATE', gate: 'PAUSED', windowKey: before.windowKey }
      assert.equal((await doctor.send(pause)).status(), 403)
      await showStation(desk)
      await btn(desk, 'Tạm ngừng nhận').click()
      await shot(desk, '01-tam-ngung')
      await approve(desk, 'Tạm ngừng', 'INTAKE_GATE')
      await seen(front.getByText('Đã ngừng nhận', { exact: false }))
      assert.equal(await field.inputValue(), 'THU-P1')
      assert.equal((await b.send({ ...pause, gate: 'OPEN' }, undefined, before)).status(), 409)
      await shot(front, '02-giu-nhap')
      await showStation(desk)
      await btn(desk, 'Mở lại tiếp nhận').click()
      await approve(desk, 'Mở lại', 'INTAKE_GATE')
      await seen(front.getByText('Đang nhận bệnh', { exact: false }))
      assert.equal(await field.inputValue(), 'THU-P1')
      assert.ok((await a.read()).accepting)
      await front.close()
      // Change the active grant in this sandbox while the same session is still connected.
      await sql(`WITH limited AS (
    INSERT INTO position_templates(name,position,actions) VALUES ('Chỉ xem ca','DISPATCH',ARRAY['READ_DETAIL','READ_SHIFT']) RETURNING id)
    UPDATE user_positions SET template_id=(SELECT id FROM limited)
    WHERE position='DISPATCH' AND user_id=(SELECT id FROM users WHERE username='proxy')`)
      const after = await a.read()
      assert.equal((await b.send(pause, undefined, after)).status(), 401)
      const limited = await station('proxy', 'DISPATCH')
      assert.equal((await limited.send(pause, undefined, after)).status(), 403)
      console.log('P1 · stale shift 409, revoked session 401, restricted template 403')
      assert.ok((await a.read()).accepting)
    }
    const tech = await station('tech3', 'TECHNICIAN')
    const sign = await open(doctor, 1280, 800)
    if (['all', 'day'].includes(mode)) {
      await seedDay(sql, visit)
      const review = (await doctor.read()).followUp.find((v) => v.visitId === visit)
      assert.equal(review?.status, 'DAY_LIMIT_REVIEW')
      assert.equal(review.measured, (await doctor.read(visit)).measured)
      await sign.reload()
      let resume
      const wait = new Promise((r) => {
        resume = r
      })
      await sign.route(
        '**/flow/' + visit,
        async (route) => {
          await wait
          await route.continue()
        },
        { times: 1 }
      )
      await job(sign, 'CF7-06').click()
      try {
        await seen(sign.locator('[data-skeleton=detail]'))
        await shot(sign, '15-skeleton')
      } finally {
        resume()
      }
      const total = sign.getByLabel(/Tổng suất trong ngày/)
      await total.fill('1')
      await sign.getByLabel('Lý do duyệt').fill('Đã đối chiếu sổ mẫu trong ngày')
      assert.ok(await btn(sign, 'Xem lại tổng suất').isDisabled())
      await total.fill('2')
      await shot(sign, '03-tong-suat')
      await btn(sign, 'Xem lại tổng suất').click()
      await shot(sign, '04-duyet-ngay')
      const r = await approve(sign, 'Duyệt tổng suất', 'APPROVE_DAY')
      assert.equal((await doctor.send(r.request().postDataJSON().command)).status(), 409)
      const d = await a.read(visit)
      assert.equal(d.dayLimit.used, 1)
      assert.equal(d.dayLimit.allowed, 2)
      assert.equal(d.state, 'QUEUED_FOR_BED')
      assert.ok(!(await doctor.read()).followUp.some((v) => v.visitId === visit))
    }
    if (['gate', 'day'].includes(mode)) return
    const mobile = await open(tech, 390, 844)
    await job(mobile, 'CF7-12').click()
    let reserved = await tech.read(visitId)
    const contact = { action: 'BED_CONTACT', visitId, sessionVersion: reserved.sessionVersion }
    if (['all', 'contact'].includes(mode)) {
      assert.ok(reserved.canRecordContact)
      await btn(mobile, 'Thêm thao tác').click()
      await btn(mobile, 'Đã dùng giường trước thủ thuật').click()
      await shot(mobile, '05-dung-giuong')
      await approve(mobile, 'Ghi đã dùng giường', 'BED_CONTACT')
      await seen(mobile.getByText(/Đã dùng G09/))
      const toast = mobile.locator('[data-toast-stack] [role=status]')
      await seen(toast)
      const layout = await toast.evaluate((el) => {
        const r = el.getBoundingClientRect(),
          bar = document.querySelector('[aria-label="Thao tác cho CF7-12"]').getBoundingClientRect()
        return [
          Math.abs((r.left + r.right) / 2 - innerWidth / 2),
          bar.top - r.bottom,
          getComputedStyle(el).backgroundColor
        ]
      })
      assert.ok(layout[0] < 1 && layout[1] >= 8 && layout[2] === 'rgb(21, 47, 67)', JSON.stringify(layout))
      console.log('P1 · toast', layout)
      await shot(mobile, '06-cho-thuc-hien')
      if (mode === 'contact') {
        await mobile.setViewportSize({ width: 320, height: 680 })
        await mobile.emulateMedia({ reducedMotion: 'reduce' })
        assert.equal(await toast.evaluate((el) => getComputedStyle(el).animationName), 'none')
        await shot(mobile, '16-toast-nho')
        await btn(mobile, 'Đóng thông báo').tap()
      }
      assert.equal((await tech.send(contact)).status(), 409)
      reserved = await tech.read(visitId)
      assert.ok(!reserved.canRecordContact && reserved.bedContact)
      assert.equal((await a.read(visitId)).dayLimit.used, 0)
      if (mode === 'contact') {
        const drawer = await openBed(desk)
        await btn(drawer, 'Dừng cả lượt').click()
        await drawer.getByLabel('Lý do dừng').fill('Người bệnh mẫu xin dừng trước khi thực hiện')
        assert.equal(await drawer.getByRole('radio').count(), 0)
        await btn(drawer, 'Kiểm tra trước khi dừng').click()
        await shot(desk, '07-dung-truoc-buoc-dau')
        await approve(desk, 'Dừng cả lượt', 'INTERRUPT')
        const d = await tech.read(visitId)
        assert.equal(d.sessionStatus, 'AWAITING_CLEANUP')
        assert.equal((await a.read(visitId)).dayLimit.used, 0)
        return
      }
    }
    const stepId = reserved.steps[0].id
    const run = async (command) => {
      const r = await tech.send({ visitId, sessionVersion: (await tech.read(visitId)).sessionVersion, ...command })
      assert.equal(r.status(), 200, await r.text())
    }
    await run({ action: 'START_STEP', stepId })
    await showStation(sign)
    await job(sign, 'CF7-12').click()
    const picker = sign.locator('select').filter({ has: sign.locator('option', { hasText: /Điện châm/ }) })
    const version = (await doctor.read(visitId)).methods.find((m) => /Điện châm/i.test(m.name))?.id
    assert.ok(version)
    await picker.selectOption(version)
    await sign.getByLabel('Căn cứ bổ sung').fill('Chỉ định bổ sung trên sổ mẫu')
    await shot(sign, '08-bo-sung')
    await btn(sign, 'Xem lại chỉ định bổ sung').click()
    await approve(sign, 'Ký bổ sung', 'SUPPLEMENT')
    await seen(sign.getByText(/Chờ Điều phối phân lại/))
    const drawer = await openBed(desk)
    await seen(drawer.getByText('Chờ hoàn tất công đoạn đang làm.'))
    await shot(desk, '09-cho-buoc-cu')
    await run({ action: 'COMPLETE_STEP', stepId, earlyReason: 'Đã kiểm tra thực tế trên dữ liệu thử' })
    const same = mode === 'same'
    const target = same ? 'G09' : 'G08'
    await sql(
      "UPDATE machines SET admin_status='ACTIVE',device_type=(SELECT device_type FROM machines WHERE code='M08') WHERE code=$1",
      [same ? 'M09' : 'M08']
    )
    let p
    for (let i = 0; i < 80; i++) {
      p = (await a.read(visitId)).remainder
      if (p.status === 'READY') break
      if (i === 0) console.log('P1 · wait', p.status)
      await delay(2000)
    }
    assert.equal(p.status, 'READY')
    assert.equal((await a.read()).beds.find((bed) => bed.id === p.plan.bed).code, target)
    await btn(drawer, 'Tính lại').click()
    const confirm = btn(drawer, same ? 'Phân tiếp tại giường' : 'Giữ chỗ chuyển giường')
    if(!same) assert.equal(p.holdMinutes,2)
    await seen(confirm)
    assert.ok(await confirm.isDisabled())
    await drawer
      .getByLabel('Lý do phân lại')
      .fill(same ? 'Đủ điều kiện tại giường hiện tại' : 'Chuyển đến giường có máy phù hợp')
    await shot(desk, same ? '13-giu-giuong' : '10-phan-lai')
    await confirm.click()
    if(!same) {
      await seen(btn(drawer,'Bắt đầu chuyển'))
      await shot(desk,'43-giu-cho')
      const reserved = (await a.read()).beds.find(b=>b.code===target)
      assert.ok(reserved.transferUntil)
      assert.equal((await tech.read(visitId)).bedCode,'G09')
      await btn(drawer,'Bắt đầu chuyển').click()
      await approve(desk,'Bắt đầu chuyển','ASSIGN_REMAINDER')
      const finish=btn(drawer,'Xác nhận đã đến '+target)
      await seen(finish)
      await shot(desk,'44-dang-chuyen')
      await desk.setViewportSize({width:390,height:844})
      await finish.scrollIntoViewIfNeeded()
      await shot(desk,'45-dang-chuyen-mobile')
      await desk.setViewportSize({width:1440,height:900})
      await finish.click()
    }
    await shot(desk, same ? '14-xac-nhan-tai-cho' : '11-xac-nhan-chuyen')
    await approve(desk, same ? 'Xác nhận phân tiếp' : 'Đã chuyển · Phân tiếp', 'ASSIGN_REMAINDER')
    const updated = await tech.read(visitId)
    assert.equal(updated.bedCode, target)
    assert.equal(updated.priorCleanups.length, same ? 0 : 1)
    const recomputed=(await b.read()).plan
    const active=await sql(`SELECT r.resource_id,r.resource_kind,lower(r.occupied_range) AS start,upper(r.occupied_range) AS finish
      FROM resource_reservations r JOIN treatment_sessions t ON t.id=r.session_id
      WHERE t.visit_id=$1 AND r.status='ACTIVE' AND r.reservation_phase='PLANNED'`,[visitId])
    const staff=active.filter(r=>r.resource_kind==='STAFF_DIRECT')
    assert.ok(staff.length)
    for(const item of recomputed.immediate){
      assert.notEqual(item.bed,p.plan.bed)
      for(const part of item.parts) for(const h of staff) {
        if(part.kind!=='MACHINE_RUN' && part.employee===h.resource_id) assert.ok(part.busyUntil<= +h.start || part.start>= +h.finish)
      }
    }
    console.log('P1 · no confirmed bed or staff collision after recomputation',target,staff.length)
    if (!same) {
      await showStation(mobile)
      const clean = mobile.getByRole('button', { name: /Xác nhận sạch G09/ })
      await seen(clean)
      assert.ok(await clean.isDisabled())
      await shot(mobile, '12-ve-sinh-cu')
      await delay(Math.max(0, updated.priorCleanups[0].cleanAfter - Date.now() + 250))
      await clean.click()
      await seen(mobile.getByRole('alertdialog'))
      await shot(mobile, '17-tra-giuong')
      await approve(mobile, 'Trả giường cũ', 'CLEAN_OLD')
      assert.equal((await tech.read(visitId)).priorCleanups.length, 0)
      assert.equal((await sql("SELECT operational_status FROM beds WHERE code='G09'"))[0].operational_status, 'READY')
    }
    assert.equal((await a.read(visitId)).dayLimit.used, 1)
  } catch (error) {
    for (const [i, page] of pages.entries())
      if (!page.isClosed()) {
        console.log(i, page.url().split('/').at(-1), (await page.locator('body').innerText()).slice(0, 335))
        await page.screenshot({ path: dir + '/debug-' + i + '.png' })
      }
    throw error
  } finally {
    await browser.close()
    assert.deepEqual(errors, [])
  }
}
