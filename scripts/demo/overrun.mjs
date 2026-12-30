import assert from 'node:assert/strict'
import { capture } from './workspace-readiness.mjs'

export async function exerciseOverrun({
  fixture,
  station,
  b,
  board,
  write,
  click,
  confirm,
  button,
  layout,
  preview = false
}) {
  const [r, proxy] = await Promise.all([station(1), station(1)])
  await Promise.all([r.login('reception', 'RECEPTION'), proxy.login('proxy', 'DISPATCH')])
  const {
    rows: [person]
  } = await fixture.pool.query(`
    UPDATE treatment_courses c SET completed_sessions=total_sessions FROM patients p
    WHERE c.patient_id=p.id AND p.internal_code='BN-001'
    RETURNING c.id AS "courseId",c.version AS "courseVersion",p.id,p.version`)
  const open = await (await r.get('flow')).json()
  const received = await write(r, open, {
    action: 'CHECK_IN',
    patientId: person.id,
    patientVersion: person.version,
    courseId: person.courseId,
    courseVersion: person.courseVersion,
    windowKey: open.windowKey,
    present: true
  })
  assert.equal(received.status(), 200, await received.text())
  const {
    value: { visitId }
  } = await received.json()
  const read = async () => await (await r.get('flow/' + visitId)).json()
  await r.page
    .getByRole('listitem')
    .filter({ hasText: 'BN-001' })
    .getByRole('button', { name: 'Mở lượt', exact: true })
    .click()
  await r.page.getByText(/Dự kiến 11\/10 buổi · Vượt 1.*Chờ Điều phối/).waitFor()
  const useBook = r.page.getByRole('button', { name: 'Dùng chỉ định theo sổ', exact: true })
  assert.equal(await useBook.count(), 0, 'Do not offer reuse while waiting for the dispatcher')
  if (process.env.CLINICFLOW_SHOTS)
    await capture(r.page, 'waiting-confirmation', r.page.getByRole('complementary', { name: 'Chi tiết lượt' }))
  if (preview) return
  const pending = await read()
  const approval = {
    action: 'ACK_OVERRUN',
    visitId,
    visitVersion: pending.visitVersion,
    courseVersion: pending.courseVersion,
    completed: 10,
    total: 10,
    reason: 'Đã đối chiếu liệu trình mẫu'
  }
  assert.equal((await write(r, pending, approval)).status(), 403)
  assert.equal((await write(proxy, await (await proxy.get('flow')).json(), approval)).status(), 403)
  const reuse = {
    action: 'REUSE_ORDER',
    visitId,
    visitVersion: pending.visitVersion,
    matchedBook: true,
    sourceOrderId: pending.prior.sourceOrderId,
    sourceVersion: pending.prior.sourceVersion
  }
  assert.equal((await write(r, pending, reuse)).status(), 409)
  assert.equal((await board()).visits.find((v) => v.visitId === visitId).bed, null)
  await click(b, /^Chờ xác minh/)
  await b.page
    .getByRole('region', { name: 'Hàng chờ' })
    .getByRole('button', { name: /BN-001/ })
    .click()
  await click(b, 'Xem chi tiết')
  await b.page.getByRole('region', { name: 'Vượt số buổi liệu trình' }).waitFor()
  assert.equal(await button(b, 'Xác nhận vượt số buổi').isDisabled(), true)
  await layout(b, 'xac-nhan-vuot-buoi')
  await b.page.getByLabel('Căn cứ và lý do').fill(approval.reason)
  await click(b, 'Xác nhận vượt số buổi')
  await confirm(b, 'Xác nhận vượt')
  await b.page.getByText(/Dự kiến 11\/10 buổi · Vượt 1 · Đã xác nhận/).waitFor()
  await r.page.getByText(/Dự kiến 11\/10 buổi · Vượt 1.*đã xác nhận/).waitFor()
  await useBook.waitFor()
  if (process.env.CLINICFLOW_SHOTS) await capture(r.page, 'ready-to-compare', useBook)
  const {
    rows: [confirmed]
  } = await fixture.pool.query(
    `
    SELECT c.total_sessions,c.completed_sessions,v.course_overrun_ack AS ack,
      EXISTS(SELECT FROM treatment_sessions t WHERE t.visit_id=v.id) AS assigned
    FROM visits v JOIN treatment_courses c ON c.id=v.course_id WHERE v.id=$1`,
    [visitId]
  )
  assert.equal(confirmed.total_sessions, 10)
  assert.equal(confirmed.completed_sessions, 10)
  assert.equal(confirmed.ack.reason, approval.reason)
  assert.equal(confirmed.ack.visitId, visitId)
  assert.equal(confirmed.assigned, false)
  const needReview = async (value) => {
    await fixture.pool.query('UPDATE patients SET history_review_required=$2 WHERE id=$1', [person.id, value])
    await r.page.getByRole('button', { name: 'Cập nhật', exact: true }).click()
  }
  await needReview(true)
  const blocked = r.page.getByText('Chỉ định cũ cần bác sĩ kiểm tra lại.')
  await blocked.waitFor()
  assert.equal(await useBook.count(), 0)
  if (process.env.CLINICFLOW_SHOTS) await capture(r.page, 'order-review', blocked)
  await needReview(false)
  await useBook.waitFor()
  const next = await read()
  await fixture.pool.query('UPDATE treatment_courses SET version=version+1 WHERE id=$1', [person.courseId])
  const stale = await write(r, next, { ...reuse, visitVersion: next.visitVersion })
  assert.equal(stale.status(), 409)
  const fresh = await read()
  assert.equal(fresh.overrunApproved, false)
  await r.page.getByRole('button', { name: 'Cập nhật', exact: true }).click()
  await r.page.getByText(/Dự kiến 11\/10 buổi · Vượt 1.*Chờ Điều phối/).waitFor()
  assert.equal(await useBook.count(), 0)
  assert.equal((await write(b, await board(), { ...approval, visitVersion: fresh.visitVersion })).status(), 409)
  assert.equal(
    (
      await write(b, await board(), {
        ...approval,
        visitVersion: fresh.visitVersion,
        courseVersion: fresh.courseVersion
      })
    ).status(),
    200
  )
  const current = await read()
  assert.equal((await write(r, current, { ...reuse, visitVersion: current.visitVersion })).status(), 200)
  assert.equal((await board()).visits.find((v) => v.visitId === visitId).bed, null)
  console.info('POS-13-S5 · 11/10 tại quầy, xác nhận trên Bảng và kiểm quyền, phiên bản, số buổi và giữ giường')
}
