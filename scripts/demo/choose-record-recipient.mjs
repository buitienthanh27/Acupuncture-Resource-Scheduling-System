import assert from 'node:assert/strict'

export async function chooseRecordRecipient(page, name) {
  const group = page.getByRole('group', { name: 'Người nhận hồ sơ', exact: true })
  const field = page.getByLabel('Người nhận hồ sơ', { exact: true })
  await field.waitFor()
  if (await group.isVisible()) {
    await group.getByRole('button', { name, exact: true }).click()
    const selected = group.locator('button[aria-pressed=true]')
    assert.equal(await selected.innerText(), name)
  } else {
    await field.selectOption({ label: name })
    assert.equal(await field.locator('option:checked').innerText(), name)
  }
}

export async function checkRecipientGuard({ doctor, fixture, row, db, button, click, confirm, layout }) {
  const { page } = doctor
  const code = 'POS15-DIRECT'
  // A fourth eligible operator makes the picker searchable. Use only the disposable fixture.
  const extra = await fixture.pool
    .query(`INSERT INTO user_positions(user_id,position,employee_id,medical_staff,permissions,granted_by)
    SELECT u.id,'RECORDS',u.employee_id,false,ARRAY['COMPLETE_RECORD'],o.id
    FROM users u CROSS JOIN users o WHERE u.username='doctor2' AND o.username='owner' RETURNING user_id`)
  assert.equal(extra.rowCount, 1)
  await row(doctor, 'POS15-MOVE').click()
  const picker = page.getByRole('combobox', { name: 'Người nhận hồ sơ' })
  await picker.press('Enter')
  const search = page.getByRole('combobox', { name: 'Tìm trong danh sách' })
  await search.fill('ho so co quyen')
  const found = page.getByRole('listbox').getByRole('option')
  assert.equal(await found.count(), 1)
  await search.press('Escape')
  await picker.and(page.locator(':focus')).waitFor()
  assert.equal(await picker.inputValue(), '')
  await picker.press('Enter')
  await search.fill('ho so co quyen')
  await search.press('Enter')
  await page.getByRole('listbox').waitFor({ state: 'hidden' })
  assert.equal(await picker.locator('option:checked').innerText(), 'Hồ sơ có quyền ra viện')
  await layout(doctor, 'desk-search')
  await fixture.pool.query("UPDATE user_positions SET permissions='{}' WHERE user_id=$1 AND position='RECORDS'", [
    extra.rows[0].user_id
  ])
  const before = await db(code)
  await row(doctor, code).click()
  const abandon = page.getByRole('alertdialog')
  await abandon.getByRole('button', { name: /Bỏ/ }).click()
  await page.getByLabel('Hình thức kết thúc').selectOption('EARLY_STOP')
  const recipients = page.getByRole('group', { name: 'Người nhận hồ sơ' })
  await recipients.waitFor()
  assert.equal(await recipients.locator('[aria-pressed=true]').count(), 0)
  const submit = 'Kết thúc và giao hồ sơ'
  const reason = page.getByLabel('Căn cứ kết thúc đợt')
  await recipients.getByRole('button', { name: 'Hồ sơ', exact: true }).press('Enter')
  assert.equal(await reason.inputValue(), '')
  assert.ok(await button(doctor, submit).isDisabled())
  await reason.fill('Đã đối chiếu quyết định mẫu')
  await layout(doctor, 'desk-recipient')
  await click(doctor, submit)
  await page
    .getByRole('alertdialog')
    .getByText(/Giao hồ sơ cho Hồ sơ\./)
    .waitFor()
  await page.keyboard.press('Escape')
  assert.equal(await reason.inputValue(), 'Đã đối chiếu quyết định mẫu')
  await click(doctor, submit)
  await page.getByRole('alertdialog').waitFor()
  // Change availability on the disposable database only, with no notification to the doctor's browser.
  const locked = await fixture.pool.query(
    "UPDATE users SET locked_until=now()+interval '10 minutes' WHERE username='records' RETURNING id"
  )
  assert.equal(locked.rowCount, 1)
  const [reply] = await Promise.all([
    page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/close')),
    confirm(doctor, submit)
  ])
  assert.equal(reply.status(), 409, await reply.text())
  assert.equal((await reply.json()).error.code, 'RECIPIENT_UNAVAILABLE')
  await page.getByText('Người nhận không còn khả dụng. Chọn lại người nhận.').waitFor()
  assert.ok(await button(doctor, submit).isDisabled())
  assert.equal(await recipients.locator('[aria-pressed=true]').count(), 0)
  assert.equal(await reason.inputValue(), 'Đã đối chiếu quyết định mẫu')
  assert.deepEqual(await db(code), before)
  await layout(doctor, 'desk-reselect')
  await chooseRecordRecipient(page, 'Hồ sơ có quyền ra viện')
  await click(doctor, submit)
  await page
    .getByRole('alertdialog')
    .getByText(/Giao hồ sơ cho Hồ sơ có quyền ra viện/)
    .waitFor()
  await confirm(doctor, submit)
  await row(doctor, code).waitFor({ state: 'detached' })
  const after = await db(code)
  assert.equal(after.docs.length, 1)
  assert.equal(after.discharge_recorded_at, null)
  assert.equal(after.completed_sessions, before.completed_sessions)
  const owners = await fixture.pool.query(
    `SELECT u.username FROM visit_work_assignments a JOIN users u ON u.id=a.recipient_id
    WHERE a.visit_id=$1 AND a.position='RECORDS' AND a.status<>'CANCELLED'`,
    [before.visit]
  )
  assert.deepEqual(owners.rows, [{ username: 'discharge' }])
  console.info(
    'POS-05 · unavailable recipient rejected, decision kept, single reassignment after manual selection, no discharge'
  )
}
