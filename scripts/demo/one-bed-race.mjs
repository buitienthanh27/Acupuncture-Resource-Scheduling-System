/* global document:readonly */
// Browser globals used inside Playwright page callbacks.
// LAN-04-S6. Pause the real group command in transit. The other workstation
// takes exactly one of its beds using the normal manual preview + write path.
import assert from 'node:assert/strict'

export async function oneBedRace({ desk, other, board, get, write, shot, pool }) {
  const { immediate, future, revision } = board.plan
  const ids = [...immediate, ...future].map((x) => x.visit)
  assert.equal(new Set(ids).size, 5)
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
  const auth = await (await other.get('auth/me')).json()
  const preview = await other.request.post(other.origin + '/api/v1/flow/manual-preview', {
    headers: { Origin: other.origin, 'X-CSRF-Token': auth.csrfToken },
    data: { revision, choice }
  })
  assert.equal(preview.status(), 200)
  const manual = {
    action: 'MANUAL',
    revision,
    choice,
    proposal: (await preview.json()).proposal,
    reason: 'Kiểm phân một giường khi quầy khác đang duyệt nhóm'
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
    const key = crypto.randomUUID()
    const ok = await write(other, board, manual, key)
    assert.equal(ok.status(), 200, (await ok.json()).error?.code)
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
      [['WEB_MANUAL', 'proxy']]
    )
    const replay = await write(other, board, manual, key)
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
    const group = x.page.getByRole('button', { name: 'Phân 2 lượt', exact: true })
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
      await shot(x, (x === desk ? 'stale-group-' : 'manual-one-') + width)
    }
    if (x === desk) {
      await x.page.getByRole('button', { name: 'Xem lại', exact: true }).click()
      await group.waitFor()
      await x.page.locator('footer[data-revision][aria-busy=false]').waitFor()
      assert.equal(await group.isEnabled(), true)
      assert.deepEqual(await held(), after)
    }
  }
  console.info(
    '8.25 · LAN-04-S6 · one manual reservation, two stale group requests refused, four unassigned, both boards refreshed'
  )
}
