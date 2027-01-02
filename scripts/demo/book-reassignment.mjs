import assert from 'node:assert/strict'
import { showStation } from './browser.mjs'

// The first assignee has removed a procedure locally. The second assignee
// must see only the doctor's request, even if the old reply was in flight.
export async function checkBookTransfer({ a, button, click, confirm, station, id, fixture, duty, task, submitDraft }) {
  const next = await station(0)
  await next.login('discharge', 'RECORDS')
  const nextTask = next.page.getByRole('button', { name: /CF7-01/ })
  const draftPath = '/visits/' + id + '/drafts'
  const waiting = process.argv.includes('--late-draft')
  const getAccess = async (x) => (await x.get('flow/' + id)).status()
  const shot = async (x, stage) => {
    if (!process.env.CLINICFLOW_SHOTS) return
    await showStation(x.page)
    await x.page.screenshot({ animations: 'disabled', path: process.env.CLINICFLOW_SHOTS + '/giao-' + stage + '.png' })
  }
  assert.equal(await getAccess(next), 404)
  assert.equal(await nextTask.count(), 0)
  const gate = Promise.withResolvers()
  const entered = Promise.withResolvers()
  let writes = 0
  let late
  const endpoint = duty.origin + '/api/v1' + draftPath
  await duty.page.route(endpoint, async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    writes++
    entered.resolve()
    await gate.promise
    await route.continue()
  })
  try {
    await shot(duty, 'xac-nhan-cu')
    if (waiting) {
      late = duty.page.waitForResponse((r) => r.url() === endpoint && r.request().method() === 'POST', {
        timeout: 60000
      })
      await confirm(duty, 'Gửi bác sĩ')
      await Promise.race([entered.promise, late.then(() => assert.fail('Unexpected delivery before handoff'))])
    }
    await click(a, 'Thu hồi')
    await submitDraft(a, 'Thu hồi')
    await button(a, 'Nhờ Hồ sơ nhập').waitFor()
    if (!waiting) {
      await task.waitFor({ state: 'detached' })
      await duty.page.getByRole('alertdialog').waitFor({ state: 'detached' })
      await button(duty, 'Gửi bác sĩ').waitFor({ state: 'detached' })
    }
    assert.equal(await getAccess(duty), 404)
    await click(a, 'Nhờ Hồ sơ nhập')
    await a.page.getByLabel('Người nhập nháp').press('Enter')
    const who = 'Hồ sơ có quyền ra viện'
    await a.page.getByRole('listbox').getByRole('option', { name: who, exact: true }).click()
    await click(a, 'Gửi yêu cầu')
    await shot(a, 'xac-nhan-moi')
    await submitDraft(a, 'Gửi yêu cầu')
    await a.page.getByText(/Chờ nhập · Hồ sơ có quyền ra viện/).waitFor()
    await nextTask.waitFor()
  } finally {
    gate.resolve()
  }
  if (late) {
    const response = await late
    assert.ok([403, 404, 409].includes(response.status()), 'Reply from old workstation returned ' + response.status())
    console.log('Late submission HTTP', response.status(), (await response.json()).error.code)
  }
  await task.waitFor({ state: 'detached' })
  await duty.page.getByRole('alertdialog').waitFor({ state: 'detached' })
  await button(duty, 'Gửi bác sĩ').waitFor({ state: 'detached' })
  assert.equal(writes, waiting ? 1 : 0)
  assert.equal(await duty.page.getByText(/CF7-01/).count(), 0)
  await shot(duty, 'tram-cu')
  assert.equal(await getAccess(duty), 404)
  await showStation(next.page)
  await nextTask.click()
  const seen = next.page.getByRole('checkbox', { name: /Đã đối chiếu sổ ký/ })
  await seen.waitFor()
  assert.ok(!(await seen.isChecked()))
  await button(next, 'Bỏ Cứu').waitFor()
  assert.equal(await button(next, 'Bỏ Xoa bóp').count(), 0)
  assert.ok(await button(next, 'Gửi bác sĩ').isDisabled())
  await shot(next, 'tram-moi')
  await seen.check()
  await click(next, 'Gửi bác sĩ')
  await submitDraft(next, 'Gửi bác sĩ')
  await nextTask.waitFor({ state: 'hidden' })
  await a.page.getByText(/Nháp từ · Hồ sơ có quyền ra viện/).waitFor()
  await shot(a, 'da-nhan')
  const rows = (
    await fixture.pool.query(
      `SELECT d.version,d.status,d.current_version,r.username AS recipient,u.username AS actor
   FROM visit_order_drafts d JOIN users r ON d.recipient_id=r.id JOIN users u ON d.actor_id=u.id
   WHERE d.visit_id=$1 ORDER BY d.version`,
      [id]
    )
  ).rows
  assert.deepEqual(
    rows.map((r) => [r.version, r.status, r.current_version, r.recipient, r.actor]),
    [
      [1, 'REQUESTED', false, 'records', 'doctor'],
      [2, 'RECALLED', false, 'records', 'doctor'],
      [3, 'REQUESTED', false, 'discharge', 'doctor'],
      [4, 'SUBMITTED', true, 'discharge', 'discharge']
    ]
  )
  assert.equal((await fixture.pool.query('SELECT 1 FROM treatment_orders WHERE visit_id=$1', [id])).rowCount, 0)
  console.log(
    'OK · Bác sĩ thu hồi và giao lại, không chuyển nháp cũ. 4 phiên bản, 1 bản hiện hành, đúng người gửi, không tự ký.'
  )
}
