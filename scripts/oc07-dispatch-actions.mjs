import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'

export async function testBackground({pool,notified,desk,other,first,second,get,write,button}){
  await pool.query("UPDATE clinic_operational_state SET dispatch_mode='AUTO_ASSIGN',auto_resume_required=true")
  await Promise.all([desk,other].map(x=>x.page.reload()))
  await button(desk,'Tiếp tục sau sự cố').waitFor()
  await other.page.getByText('Tạm ngưng · Chờ xác nhận').waitFor()
  const paused=await get(other)
  assert.equal(paused.plan.autoPaused,true)
  assert.equal((await write(other,paused,{action:'RESUME_AUTO',revision:paused.plan.revision})).status(),403)
  const assigned=async()=> (await pool.query("SELECT visit_id,actual_started_at FROM treatment_sessions WHERE dispatch_source='AUTO_ASSIGN'")).rows
  assert.deepEqual(await assigned(),[])
  // Keep the server from reserving any bed until the last browser session closes.
  const holder=await pool.connect()
  let before
  try{
    await holder.query('BEGIN')
    await holder.query('SELECT id FROM beds ORDER BY id FOR UPDATE')
    // Move the demo alarm into the future. The resume event refreshes both loops.
    const alarm=await pool.query(`UPDATE treatment_session_steps SET planned_range=tstzrange(lower(planned_range),
      lower(planned_range)+(date_trunc('milliseconds',now())+interval '4 seconds'-actual_started_at),'[)')
      WHERE status='IN_PROGRESS'`)
    assert.ok(alarm.rowCount>0)
    await button(desk,'Tiếp tục sau sự cố').click()
    const response=desk.page.waitForResponse(r=>r.url().endsWith('/flow')&&r.request().method()==='POST')
    await button(desk,'Xác nhận tiếp tục').click()
    assert.equal((await response).status(),200)
    await Promise.all([desk,other,first,second].map(x=>x.page.context().close()))
    assert.deepEqual(await assigned(),[])
    before=notified()
  }finally{
    await holder.query('ROLLBACK')
    holder.release()
  }
  let rows=[]
  for(let i=0;i<50&&!rows.length;i++){
    await delay(200)
    rows=await assigned()
  }
  assert.equal(new Set(rows.map(r=>r.visit_id)).size,2)
  assert.equal(rows.length,2)
  assert.ok(rows.every(r=>r.actual_started_at===null))
  assert.equal((await pool.query("SELECT 1 FROM audit_logs WHERE action_code='DISPATCH_AUTO'")).rowCount,1)
  for(let i=0;i<50&&notified()===before;i++)await delay(200)
  assert.ok(notified()>before)
  console.info('OK · Phục hồi chờ đúng quyền, đóng cả 4 trạm, nhắc đến hạn, phân hai lượt đúng một lần, chưa bắt đầu điều trị')
}

