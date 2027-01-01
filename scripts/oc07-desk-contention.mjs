/* global document:readonly, innerWidth:readonly */
// Browser globals used inside Playwright page callbacks.
// Disposable schemas only. Hold the two real POSTs until both desks have confirmed.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'
import { sandbox } from './demo/database.mjs'
import { prepareVisitCase } from './demo/visit-cases.mjs'
import { startLocalWeb } from './web.mjs'

const out = process.env.CLINICFLOW_SHOTS || 'tmp/oc07-desks'
await mkdir(out, { recursive: true })
const headed = process.argv.includes('--headed')
const browser = await chromium.launch({
  headless: !headed,
  executablePath: process.env.CLINICFLOW_BROWSER || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
})
const book = process.argv.includes('--namesakes')
const dropReplies = process.argv.includes('--drop-replies')
assert.ok(!dropReplies || book, '--drop-replies requires --namesakes')
const surge = process.argv.includes('--surge')
assert.ok(!(book && surge))
const waiting = surge ? Number(process.argv.find((arg) => arg.startsWith('--waiting='))?.split('=')[1] ?? 36) : 24
if (surge) assert.ok([30, 36, 40, 50].includes(waiting))
let db, demo
const errors = [],
  pages = [],
  photos = []
const button = (p, name) => p.getByRole('button', { name, exact: true })
const query = async (q) => (await db.pool.query(q)).rows
async function desk(username, position) {
  const mobile = position === 'TECHNICIAN'
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: mobile,
    locale: 'vi-VN'
  })
  pages.push(page)
  page.setDefaultTimeout(14000)
  page.on('pageerror', (err) => errors.push(err.name))
  await page.goto(demo.origin + '/login')
  await page.locator('[name=username]').fill(username)
  await page.locator('[name=password]').fill(demo.password)
  const list = page.waitForResponse((r) => r.url().endsWith('/api/v1/worklist'))
  await button(page, 'Đăng nhập').click()
  assert.equal((await (await list).json()).position, position)
  await page.locator('h1').first().waitFor()
  return page
}
async function capture(p, title) {
  await p.bringToFront()
  await p.evaluate(() => document.fonts.ready)
  await delay(headed ? 850 : 240)
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  const filename = String(photos.length + 1).padStart(2, '0') + '.png'
  await p.screenshot({ path: out + '/' + filename, animations: 'disabled' })
  photos.push({ title, filename })
  console.info(title)
}
async function prepare(p) {
  if (book) {
    const find = p.getByRole('searchbox', { name: 'Tìm bệnh nhân' })
    await find.fill('nguoi benh mau an')
    const choose = button(p, 'Đối chiếu sổ RE-002')
    await choose.waitFor()
    await button(p, 'Đối chiếu sổ RE-001').waitFor()
    assert.equal(await p.getByText(/RE-00[12] · 18\/04\/1988/).count(), 2)
    await find.press('Enter')
    assert.equal(await button(p, 'Tiếp nhận theo sổ').count(), 0)
    assert.equal(await p.getByRole('button', { name: 'Đóng hồ sơ' }).count(), 0)
    if (p === pages[0]) await capture(p, 'Trùng họ tên và ngày sinh, hai mã riêng')
    await choose.click()
    const region = p.getByRole('region', { name: 'Chỉ định để đối chiếu' })
    await region.waitFor()
    assert.match(await region.innerText(), /1\s*\/\s*2/)
    await button(p, 'Tiếp nhận theo sổ').waitFor()
  } else {
    const proposal = button(p, surge ? 'Phân cả 9 lượt' : /^Phân giường G01/)
    await proposal.waitFor()
    await p.getByRole('heading', { name: 'Chờ phân giường · ' + waiting, exact: true }).waitFor()
    if (p === pages[0])
      await capture(p, surge ? waiting + ' người chờ, 9 đề xuất ngay' : '24 người đủ điều kiện, một giường')
    await proposal.click()
    const review = p.getByRole('alertdialog')
    await review.waitFor()
    assert.equal(await review.getByRole('listitem').count(), surge ? 9 : 1)
    assert.match(await review.innerText(), /G01/)
    if (surge) {
      if (p === pages[0]) await p.setViewportSize({ width: 1366, height: 768 })
      const visible = await review.getByRole('listitem').evaluateAll(
        (rows) =>
          rows.filter((row) => {
            const rect = row.getBoundingClientRect()
            const visibleAt = (y) => row.contains(document.elementFromPoint(rect.left + rect.width / 2, y))
            return visibleAt(rect.top + 3) && visibleAt(rect.bottom - 3) && row.scrollWidth <= row.clientWidth + 1
          }).length
      )
      assert.equal(visible, 9, 'All 9 allocations must be visible before confirmation')
    }
  }
  await capture(
    p,
    'Quầy ' +
      (pages.indexOf(p) + 1) +
      (book ? ' đối chiếu RE-002' : surge ? ' kiểm tra 9 lượt' : ' kiểm tra giường G01')
  )
}
// LAN-04-S1/S2. The two desks must recover their own receipts, even when both
// responses disappear. Keep request bodies and credentials in memory only.
async function reconcile(p, lost) {
  const check = button(p, 'Đối chiếu kết quả lệnh vừa gửi')
  await check.waitFor()
  assert.equal(lost.status, 200)
  await capture(p, 'Quầy ' + (pages.indexOf(p) + 1) + ' mất phản hồi sau khi gửi')
  const [response] = await Promise.all([
    p.waitForResponse((r) => r.url().endsWith('/flow/intake-result') && r.request().method() === 'POST'),
    check.click()
  ])
  assert.equal(response.status(), 200)
  const request = response.request()
  assert.equal(await request.headerValue('idempotency-key'), await lost.request.headerValue('idempotency-key'))
  assert.deepEqual(request.postDataJSON(), lost.request.postDataJSON())
  assert.deepEqual(await response.json(), lost.body)
  await check.waitFor({ state: 'hidden' })
  assert.equal(await button(p, 'Gửi lại đúng lệnh vừa đối chiếu').count(), 0)
  await p
    .getByText(/RE-002/)
    .first()
    .waitFor()
  return response
}

