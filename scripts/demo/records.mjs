import { chooseRecordRecipient } from './choose-record-recipient.mjs'
import assert from 'node:assert/strict'
import {capture} from './workspace-readiness.mjs'
import { readFile } from 'node:fs/promises'
import { showStation } from './browser.mjs'

export async function reviewCombinedRecords({checker,receiver,fixture,click,button,confirm,layout}){
  await fixture.pool.query(await readFile('tests/integration/fixtures/oc07-ready-records.sql','utf8'))
  const row=(station,code)=>station.page.locator('section[aria-label="Danh sách công việc"] button').filter({hasText:code})
  await checker.login('records','RECORDS')
  await row(checker,'POS15-CHECK').click()
  await button(checker,'Hoàn thiện hồ sơ').waitFor()
  assert.equal(await button(checker,'Hoàn thiện và ghi ra viện').count(),0)
  assert.equal(await row(checker,'POS15-BOTH').count(),0)
  await layout(checker,'chi-hoan-thien')
  console.info('POS-15-S4 · Tài khoản chỉ có quyền hoàn thiện thấy đúng hồ sơ được giao')

  await receiver.login('discharge','RECORDS')
  await row(receiver,'POS15-BOTH').click()
  const combined=button(receiver,'Hoàn thiện và ghi ra viện')
  const completeOnly=button(receiver,'Chỉ hoàn thiện')
  await combined.waitFor()
  await completeOnly.waitFor()
  const search=receiver.page.getByLabel('Tìm hồ sơ')
  await search.fill('POS15-SEPARATE')
  await receiver.page.getByText('Hồ sơ đang mở nằm ngoài bộ lọc.').waitFor()
  await receiver.page.getByRole('region',{name:'Chi tiết hồ sơ'}).getByText(/POS15-BOTH/).waitFor()
  await search.clear()
  assert.ok(await combined.evaluate(element=>getComputedStyle(element).transitionDuration.split(',').every(value=>parseFloat(value)===0)))
  await layout(receiver,'hoan-thien-va-ra-vien')
  await click(receiver,'Hoàn thiện và ghi ra viện')
  const dialog=receiver.page.getByRole('alertdialog',{name:'Hoàn thiện và ghi ra viện?'})
  await dialog.waitFor()
  await dialog.getByText(/đối chiếu đủ hồ sơ.*quyết định ra viện/i).waitFor()
  await layout(receiver,'xac-nhan-gop')
  await receiver.page.keyboard.press('Escape')
  await dialog.waitFor({state:'detached'})
  assert.ok(await combined.evaluate(el=>el===document.activeElement))
  const read=async code=> (await fixture.pool.query(`
    SELECT v.id AS visit_id,a.status,u.username,c.completed_sessions,c.record_completed_at,c.discharge_recorded_at,
      c.record_completed_by=c.discharge_recorded_by AS same_person
    FROM patients p JOIN treatment_courses c ON c.patient_id=p.id JOIN visits v ON v.course_id=c.id
    JOIN visit_work_assignments a ON a.visit_id=v.id JOIN users u ON u.id=c.record_completed_by
    WHERE p.internal_code=$1`,[code])).rows[0]
  assert.equal(await read('POS15-BOTH'),undefined)
  await receiver.page.setViewportSize({width:390,height:844})
  await showStation(receiver.page)
  await combined.tap()
  const [saved]=await Promise.all([
    receiver.page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/complete-record')),
    confirm(receiver,'Xác nhận hoàn thiện và ra viện')
  ])
  assert.equal(saved.status(),200,await saved.text())
  assert.equal(saved.request().postDataJSON().command.discharge,true)
  const {value}=await saved.json()
  assert.equal(value.verified,true)
  assert.equal(value.discharged,true)
  await row(receiver,'POS15-BOTH').waitFor({state:'detached'})
  await receiver.page.getByText('Đã hoàn thiện hồ sơ và ghi ra viện.',{exact:true}).waitFor()
  const record=await read('POS15-BOTH')
  assert.equal(record.visit_id,value.visitId)
  assert.equal(record.status,'DONE')
  assert.equal(record.username,'discharge')
  assert.equal(record.same_person,true)
  assert.equal(record.completed_sessions,1)
  assert.ok(record.record_completed_at instanceof Date)
  assert.deepEqual(record.discharge_recorded_at,record.record_completed_at)
  console.info('POS-15-S4 · Một lần xác nhận lưu hai mốc, cùng người nhập, giữ số buổi, hồ sơ rời danh sách')

  await row(receiver,'POS15-SEPARATE').tap()
  await click(receiver,'Chỉ hoàn thiện')
  const [savedSeparately]=await Promise.all([
    receiver.page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/complete-record')),
    confirm(receiver,'Xác nhận hoàn thiện')
  ])
  assert.equal(savedSeparately.status(),200,await savedSeparately.text())
  assert.equal((await savedSeparately.json()).value.discharged,false)
  await row(receiver,'POS15-SEPARATE').filter({hasText:'Chờ ghi ra viện'}).waitFor({state:'attached'})
  await button(receiver,'Ghi nhận ra viện').waitFor({state:'attached'})
  await layout(receiver,'cho-ra-vien')
  const separate=await read('POS15-SEPARATE')
  assert.equal(separate.status,'IN_PROGRESS')
  assert.ok(separate.record_completed_at instanceof Date)
  assert.equal(separate.discharge_recorded_at,null)
  console.info('POS-15-S4 · Chỉ hoàn thiện giữ hồ sơ ở Chờ ghi ra viện')
}