export async function testDispatchActions({desk,first,second,other,get,write,shot,button,board,jobs,manual}){
  const visit=code=>jobs.find(j=>j.kind==='VISIT'&&j.patientCode==='CF7-'+code).visitId
  const row=(data,code)=>data.visits.find(v=>v.visitId===visit(code))
  const {page}=desk
  const confirm=page.getByRole('alertdialog')
  const sheet=page.getByRole('dialog')
  const revision=board.plan.revision
  const command={action:'DISPATCH_MODE',revision,mode:'AUTO_ASSIGN'}
  assert.equal(board.plan.mode,'RECOMMEND_ONLY')
  assert.equal(board.mayChangeMode,true)
  assert.equal((await get(other)).mayChangeMode,false)
  assert.equal(await button(other,'Tự động').count(),0)
  for(const actor of [first,other,second])assert.equal((await write(actor,board,command)).status(),403)
  const choice={visit:visit('06'),bed:board.beds.find(b=>b.code==='G03').id,
    employee:null,machine:null,mover:null,monitor:null,closer:null}
  const preview=async (x,values)=>{
    const auth=await (await x.get('auth/me')).json()
    return x.request.post(x.origin+'/api/v1/flow/manual-preview',{
      headers:{Origin:x.origin,'X-CSRF-Token':auth.csrfToken},data:{revision,choice:{...choice,...values}}
    })
  }
  const previewed=await preview(desk,{})
  assert.equal(previewed.status(),200,await previewed.text())
  const proposal=(await previewed.json()).proposal
  const assign={action:'MANUAL',proposal,revision,choice,reason:'Dữ liệu kiểm thử'}
  assert.equal((await preview(second,{})).status(),403)
  assert.equal((await write(second,board,assign)).status(),403)
  assert.equal((await write(desk,board,{...assign,reason:' '})).status(),422)
  assert.equal((await write(desk,board,{...assign,proposal:'invalid'})).status(),409)
  const pinDoctor={...choice,employee:board.doctors.find(d=>d.name==='Bác sĩ mẫu B').id}
  assert.equal((await write(desk,board,{...assign,choice:pinDoctor})).status(),409)
  const checked=async (change,code)=>{
    const answer=await preview(other,change)
    assert.equal(answer.status(),409,await answer.text())
    assert.equal((await answer.json()).error.code,code)
  }
  await checked({visit:visit('09')},'NOT_ELIGIBLE')
  await checked({visit:visit('10')},'NOT_ELIGIBLE')
  await checked({visit:visit('07')},'PRIORITY_CONFLICT')
  await checked({employee:board.technicians.find(t=>t.name==='Kỹ thuật viên mẫu B').id},'RESOURCE_CONFLICT')
  await checked({bed:board.beds.find(b=>b.code==='G01').id},'RESOURCE_CONFLICT')
  assert.equal((await get(desk)).plan.revision,revision)
  const response=action=>page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/flow')&&r.request().postDataJSON().command.action===action)
  if(manual){
    await page.getByRole('region',{name:'Hàng chờ'}).getByRole('button',{name:/CF7-06/}).click()
    await button(desk,'Phân thủ công').click()
    await sheet.getByLabel('Phòng và giường').selectOption(choice.bed)
    await sheet.getByLabel('Bác sĩ trực tiếp').selectOption({label:'Bác sĩ mẫu B'})
    await sheet.getByText(/Dự kiến trả giường/).waitFor()
    assert.equal(await button(desk,'Xem lại phân công').isEnabled(),false)
    await sheet.getByLabel('Lý do phân thủ công').fill('Lựa chọn theo phòng trên dữ liệu mẫu')
    await page.keyboard.press('Escape')
    await confirm.getByText('Bỏ phân công đang chọn?').waitFor()
    await page.keyboard.press('Escape')
    const draft=await sheet.getByLabel('Lý do phân thủ công').inputValue()
    assert.ok(draft)
    await page.context().setOffline(true)
    await page.getByText('Chưa thể kiểm tra phiên').waitFor()
    assert.equal(await page.locator('textarea,dialog').count(),0)
    assert.equal(await page.evaluate(value=>JSON.stringify([sessionStorage,localStorage]).includes(value),draft),false)
    await page.context().setOffline(false)
    await sheet.getByText(/Đã khôi phục nháp/).waitFor()
    assert.equal(await sheet.getByLabel('Lý do phân thủ công').inputValue(),draft)
    assert.equal(await sheet.getByLabel('Phòng và giường').inputValue(),choice.bed)
    assert.equal(await button(desk,'Xem lại phân công').isEnabled(),false)
    await sheet.getByRole('button',{name:'Tính lại'}).click()
    await sheet.getByText(/Dự kiến trả giường/).waitFor()
    for(const [width,height] of [[1440,900],[1024,768],[768,1024],[390,844],[320,680]]){
      await page.setViewportSize({width,height})
      await shot(desk,'manual'+width)
      assert.ok(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('main,main section,dialog,dialog>div')]
        .every(e=>!e.clientWidth||e.scrollWidth<=e.clientWidth+1)))
    }
    await page.setViewportSize({width:1440,height:900})
    await button(desk,'Xem lại phân công').click()
    await confirm.getByText(/G03/).waitFor()
    await confirm.getByText(/Bác sĩ mẫu B/).waitFor()
    const saved=response('MANUAL')
    await button(desk,'Xác nhận phân công').click()
    const result=await saved
    assert.equal(result.status(),200,await result.text())
    const body=result.request().postDataJSON().command
    const replay=await write(desk,board,body,result.request().headers()['idempotency-key'])
    assert.deepEqual(await replay.json(),await result.json())
    assert.equal((await write(other,board,assign)).status(),409)
    const current=await get(other)
    assert.equal(row(current,'06').bed,choice.bed)
    assert.equal(row(current,'06').state,'ALLOCATED')
    assert.equal(row(current,'07').bed,null)
    await sheet.waitFor({state:'detached'})
    await shot(desk,'manualDone')
    console.info('OK · Phân thủ công G03, quyền, lý do, giữ nháp qua mất mạng và tính lại, thứ tự, giường bận, đo và hướng dẫn, chống lặp, phiên cũ và 5 khổ màn hình')
    return
  }
  await button(desk,'Tự động').click()
  await confirm.getByText('Bật phân công tự động?').waitFor()
  await shot(desk,'confirmAuto')
  await page.keyboard.press('Escape')
  assert.equal((await get(desk)).plan.mode,'RECOMMEND_ONLY')
  await button(desk,'Tự động').click()
  const automatic=response('DISPATCH_MODE')
  await button(desk,'Bật tự động').click()
  const changed=await automatic
  assert.equal(changed.status(),200,await changed.text())
  await other.page.getByText('Tự động',{exact:true}).waitFor()
  assert.equal((await write(desk,board,assign)).status(),409)
  let current
  for(let i=0;i<40;i++){
    current=await get(other)
    if(row(current,'06').state==='ALLOCATED'&&row(current,'07').state==='ALLOCATED')break
    await delay(250)
  }
  for(const code of ['06','07']){
    assert.equal(row(current,code).state,'ALLOCATED')
    assert.ok(row(current,code).phases.every(p=>p.status==='PLANNED'&&p.actualStart===null))
  }
  for(const code of ['08','09','10','13'])assert.equal(row(current,code).bed,null)
  assert.equal(row(current,'06').phases[0].employee,board.doctors.find(d=>d.name==='Bác sĩ mẫu B').id)
  await page.locator('footer[data-revision="'+current.plan.revision+'"][aria-busy=false]').waitFor()
  await shot(desk,'automatic')
  await page.reload()
  await button(desk,'Gợi ý').click()
  const off=response('DISPATCH_MODE')
  await button(desk,'Chuyển sang Gợi ý').click()
  assert.equal((await off).status(),200)
  await other.page.getByText('Gợi ý',{exact:true}).waitFor()
  const stable=await get(other)
  assert.equal(stable.visits.filter(v=>v.state==='ALLOCATED').length,3)
  assert.equal(row(stable,'06').bed,row(current,'06').bed)
  console.info('OK · Auto trên máy chủ phân hai lượt, bác sĩ nhận Kéo, hai phiên cập nhật, F5, quay về Gợi ý giữ việc đã phân')
}
