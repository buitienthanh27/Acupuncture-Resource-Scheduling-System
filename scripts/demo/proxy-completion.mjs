import assert from 'node:assert/strict'
import { showStation } from './browser.mjs'
import { capture } from './workspace-readiness.mjs'

const clinicTime=new Intl.DateTimeFormat('sv-SE',{
  timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',
})

export async function exerciseProxyCompletion({fixture,station,b,write,layout}){
  const recorder=await station(2), technician=await station(2)
  const jobs=await recorder.login('proxy','DISPATCH')
  await technician.login('tech','TECHNICIAN')
  const visitId=jobs.find(j=>j.patientCode==='CF7-04').visitId
  const opened=await recorder.get('flow/'+visitId)
  assert.equal(opened.status(),200)
  const detail=await opened.json()
  const step=detail.steps.find(s=>s.kind==='DIRECT')
  assert.ok(step.proxyAfter)
  assert.equal(step.employeeId,(await (await technician.get('auth/me')).json()).employeeId)
  const {rows:[actors]}=await fixture.pool.query(`
    SELECT t.employee_id AS employee,t.display_name AS performer,p.id AS recorder
    FROM users t CROSS JOIN users p WHERE t.username='tech' AND p.username='proxy'`)
  const snapshot=async()=> (await fixture.pool.query(`
    SELECT s.status,s.actual_ended_at,s.confirmed_by_user_id,s.effective_segments,t.status AS session_status,t.bed_id
    FROM treatment_session_steps s JOIN treatment_sessions t ON t.id=s.session_id WHERE s.id=$1`,[step.id])).rows[0]
  const initial=await snapshot()
  const ended=Math.floor((detail.now-23000)/1000)*1000
  const endedLocal=clinicTime.format(ended).replace(' ','T')
  const source=process.argv.includes('--observed')?'DIRECT_OBSERVATION':'STAFF_REPORT'
  const shot=async(page,name,target)=>{
    if(process.env.CLINICFLOW_SHOTS)await capture(page,'444-'+name,target)
  }
  const reason=source==='STAFF_REPORT'?'Kỹ thuật viên đã báo giờ hoàn tất trên dữ liệu thử':
    'Điều phối đã đối chiếu giờ hoàn tất trực tiếp trên dữ liệu thử'
  const command={action:'PROXY_COMPLETE',visitId,sessionVersion:detail.sessionVersion,stepId:step.id,
    employeeId:step.employeeId,source,reason,effectiveAt:ended}
  function bed(station){return station.page.getByRole('button',{name:/G01.*CF7-04/})}
  const panel=station=>station.page.getByRole('dialog',{name:/CF7-04/})
  const trigger=station=>panel(station).getByRole('button',{name:/^Ghi thay .*Trực tiếp/})
  await showStation(b.page)
  await bed(b).click()
  await panel(b).getByText(/Thực tế/).waitFor()
  assert.equal(await trigger(b).count(),0)
  await shot(b.page,'restricted',panel(b).getByText(/Thực tế/).first())
  assert.equal((await write(b,detail,command)).status(),403)
  assert.equal((await write(recorder,detail,{...command,employeeId:crypto.randomUUID()})).status(),404)
  assert.equal((await write(recorder,detail,{...command,stepId:crypto.randomUUID()})).status(),404)
  assert.equal((await write(recorder,detail,{...command,reason:' '})).status(),422)
  assert.equal((await write(recorder,detail,{...command,source:'UNKNOWN'})).status(),422)
  assert.equal((await write(recorder,detail,{...command,effectiveAt:step.started-1000})).status(),409)
  assert.equal((await write(recorder,detail,{...command,effectiveAt:detail.now+5*60000})).status(),409)
  assert.deepEqual(await snapshot(),initial)
  console.info('POS-14-S2 · Chặn thiếu quyền, sai bước, sai người, lý do trống, sai căn cứ và giờ ngoài công đoạn')

  await showStation(recorder.page)
  await bed(recorder).click()
  await shot(recorder.page,'allowed',trigger(recorder))
  await trigger(recorder).click()
  const form=recorder.page.getByRole('dialog',{name:'Ghi thay hoàn tất công đoạn'})
  await form.getByText('Người thực hiện · '+actors.performer,{exact:true}).waitFor()
  const save=form.getByRole('button',{name:'Ghi nhận hoàn tất thay',exact:true})
  const time=form.getByLabel('Giờ hoàn tất thực tế (giờ Việt Nam)')
  assert.ok(await save.isDisabled())
  await form.getByLabel('Căn cứ',{exact:true}).selectOption(source)
  await time.fill(clinicTime.format(step.started-60000).replace(' ','T'))
  await form.getByRole('alert').filter({hasText:'Nhập giờ sau'}).waitFor()
  await form.getByLabel('Lý do ghi thay').fill(reason)
  assert.ok(await save.isDisabled())
  await shot(recorder.page,'invalid',form.getByRole('alert').filter({hasText:'Nhập giờ sau'}))
  const shown=endedLocal.slice(0,10).split('-').reverse().join('/')+' '+endedLocal.slice(11)
  await time.fill(shown)
  assert.equal(await save.isEnabled(),true)
  await shot(recorder.page,source==='STAFF_REPORT'?'reported':'observed',save)
  await layout(recorder,'dieu-phoi-ghi-thay')
  for(const width of [1440,1024,390,320]){
    await recorder.page.setViewportSize({width,height:780})
    assert.equal(await form.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true)
  }
  await recorder.page.setViewportSize({width:390,height:844})
  await save.tap()
  const dialog=recorder.page.getByRole('alertdialog',{name:'Xác nhận ghi thay công đoạn?'})
  await dialog.getByText(new RegExp(actors.performer)).waitFor()
  await shot(recorder.page,source==='STAFF_REPORT'?'confirm-report':'confirm-observation',dialog)
  await recorder.page.keyboard.press('Escape')
  assert.ok(await save.evaluate(el=>el===document.activeElement))
  assert.equal(await time.inputValue(),shown)
  const storedTime=await form.locator('input[type=datetime-local]').inputValue()
  assert.equal(Date.parse(storedTime+'+07:00'),ended)
  assert.deepEqual(await snapshot(),initial)
  await save.tap()
  const [saved]=await Promise.all([
    recorder.page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/flow')&&
      r.request().postDataJSON()?.command?.action==='PROXY_COMPLETE'),
    dialog.getByRole('button',{name:'Xác nhận ghi thay',exact:true}).tap(),
  ])
  assert.equal(saved.status(),200,await saved.text())
  const receipt=await saved.json()
  const sent=saved.request().postDataJSON().command
  assert.deepEqual(sent,command)
  await form.waitFor({state:'detached'})
  // The underlying bed drawer shows the saved operational state. Toast waits for it to close.
  await panel(recorder).getByText(/Chờ trả giường/).waitFor()
  await shot(recorder.page,'saved',panel(recorder).getByText(/Chờ trả giường/).first())
  await panel(recorder).getByRole('button',{name:'Đóng chi tiết',exact:true}).click()
  await recorder.page.getByText('Đã ghi nhận hoàn tất thay.',{exact:true}).waitFor()
  const fact=await snapshot()
  const performed=fact.effective_segments.find(s=>s.kind==='DIRECT')
  assert.equal(fact.status,'COMPLETED')
  assert.equal(fact.actual_ended_at.getTime(),ended)
  assert.equal(fact.confirmed_by_user_id,actors.recorder)
  assert.equal(performed.employeeId,actors.employee)
  assert.equal(performed.end,ended)
  assert.equal(fact.bed_id,initial.bed_id)
  assert.equal(fact.session_status,'AWAITING_CLEANUP')
  const key=saved.request().headers()['idempotency-key']
  const replay=await write(recorder,detail,sent,key)
  assert.equal(replay.status(),200,await replay.text())
  assert.deepEqual(await replay.json(),receipt)
  assert.equal((await write(recorder,detail,{...sent,reason:'Thay đổi nội dung sau khi ghi'},key)).status(),409)
  assert.equal((await write(technician,detail,{action:'COMPLETE_STEP',visitId,stepId:step.id,
    sessionVersion:detail.sessionVersion})).status(),409)
  const {rows}=await fixture.pool.query(`
    SELECT actor_user_id,reason,after_state FROM audit_logs WHERE entity_id=$1 AND action_code='WEB_PROXY_COMPLETE'`,[visitId])
  assert.equal(rows.length,1)
  const [audit]=rows
  assert.equal(audit.actor_user_id,actors.recorder)
  assert.equal(audit.reason,reason)
  assert.equal(audit.after_state.stepId,step.id)
  assert.equal(audit.after_state.employeeId,actors.employee)
  assert.equal(audit.after_state.source,source)
  assert.equal(audit.after_state.effectiveAt,ended)
  assert.ok(audit.after_state.recordedAt>ended)
  assert.equal((await fixture.pool.query('SELECT FROM legacy_entry_receipts WHERE visit_id=$1',[visitId])).rowCount,0)
  console.info('POS-14-S2 · '+source+' · Chrome lưu hai mốc giờ, đúng KTV và Điều phối, một nhật ký, giữ giường chờ vệ sinh')
}
