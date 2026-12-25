import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const dischargePaper='POS15-EARLY'
const original='Người bệnh đề nghị kết thúc sớm'
const transferred='Quyết định chuyển viện theo giấy đã ký'
const revised='Đã đối chiếu nội dung giấy chuyển viện'
const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date())

export async function exercisePaperClosure({doctor,dispatch,records,station,fixture,click,button,confirm,layout}){
  await fixture.pool.query(await readFile('tests/integration/fixtures/oc07-course-closure.sql','utf8'))
  await fixture.pool.query(`WITH t AS (
    INSERT INTO position_templates(name,position,actions)
    VALUES('Quyền giấy kết thúc thử','DISPATCH',ARRAY['READ_DETAIL','CLOSE_WITH_PAPER','CORRECT_CLOSURE_PAPER'])
    RETURNING id
  ) UPDATE user_positions p SET template_id=t.id FROM t,users u WHERE u.id=p.user_id AND u.username='dispatch'
    AND p.position='DISPATCH'`)
  const otherRecords=await station(1)
  await Promise.all([doctor.login('doctor','DOCTOR'),dispatch.login('dispatch','DISPATCH'),records.login('discharge','RECORDS'),
    otherRecords.login('records','RECORDS')])
  const row=(x,code)=>x.page.getByRole('region',{name:'Danh sách công việc'}).getByRole('button',{name:new RegExp(code)})
  const paperRow=code=>dispatch.page.getByRole('region',{name:'Đợt theo giấy kết thúc'}).getByRole('button',{name:new RegExp(code)})
  const signerField=dispatch.page.getByRole('combobox',{name:/^Bác sĩ ký/})
  async function get(x,path){
    const res=await x.get(path)
    assert.equal(res.status(),200,await res.text())
    return res.json()
  }
  async function db(code){
    return (await fixture.pool.query(`SELECT v.id AS visit,c.id AS course,c.version,c.completed_sessions,c.total_sessions,
      c.status,c.discharge_recorded_at,c.discharge_recorded_by,c.record_completed_at,c.record_completed_by,
      (SELECT jsonb_agg(to_jsonb(d) ORDER BY d.revision) FROM course_closure_documents d WHERE d.course_id=c.id) AS docs
      FROM patients p JOIN treatment_courses c ON c.patient_id=p.id JOIN visits v ON v.course_id=c.id WHERE p.internal_code=$1`,[code])).rows[0]
  }
  async function write(x,visit,state,command,path,key=crypto.randomUUID()){
    const auth=await get(x,'auth/me')
    return x.request.post(x.origin+'/api/v1/courses/'+visit.course+'/'+path,{
      headers:{Origin:x.origin,'X-CSRF-Token':auth.csrfToken,'Idempotency-Key':key},
      data:{expectedRecoveryEpoch:state.epoch,expectedConfigVersion:state.configVersion,command},
    })
  }
  async function search(code){
    await dispatch.page.getByLabel('Mã bệnh nhân').fill(code)
    await click(dispatch,'Tìm đợt')
    const candidate=paperRow(code)
    await candidate.waitFor()
    await candidate.click()
    await signerField.waitFor()
  }
  async function sendDialog(x,label,accept=label){
    await click(x,label)
    const [response]=await Promise.all([x.page.waitForResponse(r=>r.request().method()==='POST'&&r.url().includes('/courses/')),
      confirm(x,accept)])
    assert.equal(response.status(),200,await response.text())
    return response
  }
  const before=await db(dischargePaper)
  assert.equal((await otherRecords.get('courses/closure-work?code='+dischargePaper)).status(),403)
  await row(doctor,'POS15-DIRECT').click()
  await doctor.page.getByLabel('Người nhận hồ sơ').selectOption({label:'Hồ sơ'})
  await doctor.page.getByLabel('Căn cứ kết thúc đợt').fill('Bác sĩ xác nhận kết thúc sớm')
  await sendDialog(doctor,'Kết thúc và giao hồ sơ')
  const direct=await db('POS15-DIRECT')
  assert.equal(direct.completed_sessions,6)
  assert.equal(direct.total_sessions,15)
  assert.equal(direct.discharge_recorded_at,null)
  assert.equal(direct.docs[0].source,'DOCTOR')
  assert.equal(direct.docs[0].signed_by,direct.docs[0].recorded_by)
  assert.equal(direct.docs[0].signed_on,day)
  await row(otherRecords,'POS15-DIRECT').waitFor()

  await click(dispatch,'Giấy kết thúc đợt')
  await search('POS15-BUSY')
  const busy=await db('POS15-BUSY')
  const scopedBusy=await get(dispatch,'flow/'+busy.visit)
  const signedBy=scopedBusy.signers[0].id
  const recipient=scopedBusy.recipients.find(p=>p.name==='Hồ sơ có quyền ra viện').id
  const closeCommand=state=>({action:'CLOSE_WITH_PAPER',visitId:state.visitId,visitVersion:state.visitVersion,
    courseId:state.courseId,courseVersion:state.courseVersion,outcome:'EARLY_STOP',decision:original,
    signedBy,signedOn:day,originalSeen:true,recordRecipient:recipient})
  const refused=await write(dispatch,busy,scopedBusy,closeCommand(scopedBusy),'closure-paper')
  assert.equal(refused.status(),409,await refused.text())
  assert.equal((await refused.json()).error.code,'COURSE_WORK_OPEN')
  assert.equal((await db('POS15-BUSY')).docs,null)
  await search(dischargePaper)
  const detail=await get(dispatch,'flow/'+before.visit)
  const invalid=await write(dispatch,before,detail,{...closeCommand(detail),signedOn:'2099-01-01'},'closure-paper')
  assert.equal(invalid.status(),422,await invalid.text())
  await dispatch.page.getByLabel('Căn cứ trên giấy').fill(original)
  await dispatch.page.getByLabel('Ngày bác sĩ ký').fill(day)
  await signerField.selectOption(signedBy)
  await dispatch.page.getByLabel('Người nhận hồ sơ').selectOption(recipient)
  assert.ok(await button(dispatch,'Ghi kết thúc theo giấy').isDisabled())
  await dispatch.page.getByLabel('Tôi đã đối chiếu bản giấy gốc').check()
  await layout(dispatch,'giay-ket-thuc')
  await sendDialog(dispatch,'Ghi kết thúc theo giấy')
  await records.page.getByLabel('Tìm hồ sơ').fill('POS15-ABC')
  await records.page.getByText('Không tìm thấy hồ sơ').waitFor()
  await records.page.getByLabel('Tìm hồ sơ').fill(dischargePaper)
  await records.page.getByLabel('Trạng thái hồ sơ').selectOption('discharge')
  await records.page.getByText('Không tìm thấy hồ sơ').waitFor()
  await records.page.getByLabel('Trạng thái hồ sơ').selectOption('all')
  await row(records,dischargePaper).waitFor()
  await layout(records,'hang-cho-ho-so')
  await records.page.setViewportSize({width:390,height:844})
  await records.page.emulateMedia({reducedMotion:'reduce'})
  await row(records,dischargePaper).click()
  await click(records,'Quay lại')
  assert.ok(await row(records,dischargePaper).evaluate(el=>el===document.activeElement))
  await row(records,dischargePaper).tap()
  await records.page.setViewportSize({width:1440,height:900})
  assert.equal((await otherRecords.get('flow/'+before.visit)).status(),404)
  const early=await db(dischargePaper)
  assert.equal(early.completed_sessions,6)
  assert.equal(early.total_sessions,15)
  assert.equal(early.docs[0].outcome,'EARLY_STOP')
  assert.equal(early.docs[0].signed_by,signedBy)
  assert.notEqual(early.docs[0].signed_by,early.docs[0].recorded_by)
  assert.equal(early.discharge_recorded_at,null)
  console.info('POS-15-S1 · Bác sĩ và Điều phối ghi riêng nguồn, giữ 6/15, chặn khi còn vệ sinh và không sinh ra viện')

  await sendDialog(records,'Chỉ hoàn thiện','Xác nhận hoàn thiện')
  await button(records,'Ghi nhận ra viện').waitFor()
  await layout(records,'ho-so-cho-ra-vien')
  await click(records,'Trả giấy để đính chính')
  await records.page.getByLabel('Thông tin trên giấy cần sửa và lý do').fill('Đối chiếu hình thức kết thúc trên bản gốc')
  await sendDialog(records,'Gửi yêu cầu')
  await row(records,dischargePaper).filter({hasText:'Chờ đính chính giấy'}).waitFor()
  await layout(records,'ho-so-cho-dinh-chinh')
  let current=await get(records,'flow/'+before.visit)
  const dischargeCommand=state=>({action:'DISCHARGE',visitId:state.visitId,visitVersion:state.visitVersion,
    courseId:state.courseId,recordId:state.recordId,recordVersion:state.recordVersion,confirmed:true})
  const blocked=await write(records,before,current,dischargeCommand(current),'discharge')
  assert.equal(blocked.status(),409,await blocked.text())
  assert.equal((await blocked.json()).error.code,'CLOSURE_PAPER_PENDING')
  await search(dischargePaper)
  await dispatch.page.getByLabel('Hình thức kết thúc').selectOption('TRANSFER')
  await dispatch.page.getByLabel('Nơi chuyển đến (tùy chọn)').fill('Cơ sở mẫu A')
  await dispatch.page.getByLabel('Căn cứ trên giấy').fill(transferred)
  await dispatch.page.getByLabel('Lý do đính chính').fill('Nhập nhầm hình thức kết thúc')
  await dispatch.page.getByLabel('Tôi đã đối chiếu bản giấy gốc').check()
  const corrected=await sendDialog(dispatch,'Gửi đính chính cho Hồ sơ')
  const originalWrite=corrected.request().postDataJSON()
  const replay=await write(dispatch,before,{epoch:originalWrite.expectedRecoveryEpoch,configVersion:originalWrite.expectedConfigVersion},
    originalWrite.command,'closure-paper',corrected.request().headers()['idempotency-key'])
  assert.equal(replay.status(),200,await replay.text())
  const stale=await write(dispatch,before,{epoch:originalWrite.expectedRecoveryEpoch,configVersion:originalWrite.expectedConfigVersion},
    originalWrite.command,'closure-paper')
  assert.equal(stale.status(),409,await stale.text())
  assert.equal((await stale.json()).error.code,'STALE_REVISION')
  await row(records,dischargePaper).filter({hasText:'Cần kiểm lại giấy'}).waitFor()
  await records.page.getByText(transferred,{exact:true}).waitFor()
  await records.page.getByText(original,{exact:true}).waitFor()
  const diff=records.page.getByRole('table',{name:'So sánh đính chính'})
  assert.equal(await diff.getByRole('rowheader',{name:'Bác sĩ ký'}).count(),0)
  const only=records.page.getByRole('checkbox',{name:'Chỉ hiện thay đổi'})
  await only.focus()
  await records.page.keyboard.press('Space')
  await diff.getByRole('rowheader',{name:'Bác sĩ ký'}).waitFor()
  await records.page.keyboard.press('Space')
  assert.equal(await diff.getByRole('rowheader',{name:'Bác sĩ ký'}).count(),0)
  assert.equal(await button(records,'Ghi nhận ra viện').count(),0)
  current=await get(records,'flow/'+before.visit)
  assert.equal((await write(records,before,current,dischargeCommand(current),'discharge')).status(),409)
  await layout(records,'kiem-giay-truoc-ra-vien')
  await sendDialog(records,'Xác nhận đã kiểm đính chính','Xác nhận đã kiểm')
  await sendDialog(records,'Ghi nhận ra viện','Xác nhận ra viện')
  const discharged=await db(dischargePaper)
  assert.ok(discharged.discharge_recorded_at)
  assert.equal(discharged.docs.length,2)
  assert.equal(discharged.docs[1].destination,'Cơ sở mẫu A')
  assert.ok(discharged.docs[1].reviewed_at)
  console.info('POS-15-S5 · Trước ra viện chặn lúc chờ bản sửa và chờ kiểm, giữ bản trước và thử gửi lặp')

  await search(dischargePaper)
  await dispatch.page.getByLabel('Căn cứ trên giấy').fill(revised)
  await dispatch.page.getByLabel('Lý do đính chính').fill('Sửa cách ghi theo giấy gốc')
  await dispatch.page.getByLabel('Tôi đã đối chiếu bản giấy gốc').check()
  await sendDialog(dispatch,'Gửi đính chính cho Hồ sơ')
  await row(records,dischargePaper).click()
  await records.page.getByText(revised,{exact:true}).waitFor()
  await records.page.getByText(/Đợt đã ra viện/).waitFor()
  assert.equal(await button(records,'Ghi nhận ra viện').count(),0)
  assert.equal((await otherRecords.get('flow/'+before.visit)).status(),404)
  await layout(records,'kiem-giay-sau-ra-vien')
  const history=records.page.locator('summary').filter({hasText:'Lịch sử hồ sơ'})
  await history.focus()
  await records.page.keyboard.press('Enter')
  assert.equal(await history.evaluate(el=>el.parentElement.open),true)
  const checks=(await get(records,'flow/'+before.visit)).recordHistory.paperChecks
  assert.equal(checks.length,1)
  assert.equal(checks[0].revision,2)
  assert.ok(checks[0].reviewer)
  await records.page.getByText('Đã kiểm lại giấy · Bản 2',{exact:true}).waitFor()
  await layout(records,'lich-su-ho-so')
  await sendDialog(records,'Xác nhận đã kiểm đính chính','Xác nhận đã kiểm')
  await row(records,dischargePaper).waitFor({state:'detached'})
  const final=await db(dischargePaper)
  for(const field of ['discharge_recorded_at','discharge_recorded_by','record_completed_at','record_completed_by','completed_sessions'])
    assert.deepEqual(final[field],discharged[field],field)
  assert.equal(final.docs.length,3)
  assert.ok(final.docs[2].reviewed_at)
  assert.deepEqual(final.docs.slice(0,2),discharged.docs)
  assert.equal((await records.get('flow/'+before.visit)).status(),404)
  console.info('POS-15-S5 · Sau ra viện chỉ người được giao kiểm lại, giữ nguyên người, giờ và hai phiên bản trước')
}
