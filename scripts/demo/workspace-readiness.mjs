import assert from 'node:assert/strict'
import {showStation} from './browser.mjs'

const shots=process.env.CLINICFLOW_SHOTS
async function capture(page,name,target){
  if(shots)await page.locator('[data-toast-stack]').waitFor({state:'hidden'})
  for(const [width,height] of [[1440,900],[1024,768],[390,844]]){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>document.fonts.ready)
    await target?.evaluate(node=>node.scrollIntoView({block:'center'}))
    assert.deepEqual(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('main,dialog[open]')]
      .filter(node=>node.clientWidth&&node.scrollWidth>node.clientWidth+1)
      .map(node=>[node.tagName,node.clientWidth,node.scrollWidth])),[],name+' '+width)
    if(shots)await page.screenshot({path:shots+'/'+name+'-'+width+'.png'})
  }
}

export async function checkExamPair({b,board,button,fixture,id}){
  // The isolated roster has no doctor accepting a new exam.
  const disabled=await fixture.pool.query('UPDATE employees SET accepts_exam=false WHERE accepts_exam RETURNING id')
  try{
    await showStation(b.page)
    await button(b,'Giao khám').press('Enter')
    await b.page.getByRole('alert').filter({hasText:'Chưa có cặp bàn và bác sĩ phù hợp'}).waitFor()
    const visit=(await board()).visits.find(item=>item.visitId===id)
    assert.equal(visit.state,'WAITING_INITIAL_EXAM')
    assert.equal(visit.desk,null)
  }finally{
    await fixture.pool.query('UPDATE employees SET accepts_exam=true WHERE id=ANY($1::uuid[])',[disabled.rows.map(row=>row.id)])
  }
  await button(b,'Tải lại').click()
  console.info('POS-07 · Chưa có cặp phù hợp, báo tại Điều phối và giữ lượt chờ khám')
}

