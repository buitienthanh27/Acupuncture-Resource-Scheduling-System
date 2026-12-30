import assert from 'node:assert/strict'

// LAN-04-S4. Both confirmed requests leave their browser before either reaches the service.
export async function competingReviews({ reviewer, racer, queue, write, click, confirm, layout, pool, id, reviewId }) {
  const stations = [reviewer, racer]
  const titles = ['Ghi kết quả duyệt', 'Yêu cầu bổ sung']
  const outcomes = ['APPROVE', 'RETURN']
  const reason = 'Cần tóm tắt lần đối chiếu mới'
  // Prepare the specified version in the isolated fixture only, before the readers open the queue.
  const seed = await pool.query(
    `UPDATE visit_clinical_reviews SET version=3
    WHERE id=$1 AND visit_id=$2 AND status='OPEN' AND version=2 AND category IS NOT NULL AND diagnosis IS NULL
    RETURNING category`,
    [reviewId, id]
  )
  assert.equal(seed.rowCount, 1)
  const snapshot = async () =>
    (
      await pool.query(
        `
    SELECT r.status,r.version,r.category,r.diagnosis,r.response,
      (SELECT count(*)::int FROM treatment_orders WHERE visit_id=r.visit_id) AS orders,
      (SELECT count(*)::int FROM treatment_sessions WHERE visit_id=r.visit_id) AS sessions,
      (SELECT jsonb_agg(jsonb_build_object('user',u.username,'actor',u.id,'outcome',l.after_state->>'outcome','id',l.id) ORDER BY l.id)
       FROM audit_logs l JOIN users u ON u.id=l.actor_user_id
       WHERE l.entity_id=r.visit_id::text AND l.action_code='WEB_DECIDE_CLINICAL_REVIEW'
         AND l.after_state->>'id'=r.id::text AND u.username IN ('doctor2','doctor3')) AS log
    FROM visit_clinical_reviews r WHERE r.id=$1 AND r.visit_id=$2`,
        [reviewId, id]
      )
    ).rows[0]
  const before = await snapshot()
  assert.equal(before.log, null)
  // A direct fixture update does not emit SSE. Read the actual UI response on both
  // stations, rather than assuming an independent API read refreshed either form.
  const states = await Promise.all(
    stations.map(async ({ page }) => {
      // A late response from the document being replaced can arrive while reload is starting.
      // Bind to the GET issued by the new main frame, then read that response before interacting.
      const readQueue = async () => {
        await page.waitForEvent('framenavigated', (frame) => frame === page.mainFrame())
        const request = await page.waitForRequest(
          (r) => r.method() === 'GET' && r.url().endsWith('/api/v1/clinical-reviews') && r.frame() === page.mainFrame()
        )
        const response = await request.response()
        assert.ok(response)
        assert.equal(response.status(), 200)
        return response.json()
      }
      const [state] = await Promise.all([readQueue(), page.reload()])
      return state
    })
  )
  for (const [i, x] of stations.entries()) {
    const item = states[i].items.find((r) => r.id === reviewId)
    assert.ok(item?.diagnosis && !item.category && item.version === 3)
    await click(x, /^Hàng chờ duyệt/)
    const panel = x.page.getByRole('region', { name: 'Hàng chờ duyệt chuyên môn' })
    await panel.getByRole('button', { name: /CF7-01/ }).click()
    if (i === 0) {
      await panel.getByLabel('Căn cứ rà chuỗi mã').fill('Sổ rà mã mẫu')
      await panel.getByLabel('Lý do rà chuỗi mã').fill('Giữ mã theo khám lại')
    } else {
      await panel.getByRole('combobox', { name: /Kết quả/ }).selectOption('RETURN')
      await panel.getByRole('textbox', { name: 'Lý do' }).fill(reason)
    }
    await layout(x, i === 0 ? 'duyet-ma' : 'tra-bo-sung')
    await click(x, titles[i])
  }
  const gate = Promise.withResolvers()
  const submitted = (req) =>
    req.method() === 'POST' &&
    req.url().endsWith('/flow') &&
    req.postDataJSON().command.action === 'DECIDE_CLINICAL_REVIEW'
  const requests = await Promise.all(
    stations.map(async (x, i) => {
      await x.page.route('**/api/v1/flow', async (route) => {
        if (submitted(route.request())) await gate.promise
        await route.continue()
      })
      const [req] = await Promise.all([x.page.waitForRequest(submitted), confirm(x, titles[i])])
      return req
    })
  ).finally(() => gate.resolve())
  assert.deepEqual(
    requests.map((req) => req.postDataJSON().command.reviewVersion),
    [3, 3]
  )
  const responses = await Promise.all(requests.map((req) => req.response()))
  assert.deepEqual(responses.map((r) => r.status()).sort(), [200, 409])
  const win = responses.findIndex((r) => r.status() === 200)
  assert.equal((await responses[1 - win].json()).error.code, 'STALE_REVISION')
  const after = await snapshot()
  assert.equal(after.version, 4)
  assert.deepEqual(after.category, seed.rows[0].category)
  assert.equal(after.orders, 0)
  assert.equal(after.sessions, 0)
  assert.equal(after.log.length, 1)
  assert.equal(after.log[0].user, win === 0 ? 'doctor2' : 'doctor3')
  assert.equal(after.log[0].outcome, outcomes[win])
  assert.equal(after.status, win === 0 ? 'OPEN' : 'RETURNED')
  assert.equal(after.response, win === 0 ? null : reason)
  if (win === 0) assert.equal(after.diagnosis.actor, after.log[0].actor)
  else assert.equal(after.diagnosis, null)
  for (const [i, x] of stations.entries()) {
    const req = requests[i],
      cmd = req.postDataJSON().command
    assert.equal(cmd.reviewId, reviewId)
    assert.equal(cmd.outcome, outcomes[i])
    const key = await req.headerValue('idempotency-key')
    assert.ok(key)
    const retry = await write(x, states[i], cmd, key)
    assert.equal(retry.status(), responses[i].status())
    if (i === win) assert.deepEqual(await retry.json(), await responses[i].json())
    else assert.equal((await retry.json()).error.code, 'STALE_REVISION')
    assert.ok(!(await queue(x)).items.some((r) => r.id === reviewId))
    await x.page.getByText('Nội dung này đã rời hàng chờ.').waitFor()
    assert.equal(await x.page.getByText('Chưa có nội dung cần quyền của anh/chị.').count(), 0)
    assert.equal(await x.page.getByText(/Yêu cầu đã thay đổi/).count(), 0)
    await layout(x, i === win ? 'da-ghi' : 'doc-lai')
  }
  assert.deepEqual(await snapshot(), after)
  console.info(
    '8.16 · LAN-04-S4 · v3 to v4 · ' +
      outcomes[win] +
      ' won, opposing decision stale, both reread, one audit, no signing or bed'
  )
}
