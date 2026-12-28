import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const code='POS15-EARLY'
export async function seedRecordCheck(fixture){
  await fixture.pool.query(await readFile('tests/integration/fixtures/oc07-course-closure.sql','utf8'))
  await fixture.pool.query("UPDATE patients SET display_name='Người bệnh mẫu · Buổi 6' WHERE internal_code=$1",[code])
  await fixture.pool.query(`WITH t AS (
    INSERT INTO position_templates(name,position,actions)
    VALUES('Điều phối kiểm giữa đợt','DISPATCH',ARRAY['READ_DETAIL','ASSIGN_RECORD_CHECK']) RETURNING id
  ) UPDATE user_positions p SET template_id=t.id FROM t,users u WHERE u.id=p.user_id AND u.username='dispatch'
    AND p.position='DISPATCH'`)
}

export async function exerciseRecordCheck({browser,demo,doctor,dispatch,records,station,fixture,click,button,confirm,layout}){
  await seedRecordCheck(fixture)
  const admin=await browser.newContext()
  const manager=await admin.request.post(demo.origin+'/api/v1/auth/login',{
    headers:{Origin:demo.origin},data:{username:'admin',password:demo.password}
  })
  assert.equal(manager.status(),200)
  const page=await admin.newPage()
  page.setDefaultTimeout(9000)
  await page.goto(demo.origin+'/role-templates')
  await page.getByRole('button',{name:'Tạo mẫu mới'}).click()
  const panel=page.getByRole('dialog',{name:'Tạo mẫu phân quyền'})
  await panel.getByRole('combobox',{name:/^Vị trí/}).selectOption('DISPATCH')
  const grantBox=panel.getByRole('checkbox',{name:/Giao kiểm hồ sơ giữa đợt/})
  assert.equal(await grantBox.isChecked(),false)
  await panel.getByLabel('Sao chép quyền từ').selectOption({label:'Điều phối kiểm giữa đợt'})
  assert.equal(await grantBox.isChecked(),false)
  await grantBox.check()
  await panel.getByLabel('Tìm quyền').fill('giao kiểm')
  await grantBox.waitFor()
  await layout({page},'00-quyen-')
  await admin.close()
  const next=await station(1)
  const doctorCheck=await station(0)
  for(const [x,user,position] of [[dispatch,'dispatch','DISPATCH'],[records,'records','RECORDS'],
    [doctor,'doctor','DOCTOR'],[next,'discharge','RECORDS']])await x.login(user,position)
  const row=x=>x.page.getByRole('region',{name:'Danh sách công việc'}).getByRole('button',{name:new RegExp(code)})
  const data=async(x,path)=>{
    const res=await x.get(path)
    assert.equal(res.status(),200,await res.text())
    return res.json()
  }
  const readFacts=async()=>(await fixture.pool.query(`SELECT c.id,c.completed_sessions,c.status,c.record_completed_at,
    c.discharge_recorded_at,c.closure_decision,v.id AS visit,v.counted_in_course,v.course_counted_at,
    t.bed_id,t.cleanup_confirmed_at,t.actual_treatment_end_at,o.ordered_items
    FROM patients p JOIN treatment_courses c ON c.patient_id=p.id JOIN visits v ON v.course_id=c.id
    JOIN treatment_sessions t ON t.visit_id=v.id JOIN treatment_orders o ON o.visit_id=v.id WHERE p.internal_code=$1`,[code])).rows[0]
  const facts=await readFacts()
  assert.equal(facts.completed_sessions,6)
  const path='flow/'+facts.visit
  async function send(x,name,accept=name){
    await click(x,name)
    const [res]=await Promise.all([x.page.waitForResponse(r=>r.request().method()==='POST'&&/\/(courses\/|flow$|referrals)/.test(r.url())),confirm(x,accept)])
    assert.equal(res.status(),200,await res.text())
  }
  const attempt=async(x,d,command,key=crypto.randomUUID())=>x.request.post(x.origin+'/api/v1/flow',{
    headers:{Origin:x.origin,'X-CSRF-Token':(await data(x,'auth/me')).csrfToken,'Idempotency-Key':key},
    data:{expectedRecoveryEpoch:d.epoch,expectedConfigVersion:d.configVersion,command:{...command,
      visitId:d.visitId,courseId:d.courseId,visitVersion:d.visitVersion}}})
  const check=d=>({action:'RESOLVE_RECORD_CHECK',recordId:d.recordId,recordVersion:d.recordVersion,confirmed:true,
    ...(d.query?{queryId:d.query.id}:{})})
  const denied=async x=>assert.ok([403,404].includes((await x.get(path)).status()))
  await denied(next)
  assert.equal((await records.get('courses/closure-work?code='+code)).status(),403)
  assert.deepEqual(await data(dispatch,'courses/closure-work?code=POS15-BUSY'),[])
  const source=await data(dispatch,path)
  const assign={action:'ASSIGN_RECORD_CHECK',recordRecipient:source.recipients.find(p=>p.name==='Hồ sơ').id,
    courseVersion:source.courseVersion}
  assert.equal((await attempt(dispatch,source,{...assign,recordRecipient:crypto.randomUUID()})).ok(),false)
  await click(dispatch,'Hồ sơ điều trị')
  await dispatch.page.getByLabel('Mã bệnh nhân').fill(code)
  await click(dispatch,'Tìm đợt')
  await dispatch.page.getByRole('button',{name:/Kiểm giữa đợt/}).click()
  await dispatch.page.getByRole('combobox',{name:/Người kiểm hồ sơ/}).selectOption({label:'Hồ sơ'})
  await layout(dispatch,'01-giao-')
  await send(dispatch,'Giao kiểm hồ sơ','Xác nhận giao')
  await row(records).click()
  assert.equal((await attempt(dispatch,source,assign)).ok(),false)
  await denied(next)
  assert.equal((await data(doctor,path)).closureBlock,'RECORD_CHECK')
  const first=await data(records,path)
  assert.ok(first.midCourse)
  assert.equal(first.checkDetails.signer,'Bác sĩ mẫu A')
  assert.equal(first.checkDetails.end,facts.actual_treatment_end_at.getTime())
  assert.equal(await button(records,'Hoàn thiện hồ sơ').count(),0)
  assert.equal(await button(records,'Ghi ra viện').count(),0)
  async function exchange(owner,item,reason,reply,index){
    await click(owner,'Yêu cầu bổ sung')
    const message=owner.page.getByLabel('Lý do yêu cầu')
    await message.fill(reason)
    assert.ok(await button(owner,'Gửi yêu cầu').isDisabled())
    await owner.page.getByLabel('Mục cần kiểm').selectOption({label:item})
    await layout(owner,index+'-yeu-cau-')
    await send(owner,'Gửi yêu cầu')
    await row(owner).filter({hasText:'Chờ bác sĩ bổ sung'}).waitFor()
    const waiting=await data(owner,path)
    assert.equal((await attempt(owner,waiting,check(waiting))).ok(),false)
    await row(doctor).filter({hasText:'Cần bổ sung hồ sơ'}).click()
    await doctor.page.getByLabel('Nội dung bổ sung').fill(reply)
    await layout(doctor,index+'-bo-sung-')
    await send(doctor,'Gửi bổ sung')
    await row(owner).filter({hasText:'Đã có bổ sung'}).waitFor()
    await owner.page.getByText(reply,{exact:true}).waitFor()
    assert.equal((await attempt(owner,waiting,check(waiting))).ok(),false)
  }
  await exchange(records,'Thời gian','Đối chiếu giờ kết thúc buổi với phiếu gốc.','Đã đối chiếu giờ kết thúc theo phiếu.','02')
  const old=await data(records,path)
  await click(records,'Bàn giao hồ sơ')
  await click(records,'Hồ sơ có quyền ra viện')
  await records.page.getByRole('alertdialog').waitFor()
  await layout(records,'03-ban-giao-')
  await confirm(records,'Xác nhận bàn giao')
  await row(next).click()
  await denied(records)
  assert.equal((await attempt(records,old,check(old))).ok(),false)
  assert.equal((await data(next,path)).query.id,old.query.id)
  await exchange(next,'Kết quả thực hiện','Cần đối chiếu thêm phần ghi kết quả.','Đã kiểm tra lại phần kết quả trên phiếu.','04')
  const last=await data(next,path)
  assert.equal(last.earlier.length,1)
  assert.equal(last.earlier[0].id,old.query.id)
  assert.equal((await attempt(next,last,{...check(last),queryId:old.query.id})).ok(),false)
  await next.page.locator('summary').filter({hasText:'Trao đổi trước đó'}).click()
  await layout(next,'05-doi-chieu-')
  await send(next,'Đã kiểm buổi','Xác nhận đã kiểm')
  await row(next).waitFor({state:'detached'})
  await denied(next)
  assert.equal((await data(doctor,path)).closureBlock,null)
  assert.deepEqual(await readFacts(),facts)
  assert.deepEqual((await fixture.pool.query(`SELECT status FROM visit_work_assignments WHERE visit_id=$1
    AND position='RECORDS' ORDER BY assigned_at`,[facts.visit])).rows.map(r=>r.status),['CANCELLED','DONE'])
  assert.equal((await attempt(dispatch,source,assign)).ok(),false)
  const audit=await fixture.pool.query(`SELECT action_code,after_state FROM audit_logs WHERE entity_id=$1
    AND action_code IN ('WEB_ASSIGN_RECORD_CHECK','WEB_RESOLVE_RECORD_CHECK','WEB_REQUEST_DETAIL','WEB_SUBMIT_DETAIL','TRANSFER_RECORD')
    ORDER BY occurred_at`,[facts.visit])
  assert.deepEqual(audit.rows.map(a=>a.action_code),['WEB_ASSIGN_RECORD_CHECK','WEB_REQUEST_DETAIL','WEB_SUBMIT_DETAIL',
    'TRANSFER_RECORD','WEB_REQUEST_DETAIL','WEB_SUBMIT_DETAIL','WEB_RESOLVE_RECORD_CHECK'])
  assert.equal(audit.rows[0].after_state.recipientId,assign.recordRecipient)
  assert.equal(audit.rows.at(-1).after_state.id,last.recordId)
  console.log('POS-15-S3 · assigned, two exchanges, handoff, stale, resolved, exact course, facts unchanged')

  // Isolated configuration with a clinician doing record work. Do not silently grant this to production users.
  await fixture.pool.query(`UPDATE clinic_operational_state SET dedicated_record_desk=false WHERE id=1;
    WITH perm AS (INSERT INTO position_templates(name,position,actions)
      VALUES('Bác sĩ kiểm hồ sơ thử','DOCTOR',ARRAY['READ_DETAIL','COMPLETE_RECORD','REQUEST_DETAIL']) RETURNING id)
    UPDATE user_positions p SET permissions=array_append(p.permissions,'COMPLETE_RECORD'),template_id=perm.id
      FROM users u,perm WHERE p.user_id=u.id AND u.username='doctor2' AND p.position='DOCTOR'`)
  await doctorCheck.login('doctor2','DOCTOR')
  const latest=await data(dispatch,path)
  assert.equal(latest.recipients.length,1)
  assert.equal(latest.recipients[0].name,'Bác sĩ mẫu B')
  assert.equal((await attempt(dispatch,latest,assign)).ok(),false)
  const grant={...assign,recordRecipient:latest.recipients[0].id}
  const key=crypto.randomUUID()
  const created=await attempt(dispatch,latest,grant,key)
  assert.equal(created.status(),200,await created.text())
  assert.deepEqual(await (await attempt(dispatch,latest,grant,key)).json(),await created.json())
  await denied(records)
  await denied(next)
  await doctorCheck.page.reload()
  await row(doctorCheck).click()
  await button(doctorCheck,'Đã kiểm buổi').waitFor()
  const checkOnly=await data(doctorCheck,path)
  assert.equal(checkOnly.query,null)
  assert.equal(await button(doctorCheck,'Hoàn thiện hồ sơ').count(),0)
  await layout(doctorCheck,'06-kiem-nhiem-')
  await send(doctorCheck,'Đã kiểm buổi','Xác nhận đã kiểm')
  await row(doctorCheck).waitFor({state:'detached'})
  await denied(doctorCheck)
  assert.deepEqual(await readFacts(),facts)
  console.log('POS-15-S3 · dedicated desk off, authorized clinician, no old exchange, same key replay')
}
