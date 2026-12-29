/* global document:readonly, innerHeight:readonly, innerWidth:readonly */
// Browser globals used inside Playwright page callbacks.
// Synthetic roster only. The nine confirmations go through the real technician UI.
import assert from 'node:assert/strict'

export async function addTeam(query) {
  await query(`INSERT INTO employees(id,code,full_name,job_title,can_examine,can_treat_on_bed,duty_status,accepts_exam,accepts_treatment)
    SELECT uuidv4(),'CF7-T'||n,'Kỹ thuật viên mẫu '||chr(64+n),'KTV',false,true,'ON_DUTY',false,true FROM generate_series(3,9) n;
    INSERT INTO users(id,username,display_name,password_hash,employee_id,must_change_password)
    SELECT uuidv4(),'tech'||right(e.code,1),e.full_name,o.password_hash,e.id,false FROM employees e CROSS JOIN users o
    WHERE e.code ~ '^CF7-T[3-9]$' AND o.username='owner';
    INSERT INTO user_positions(user_id,position,employee_id,medical_staff,permissions,granted_by)
    SELECT u.id,'TECHNICIAN',u.employee_id,false,'{}',o.id FROM users u CROSS JOIN users o
    WHERE o.username='owner' AND u.username ~ '^tech[3-9]$';
    INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,can_monitor,approved_by_user_id,approved_at,valid_from)
    SELECT e.id,p.id,true,false,u.id,now()-interval '1 day',now()-interval '1 day'
    FROM employees e CROSS JOIN procedures p CROSS JOIN users u WHERE e.code ~ '^CF7-T[3-9]$'
    AND u.username='owner' AND p.code='MASSAGE'`)
}

async function board({ page, origin }) {
  const r = await page.request.get(origin + '/api/v1/flow')
  assert.equal(r.status(), 200)
  return r.json()
}
const summary = ({ plan, end }) => ({
  remainingMinutes: Math.floor((end - plan.asOf) / 60000),
  reasons: [...new Set(plan.skipped.map((item) => item.reason))],
  immediate: plan.immediate.length,
  future: plan.future.length,
  skipped: plan.skipped.length,
  projected: plan.releaseForecast.length,
  longest: plan.gap?.durationMinutes,
  target: plan.gap?.targetMinutes,
  slots: plan.gap?.slots.length,
  termination: plan.termination
})
export async function checkPlan(ctx) {
  const { button, page, capture, waiting } = ctx
  const snapshot = await board(ctx)
  console.info('Before', summary(snapshot))
  const { plan } = snapshot
  const planned = [...plan.immediate, ...plan.future]
  assert.equal(snapshot.visits.length, waiting)
  assert.deepEqual(plan.releaseForecast, [])
  assert.equal(plan.immediate.length, 9)
  assert.equal(new Set(planned.map((x) => x.visit)).size, planned.length)
  assert.equal(new Set(plan.immediate.map((x) => x.bed)).size, 9)
  assert.equal(new Set(plan.immediate.map((x) => x.parts[0].employee)).size, 9)
  for (const p of planned) {
    assert.equal(p.parts.length, 1)
    assert.ok(p.start < p.release && p.release <= snapshot.end)
    for (const q of planned)
      if (q !== p && (q.bed === p.bed || q.parts[0].employee === p.parts[0].employee)) {
        assert.ok(q.release <= p.start || p.release <= q.start, 'Overlapping appointments')
      }
  }
  // Two full waves fit this synthetic hour. The remaining time is too short
  // for the same work. A capped search is no longer sufficient here.
  assert.equal(plan.termination, 'BEST_FOUND')
  assert.equal(plan.future.length, 9)
  assert.equal(plan.skipped.length, waiting - planned.length)
  assert.ok(plan.gap)
  assert.equal(plan.gap.targetReached, false)
  assert.ok(plan.future.every((p) => p.start === plan.immediate[0].release))
  for (const g of plan.gap?.slots ?? []) {
    assert.ok(g.end <= snapshot.end && g.end - g.start >= 60000 * g.requiredMinutes)
    for (const q of planned)
      if (q.bed === g.bed || q.parts[0].employee === g.employee) {
        assert.ok(q.release <= g.start || g.end <= q.start, 'Slot overlaps scheduled work')
      }
  }
  await button(page, 'Lịch tài nguyên').click()
  await capture(page, 'Lịch giường trước khi phân')
  await button(page, /^Khoảng trống/).click()
  await page.getByRole('dialog', { name: 'Khoảng có thể xếp' }).waitFor()
  await capture(page, 'Đối chiếu khoảng trống đủ nguồn lực')
  await page.keyboard.press('Escape')
  await button(page, 'Bảng điều phối').click()
  return snapshot
}

