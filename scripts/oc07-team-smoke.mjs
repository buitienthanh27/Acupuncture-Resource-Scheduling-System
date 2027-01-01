/* global document:readonly, Element:readonly, innerWidth:readonly, window:readonly */
// Browser globals used inside Playwright page callbacks.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { launchBrowser } from './demo/browser.mjs'
import { capture } from './demo/workspace-readiness.mjs'
import { sandbox } from './demo/database.mjs'
import { startLocalWeb } from './web.mjs'

const single = process.argv.includes('--single')
const oneBed = single || process.argv.includes('--one-bed')
const examining = process.argv.includes('--examining')
const manual = process.argv.includes('--manual')
const automatic = process.argv.includes('--automatic')
const background = process.argv.includes('--background')
let fixture
let reminders = 0
const includedMachine = process.argv.includes('--included-machine')
const overview = includedMachine || process.argv.includes('--overview')
const guidance = process.argv.includes('--guidance')
const roomRace = process.argv.includes('--room')
const gapReview = process.argv.includes('--gap-review')
const leaveRace = process.argv.includes('--leave-race')
const tenVisits = gapReview || process.argv.includes('--dispatch')
const dispatch = roomRace || guidance || overview || background || tenVisits || examining || manual || automatic
const demo = await startLocalWeb({
  team: !dispatch,
  dispatch,
  ...(oneBed || background || overview || roomRace || tenVisits || leaveRace
    ? {
        createDb: async () => {
          fixture = await sandbox()
          return fixture
        },
        onReminder: () => reminders++
      }
    : {}),
  port: Number(process.env.CLINICFLOW_SMOKE_PORT ?? 0)
})
let browser
try {
  if (tenVisits) {
    // Leave ten minutes for the two extensions in this disposable shift. Keep the
    // full 22-minute availability of worker D (minute 25 to 47) and the 20-minute cutoff.
    await fixture.pool.query(`UPDATE clinic_operational_state SET active_window_snapshot=active_window_snapshot||
      jsonb_build_object('end',(active_window_snapshot->>'end')::bigint-600000,
        'cutoff',(active_window_snapshot->>'cutoff')::bigint-600000)
      WHERE active_window_key='DEMO' AND
        (to_timestamp((active_window_snapshot->>'end')::bigint/1000) AT TIME ZONE 'Asia/Ho_Chi_Minh')::time >= time '23:50'`)
  }
  if (gapReview) await fixture.pool.query(await readFile('scripts/demo/gap-review.sql', 'utf8'))
  if (roomRace) {
    // This sandbox has a single-bed room. CF7-06 is first in the queue but still needs guidance.
    await fixture.pool.query(`INSERT INTO clinic_rooms(id,code,name) VALUES(uuidv4(),'P03','Phòng thử');
      UPDATE beds SET room_zone='P03' WHERE code='G03';
      INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by)
      SELECT uuidv4(),v.id,'GUIDE',u.id,o.id FROM visits v JOIN patients p ON p.id=v.patient_id
      CROSS JOIN users u CROSS JOIN users o WHERE p.internal_code='CF7-06' AND u.username='guide' AND o.username='dispatch'`)
  }
  browser = await launchBrowser()
  const [desk, other, first, second] = await Promise.all(
    [0, 1, 2, 3].map(async (i) => {
      const origin = demo.origin
      const profile = await browser.newContext(i >= 2 ? { hasTouch: true, reducedMotion: 'reduce' } : {})
      const page = await profile.newPage()
      page.setDefaultTimeout(20000)
      await page.setViewportSize(
        i >= 2 ? { width: 390, height: 844 } : i ? { width: 1024, height: 768 } : { width: 1440, height: 900 }
      )
      const request = profile.request
      const get = (path) => request.get(origin + '/api/v1/' + path)
      const post = (path, data, csrfToken = '', from = origin) =>
        request.post(origin + '/api/v1/auth/' + path, {
          headers: { Origin: from, 'X-CSRF-Token': csrfToken },
          data
        })
      async function login(username, position) {
        await page.goto(origin + '/login')
        await page.locator('[name=username]').fill(username)
        await page.locator('[name=password]').fill(demo.password)
        const [response] = await Promise.all([
          page.waitForResponse((r) => r.url() === origin + '/api/v1/worklist'),
          page
            .getByRole('button', { name: 'Đăng nhập', exact: true })
            .click()
            .then(async () => {
              if (dispatch && username === 'doctor2')
                await page.getByRole('button', { name: examining ? 'Chọn Bàn khám' : 'Chọn Thực hiện thủ thuật' }).tap()
              if (username === 'doctor') await page.getByRole('button', { name: 'Chọn Bàn khám' }).click()
            })
        ])
        assert.equal(response.status(), 200)
        assert.match(response.headers()['cache-control'], /no-store/)
        const result = await response.json()
        assert.equal(result.position, position)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true)
        assert.equal((await (await get('auth/me')).json()).position, position)
        assert.doesNotMatch(JSON.stringify(result), /email|phone|diagnosis|assignee|actorId|token|amount|password/i)
        await page.waitForURL(origin + '/worklist')
        await page.locator('h1').waitFor()
        return result.items
      }
      assert.equal((await get('worklist')).status(), 401)
      return { get, post, login, page, origin, request }
    })
  )
  const errors = []
  for (const x of [desk, other, first, second]) x.page.on('pageerror', (e) => errors.push(e.message))
  const [jobs, , mine] = await Promise.all([
    desk.login('dispatch', 'DISPATCH'),
    other.login('proxy', 'DISPATCH'),
    guidance || roomRace
      ? first.login('guide', 'GUIDE')
      : first.login(dispatch ? 'doctor2' : 'tech', examining ? 'DOCTOR' : 'TECHNICIAN'),
    guidance ? second.login('guide2', 'GUIDE') : second.login('tech2', 'TECHNICIAN')
  ])
  const button = (x, name) => x.page.getByRole('button', { name, exact: typeof name === 'string' })
  const shot = async (x, name) => {
    if (process.env.CLINICFLOW_SHOTS)
      await x.page.screenshot({ animations: 'disabled', path: process.env.CLINICFLOW_SHOTS + '/' + name + '.png' })
  }
  const get = async (x, id = '') => {
    const response = await x.get('flow' + (id ? '/' + id : ''))
    assert.equal(response.status(), 200)
    return response.json()
  }
  const write = async (x, state, command, key = crypto.randomUUID()) => {
    const auth = await (await x.get('auth/me')).json()
    return x.request.post(x.origin + '/api/v1/flow', {
      headers: { Origin: x.origin, 'X-CSRF-Token': auth.csrfToken, 'Idempotency-Key': key },
      data: { expectedRecoveryEpoch: state.epoch, expectedConfigVersion: state.configVersion, command }
    })
  }
  const board = await get(desk)
  const { plan } = board
  console.info('Đề xuất', plan?.immediate.length, 'xếp sau', plan?.future.length, plan?.termination)
  if (leaveRace) {
    assert.equal(plan.termination, 'BEST_FOUND')
    assert.equal(plan.immediate.length, 3)
    assert.equal(plan.future.length, 2)
    assert.equal(plan.skipped.length, 3)
    assert.ok(plan.skipped.every((v) => v.reason === 'MISSING'))
  }
  if (gapReview) {
    const { testGapReview } = await import('./demo/gap-review.mjs')
    await testGapReview({ desk, other, first, get, button, jobs, board, pool: fixture.pool })
  } else if (roomRace) {
    const { testRoomRace } = await import('./oc07-room-smoke.mjs')
    await testRoomRace({ desk, first, other, get, write, shot, button, jobs, board })
  } else if (guidance) {
    const { testGuidance } = await import('./oc07-guide-smoke.mjs')
    await testGuidance({ desk, first, second, get, shot, button, jobs })
  } else if (includedMachine) {
    const { checkIncludedMachine } = await import('./demo/service-stations.mjs')
    await checkIncludedMachine({ pool: fixture.pool, browser, demo, shot })
  } else if (overview) {
    const { testOverview } = await import('./oc07-overview-smoke.mjs')
    await testOverview({ pool: fixture.pool, browser, demo, desk, board, write, shot, technician: second })
  } else if (background) {
    const { testBackground } = await import('./oc07-dispatch-actions.mjs')
    await testBackground({
      pool: fixture.pool,
      notified: () => reminders,
      desk,
      other,
      first,
      second,
      get,
      write,
      button
    })
  } else if (manual || automatic) {
    const { testDispatchActions } = await import('./oc07-dispatch-actions.mjs')
    await testDispatchActions({ desk, first, second, other, get, write, shot, button, board, jobs, manual })
  } else if (examining) {
    const id = (code) => jobs.find((j) => j.patientCode === 'CF7-' + code).visitId
    await button(desk, /^Chờ khám/).click()
    await button(desk, /CF7-02/)
      .first()
      .click()
    await desk.page.getByLabel('Bác sĩ khám').selectOption({ label: 'Bác sĩ mẫu B' })
    const station = first.page.waitForResponse(
      (r) => r.url().endsWith('/api/v1/flow') && r.request().method() === 'GET'
    )
    await button(desk, 'Giao khám').click()
    assert.equal((await station).status(), 200)
    await button(first, /CF7-02/)
      .first()
      .tap()
    await button(first, 'Xác nhận đã đo').tap()
    const confirm = first.page.getByRole('alertdialog', { name: 'Xác nhận đã đo huyết áp?' })
    await confirm.getByText(/CF7-02/).waitFor()
    // The selected visit can be ready before the station summary. Keep the latter pending.
    const refresh = Promise.withResolvers()
    const slowSummary = async (route) => {
      if (route.request().method() === 'GET') await refresh.promise
      await route.continue()
    }
    await first.page.route('**/api/v1/flow', slowSummary)
    const measured = first.page.waitForResponse(
      (r) => r.url().endsWith('/measurement') && r.request().method() === 'POST'
    )
    try {
      await confirm.getByRole('button', { name: 'Đã đo', exact: true }).tap()
      assert.equal((await measured).status(), 200)
      await first.page.getByText(/Đã xác nhận đo huyết áp/).waitFor()
      await button(first, 'Bắt đầu khám').tap()
    } finally {
      refresh.resolve()
      await first.page.unrouteAll({ behavior: 'wait' })
    }
    await first.page.getByLabel('Nhận định của bác sĩ').waitFor()
    const taken = await get(desk)
    assert.ok(![...taken.plan.immediate, ...taken.plan.future].some((p) => p.visit === id('06')))
    assert.ok(taken.plan.skipped.some((p) => p.visit === id('06') && p.reason === 'DOCTOR_NEEDED'))
    assert.equal(
      (await write(desk, board, { action: 'ALLOCATE', revision: plan.revision, proposal: plan.proposal })).status(),
      409
    )
    await button(desk, /^Chờ phân giường/).click()
    await desk.page
      .getByText(/Cần bác sĩ trực tiếp/)
      .first()
      .waitFor()
    await shot(desk, 'examining')
    const auth = await (await desk.get('auth/me')).json()
    const blocked = await desk.request.post(desk.origin + '/api/v1/flow/manual-preview', {
      headers: { Origin: desk.origin, 'X-CSRF-Token': auth.csrfToken },
      data: {
        revision: taken.plan.revision,
        choice: {
          visit: id('06'),
          bed: board.beds.find((b) => b.code === 'G03').id,
          employee: null,
          machine: null,
          monitor: null,
          closer: null,
          mover: null
        }
      }
    })
    assert.equal(blocked.status(), 409)
    assert.equal((await blocked.json()).error.code, 'RESOURCE_CONFLICT')
    const enable = await write(desk, taken, {
      action: 'DISPATCH_MODE',
      mode: 'AUTO_ASSIGN',
      revision: taken.plan.revision
    })
    assert.equal(enable.status(), 200, await enable.text())
    let current
    for (let i = 0; i < 40; i++) {
      current = await get(other)
      if (current.visits.find((v) => v.visitId === id('07')).state === 'ALLOCATED') break
      await new Promise((resolve) => setTimeout(resolve, 250))
    }
    assert.equal(current.visits.find((v) => v.visitId === id('07')).state, 'ALLOCATED')
    assert.equal(current.visits.find((v) => v.visitId === id('06')).bed, null)
    console.info(
      'OK · Bác sĩ đang khám, cả gợi ý, phân tay và Auto chặn Kéo. Auto phân lượt khác đủ điều kiện. Phương án cũ bị từ chối.'
    )
  } else if (dispatch) {
    const id = (code) => jobs.find((j) => j.patientCode === 'CF7-' + code && j.kind === 'VISIT').visitId
    assert.equal(plan.immediate.length, 2)
    assert.equal(plan.future.length, 0)
    const pull = plan.immediate.find((p) => p.visit === id('06'))
    const doc = board.doctors.find((d) => d.name === 'Bác sĩ mẫu B')
    assert.equal(pull.parts[0].employee, doc.id)
    assert.ok(plan.skipped.some((x) => x.visit === id('08') && x.reason === 'MISSING_DEVICE'))
    assert.ok(board.visits.find((x) => x.visitId === id('09')).guiding)
    const name = (slot) => board.programs.find((p) => p.id === slot.packageId).name
    const short = plan.gap.slots.find(
      (x) => name(x) === 'Cứu' && x.employee === board.staff.find((s) => s.name === 'Kỹ thuật viên mẫu D').id
    )
    assert.equal(short.end - short.start, 22 * 60000)
    assert.equal(short.requiredMinutes, 17)
    assert.ok(!plan.gap.slots.some((x) => name(x) === 'Bài tập mẫu'))
    const scope = (x) => x.page.getByRole('region', { name: 'Hàng chờ' })
    for (const x of [desk, other]) {
      const page = x.page
      const width = page.viewportSize().width
      const queue = scope(x)
      await queue.getByText('Chờ phân giường · 4').waitFor()
      await queue.getByText('Thiếu máy phù hợp').waitFor()
      await queue.getByText('Chờ hướng dẫn xong').waitFor()
      const drawings = page.locator('button[data-state] svg use[href*="#cot"]')
      assert.equal(await drawings.count(), 9)
      const maintenance = button(x, /G08.*M08.*Bảo trì/)
      assert.equal(await maintenance.locator('svg use[href$="#cart"]').count(), 1)
      const art = await drawings.evaluateAll((icons) =>
        icons.map((i) => ({
          state: i.closest('button').dataset.state,
          width: i.closest('svg').getBoundingClientRect().width
        }))
      )
      const free = art.filter((a) => a.state === 'empty')
      assert.ok(free.length && art.some((a) => a.state === 'live') && art.some((a) => a.state === 'plan'))
      assert.ok(
        art.every((a) => a.width > 0 && (a.state === 'empty' || a.width < Math.min(...free.map((f) => f.width))))
      )
      const fits = () =>
        page.evaluate(() =>
          [
            document.documentElement,
            ...document.querySelectorAll('main,main section,button[data-state],main button[aria-pressed]')
          ]
            .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
            .map((e) => [e.tagName, e.clientWidth, e.scrollWidth])
        )
      assert.deepEqual(await fits(), [])
      await shot(x, 'ten' + width)
      if (width === 1024) {
        for (const [w, h] of [
          [768, 1024],
          [390, 844],
          [320, 680]
        ]) {
          await page.setViewportSize({ width: w, height: h })
          assert.deepEqual(await fits(), [])
          await shot(x, 'ten' + w)
          const more = button(x, /^Thêm · 1$/)
          await more.click()
          await button(x, 'Tạm vắng · 1').waitFor()
          assert.deepEqual(await fits(), [])
          await more.click()
          await button(x, /^Sơ đồ · 9 giường/).click()
          await maintenance.waitFor()
          await shot(x, 'map' + w)
          assert.deepEqual(await fits(), [])
          if (w === 768) {
            const positions = await drawings.evaluateAll((nodes) =>
              nodes.map((icon) => {
                const n = icon.closest('button')
                const r = n.getBoundingClientRect()
                return [Math.round(r.top), n.contains(document.elementFromPoint(r.left + 10, r.bottom - 6))]
              })
            )
            assert.equal(positions.length, 9)
            assert.equal(new Set(positions.map(([top]) => top)).size, 3)
            assert.ok(positions.every(([, visible]) => visible))
          }
          await button(x, /^Hàng chờ · 10/).click()
          const row = queue.getByRole('button', { name: /CF7-07/ })
          assert.equal(await row.getAttribute('aria-current'), 'false')
          await row.click()
          await button(x, 'Phân thủ công').waitFor()
          assert.match(await button(x, 'Phân thủ công').getAttribute('aria-description'), /^CF7-07 · /)
          await shot(x, 'selected' + w)
          assert.deepEqual(await fits(), [])
          await button(x, /^Hàng chờ · 10/).click()
          // A second click opens the selected visit. Re-selecting the active filter keeps that selection.
          assert.equal(await row.getAttribute('aria-current'), 'true')
          await row.click()
          const visit = page.getByRole('dialog', { name: /^CF7-07 · / })
          await visit.waitFor()
          await page.keyboard.press('Escape')
          await visit.waitFor({ state: 'hidden' })
          await button(x, /^Chờ khám/).click()
          await button(x, /^Chờ phân giường/).click()
        }
        await page.setViewportSize({ width, height: 768 })
      }
      if (width === 1024) {
        await page.evaluate(() => {
          window.entered = []
          document.addEventListener('animationstart', (event) => {
            if (event.animationName.startsWith('cf-')) window.entered.push(event.animationName)
          })
        })
        for (const reducedMotion of ['reduce', 'no-preference']) {
          await page.emulateMedia({ reducedMotion })
          await page.evaluate(() => {
            window.motionSeen = []
            const animate = Element.prototype.animate
            if (window.measuring) return
            window.measuring = true
            Element.prototype.animate = function (frames, options) {
              const result = animate.call(this, frames, options)
              if (result.id.startsWith('cf-'))
                window.motionSeen.push([result.id, result.effect.getTiming().duration, frames[0].translate])
              return result
            }
          })
          await button(x, 'Lịch tài nguyên').click()
          await page.getByLabel('Trục thời gian').waitFor()
          await button(x, 'Bảng điều phối').click()
          await button(x, /^Chờ khám/).click()
          await button(x, /^Chờ phân giường/).click()
          await queue.getByText('Chờ hướng dẫn xong').waitFor()
          const seen = await page.evaluate(() => window.motionSeen)
          assert.deepEqual(
            seen,
            reducedMotion === 'reduce'
              ? []
              : [
                  ['cf-tab', 200, '5px 0'],
                  ['cf-tab', 200, '-5px 0'],
                  ['cf-filter', 140, undefined],
                  ['cf-filter', 140, undefined]
                ]
          )
          await page.evaluate(() => {
            window.entered = []
          })
          await button(x, 'Phân cả 2 lượt').click()
          const dialog = page.getByRole('alertdialog')
          await dialog.waitFor()
          if (reducedMotion === 'no-preference')
            await page.waitForFunction(() => window.entered.includes('cf-open-dialog'))
          await page.keyboard.press('Escape')
          await dialog.waitFor({ state: 'hidden' })
          await page.getByRole('button', { name: /Chi tiết lượt của Người bệnh mẫu 7/ }).click()
          await page.getByRole('dialog').waitFor()
          if (reducedMotion === 'no-preference')
            await page.waitForFunction(() => window.entered.includes('cf-open-panel'))
          await page.keyboard.press('Escape')
          await page.getByRole('dialog').waitFor({ state: 'hidden' })
          const entered = await page.evaluate(() =>
            window.entered.filter((n) => n === 'cf-open-dialog' || n === 'cf-open-panel')
          )
          assert.deepEqual(entered, reducedMotion === 'reduce' ? [] : ['cf-open-dialog', 'cf-open-panel'])
          console.info('Transition', reducedMotion, seen.length, entered)
        }
      }
      for (const [label, n] of [
        ['Chờ khám', 2],
        ['Chờ xác minh', 1],
        ['Chờ đo / bác sĩ', 2],
        ['Đã giữ giường', 1],
        ['Chờ phân giường', 4]
      ]) {
        const filter = button(x, new RegExp('^' + label + '\\s*' + n + '$'))
        await filter.click()
        assert.equal(await queue.getByRole('button', { name: /CF7-/ }).count(), n)
      }
      await button(x, 'Tạm vắng · 1').click()
      await page
        .getByRole('dialog')
        .getByText(/CF7-13/)
        .waitFor()
      await page.keyboard.press('Escape')
      await button(x, '1 cần kiểm tra').click()
      await page
        .getByRole('dialog')
        .getByText(/CF7-04/)
        .waitFor()
      await button(x, 'Đóng chi tiết').click()
      await queue.getByRole('button', { name: /CF7-06/ }).click()
      const zone = board.beds.find((b) => b.id === pull.bed).zone
      const room = page.getByLabel('Lọc phòng')
      await room.selectOption(zone)
      await button(x, 'Lịch tài nguyên').click()
      for (const [axis, n] of [
        ['machine', 5],
        ['staff', 30],
        ['bed', 15]
      ]) {
        await page.getByLabel('Trục thời gian').selectOption(axis)
        await button(x, n + ' phút').click()
        if (axis !== 'machine')
          assert.equal(
            await page
              .getByLabel('Lịch trong ca')
              .getByRole('button', { name: /CF7-06/ })
              .getAttribute('aria-current'),
            'true'
          )
      }
      await button(x, /^Khoảng trống/).click()
      await page.getByLabel('Lọc theo gói').selectOption({ label: 'Cứu' })
      const gap = page.getByRole('dialog').locator('section').filter({ hasText: 'Cứu · Cần 17 phút' }).first()
      await gap.getByText('22 phút', { exact: true }).waitFor()
      await gap.getByText('Dư 5 phút', { exact: true }).waitFor()
      await page
        .getByRole('dialog')
        .getByText(/Chưa đạt 30 phút/)
        .first()
        .waitFor()
      await shot(x, 'short-gap' + width)
      await page.keyboard.press('Escape')
      await button(x, 'Phòng thủ thuật').click()
      assert.equal(await drawings.count(), board.beds.filter((b) => b.zone === zone).length)
      // The tab enters with a small horizontal translation. Keep checking the viewport
      // during motion, then measure internal scroll widths at their resting positions.
      await page.evaluate(async () => {
        const root = document.documentElement
        const animations = document.getAnimations().filter((a) => a.id === 'cf-tab')
        if (root.scrollWidth > innerWidth) throw new Error('Viewport overflow while switching rooms')
        await Promise.all(animations.map((a) => a.finished))
      })
      assert.deepEqual(await fits(), [])
      await shot(x, 'room' + width)
      await button(x, 'Bảng điều phối').click()
      assert.equal(await room.inputValue(), zone)
      assert.equal(await queue.getByRole('button', { name: /CF7-06/ }).getAttribute('aria-current'), 'true')
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      assert.equal((await get(x)).visits.filter((v) => v.state === 'ALLOCATED').length, 1)
      await room.selectOption('')
    }
    console.log(
      'OK · 10 lượt có mặt, 2/1/2/4/1, 2 xếp ngay, 1 thiếu máy, 1 chờ hướng dẫn, tạm vắng và quá hạn riêng. Khe 22 phút và ba trục ở hai kích thước.'
    )
    const clock = (ms) => new Date(ms + 7 * 3600000).toISOString().slice(11, 16)
    const setTime = async (page, label, value) => {
      const [hour, minute] = clock(value).split(':')
      await page.getByLabel('Giờ · ' + label).selectOption(hour)
      await page.getByLabel('Phút · ' + label).selectOption(minute)
    }
    const shift = async (x, extra) => {
      const before = await get(x)
      await button(x, 'Tăng ca').click()
      await setTime(x.page, 'Kết thúc ca lúc', before.end + extra * 60000)
      await button(x, 'Xem lại thay đổi').click()
      const response = x.page.waitForResponse(
        (r) => r.url().endsWith('/shift/current') && r.request().method() === 'POST'
      )
      await button(x, 'Xác nhận tăng ca').click()
      const outcome = await response
      assert.equal(outcome.status(), 200)
      const after = await get(x)
      assert.equal(after.end, before.end + extra * 60000)
      assert.equal(after.originalEnd, board.end)
      assert.equal(after.cutoff, after.end - 20 * 60000)
      assert.equal(after.visits.find((v) => v.visitId === id('04')).state, 'IN_TREATMENT')
      await x.page.getByLabel('Giờ · Kết thúc ca lúc').waitFor({ state: 'detached' })
      await x.page
        .getByText(new RegExp('Ngừng nhận ' + clock(after.cutoff)))
        .first()
        .waitFor()
      return after
    }
    await shift(desk, 5)
    const extended = await shift(desk, 5)
    assert.ok(extended.plan.gap.slots.every((g) => g.end <= board.end))
    assert.equal(
      (await write(desk, board, { action: 'ALLOCATE', revision: plan.revision, proposal: plan.proposal })).status(),
      409
    )
    await button(second, 'Giờ của tôi').tap()
    await setTime(second.page, 'Làm đến', extended.end)
    const hoursResult = second.page.waitForResponse(
      (r) => r.url().endsWith('/shift/current') && r.request().method() === 'POST'
    )
    await button(second, 'Lưu giờ làm').tap()
    assert.equal((await hoursResult).status(), 200)
    await button(second, 'Lưu giờ làm').waitFor({ state: 'detached' })
    const current = await get(desk)
    const tech = current.staff.find((t) => t.name === 'Kỹ thuật viên mẫu B')
    const overtimeSlots = current.plan.gap.slots.filter((x) => x.end > board.end)
    assert.ok(overtimeSlots.length && overtimeSlots.every((x) => x.employee === tech.id))
    console.info(
      'OK · Tăng hai lần giữ cuối ca gốc, ngừng nhận dịch theo ca, chỉ có nhân viên khai đủ giờ được xét trong phần tăng.'
    )
    // Wait for the rendered SSE revision, not just the first HTTP response.
    await desk.page.locator('footer[data-revision="' + current.plan.revision + '"][aria-busy=false]').waitFor()
    await button(desk, 'Phân cả 2 lượt').click()
    const dialog = desk.page.getByRole('alertdialog')
    await dialog
      .getByText(/Bác sĩ mẫu B/)
      .first()
      .waitFor()
    const allocation = desk.page.waitForResponse((r) => r.url().endsWith('/flow') && r.request().method() === 'POST')
    await button(desk, 'Xác nhận phân giường').click()
    const result = await allocation
    const sent = result.request().postDataJSON()
    assert.equal(
      result.status(),
      200,
      JSON.stringify({
        code: result.ok() ? null : (await result.json()).error.code,
        config: sent.expectedConfigVersion === current.configVersion,
        revision: sent.command.revision === current.plan.revision,
        proposal: sent.command.proposal === current.plan.proposal
      })
    )
    assert.equal((await second.get('flow/' + pull.visit)).status(), 404)
    await button(first, /CF7-06/)
      .first()
      .tap()
    await button(first, 'Bắt đầu Trực tiếp').tap()
    await button(first, 'Hoàn tất Trực tiếp').waitFor()
    const live = (await get(desk)).visits.find((v) => v.visitId === pull.visit)
    assert.equal(live.phases[0].employee, doc.id)
    assert.ok(live.phases[0].actualStart)
    assert.equal(live.examVersion, null)
    await shot(first, 'physician390')
    const attempt = await write(desk, current, {
      action: 'HANDOFF',
      visitId: pull.visit,
      sessionVersion: live.sessionVersion,
      stepId: live.phases[0].id,
      recipientId: tech.id,
      reason: 'Kiểm tra giới hạn người nhận'
    })
    assert.equal((await attempt.json()).error.code, 'EMPLOYEE_UNAVAILABLE')
    await button(first, 'Hoàn tất Trực tiếp').tap()
    await first.page.getByLabel('Lý do hoàn tất sớm').fill('Thử xác nhận với dữ liệu mẫu')
    await button(first, 'Xác nhận hoàn tất').tap()
    await button(first, 'Đã rời giường · Bắt đầu vệ sinh').waitFor()
    const done = (await get(desk)).visits.find((v) => v.visitId === pull.visit)
    assert.equal(done.phases[0].employee, doc.id)
    assert.ok(done.phases[0].actualEnd >= live.phases[0].actualStart)
    assert.equal(done.examVersion, null)
    console.info('OK · Kéo do bác sĩ được phân thực hiện, không tạo khám, chặn KTV xem và nhận thay.')
  } else if (leaveRace || process.argv.includes('--handoff')) {
    const helpers = leaveRace ? await import('./demo/shift-handoff.mjs') : null
    const id = mine.find((j) => j.patientCode === 'CF7-04').visitId
    const before = await get(first, id)
    const step = before.steps.find((s) => s.status === 'IN_PROGRESS')
    const checkLeave = await helpers?.requestLeave(browser, demo, fixture)
    if (leaveRace) {
      const waiting = await get(desk)
      const former = board.technicians.find((t) => t.name === 'Kỹ thuật viên mẫu A')
      assert.ok(former)
      assert.ok(
        [...waiting.plan.immediate, ...waiting.plan.future].every((p) =>
          p.parts.every((part) => part.employee !== former.id)
        )
      )
      assert.equal(
        waiting.beds.find((b) => b.id === waiting.visits.find((v) => v.visitId === id).bed).code,
        before.bedCode
      )
    }
    const command = { action: 'COMPLETE_STEP', visitId: id, sessionVersion: before.sessionVersion, stepId: step.id }
    assert.equal((await second.get('flow/' + id)).status(), 404)
    assert.equal((await write(second, before, command)).status(), 404)
    await button(first, /CF7-04/)
      .first()
      .tap()
    await button(first, 'Thêm thao tác').tap()
    const situation = first.page.getByRole('group', { name: 'Tình huống' })
    assert.equal(await situation.getByRole('button').count(), 5)
    await situation.getByRole('button', { name: 'Cần bàn giao' }).tap()
    assert.equal(await situation.getByRole('button', { name: 'Cần bàn giao' }).getAttribute('aria-pressed'), 'true')
    assert.ok(await button(first, 'Gửi Điều phối').isDisabled())
    await first.page
      .getByLabel('Nội dung báo cáo')
      .fill(leaveRace ? 'Nghỉ đột xuất, cần người thay' : 'Bàn giao cuối ca thử')
    await capture(first.page, 'tech-handoff', button(first, 'Gửi Điều phối'))
    await button(first, 'Gửi Điều phối').tap()
    await button(desk, /^Cần nhận/).click()
    await desk.page
      .getByRole('dialog')
      .getByRole('button', { name: /CF7-04/ })
      .click()
    await button(desk, 'Nhận xử lý').click()
    await desk.page.getByText('Bàn giao theo yêu cầu').waitFor()
    const current = await get(first, id)
    assert.equal(current.bedCode, before.bedCode)
    assert.equal(current.steps.find((s) => s.id === step.id).started, step.started)
    assert.ok(current.issues.some((i) => i.category === 'HANDOFF' && i.ackAt))
    const recipient = board.technicians.find((t) => t.name === 'Kỹ thuật viên mẫu B')
    const select = desk.page.getByLabel('Người nhận bàn giao')
    assert.ok(await select.isVisible())
    await select.selectOption(recipient.id)
    assert.ok(await button(desk, 'Bàn giao công đoạn').isDisabled())
    await desk.page.getByLabel('Lý do xử lý').fill('Bàn giao theo ca thử')
    await capture(desk.page, 'dispatch-review', button(desk, 'Bàn giao công đoạn'))
    await button(desk, 'Bàn giao công đoạn').click()
    await capture(desk.page, 'dispatch-confirm', desk.page.getByRole('alertdialog'))
    assert.match(await desk.page.getByRole('alertdialog').innerText(), /CF7-04/)
    await shot(desk, 'handoff')
    const finishLate = await helpers?.overlapCompletion(first, button)
    const changed = desk.page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/flow'))
    await desk.page.getByRole('alertdialog').getByRole('button', { name: 'Bàn giao', exact: true }).click()
    const response = await changed
    assert.equal(response.status(), 200, (await response.json()).error?.code)
    if (leaveRace) {
      await finishLate()
      const posted = response.request()
      const sent = posted.postDataJSON()
      const retry = await write(
        desk,
        { epoch: sent.expectedRecoveryEpoch, configVersion: sent.expectedConfigVersion },
        sent.command,
        await posted.headerValue('idempotency-key')
      )
      assert.equal(retry.status(), 200)
      assert.deepEqual(await retry.json(), await response.json())
      await checkLeave()
    }
    await button(second, /CF7-04/)
      .first()
      .tap()
    await button(first, 'Hoàn tất Trực tiếp').waitFor({ state: 'detached' })
    await button(second, 'Hoàn tất Trực tiếp').waitFor()
    const assigned = await get(second, id)
    assert.equal(assigned.bedCode, before.bedCode)
    assert.deepEqual(
      assigned.steps.map((s) => [s.id, s.started, s.deadline]),
      [[step.id, step.started, step.deadline]]
    )
    assert.equal((await first.get('flow/' + id)).status(), 404)
    for (const sessionVersion of [current.sessionVersion, assigned.sessionVersion])
      assert.equal((await write(first, current, { ...command, sessionVersion })).status(), 404)
    const live = (await get(desk)).visits.find((v) => v.visitId === id)
    assert.equal(live.phases[0].employee, recipient.id)
    if (leaveRace) {
      const history = await fixture.pool.query('SELECT effective_segments FROM treatment_session_steps WHERE id=$1', [
        step.id
      ])
      const segments = history.rows[0].effective_segments.filter((s) => s.kind === 'DIRECT')
      assert.equal(segments.length, 2)
      assert.notEqual(segments[0].employeeId, segments[1].employeeId)
      assert.equal(segments[1].employeeId, recipient.id)
      assert.equal(segments[0].end, segments[1].start)
      assert.equal(segments[1].end, null)
      await capture(first.page, 'former-station')
      await capture(second.page, 'new-station', button(second, 'Hoàn tất Trực tiếp'))
      console.info('OK · Gửi lại giữ nguyên kết quả. Hai đoạn liên tiếp, không nhân đôi')
    }
    await shot(second, 'received')
    const finish = button(second, 'Hoàn tất Trực tiếp')
    const cleanup = button(second, 'Đã rời giường · Bắt đầu vệ sinh')
    if (leaveRace && process.argv.includes('--drop-replies')) {
      const { completeAfterHandoff } = await import('./demo/complete-after-handoff.mjs')
      await completeAfterHandoff({
        station: second,
        pool: fixture.pool,
        visit: id,
        step: step.id,
        finish,
        cleanup,
        shot
      })
    } else await finish.tap()
    await cleanup.waitFor()
    const after = (await get(desk)).beds.find((b) => b.code === before.bedCode)
    assert.equal(after.state, 'CLEANING')
    console.info('OK · Bàn giao trực tiếp A → B giữ mốc thực và giường, chặn A và chỉ B hoàn tất')
  } else {
    assert.equal(plan.immediate.length, 3)
    assert.equal(plan.future.length, 2)
    const ids = plan.immediate.map((p) => p.visit)
    assert.equal(new Set(plan.immediate.map((p) => p.bed)).size, 3)
    assert.equal(new Set(plan.immediate.map((p) => p.parts[0].employee)).size, 3)
    for (const x of oneBed ? [desk] : [desk, other]) {
      await x.page
        .getByRole('region', { name: 'Hàng chờ' })
        .getByRole('button', { name: /CF7-06/ })
        .click()
      const selected = x.page.locator('button[data-state][aria-current=true]')
      assert.equal(await selected.count(), 1)
      assert.match(await selected.innerText(), /CF7-06/)
      assert.equal(
        await x.page.locator('footer[data-revision]').getByRole('button', { name: 'Phân cả 3 lượt' }).count(),
        0
      )
      await shot(x, x === desk ? 'selected1440' : 'selected1024')
      await button(x, 'Phân cả 3 lượt').click()
      const dialog = x.page.getByRole('alertdialog')
      await dialog.waitFor()
      for (const id of ids)
        assert.ok((await dialog.textContent()).includes(jobs.find((j) => j.visitId === id).patientCode))
      assert.equal(await dialog.evaluate((el) => el.scrollWidth > el.clientWidth + 1), false)
      await shot(x, x === desk ? 'group1440' : 'group1024')
    }
    if (oneBed) {
      const { oneBedRace } = await import('./demo/one-bed-race.mjs')
      await oneBedRace({ desk, other, board, get, write, shot, pool: fixture.pool, single, jobs, first })
    } else {
      const confirm = async (x) => {
        const response = x.page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/flow'))
        await x.page.getByRole('alertdialog').getByRole('button', { name: 'Xác nhận phân giường' }).click()
        return response
      }
      const responses = await Promise.all([confirm(desk), confirm(other)])
      assert.deepEqual(responses.map((r) => r.status()).sort(), [200, 409])
      const winner = responses.findIndex((r) => r.status() === 200)
      const ok = responses[winner],
        loser = responses[1 - winner]
      assert.equal((await loser.json()).error.code, 'STALE_REVISION')
      const payload = await ok.json()
      const again = await write(
        [desk, other][winner],
        board,
        ok.request().postDataJSON().command,
        await ok.request().headerValue('idempotency-key')
      )
      assert.deepEqual(await again.json(), payload)
      const fresh = await get(desk)
      assert.deepEqual(
        fresh.visits
          .filter((v) => v.sessionStatus === 'RESERVED')
          .map((v) => v.visitId)
          .sort(),
        ids.sort()
      )
      for (const item of plan.immediate) {
        const v = fresh.visits.find((v) => v.visitId === item.visit)
        assert.equal(v.bed, item.bed)
        assert.equal(v.guiding, false)
        assert.ok(v.phases.every((x) => x.status === 'PLANNED'))
      }
      for (const item of plan.future) assert.equal(fresh.visits.find((v) => v.visitId === item.visit).bed, null)
      console.info(
        'OK · Hai phiên duyệt đồng thời, chỉ một nhóm 3 lượt được giữ, gửi lại không nhân đôi, 2 lượt xếp sau không giữ chỗ'
      )
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await demo.close()
}
