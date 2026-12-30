/* global document:readonly */
// Browser globals used inside Playwright page callbacks.
// LAN-04-S6. Pause the real group command in transit. The other workstation
// takes one bed via manual preview or explicit approval of one recommendation.
import assert from 'node:assert/strict'

export async function oneBedRace({ desk, other, board, get, write, shot, pool, single, jobs, first }) {
  const { immediate, future, revision } = board.plan
  const ids = [...immediate, ...future].map((x) => x.visit)
  assert.equal(new Set(ids).size, 5)
  const exams = async () =>
    (await pool.query('SELECT * FROM initial_examinations WHERE visit_id=ANY($1::uuid[]) ORDER BY id', [ids])).rows
  const previousExams = await exams()
  const held = async () =>
    (
      await pool.query(
        `
    SELECT t.visit_id,t.id,t.bed_id,t.status,t.actual_started_at,
      (SELECT jsonb_agg(to_jsonb(r) ORDER BY r.id) FROM resource_reservations r WHERE r.session_id=t.id) AS holds,
      (SELECT jsonb_agg(to_jsonb(s) ORDER BY s.id) FROM treatment_session_steps s WHERE s.session_id=t.id) AS steps
    FROM treatment_sessions t WHERE t.visit_id=ANY($1::uuid[]) ORDER BY t.id`,
        [ids]
      )
    ).rows
  const audits = async () =>
    (
      await pool.query(`
    SELECT l.id,l.action_code,u.username FROM audit_logs l JOIN users u ON u.id=l.actor_user_id
    WHERE l.action_code IN ('WEB_MANUAL','WEB_ALLOCATE') ORDER BY l.id`)
    ).rows
  assert.deepEqual(await held(), [])
  assert.deepEqual(await audits(), [])
  const proposed = immediate[0]
  const end = Math.max(...proposed.parts.map((p) => p.end))
  assert.equal(end - proposed.start, 20 * 60000)
  assert.equal(proposed.release - end, 2 * 60000)
  const choice = {
    visit: proposed.visit,
    bed: proposed.bed,
    employee: null,
    machine: null,
    mover: null,
    monitor: null,
    closer: null
  }
  async function manualCommand() {
  const auth = await (await other.get('auth/me')).json()
  const preview = await other.request.post(other.origin + '/api/v1/flow/manual-preview', {
    headers: { Origin: other.origin, 'X-CSRF-Token': auth.csrfToken },
    data: { revision, choice }
  })
  assert.equal(preview.status(), 200)
  return {
    action: 'MANUAL',
    revision,
    choice,
    proposal: (await preview.json()).proposal,
    reason: 'Kiểm phân một giường khi quầy khác đang duyệt nhóm'
  }
  }
  const command = single ? {action:'ALLOCATE', revision, proposal:board.plan.proposal, singleVisit:proposed.visit} : await manualCommand()
  if (single) {
    const forbidden = await write(first, board, command)
    assert.equal(forbidden.status(),403)
    for (const [visit,reason] of [[immediate[1].visit,'PRIORITY_CONFLICT'],[future[0].visit,'NOT_IMMEDIATE']]) {
      const denied = await write(other, board, {...command,singleVisit:visit})
      assert.ok(denied.status() >= 400 && denied.status() < 500)
      assert.equal((await denied.json()).error.code, reason)
    }
    const altered = await write(other,board,{...command,bed:immediate[1].bed})
    // Strict web payload validation must reject a client-supplied bed before any write.
    assert.equal(altered.status(), 422)
    assert.equal((await altered.json()).error.code, 'INVALID_DATA')
    assert.deepEqual(await held(),[])
    assert.deepEqual(await audits(),[])
  }
  const release = Promise.withResolvers()
  await desk.page.route('**/api/v1/flow', async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    await release.promise
    await route.continue()
  })
  let after, manualLog, request, response
  try {
    const posting = desk.page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/flow'))
    await desk.page.getByRole('alertdialog').getByRole('button', { name: 'Xác nhận phân giường' }).click()
    request = await posting
    const stale = request.postDataJSON().command
    assert.equal(stale.action, 'ALLOCATE')
    assert.equal(stale.revision, revision)
    let key = crypto.randomUUID(), ok
    if (single) {
      const page = other.page
      const code = (item) => jobs.find((j) => j.visitId === item.visit).patientCode
      const select = (item) => page.getByRole('region',{name:'Hàng chờ'}).getByRole('button',{name:new RegExp(code(item))}).click()
      await select(immediate[1])
      assert.equal(await page.getByRole('button',{ name: /^Phân riêng / }).count(),0)
      await page.getByText(/Phân riêng sau lượt ưu tiên/).waitFor()
      await shot(other, 'priority-1440')
      await select(proposed)
      const one = page.getByRole('button',{name:/^Phân riêng /})
      const modal = page.getByRole('alertdialog')
      for (const [width,height] of [[1440,900],[390,844],[1024,768]]) {
        await page.setViewportSize({width,height})
        if (width === 390) {
          const map = page.getByRole('button', { name: /^Sơ đồ ·/ })
          await map.click()
          assert.equal(await map.getAttribute('aria-pressed'), 'true')
        }
        await one.waitFor()
        await shot(other,'single-'+width)
        await one.click()
        await modal.waitFor()
        assert.ok((await modal.innerText()).includes(code(proposed)))
        for (const later of [...immediate.slice(1), ...future]) assert.ok(!(await modal.innerText()).includes(code(later)))
        assert.ok(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
        await shot(other,'review-'+width)
        if (width !== 1024) await page.keyboard.press('Escape')
      }
      const confirmation = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/flow'))
      await modal.getByRole('button',{ name: 'Xác nhận phân riêng'}).click()
      ok = await confirmation
      assert.deepEqual(ok.request().postDataJSON().command, command)
      key = await ok.request().headerValue('idempotency-key')
      assert.ok(key)
    } else ok = await write(other, board, command, key)
    assert.equal(ok.status(), 200, (await ok.json()).error?.code)
    if(single){
      const toast=other.page.locator('[data-toast-stack]').filter({hasText:'Đã phân 1 lượt.'})
      await toast.waitFor()
      assert.ok(await toast.evaluate(node=>node.getBoundingClientRect().bottom<=document.querySelector('[data-clinical-workspace]').getBoundingClientRect().top+1))
    }
    after = await held()
    manualLog = await audits()
    assert.equal(after.length, 1)
    assert.equal(after[0].visit_id, choice.visit)
    assert.equal(after[0].bed_id, choice.bed)
    assert.equal(after[0].status, 'RESERVED')
    assert.equal(after[0].actual_started_at, null)
    assert.ok(after[0].steps.length && after[0].steps.every((s) => s.status === 'PLANNED'))
    const bedHolds = after[0].holds.filter((r) => r.resource_kind === 'BED' && r.status === 'ACTIVE')
    assert.deepEqual(bedHolds.map((r) => [r.resource_id, r.reservation_phase]).sort(), [
      [choice.bed, 'ACTUAL'],
      [choice.bed, 'PLANNED']
    ])
    assert.deepEqual(
      manualLog.map((r) => [r.action_code, r.username]),
      [[single ? 'WEB_ALLOCATE' : 'WEB_MANUAL', 'proxy']]
    )
    const replay = await write(other, board, command, key)
    assert.equal(replay.status(), 200)
    assert.deepEqual(await replay.json(), await ok.json())
    response = desk.page.waitForResponse((r) => r.request() === request)
  } finally {
    release.resolve()
  }
  const denied = await response
  assert.equal(denied.status(), 409)
  assert.equal((await denied.json()).error.code, 'STALE_REVISION')
  const groupKey = await request.headerValue('idempotency-key')
  assert.ok(groupKey)
  const retry = await write(desk, board, request.postDataJSON().command, groupKey)
  assert.equal(retry.status(), 409)
  assert.equal((await retry.json()).error.code, 'STALE_REVISION')
  await desk.page.getByText('Phương án đã đổi').waitFor()
  assert.deepEqual(await held(), after)
  assert.deepEqual(await audits(), manualLog)
  for (const x of [desk, other]) {
    const fresh = await get(x)
    assert.notEqual(fresh.plan.revision, revision)
    for (const v of ids)
      assert.equal(fresh.visits.find((item) => item.visitId === v).bed, v === choice.visit ? choice.bed : null)
    assert.ok(fresh.plan.immediate.every((item) => item.bed !== choice.bed && item.visit !== choice.visit))
    await x.page.locator('footer[data-revision="' + fresh.plan.revision + '"][aria-busy=false]').waitFor()
    const cards = x.page.locator('button[data-state][aria-current]')
    const group = x.page.getByRole('button', { name: 'Phân cả 2 lượt', exact: true })
    assert.equal(await group.isDisabled(), x === desk)
    for (const [width, height] of [
      [1024, 768],
      [1366, 768],
      [1440, 900],
      [1920, 1080]
    ]) {
      await x.page.setViewportSize({ width, height })
      await x.page.evaluate(() => document.fonts.ready)
      const visible = await cards.evaluateAll(
        (nodes) =>
          nodes.filter((n) => {
            const box = n.getBoundingClientRect()
            return (
              [box.top + 3, box.bottom - 3].every((y) =>
                n.contains(document.elementFromPoint(box.left + box.width / 2, y))
              ) &&
              n.scrollHeight <= n.clientHeight + 1 &&
              n.scrollWidth <= n.clientWidth + 1
            )
          }).length
      )
      assert.equal(visible, 9, 'visible beds @' + width)
      await shot(x, (x === desk ? 'stale-group-' : single ? 'allocated-one-' : 'manual-one-') + width)
    }
    if (x === desk) {
      await x.page.getByRole('button', { name: 'Xem lại', exact: true }).click()
      await group.waitFor()
      await x.page.locator('footer[data-revision][aria-busy=false]').waitFor()
      assert.equal(await group.isEnabled(), true)
      assert.deepEqual(await held(), after)
    }
  }
  // Only a fresh, explicit review may reserve the two remaining immediate visits.
  const revised = (await get(desk)).plan
  assert.equal(revised.immediate.length, 2)
  const assigned = [proposed, ...revised.immediate]
  const assignedVisits = assigned.map((item) => item.visit).sort()
  assert.deepEqual(assignedVisits, immediate.map((item) => item.visit).sort())
  const page = desk.page
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole('button', { name: 'Phân cả 2 lượt', exact: true }).click()
  const review = page.getByRole('alertdialog')
  await review.waitFor()
  for (const item of [...immediate, ...future]) {
    const code = jobs.find((job) => job.visitId === item.visit).patientCode
    assert.equal(
      (await review.innerText()).includes(code),
      revised.immediate.some((next) => next.visit === item.visit)
    )
  }
  await shot(desk, 'renewed-pair-1440')
  assert.deepEqual(await held(), after)
  const [saved] = await Promise.all([
    page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/flow')),
    review.getByRole('button', { name: 'Xác nhận phân giường' }).click()
  ])
  assert.equal(saved.status(), 200)
  const newRequest = saved.request()
  const newKey = await newRequest.headerValue('idempotency-key')
  assert.ok(newKey && newKey !== groupKey)
  const renewed = newRequest.postDataJSON().command
  assert.equal(renewed.revision, revised.revision)
  const duplicate = await write(desk, board, renewed, newKey)
  assert.equal(duplicate.status(), 200)
  assert.deepEqual(await duplicate.json(), await saved.json())
  const committed = await held()
  assert.deepEqual(committed.map((entry) => entry.visit_id).sort(), assignedVisits)
  assert.equal(new Set(committed.map((entry) => entry.bed_id)).size, 3)
  assert.deepEqual(
    committed.find((entry) => entry.visit_id === proposed.visit),
    after[0]
  )
  for (const row of committed) {
    assert.equal(row.status, 'RESERVED')
    assert.equal(row.actual_started_at, null)
    assert.equal(row.bed_id, assigned.find((item) => item.visit === row.visit_id).bed)
    assert.ok(row.steps.length > 0 && row.steps.every((step) => step.status === 'PLANNED'))
  }
  const newLogs = (await audits()).filter((row) => row.id !== manualLog[0].id)
  assert.deepEqual(
    newLogs.map((row) => [row.action_code, row.username]),
    [['WEB_ALLOCATE', 'dispatch']]
  )
  assert.deepEqual(await exams(), previousExams)
  for (const x of [desk, other]) {
    await x.page.reload()
    const refreshed = await get(x)
    await x.page.locator('footer[data-revision="' + refreshed.plan.revision + '"][aria-busy=false]').waitFor()
    for (const visit of ids) {
      const current = refreshed.visits.find((v) => v.visitId === visit)
      assert.equal(current.bed, assigned.find((item) => item.visit === visit)?.bed ?? null)
    }
    await x.page.setViewportSize(x === desk ? { width: 1440, height: 900 } : { width: 1024, height: 768 })
    await shot(x, x === desk ? 'after-pair-1440' : 'after-pair-1024')
  }
  assert.deepEqual(await held(), committed)
  console.info('8.25 · Fresh review approved 2 visits once, 3 reservations, 2 future visits untouched, exams unchanged')
  console.info(
    single
      ? 'POS-28-S8 · One recommendation approved before the stale group was rejected'
      : 'LAN-04-S6 · One manual reservation survived both attempts to submit the stale group'
  )
}