export async function startAll(ctx, initial) {
  const { page, desk, query, waiting, capture, button } = ctx
  const rows = await query(`SELECT b.code AS bed,p.internal_code AS code,u.username AS tech,t.status
    FROM treatment_sessions t JOIN beds b ON b.id=t.bed_id JOIN visits v ON v.id=t.visit_id
    JOIN patients p ON p.id=v.patient_id JOIN users u ON u.employee_id=t.primary_employee_id ORDER BY b.code`)
  assert.equal(rows.length, 9)
  for (const key of ['bed', 'code', 'tech']) assert.equal(new Set(rows.map((r) => r[key])).size, 9)
  assert.ok(rows.every((r) => r.status === 'RESERVED'))
  const assigned = await board(ctx)
  assert.equal(assigned.visits.filter((v) => v.sessionStatus === 'RESERVED').length, 9)
  assert.equal((await query("SELECT id FROM visits WHERE status='QUEUED_FOR_BED'")).length, waiting - 9)
  assert.equal((await query('SELECT id FROM treatment_session_steps WHERE actual_started_at IS NOT NULL')).length, 0)
  console.info('After assignment', summary(assigned))
  assert.equal(assigned.beds.filter((b) => b.state === 'RESERVED').length, 9)
  assert.notEqual(assigned.plan.revision, initial.plan.revision)
  const verifyPending = (snapshot) => {
    const waitingNow = snapshot.visits.filter((v) => v.state === 'QUEUED_FOR_BED')
    assert.equal(waitingNow.length, waiting - 9)
    assert.equal(snapshot.plan.immediate.length + snapshot.plan.future.length, 0)
    assert.equal(snapshot.plan.skipped.length, waitingNow.length)
    const estimates = snapshot.plan.releaseForecast
    assert.equal(estimates.length, 9)
    assert.deepEqual(estimates.map((p) => p.visit), initial.plan.future.map((p) => p.visit))
    for (const p of estimates) {
      assert.deepEqual(Object.keys(p).sort(), ['start', 'visit'])
      assert.ok(p.start >= initial.plan.immediate[0].release && p.start > snapshot.plan.asOf)
      assert.ok(p.start + 22 * 60000 <= snapshot.end)
    }
    for (const v of waitingNow) {
      assert.equal(snapshot.plan.skipped.find((item) => item.visit === v.visitId)?.reason, 'NO_SLOT')
      assert.equal(v.since, initial.visits.find((item) => item.visitId === v.visitId).since)
    }
  }
  verifyPending(assigned)
  await ctx.winner.getByText(/9 ước tính/).first().waitFor()
  await capture(ctx.winner, 'Kín 9 giường · dự báo sau khi giữ')
  for (const row of rows) {
    const phone = await desk(row.tech, 'TECHNICIAN')
    const job = phone.getByRole('button', { name: new RegExp(row.code) }).first()
    await job.tap()
    const start = button(phone, /^(Bắt đầu|Kiểm lại và bắt đầu)/)
    await start.waitFor()
    if (row === rows[0]) await capture(phone, 'KTV kiểm tra đúng lượt và giường')
    const [ack] = await Promise.all([
      phone.waitForResponse((r) => r.url().endsWith('/flow') && r.request().method() === 'POST'),
      start.tap()
    ])
    assert.equal(ack.status(), 200)
    await button(phone, 'Hoàn tất Trực tiếp').waitFor()
    if (row === rows.at(-1)) await capture(phone, 'KTV thứ chín vừa bắt đầu')
    await phone.close()
  }
  const live = await board(ctx)
  console.info('All running', summary(live))
  assert.notEqual(live.plan.revision, assigned.plan.revision)
  verifyPending(live)
  await ctx.winner.getByText('Trống 0 · Đã giữ 0 · Đang điều trị 9', { exact: true }).waitFor()
  assert.equal(await ctx.winner.getByText('Chờ giường trống', { exact: true }).count(), waiting - 18)
  assert.equal(await ctx.winner.getByText(/^Ước tính .* · chưa giữ$/).count(), 9)
  assert.equal(live.beds.filter((b) => b.state === 'IN_TREATMENT').length, 9)
  assert.equal(live.plan.immediate.length, 0)
  const running = await query(`SELECT b.code AS bed,p.internal_code AS code,u.username AS tech FROM treatment_sessions t
    JOIN beds b ON b.id=t.bed_id JOIN visits v ON v.id=t.visit_id JOIN patients p ON p.id=v.patient_id
    JOIN treatment_session_steps s ON s.session_id=t.id JOIN users u ON u.employee_id=s.assigned_employee_id
    WHERE s.status='IN_PROGRESS' AND s.actual_started_at IS NOT NULL AND t.status='IN_PROGRESS' ORDER BY b.code`)
  assert.deepEqual(
    running,
    rows.map(({ bed, code, tech }) => ({ bed, code, tech }))
  )
  const held =
    await query(`SELECT r.resource_kind AS kind,count(*)::int AS holds,count(distinct r.resource_id)::int AS resources,
    count(distinct r.session_id)::int AS sessions FROM resource_reservations r WHERE r.status='ACTIVE'
    AND r.reservation_phase='ACTUAL' GROUP BY 1 ORDER BY 1`)
  assert.deepEqual(
    held,
    ['BED', 'STAFF_DIRECT'].map((kind) => ({ kind, holds: 9, resources: 9, sessions: 9 }))
  )
  await page.locator('button[data-state=live]').nth(8).waitFor()
  const visibility = []
  for (const view of [page, ctx.winner]) {
    await view.locator('button[data-state=live]').nth(8).waitFor()
    for (const [width, height] of [
      [1366, 768],
      [1440, 900],
      [1920, 1080],
      [1024, 768]
    ]) {
      await view.setViewportSize({ width, height })
      const stale = view === page
      if (stale) await view.getByRole('alert').filter({ hasText: 'Phương án đã đổi' }).waitFor()
      await capture(view, (stale ? 'Quầy có cảnh báo' : 'Quầy đã phân') + ' · ' + width + ' × ' + height)
      const tiles = await view.locator('button[data-state=live]').evaluateAll((nodes) =>
        nodes.map((n) => {
          const r = n.getBoundingClientRect()
          const hit = (y) => n.contains(document.elementFromPoint(r.left + r.width / 2, y))
          return (
            r.top >= 0 &&
            r.bottom <= innerHeight + 1 &&
            r.right <= innerWidth + 1 &&
            hit(r.top + 3) &&
            hit(r.bottom - 3) &&
            n.scrollHeight <= n.clientHeight + 1 &&
            n.scrollWidth <= n.clientWidth + 1
          )
        })
      )
      visibility.push({ width, height, stale, visible: tiles.filter(Boolean).length })
      console.info(visibility.at(-1))
    }
  }
  assert.ok(
    visibility.every((x) => x.visible === 9),
    'Each dispatch viewport must fit 9 beds'
  )
  await page.setViewportSize({ width: 1440, height: 900 })
  await button(page, 'Lịch tài nguyên').click()
  await page.getByLabel('Trục thời gian').selectOption('staff')
  await capture(page, 'Lịch 9 KTV sau khi bắt đầu')
  assert.equal((await query("SELECT id FROM visits WHERE status='QUEUED_FOR_BED'")).length, waiting - 9)
  return {
    before: summary(initial),
    assigned: summary(assigned),
    active: summary(live),
    visibility,
    held,
    running,
    waiting: waiting - 9
  }
}
