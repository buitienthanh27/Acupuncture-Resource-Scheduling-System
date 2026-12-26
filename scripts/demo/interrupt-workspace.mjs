import assert from 'node:assert/strict'
import {showStation} from './browser.mjs'

export async function exerciseInterruptWorkspace({fixture,b,c,id,allocation,click,confirm,step,button,board,layout}){
  const getVisit=state=>state.visits.find(visit=>visit.visitId===id)
  const before=getVisit(await board())
  assert.equal(before.issues.length,0)
  const finished=before.phases.find(phase=>phase.kind==='DIRECT')
  assert.equal(finished.status,'COMPLETED')
  assert.ok(before.phases.some(phase=>phase.status==='IN_PROGRESS'))
  const boardPanel=b.page.getByRole('dialog',{name:/CF7-01/})
  await click(b,/CF7-01.*Còn/)
  await boardPanel.waitFor()
  // Wait for Dispatch to receive the latest phase from the KTV session before using the keyboard.
  await boardPanel.getByText(/Hoàn tất sớm/).nth(1).waitFor()
  const stop=boardPanel.getByRole('button',{name:'Dừng cả lượt',exact:true,disabled:false})
  await stop.waitFor()
  await stop.press('Enter')
  const choice=boardPanel.getByRole('radio',{name:/Bảo lưu/})
  const reason=boardPanel.getByLabel('Lý do dừng')
  const review=boardPanel.getByRole('button',{name:'Kiểm tra trước khi dừng'})
  assert.ok(await review.isDisabled())
  assert.equal(await boardPanel.locator('input[type=radio]:checked').count(),0)
  await choice.check()
  assert.ok(await review.isDisabled())
  await reason.fill('Người bệnh mẫu yêu cầu dừng')
  await layout(b,'dung-bao-luu')
  await review.press('Enter')
  const confirmation=b.page.getByRole('alertdialog')
  await confirmation.getByText(/không cộng buổi.*suất điều trị trong ngày/).waitFor()
  await b.page.keyboard.press('Escape')
  await confirmation.waitFor({state:'detached'})
  assert.ok(await review.evaluate(node=>node===document.activeElement))
  assert.equal(await reason.inputValue(),'Người bệnh mẫu yêu cầu dừng')
  const flowPath=b.origin+'/api/v1/flow'
  const dropRequest=async route=>{
    if(route.request().method()==='POST'&&route.request().postDataJSON()?.command?.action==='INTERRUPT')
      await route.abort('connectionreset')
    else await route.continue()
  }
  await b.page.route(flowPath,dropRequest)
  try{
    await review.press('Enter')
    await confirm(b,'Dừng cả lượt')
    const recheck=boardPanel.getByRole('button',{name:'Đọc lại trạng thái lượt'})
    await recheck.waitFor()
    assert.equal(getVisit(await board()).sessionVersion,before.sessionVersion)
    assert.ok(await review.isDisabled())
    assert.equal(await reason.inputValue(),'Người bệnh mẫu yêu cầu dừng')
    await recheck.click()
  }finally{await b.page.unroute(flowPath,dropRequest)}
  let stored
  const loseResponse=async route=>{
    if(route.request().method()!=='POST'||route.request().postDataJSON()?.command?.action!=='INTERRUPT'){
      await route.continue()
      return
    }
    stored=await route.fetch()
    await route.abort('connectionreset')
  }
  await b.page.route(flowPath,loseResponse)
  try{
    await review.click()
    await confirm(b,'Dừng cả lượt')
    await boardPanel.getByText(/Đã bảo lưu.*vẫn tính suất ngày.*Giường chưa sẵn sàng/).waitFor()
    assert.equal(stored?.status(),200)
    assert.equal(await boardPanel.getByRole('button',{name:'Dừng cả lượt',exact:true}).count(),0)
  }finally{await b.page.unroute(flowPath,loseResponse)}
  const stopped=getVisit(await board())
  assert.equal(stopped.sessionStatus,'AWAITING_CLEANUP')
  assert.equal(stopped.bed,allocation.bed)
  assert.equal(stopped.treatmentOutcome,'INTERRUPTED_PRESERVED')
  assert.deepEqual(stopped.phases.find(phase=>phase.id===finished.id),finished)
  assert.ok(stopped.phases.some(phase=>phase.status==='INTERRUPTED'))
  assert.equal((await board()).beds.find(bed=>bed.id===allocation.bed).state,'CLEANING')
  assert.equal(await b.page.getByText(/Chưa nhận được phản hồi/).count(),0)
  await layout(b,'dung-da-ghi')
  await click(b,'Đóng chi tiết')
  await showStation(c.page)
  const startCleaning=button(c,'Đã rời giường · Bắt đầu vệ sinh')
  await startCleaning.waitFor()
  await c.page.getByText(/Có thể vệ sinh sau/).waitFor()
  assert.ok(await startCleaning.isDisabled())
  await layout(c,'dung-cho-het-dem')
  await startCleaning.tap({timeout:155000})
  await button(c,'Xác nhận sạch').waitFor()
  assert.ok(await button(c,'Xác nhận sạch').isDisabled())
  const day=await b.get('flow/'+id)
  assert.equal(day.status(),200)
  assert.equal((await day.json()).dayLimit.used,1)
  await layout(c,'dung-cho-ve-sinh')
  const [cleaned]=await Promise.all([c.page.waitForResponse(r=>r.url()===c.origin+'/api/v1/flow'&&
    r.request().method()==='POST'&&r.request().postDataJSON()?.command?.action==='CLEAN',{timeout:165000}),step('Xác nhận sạch')])
  assert.equal(cleaned.status(),200)
  const current=await board()
  assert.equal(current.beds.find(bed=>bed.id===allocation.bed).state,'READY')
  const facts=await fixture.pool.query(`
    SELECT c.completed_sessions,v.counted_in_course,v.course_counted_at,t.status,t.treatment_outcome,
      (SELECT count(*)::int FROM audit_logs a WHERE a.entity_id=v.id::text AND a.action_code='WEB_INTERRUPT') AS interrupts
    FROM visits v JOIN treatment_courses c ON c.id=v.course_id JOIN treatment_sessions t ON t.visit_id=v.id
    WHERE v.id=$1`,[id])
  assert.deepEqual(facts.rows,[{completed_sessions:0,counted_in_course:false,course_counted_at:null,
    status:'INTERRUPTED',treatment_outcome:'INTERRUPTED_PRESERVED',interrupts:1}])
  console.info('POS-13-S3 · Bảo lưu không cần báo cáo trước. Mất phản hồi vẫn đọc được kết quả, giữ thủ thuật xong, tính suất ngày và chỉ trả giường sau vệ sinh')
}