async function verifyIntakeReplay(p, lost) {
  const original = lost.request.postDataJSON()
  const resend = (data) => p.request.fetch(lost.request, { data, maxRetries: 0, maxRedirects: 0 })
  const replay = await resend(original)
  assert.equal(replay.status(), 200)
  assert.deepEqual(await replay.json(), lost.body)
  const changed = await resend({
    ...original,
    next: { ...original.next, sourceVersion: original.next.sourceVersion + 1 }
  })
  assert.equal(changed.status(), 409)
  assert.equal((await changed.json()).error.code, 'IDEMPOTENCY_KEY_REUSED')
}

async function compete() {
  let ready
  const gate = new Promise((resolve) => {
    ready = resolve
  })
  let sent = 0
  const lost = new Map()
  const test = (r) => r.method() === 'POST' && new URL(r.url()).pathname.endsWith(book ? '/flow/intake' : '/flow')
  for (const p of pages)
    await p.route('**/api/v1/flow**', async (route) => {
      if (test(route.request())) {
        sent++
        if (sent === 2) ready()
        await gate
        if (dropReplies) {
          const response = await route.fetch({ maxRetries: 0, maxRedirects: 0 })
          lost.set(p, { request: route.request(), status: response.status(), body: await response.json() })
          await response.dispose()
          return route.abort('connectionreset')
        }
      }
      await route.continue()
    })
  const timeout = setTimeout(ready, 9000)
  let arrivals
  try {
    const requests = pages.map((p) =>
      dropReplies ? p.waitForEvent('requestfailed', test) : p.waitForResponse((r) => test(r.request()))
    )
    const clicks = pages.map((p) => button(p, book ? 'Tiếp nhận theo sổ' : 'Xác nhận phân giường').click())
    await gate
    assert.equal(sent, 2, 'Both confirmations must be in flight before release')
    await Promise.all(clicks)
    const results = await Promise.all(requests)
    const responses = dropReplies ? [] : results
    if (dropReplies) {
      // Both POSTs already ran concurrently. Reconcile in desk order for distinct, numbered screenshots.
      for (const p of pages) responses.push(await reconcile(p, lost.get(p)))
      const [a, b] = pages.map((p) => lost.get(p))
      assert.notEqual(await a.request.headerValue('idempotency-key'), await b.request.headerValue('idempotency-key'))
      assert.equal(a.body.first.receipt.value.visitId, b.body.first.receipt.value.visitId)
      for (const p of pages) await verifyIntakeReplay(p, lost.get(p))
    }
    arrivals = await Promise.all(
      responses.map(async (r) => {
        await r.finished()
        const body = await r.json()
        return {
          status: r.status(),
          code: r.ok() ? (book ? (body.second?.code ?? body.second?.status) : 'OK') : body.error?.code,
          ...(book ? { existing: !!body.first?.receipt?.value?.existing } : {})
        }
      })
    )
  } finally {
    clearTimeout(timeout)
  }
  console.info(arrivals)
  // Intake has two receipts. A second desk may open the recorded visit but cannot apply the order again.
  assert.deepEqual(arrivals.map((x) => x.status).sort(), book ? [200, 200] : [200, 409])
  assert.deepEqual(arrivals.map((x) => x.code).sort(), book ? ['ACTIVE_VISIT', 'RECORDED'] : ['OK', 'STALE_REVISION'])
  const winner = arrivals.findIndex((x) => x.code === (book ? 'RECORDED' : 'OK'))
  if (book) {
    assert.equal(arrivals[1 - winner].existing, true)
    assert.equal(arrivals[winner].existing, false)
    await pages[1 - winner].getByText('Đã mở lượt có sẵn. Không tạo thêm lượt.', { exact: true }).waitFor()
  } else {
    await pages[1 - winner].getByRole('alert').filter({ hasText: 'Phương án đã đổi' }).waitFor()
  }
  await delay(500)
  await capture(pages[1 - winner], book ? 'Quầy sau mở lại đúng lượt' : 'Quầy sau nhận cảnh báo lịch đã đổi')
  await capture(pages[winner], 'Quầy ghi thành công')
  assert.equal(sent, 2)
  return { arrivals, winner: winner + 1 }
}
try {
  demo = await startLocalWeb({
    port: 0,
    emptyQueue: true,
    createDb: async () => {
      db = await sandbox()
      return db
    }
  })
  await prepareVisitCase(db.pool, book, { namesakes: book, contended: !book, waiting })
  const load = surge ? await import('./demo/peak-shift.mjs') : null
  if (surge) await load.addTeam(query)
  else if (!book) {
    await query("UPDATE beds SET admin_status='MAINTENANCE' WHERE station_kind='TREATMENT_BED' AND code<>'G01'")
    await query("UPDATE employees SET accepts_treatment=false WHERE code<>'CF7-T2'")
  }
  const actors = book ? ['reception', 'nurse'] : ['dispatch', 'proxy']
  for (const who of actors) await desk(who, book ? 'RECEPTION' : 'DISPATCH')
  const ctx = { desk, query, capture, button, page: pages[0], origin: demo.origin, waiting }
  const initial = surge ? await load.checkPlan(ctx) : null
  for (const p of pages) await prepare(p)
  const result = await compete()
  if (surge) {
    result.surge = await load.startAll(
      { ...ctx, page: pages[2 - result.winner], winner: pages[result.winner - 1] },
      initial
    )
  } else if (book) {
    const rows = await query(`SELECT p.internal_code AS code,count(*)::int AS visits,
      count(*) FILTER(WHERE v.status<>'COMPLETED')::int AS opened,
      count(*) FILTER(WHERE o.clinical_review ? 'sourceOrder')::int AS reused
      FROM patients p JOIN visits v ON v.patient_id=p.id JOIN treatment_orders o ON o.visit_id=v.id
      WHERE p.birth_date=DATE '1988-04-18' GROUP BY 1 ORDER BY 1`)
    console.info(rows)
    assert.deepEqual(rows, [
      { code: 'RE-001', visits: 1, opened: 0, reused: 0 },
      { code: 'RE-002', visits: 2, opened: 1, reused: 1 }
    ])
    assert.equal((await query('SELECT id FROM visits')).length, 3)
    const [visit] = await query(`SELECT u.username FROM visits v JOIN users u ON u.id=v.checked_in_by_user_id
      WHERE v.status<>'COMPLETED'`)
    assert.equal(visit.username, actors[result.winner - 1])
    const audits = await query(`SELECT a.action_code AS action, u.username AS actor
      FROM audit_logs a JOIN users u ON u.id=a.actor_user_id
      JOIN patients p ON p.internal_code='RE-002' JOIN visits v ON v.patient_id=p.id AND v.status<>'COMPLETED'
      WHERE (a.action_code='WEB_CHECK_IN' AND a.entity_id=p.id::text)
         OR (a.action_code='WEB_REUSE_ORDER' AND a.entity_id=v.id::text)
      ORDER BY a.action_code,u.username`)
    assert.deepEqual(audits, [
      { action: 'WEB_CHECK_IN', actor: 'nurse' },
      { action: 'WEB_CHECK_IN', actor: 'reception' },
      { action: 'WEB_REUSE_ORDER', actor: visit.username }
    ])
    console.info('LAN-04-S1 · two desk commands, one visit, one reused order', { dropReplies })
    assert.equal((await query('SELECT id FROM initial_examinations')).length, 0)
    result.rows = rows
  } else {
    const rows = await query(`SELECT b.code AS bed,p.internal_code AS code,t.status,e.code AS tech
      FROM treatment_sessions t JOIN beds b ON b.id=t.bed_id JOIN visits v ON v.id=t.visit_id
      JOIN patients p ON p.id=v.patient_id JOIN employees e ON e.id=t.primary_employee_id`)
    console.info(rows)
    assert.equal(rows.length, 1)
    assert.equal(rows[0].bed, 'G01')
    assert.equal(rows[0].tech, 'CF7-T2')
    assert.equal(rows[0].status, 'RESERVED')
    assert.equal((await query("SELECT id FROM visits WHERE status='QUEUED_FOR_BED'")).length, 23)
    // The active schedule and the actual bed hold are distinct records for the same session.
    const holds =
      await query(`SELECT r.reservation_phase AS phase,r.session_id=t.id AND r.resource_id=t.bed_id AS matched
      FROM resource_reservations r CROSS JOIN treatment_sessions t WHERE r.resource_kind='BED'
      AND r.status='ACTIVE' ORDER BY phase`)
    assert.deepEqual(holds, [
      { phase: 'ACTUAL', matched: true },
      { phase: 'PLANNED', matched: true }
    ])
    assert.equal(rows[0].code, 'WAIT-01')
    result.holds = holds
    assert.equal((await query('SELECT id FROM treatment_session_steps WHERE actual_started_at IS NOT NULL')).length, 0)
    result.rows = rows
  }
  assert.deepEqual(errors, [])
  await writeFile(
    out + '/results.json',
    JSON.stringify(
      { case: book ? 'namesakes' : surge ? 'surge' : 'beds', photos, actors, headed, dropReplies, ...result },
      null,
      2
    )
  )
  console.info('OK')
} catch (err) {
  for (const p of pages)
    if (!p.isClosed() && (await p.locator('h1').count())) {
      console.log((await p.locator('body').innerText()).slice(0, 320))
      await p.screenshot({ path: out + '/failure-' + pages.indexOf(p) + '.png' })
    }
  console.error(
    err.message.slice(0, 420),
    err.stack
      .split('\n')
      .filter((l) => l.includes('desk-contention'))
      .slice(0, 3)
  )
  process.exitCode = 1
} finally {
  await browser.close()
  await demo?.close()
}