export async function checkReadiness({a,b,station,fixture,id,button,click,confirm,write,board}){
  const queue=b.page.getByRole('region',{name:'Hàng chờ'})
  const visit=()=>queue.getByRole('button',{name:/CF7-01/})
  const getVisit=state=>state.visits.find(item=>item.visitId===id)
  const planContains=(state,visitId)=>[...state.plan.immediate,...state.plan.future].some(item=>item.visit===visitId)
  await click(a,'Điều chỉnh liệu trình')
  await click(a,'Bỏ Cứu')
  await a.page.getByLabel('Thêm thủ thuật').selectOption({label:'Xoa bóp'})
  await click(a,'Xong')
  await a.page.getByText(/Nhóm bệnh và thứ tự này chưa có cặp được phép/).waitFor()
  const disclosure=a.page.getByText('So với gói tham chiếu · 2 mục thay đổi',{exact:true})
  await disclosure.press('Enter')
  const diff=a.page.getByRole('table',{name:'Thủ thuật thay đổi'})
  await diff.getByRole('columnheader',{name:'Trong nháp chưa ký'}).waitFor()
  assert.deepEqual(await diff.getByRole('row').filter({hasText:'Thêm thủ thuật'}).getByRole('cell').allTextContents(),['—','Xoa bóp'])
  assert.deepEqual(await diff.getByRole('row').filter({hasText:'Bỏ thủ thuật'}).getByRole('cell').allTextContents(),['Cứu','—'])
  const onlyChanges=a.page.getByRole('checkbox',{name:'Chỉ hiện thay đổi'})
  await onlyChanges.uncheck()
  await diff.getByRole('row').filter({hasText:'Giữ thủ thuật'}).getByRole('cell',{name:'Điện châm'}).first().waitFor()
  await onlyChanges.check()
  await a.page.getByText('Căn cứ chỉ định · Sổ thử nghiệm',{exact:true}).waitFor()
  await capture(a.page,'nhap-chi-dinh',diff)
  await a.page.setViewportSize({width:1024,height:768})
  assert.equal((await board()).visits.find(item=>item.visitId===id).state,'IN_INITIAL_EXAM')
  assert.equal((await fixture.pool.query('SELECT count(*)::integer AS n FROM treatment_orders WHERE visit_id=$1',[id])).rows[0].n,0)
  await click(a,'Ký chỉ định')
  await confirm(a,'Ký chỉ định')
  await click(b,/^Chờ đo/)
  await visit().filter({hasText:'Chờ đo huyết áp'}).waitFor()
  await visit().click()
  assert.equal(await button(b,'Phân thủ công').count(),0)
  const before=await board()
  assert.equal(getVisit(before).bed,null)
  assert.equal(planContains(before,id),false)
  assert.equal(before.plan.options.some(item=>item.visit===id),false)
  const auth=await (await b.get('auth/me')).json()
  const preview=await b.request.post(b.origin+'/api/v1/flow/manual-preview',{
    headers:{Origin:b.origin,'X-CSRF-Token':auth.csrfToken},
    data:{revision:before.plan.revision,choice:{visit:id,bed:before.beds.find(x=>x.state==='READY').id,
      employee:null,machine:null,monitor:null,closer:null,mover:null}},
  })
  assert.equal(preview.status(),409)
  assert.equal((await preview.json()).error.code,'NOT_ELIGIBLE')
  await capture(b.page,'cho-do',visit())
  await b.page.setViewportSize({width:1024,height:768})

  const nurse=await station(2)
  await nurse.login('nurse','RECEPTION')
  const nurseAuth=await (await nurse.get('auth/me')).json()
  const measureForReview=async(visitId)=>{
    const state=await board()
    const recorded=await nurse.request.post(nurse.origin+'/api/v1/visits/'+visitId+'/measurement',{
      headers:{Origin:nurse.origin,'X-CSRF-Token':nurseAuth.csrfToken,'Idempotency-Key':crypto.randomUUID()},
      data:{expectedConfigVersion:state.configVersion,expectedRecoveryEpoch:state.epoch,
        version:state.visits.find(item=>item.visitId===visitId).version,confirmed:true,reviewRequired:true},
    })
    assert.equal(recorded.status(),200,await recorded.text())
  }
  const later=(await fixture.pool.query(`UPDATE visits v SET queued_for_bed_at=clock_timestamp()
    FROM patients p WHERE p.id=v.patient_id AND p.internal_code='CF7-06' RETURNING v.id`)).rows[0].id
  await fixture.pool.query(`UPDATE visits v SET bp_review_required=true FROM patients p
    WHERE p.id=v.patient_id AND p.internal_code IN ('CF7-07','CF7-08','CF7-09','CF7-10')`)
  const ready=await board()
  assert.ok(getVisit(ready).since < ready.visits.find(item=>item.visitId===later).since)
  assert.equal(planContains(ready,id),false)
  assert.ok(ready.plan.immediate.some(item=>item.visit===later),'Lượt đối chứng đủ điều kiện phân ngay')
  await click(b,'Tự động')
  await confirm(b,'Bật tự động')
  let allocated
  for(let attempt=0;attempt<40;attempt++){
    allocated=await board()
    if(allocated.visits.find(item=>item.visitId===later).state==='ALLOCATED')break
    await new Promise(resolve=>setTimeout(resolve,250))
  }
  assert.equal(allocated.visits.find(item=>item.visitId===later).state,'ALLOCATED',
    JSON.stringify({mode:allocated.plan.mode,paused:allocated.plan.autoPaused,skipped:allocated.plan.skipped}))
  assert.equal(getVisit(allocated).bed,null)
  // Return to recommendations before testing the doctor's decision. The auto
  // worker may still publish a new revision while this setup command runs.
  for(let attempt=0;attempt<4;attempt++){
    const state=await board()
    if(state.plan.mode==='RECOMMEND_ONLY')break
    const changed=await write(b,state,{action:'DISPATCH_MODE',mode:'RECOMMEND_ONLY',revision:state.plan.revision})
    if(changed.ok())break
    assert.equal(changed.status(),409)
    assert.equal((await changed.json()).error.code,'STALE_REVISION')
  }
  assert.equal((await board()).plan.mode,'RECOMMEND_ONLY')

  await measureForReview(id)
  await visit().filter({hasText:'Đã đo · Chờ bác sĩ xác nhận'}).waitFor()
  const review=await board()
  assert.equal(getVisit(review).measured,true)
  assert.equal(getVisit(review).screeningPending,true)
  assert.equal(planContains(review,id),false)
  assert.equal(await button(b,'Phân thủ công').count(),0)
  await capture(b.page,'cho-bac-si',visit())

  await showStation(a.page)
  await a.page.getByRole('region',{name:'Danh sách công việc'}).getByRole('button',{name:/CF7-01/}).click()
  await button(a,'Xác nhận đã xử lý').click()
  await confirm(a,'Xác nhận đã xử lý')
  await click(b,/^Chờ phân giường/)
  await visit().waitFor()
  const released=await board()
  assert.equal(getVisit(released).screeningPending,false)
  assert.equal(getVisit(released).bed,null)
  assert.equal(released.plan.options.some(item=>item.visit===id),true)
  console.info('POS-08 · Đối chiếu mục thêm, mục bỏ và căn cứ trên nháp của bác sĩ trước khi ký')
  console.info('POS-09 · Chặn phân tay, Gợi ý và Tự động khi chưa xác nhận đo. Auto vẫn xử lý lượt đến sau đủ điều kiện, chờ đúng bác sĩ sau đo')
  await checkNextDay({b,station,fixture,button,write,board})
}

