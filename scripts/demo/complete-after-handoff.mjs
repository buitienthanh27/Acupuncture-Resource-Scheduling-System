// LAN-04-S2 · lose the successor's reply after the former technician's stale write was refused.
import assert from 'node:assert/strict'

export async function completeAfterHandoff({ station, pool, visit, step, finish, cleanup, shot }) {
  const { page, origin, request } = station
  const endpoint = origin + '/api/v1/flow'
  const snapshot = async () => {
    const { rows } = await pool.query(
      `SELECT s.status, s.actual_ended_at, s.effective_segments, c.completed_sessions, v.counted_in_course,
        t.id, t.version, t.bed_id,
        (SELECT count(*)::int FROM service_value_entries e
          WHERE e.visit_id=v.id AND e.source_id=s.procedure_execution_id AND e.kind='PROCEDURE') AS entries,
        (SELECT array_agg(u.username ORDER BY a.id) FROM audit_logs a JOIN users u ON a.actor_user_id=u.id
          WHERE a.action_code='WEB_COMPLETE_STEP' AND a.entity_id=v.id::text) AS actors
      FROM treatment_session_steps s JOIN treatment_sessions t ON t.id=s.session_id
      JOIN visits v ON v.id=t.visit_id JOIN treatment_courses c ON c.id=v.course_id
      WHERE v.id=$1 AND s.id=$2`,
      [visit, step]
    )
    assert.equal(rows.length, 1)
    return rows[0]
  }
  const before = await snapshot()
  assert.equal(before.status, 'IN_PROGRESS')
  assert.equal(before.entries, 0)
  assert.equal(before.actors, null)
  let attempts = 0
  let received
  const complete = (r) =>
    r.url() === endpoint && r.method() === 'POST' && r.postDataJSON().command.action === 'COMPLETE_STEP'
  const lose = async (route) => {
    if (!complete(route.request())) return route.continue()
    attempts++
    const response = await route.fetch({ maxRetries: 0, maxRedirects: 0 })
    received = { status: response.status(), body: await response.json() }
    await response.dispose()
    return route.abort('connectionreset')
  }
  await page.route(endpoint, lose)
  try {
    const [failed] = await Promise.all([page.waitForEvent('requestfailed', complete), finish.tap()])
    assert.equal(received.status, 200)
    await cleanup.waitFor()
    const warning = page.getByRole('alert').filter({ hasText: 'Chưa nhận được phản hồi' })
    await warning.waitFor()
    await shot(station, 'lost-completion')
    const [fresh] = await Promise.all([
      page.waitForResponse((r) => r.url() === endpoint + '/' + visit && r.request().method() === 'GET'),
      warning.getByRole('button', { name: 'Tải lại' }).tap()
    ])
    assert.equal(fresh.status(), 200)
    assert.equal((await fresh.json()).steps.find((s) => s.id === step)?.status, 'COMPLETED')
    await warning.waitFor({ state: 'hidden' })
    await cleanup.waitFor()
    assert.equal(await finish.count(), 0)
    await shot(station, 'recovered-completion')
    const after = await snapshot()
    assert.equal(after.status, 'COMPLETED')
    assert.ok(after.actual_ended_at)
    assert.equal(after.bed_id, before.bed_id)
    assert.equal(after.entries, 1)
    assert.deepEqual(after.actors, ['tech2'])
    const data = failed.postDataJSON()
    assert.equal(data.command.stepId, step)
    assert.equal(data.command.visitId, visit)
    const resend = (command) => request.fetch(failed, { data: { ...data, command }, maxRetries: 0, maxRedirects: 0 })
    const replay = await resend(data.command)
    assert.equal(replay.status(), 200)
    assert.deepEqual(await replay.json(), received.body)
    const altered = await resend({ ...data.command, earlyReason: 'Thay đổi nội dung sau bàn giao thử' })
    assert.equal(altered.status(), 409)
    assert.equal((await altered.json()).error.code, 'IDEMPOTENCY_KEY_REUSED')
    assert.deepEqual(await snapshot(), after)
    assert.equal(attempts, 1)
    console.info(
      'LAN-04-S2 · successor reply lost, identical receipt, changed body denied, one procedure and one audit'
    )
  } finally {
    await page.unroute(endpoint, lose)
  }
}