// Continue the real clinical run after cleanup. Independent browser sessions, no SQL shortcuts.
export async function reviewRecords({station,doctor,tech,id,click,button,confirm,layout,errors}){
  const {inspectSummary}=await import('./visit-summary.mjs')
  const [desk,release,other]=await Promise.all([1,2,0].map(station))
  for(const x of [desk,release,other])x.page.on('pageerror',e=>errors.push(e.message))
  await Promise.all([desk.login('records','RECORDS'),release.login('discharge','RECORDS'),other.login('doctor2','DOCTOR')])
  // Mobile hides the list while detail is open. Require actual DOM removal after SSE.
  const row=x=>x.page.locator('section[aria-label="Danh sách công việc"] button').filter({hasText:'CF7-01'})
  const gone=x=>row(x).waitFor({state:'detached'})
  const load=async x=>x.get('flow/'+id)
  const read=async x=>{
    const response=await load(x)
    assert.equal(response.status(),200)
    return response.json()
  }
  const denied=async x=>{
    assert.equal((await load(x)).status(),404)
    assert.equal(await row(x).count(),0)
  }
  async function submit(x,name,accept=name){
    await click(x,name)
    const screenshot={
      'Kết thúc và giao hồ sơ':'xac-nhan-ket-thuc',
      'Hoàn thiện hồ sơ':'xac-nhan-hoan-thien',
      'Ghi nhận ra viện':'xac-nhan-ra-vien',
    }[name]
    if(screenshot&&process.env.CLINICFLOW_SHOTS){
      await x.page.getByRole('alertdialog').waitFor()
      await captureDialog(x,screenshot)
    }
    await confirm(x,accept)
  }
  async function captureDialog(x,file){
    const original=x.page.viewportSize()
    for(const [width,height] of [[1440,900],[390,844]]){
      await x.page.setViewportSize({width,height})
      await x.page.screenshot({animations:'disabled',path:process.env.CLINICFLOW_SHOTS+'/'+file+width+'.png'})
    }
    await x.page.setViewportSize(original)
  }
  const decision='Quyết định chuyên môn mẫu'
  const reason='Đối chiếu mục kết thúc đợt'
  const reply='Đã đối chiếu với sổ mẫu'
  await desk.page.getByRole('button',{name:/CF7-05/}).click()
  // CF7-05 has a completed visit in an active course. Only the visit can be reviewed.
  const summaryPanel = desk.page.getByRole('region', { name: 'Tóm tắt hồ sơ' })
  await summaryPanel.getByText('Kiểm giữa đợt', { exact: true }).waitFor()
  await desk.page.getByText('Đối chiếu buổi điều trị với giấy gốc.').waitFor()
  await button(desk, 'Đã kiểm buổi').waitFor()
  await button(desk, 'Yêu cầu bổ sung').waitFor()
  assert.equal(await button(desk, 'Hoàn thiện hồ sơ').count(), 0)
  assert.equal(await button(desk, 'Ghi nhận ra viện').count(), 0)
  assert.equal(await button(desk, 'Kết thúc và giao hồ sơ').count(), 0)
  await layout(desk, 'kiem-giua-dot')
  await row(doctor).click()
  const before=await read(doctor)
  assert.equal(before.completed,1)
  await doctor.page.getByLabel('Hình thức kết thúc').selectOption('EARLY_STOP')
  await chooseRecordRecipient(doctor.page, 'Hồ sơ')
  assert.ok(await button(doctor,'Kết thúc và giao hồ sơ').isDisabled())
  await doctor.page.getByLabel('Căn cứ kết thúc đợt').fill(decision)
  await layout(doctor,'course-close')
  await submit(doctor,'Kết thúc và giao hồ sơ')
  await gone(doctor)
  await row(desk).click()
  await desk.page.getByText(decision,{exact:true}).waitFor()
  await denied(release)
  await denied(other)
  assert.equal(await button(tech,'Hoàn thiện hồ sơ').count(),0)
  await click(desk,'Yêu cầu bổ sung')
  const reasonBox=desk.page.getByLabel('Mục còn thiếu và lý do')
  await reasonBox.fill('    ')
  assert.ok(await button(desk,'Gửi yêu cầu').isDisabled())
  await reasonBox.fill(reason)
  await desk.page.getByRole('button',{name:/CF7-05/}).click()
  await desk.page.getByRole('alertdialog').waitFor()
  if(process.env.CLINICFLOW_SHOTS)await captureDialog(desk,'giu-nhap')
  await desk.page.keyboard.press('Escape')
  assert.equal(await reasonBox.inputValue(),reason)
  await layout(desk,'record-request')
  await submit(desk,'Gửi yêu cầu')
  await row(desk).filter({hasText:'Chờ bác sĩ bổ sung'}).waitFor()
  await desk.page.getByText(reason,{exact:true}).waitFor()
  assert.equal(await button(desk,'Hoàn thiện hồ sơ').count(),0)
  await layout(desk,'cho-bac-si')
  await row(doctor).click()
  await doctor.page.getByText(reason,{exact:true}).waitFor()
  await denied(other)
  await denied(release)
  assert.ok(await button(doctor,'Gửi bổ sung').isDisabled())
  await doctor.page.getByLabel('Nội dung bổ sung').fill(reply)
  await layout(doctor,'record-answer')
  await submit(doctor,'Gửi bổ sung')
  await gone(doctor)
  await row(desk).filter({hasText:'Đã có bổ sung'}).waitFor()
  await desk.page.getByText(reply,{exact:true}).waitFor()
  await denied(doctor)
  await denied(release)
  console.info('OK · Kết thúc có căn cứ, trả đúng bác sĩ, giữ nháp, gửi lại đúng người qua SSE')
  const secondReason='Đối chiếu thêm số buổi thực tế'
  const secondReply='Đã kiểm một buổi theo sổ thử'
  await click(desk,'Yêu cầu bổ sung')
  await reasonBox.fill(secondReason)
  await submit(desk,'Gửi yêu cầu')
  const history=desk.page.locator('summary').filter({hasText:'Trao đổi trước đó (1)'})
  await history.waitFor()
  await history.focus()
  await desk.page.keyboard.press('Enter')
  await desk.page.getByText(reply,{exact:true}).waitFor()
  assert.equal(await button(desk,'Hoàn thiện hồ sơ').count(),0)
  await row(doctor).click()
  await doctor.page.getByText(secondReason,{exact:true}).waitFor()
  assert.equal((await read(doctor)).earlier,undefined)
  await doctor.page.getByLabel('Nội dung bổ sung').fill(secondReply)
  await submit(doctor,'Gửi bổ sung')
  await gone(doctor)
  await desk.page.getByText(secondReply,{exact:true}).waitFor()
  await submit(desk,'Hoàn thiện hồ sơ','Xác nhận hoàn thiện')
  await row(desk).filter({hasText:'Chờ ghi ra viện'}).waitFor()
  await desk.page.getByText('Đã hoàn thiện hồ sơ',{exact:true}).first().waitFor()
  assert.equal(await button(desk,'Ghi nhận ra viện').count(),0)
  assert.equal(await button(desk,'Yêu cầu bổ sung').count(),0)
  const checked=await read(desk)
  assert.equal(checked.verified,true)
  assert.equal(checked.mayRecordDischarge,false)
  assert.equal(checked.completed,before.completed)
  // The second tab shares a session but did not initiate the handoff.
  const secondTab=await desk.page.context().newPage()
  await secondTab.goto(desk.page.url())
  await row({page:secondTab}).click()
  await secondTab.getByText(decision,{exact:true}).first().waitFor()
  await showStation(desk.page)
  await capture(desk.page,'desk-transfer',button(desk,'Bàn giao hồ sơ'))
  await click(desk,'Bàn giao hồ sơ')
  const receive=button(desk,'Hồ sơ có quyền ra viện')
  await receive.waitFor()
  await layout(desk,'ban-giao-ho-so')
  await capture(desk.page,'desk-choice',receive)
  await receive.press('Enter')
  const dialog=desk.page.getByRole('alertdialog')
  await dialog.waitFor()
  assert.ok((await dialog.innerText()).includes('Hồ sơ có quyền ra viện'))
  await desk.page.keyboard.press('Escape')
  await dialog.waitFor({state:'detached'})
  assert.equal(await receive.evaluate(node=>document.activeElement===node),true)
  assert.equal((await read(desk)).recordVersion,checked.recordVersion)
  await denied(release)
  await receive.click()
  await capture(desk.page,'desk-confirm',dialog)
  await confirm(desk,'Xác nhận bàn giao')
  await gone(desk)
  await denied(desk)
  await gone({page:secondTab})
  for(const page of [desk.page,secondTab]){
    await page.getByText(decision,{exact:true}).first().waitFor({state:'detached'})
    const text=await page.locator('body').textContent()
    for(const value of ['CF7-01',decision,reply,secondReply]) assert.ok(!text.includes(value))
  }
  await secondTab.close()
  console.info('Handoff · both tabs cleared, old session denied')
  await release.page.setViewportSize({width:390,height:844})
  await row(release).tap()
  await release.page.getByText(secondReply,{exact:true}).waitFor()
  await release.page.locator('summary').filter({hasText:'Trao đổi trước đó (1)'}).tap()
  await release.page.getByText(reply,{exact:true}).waitFor()
  assert.equal(await button(release,'Hoàn thiện hồ sơ').count(),0)
  const handoff=await read(release)
  assert.equal(handoff.courseId,before.courseId)
  assert.equal(handoff.completed,before.completed)
  assert.equal(handoff.verified,true)
  assert.equal(handoff.decision,decision)
  assert.equal(handoff.query.id,checked.query.id)
  assert.deepEqual(handoff.earlier,checked.earlier)
  assert.equal(handoff.earlier.length,1)
  assert.equal(handoff.earlier[0].reason,reason)
  assert.equal(handoff.earlier[0].reply,reply)
  assert.ok(handoff.earlier[0].repliedAt>=handoff.earlier[0].requestedAt)
  assert.equal(handoff.query.reply,secondReply)
  console.info('OK · Trả lần hai, lịch sử đúng đợt và người nhận, bàn phím và cảm ứng')
  await layout(release,'record-release')
  const summary=await inspectSummary(release.page,'ps-records')
  assert.equal(summary.visitId,id)
  assert.ok(summary.summary.record.completedAt)
  assert.equal(summary.summary.record.dischargedAt,null)
  assert.equal((await desk.get('worklist/'+summary.id+'/summary')).status(),404)
  const [written]=await Promise.all([
    release.page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/courses/'+before.courseId+'/discharge')),
    submit(release,'Ghi nhận ra viện','Xác nhận ra viện')
  ])
  assert.equal(written.status(),200)
  assert.equal((await written.json()).value.discharged,true)
  await gone(release)
  await denied(release)
  console.info('OK · Hoàn thiện không tự ra viện, bàn giao giữ căn cứ, thu quyền người cũ, ghi ra viện riêng')
}