async function checkNextDay({b,station,fixture,button,write,board}){
  const tech=await station(2)
  await tech.login('tech','TECHNICIAN')
  const state=await board()
  const pool=fixture.pool
  await pool.query("UPDATE employees SET accepts_exam=false, accepts_treatment=false WHERE code='CF7-T1'")
  await pool.query(`INSERT INTO employees(id,code,full_name,job_title,can_examine,can_treat_on_bed)
    VALUES(uuidv4(),'CF7-NEW','Nhân viên mẫu mới','Y tế',true,true)`)
  const snapshot=async()=> (await pool.query(`
    SELECT code,duty_status,accepts_exam,accepts_treatment FROM employees
    WHERE code IN('CF7-T1','CF7-NEW') ORDER BY code`)).rows
  const live=async()=> (await pool.query(`
    SELECT s.id,s.status,s.bed_id,s.actual_started_at FROM treatment_sessions s
    JOIN visits v ON v.id=s.visit_id JOIN patients p ON p.id=v.patient_id WHERE p.internal_code='CF7-04'`)).rows
  const expected=await snapshot(),inProgress=await live()
  assert.equal(expected.find(row=>row.code==='CF7-T1').duty_status,'ON_DUTY')
  assert.equal(expected.find(row=>row.code==='CF7-NEW').duty_status,'OFF_DUTY')
  assert.ok(expected.every(row=>!row.accepts_exam&&!row.accepts_treatment))
  assert.equal(inProgress[0].status,'IN_PROGRESS')
  const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(state.now)
  const prior=new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10)+'/CU'
  // Expire a synthetic snapshot dated yesterday. Today's shift is opened by the normal API.
  await pool.query(`UPDATE clinic_operational_state SET active_window_key=$1::text,
    operating_calendar=$2, active_window_snapshot=active_window_snapshot||jsonb_build_object(
      'key',$1::text,'start',$3::bigint,'end',$4::bigint,'cutoff',$5::bigint) WHERE id=1`,
    [prior,{timezone:'Asia/Ho_Chi_Minh',cutoffBeforeEndMinutes:20,windows:[{code:'THU',start:'00:00',end:'23:59'}]},
      state.start-86400000,state.end-86400000,state.cutoff-86400000])
  const closed=await board()
  assert.equal(closed.accepting,false)
  const opened=await write(b,closed,{action:'INTAKE_GATE',windowKey:day+'/THU',gate:'OPEN'})
  assert.equal(opened.status(),200,await opened.text())
  assert.equal((await board()).windowKey,day+'/THU')
  assert.deepEqual(await snapshot(),expected)
  assert.deepEqual(await live(),inProgress)
  await showStation(tech.page)
  await button(tech,'Cập nhật danh sách').click()
  await button(tech,'Giờ của tôi').click()
  const preferences=tech.page.getByRole('group',{name:'Lựa chọn nhận việc hiện tại'})
  await preferences.getByText('Nhận khám · Tắt',{exact:true}).waitFor()
  await preferences.getByText(/Nhận điều trị · Tắt/).waitFor()
  await capture(tech.page,'nhiem-vu-qua-ngay')
  console.info('POS-07-S3 · Mở ca ngày kế qua API, hai lựa chọn vẫn tắt, nhân viên mới vẫn nghỉ, giữ công đoạn và giường')
}