export async function reviewReceptionHistory({front,fixture,layout}){
  const {page}=front
  await front.login('reception','RECEPTION')
  for(const code of ['POS15-BOTH','POS15-SEPARATE']){
    const {rows:[expected]}=await fixture.pool.query(`SELECT v.id,c.course_no,c.discharge_recorded_at AS stamp,
      u.display_name AS recorder FROM patients p JOIN treatment_courses c ON c.patient_id=p.id
      JOIN visits v ON v.course_id=c.id AND v.patient_id=p.id LEFT JOIN users u ON u.id=c.discharge_recorded_by
      WHERE p.internal_code=$1`,[code])
    assert.equal(Boolean(expected.stamp),code==='POS15-BOTH')
    await page.getByRole('searchbox',{name:'Tìm bệnh nhân'}).fill(code)
    await page.getByRole('button',{name:'Mở hồ sơ '+code}).click()
    const open=page.getByRole('button',{name:'Xem theo khoảng ngày'})
    const [reply]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/patients/activity')),open.click()])
    assert.equal(reply.status(),200)
    const {items}=await reply.json()
    assert.equal(items.length,1)
    assert.equal(items[0].visitId,expected.id)
    const dialog=page.getByRole('dialog',{name:'Lịch sử đến và thực hiện'})
    await dialog.getByRole('listitem').waitFor()
    assert.ok((await dialog.innerText()).includes(code))
    assert.equal(await dialog.getByRole('button',{name:/Trang trước|Trang sau/}).count(),0)
    if(expected.stamp){
      assert.deepEqual(items[0].discharge,{courseNo:expected.course_no,at:expected.stamp.getTime(),by:expected.recorder})
      await dialog.getByText('Đợt '+expected.course_no+' · Đã ghi ra viện').waitFor()
      assert.ok((await dialog.innerText()).includes('Người ghi '+expected.recorder))
      assert.equal(await dialog.locator('time').getAttribute('datetime'),expected.stamp.toISOString())
    }else{
      assert.equal(items[0].discharge,null)
      assert.doesNotMatch(await dialog.innerText(),/Đã ghi ra viện|Người ghi/)
    }
    await layout(front,expected.stamp?'quay-da-ghi-':'quay-dang-cho-')
    await page.keyboard.press('Escape')
    await dialog.waitFor({state:'detached'})
    assert.ok(await open.evaluate(el=>el===document.activeElement))
    await page.getByRole('button',{name:'Đóng hồ sơ'}).click()
  }
  console.info('POS-05-S2 · Lịch sử tại Tiếp nhận khớp đợt, người ghi, thời điểm và không báo ra viện khi mới hoàn thiện.')
}
