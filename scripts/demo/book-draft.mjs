import { measureActions } from './action-meter.mjs'
import assert from 'node:assert/strict'
import {showStation} from './browser.mjs'
import {capture} from './workspace-readiness.mjs'
import {PgFlow} from '../../dist/backend/infrastructure/repositories/clinical/flow.js'

// Create a completed A on the preceding day only in the disposable fixture.
export async function prepareBook(db,id){
  const p=db.pool
  await p.query(`UPDATE treatment_courses c SET status='ACTIVE',total_sessions=10,completed_sessions=1,
    default_package_id=(SELECT id FROM service_packages WHERE code='PKG_M'),started_at=now()-interval '2 days'
    FROM visits v WHERE v.id=$1 AND c.id=v.course_id`,[id])
  await p.query('UPDATE initial_examinations SET is_initial=false WHERE visit_id=$1',[id])
  await p.query('UPDATE visits SET session_number_target=2 WHERE id=$1',[id])
  await p.query(`WITH d AS (
    INSERT INTO patient_diagnoses(id,patient_id,diagnosis_code_id,confirmed_by_employee_id,confirmed_by_user_id,
      verified_at,effective_from,reason,source_ref)
    SELECT uuidv4(),v.patient_id,dc.id,u.employee_id,u.id,now()-interval '1 day',now()-interval '1 day','Mẫu','Sổ A'
    FROM visits v JOIN users u ON u.username='doctor' CROSS JOIN
      (SELECT id FROM diagnosis_codes WHERE code='DEMO-01') dc WHERE v.id=$1 RETURNING *
  ), previous AS (
    INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,intake_window_snapshot,
      checked_in_by_user_id,patient_diagnosis_id,diagnosis_snapshot,counted_in_course)
    SELECT uuidv4(),v.patient_id,v.course_id,1,'COMPLETED',now()-interval '1 day','{"windowKey":"BOOK"}',
      v.checked_in_by_user_id,d.id,jsonb_build_object('code',dc.code,'id',dc.id,'version',dc.version,'source','Sổ A',
      'employeeId',d.confirmed_by_employee_id),true FROM visits v CROSS JOIN d JOIN diagnosis_codes dc ON dc.id=d.diagnosis_code_id
      WHERE v.id=$1 RETURNING *
  ), signed AS (
    INSERT INTO treatment_orders(id,visit_id,service_package_id,package_snapshot,ordered_items,confirmed_by_user_id,clinical_review)
    SELECT uuidv4(),p.id,g.id,'{}',jsonb_build_array(jsonb_build_object('orderItemId',uuidv4(),'procedureId',m.procedure_id,
      'procedureVersionId',m.id,'requestedOrder',1,'dependsOn','[]'::jsonb)),d.confirmed_by_user_id,
      jsonb_build_object('actor',d.confirmed_by_user_id,'employeeId',d.confirmed_by_employee_id,'source','Sổ A',
        'at',floor(extract(epoch from d.verified_at)*1000),'primaryGroupId',cg.id)
    FROM previous p CROSS JOIN d JOIN service_packages g ON g.code='PKG_M' JOIN procedures pr ON pr.code='MASSAGE'
    JOIN procedure_versions m ON m.procedure_id=pr.id AND m.status='ACTIVE' JOIN condition_groups cg ON cg.code='NHOM_VAI_GAY'
    RETURNING id,visit_id)
    INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,status,actual_started_at,
      actual_treatment_end_at,treatment_outcome)
    SELECT uuidv4(),s.visit_id,s.id,d.confirmed_by_employee_id,'RETROACTIVE','COMPLETED',d.verified_at+interval '1 minute',
      d.verified_at+interval '15 minutes','NORMAL' FROM signed s CROSS JOIN d`,[id])
}

export async function exerciseBook({a,b,button,click,confirm,station,id,read,fixture,board,password}){
  const {page}=a
  const state=await read(a)
  assert.ok(state.orderBase)
  const temporary=!process.argv.includes('--course')
  const duty=await station(2)
  await duty.login('records','RECORDS')
  const task=duty.page.getByRole('button',{name:/CF7-01/})
  assert.equal(await task.count(),0)
  await showStation(page)
  await page.getByLabel('Mã bệnh').selectOption((await fixture.pool.query(`SELECT diagnosis_code_id FROM patient_diagnoses
    WHERE patient_id=(SELECT patient_id FROM visits WHERE id=$1)`,[id])).rows[0].diagnosis_code_id)
  await click(a,'Nhờ Hồ sơ nhập')
  await page.getByLabel('Người nhập nháp').press('Enter')
  await page.getByRole('combobox',{name:'Tìm trong danh sách'}).fill('ho so')
  await page.getByRole('listbox').getByRole('option',{name:'Hồ sơ',exact:true}).click()
  await click(a,'Gửi yêu cầu')
  await capture(page,'729-chuyen',page.getByRole('alertdialog'))
  const submitDraft=async(station,name,visit=id)=>{
    const [response]=await Promise.all([
      station.page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/visits/'+visit+'/drafts')),
      confirm(station,name)])
    assert.equal(response.status(),200,await response.text())
    assert.equal((await response.json()).value.visitId,visit)
  }
  if (process.argv.includes('--draft-switch-race')) {
    const { checkDraftSwitchRace } = await import('./draft-switch-race.mjs')
    await checkDraftSwitchRace({a, station, id, fixture, password, read, confirm, duty})
    return
  }
  await submitDraft(a,'Gửi yêu cầu')
  await page.getByText(/Chờ nhập · Hồ sơ/).waitFor()
  assert.ok(await button(a,'Ký chỉ định').isDisabled())
  let secondId,settings
  if(process.argv.includes('--switch-drafts')){
    // A separate mock consultation with its own doctor, exam, entry and work assignment.
    const created=await fixture.pool.query(`WITH second AS (
      UPDATE visits v SET status='PENDING_ORDER_DETAILS'
      FROM patients p WHERE v.patient_id=p.id AND p.internal_code='CF7-02' AND v.status='WAITING_INITIAL_EXAM' RETURNING v.id
    ), exam AS (
      UPDATE initial_examinations e SET status='COMPLETED',actual_started_at=now()-interval '8 minutes',
        actual_completed_at=now()-interval '3 minutes',confirmed_by_user_id=u.id,result_snapshot='{"result":"Đã khám mẫu"}'
      FROM second s JOIN users u ON u.username='doctor2' WHERE e.visit_id=s.id AND e.examiner_employee_id=u.employee_id
      RETURNING e.id,e.visit_id,e.confirmed_by_user_id
    ), item AS (
      SELECT jsonb_build_object('source','Sổ mẫu 2','packageId',p.id,'procedures',jsonb_build_array(m.id),
        'diagnosisId',c.id,'total',10) AS entry
      FROM service_packages p CROSS JOIN procedures m CROSS JOIN diagnosis_codes c
      WHERE p.code='PKG_M' AND m.code='MASSAGE' AND c.code='DEMO-01'
    ) INSERT INTO visit_order_drafts(visit_id,exam_id,version,doctor_id,recipient_id,actor_id,status,content)
      SELECT e.visit_id,e.id,1,e.confirmed_by_user_id,u.id,e.confirmed_by_user_id,'REQUESTED',
      jsonb_build_object('entry',item.entry,'before',item.entry,'configVersion',s.config_version)
      FROM exam e CROSS JOIN item CROSS JOIN clinic_operational_state s CROSS JOIN users u
      WHERE u.username='records' AND s.id=1 RETURNING visit_id`)
    assert.equal(created.rowCount,1)
    secondId=created.rows[0].visit_id
    const admin=await station(0)
    settings=async()=>await (await admin.get('system/settings')).json()
    await showStation(admin.page)
    await admin.page.goto(admin.origin+'/settings')
    await admin.page.locator('[name=username]').fill('owner')
    await admin.page.locator('[name=password]').fill(password)
    await click(admin,'Đăng nhập')
    const toggle=admin.page.getByRole('switch',{name:'Nháp qua Hồ sơ'})
    await toggle.waitFor()
    const access=await admin.get('system/settings')
    assert.equal(access.status(),200)
    const {epoch,version,qr,history,simulation,days,basis,pendingDrafts}=await access.json()
    assert.equal(pendingDrafts,2)
    const csrf=(await (await admin.get('auth/me')).json()).csrfToken
    const stale=await admin.request.patch(admin.origin+'/api/v1/system/settings',{
      headers:{Origin:admin.origin,'X-CSRF-Token':csrf},
      data:{epoch,version,qr,history,simulation,days,basis,drafts:false,pendingDrafts:1}})
    assert.equal(stale.status(),409,await stale.text())
    assert.equal((await (await admin.get('system/settings')).json()).drafts,true)
    await toggle.click()
    const dialog=admin.page.getByRole('alertdialog')
    await dialog.getByText(/2 yêu cầu đang chờ/).waitFor()
    await capture(admin.page,'740-tat',dialog)
    await admin.page.keyboard.press('Escape')
    assert.equal(await toggle.getAttribute('aria-checked'),'true')
    await toggle.click()
    await confirm(admin,'Tắt chức năng')
    await admin.page.getByRole('switch',{name:'Nháp qua Hồ sơ',checked:false}).waitFor()
    await capture(admin.page,'740-con-viec',toggle)
    const now=await read(a)
    assert.deepEqual(now.draftRecipients,[])
    assert.equal(now.configVersion,now.bookDraft.configVersion)
    assert.notEqual(now.configVersion,state.configVersion)
    assert.equal((await (await admin.get('system/settings')).json()).version,version+1)
    await click(a,'Cập nhật danh sách')
    await click(a,'Chọn lại danh mục')
    assert.equal(await page.getByLabel('Nhận định của bác sĩ').inputValue(),'Khám thử tại bàn')
    console.info('POS-24 · Từ chối khi số việc khác, hủy không đổi, xác nhận một lần, ngừng giao mới')
  }
  await showStation(duty.page)
  await task.waitFor()
  await capture(duty.page,'729-hang-cho',task)
  await task.tap()
  const signed=duty.page.getByRole('checkbox',{name:/Đã đối chiếu sổ ký/})
  await signed.waitFor()
  assert.equal(await button(duty,'Ký chỉ định').count(),0)
  assert.ok(await button(duty,'Gửi bác sĩ').isDisabled())
  assert.equal(await duty.page.getByLabel('Tổng số buổi').isEditable(),false)
  await button(duty,'Bỏ Cứu').tap()
  await duty.page.getByLabel('Thêm thủ thuật').tap()
  await duty.page.getByRole('combobox',{name:'Tìm trong danh sách'}).fill('xoa bop')
  await duty.page.getByRole('listbox').getByRole('option',{name:'Xoa bóp'}).tap()
  await button(duty,'Sổ chưa rõ').tap()
  const unclear=duty.page.getByLabel('Điểm cần làm rõ')
  assert.ok(await button(duty,'Trả bác sĩ xác minh').isDisabled())
  await unclear.fill('Chưa đọc rõ thủ thuật thứ hai.')
  await capture(duty.page,'729-chua-ro',unclear)
  await button(duty,'Quay lại bản nháp').tap()
  await signed.check()
  await capture(duty.page,'729-nhap',signed.locator('..'))
  await click(duty,'Gửi bác sĩ')
  if (process.argv.includes('--book-reassign')) {
    const { checkBookTransfer } = await import('./book-reassignment.mjs')
    return checkBookTransfer({ a, button, click, confirm, station, id, fixture, duty, task, submitDraft })
  }
  await submitDraft(duty,'Gửi bác sĩ')
  await task.waitFor({state:'hidden'})
  assert.equal((await duty.get('flow/'+id)).status(),404)
  if(secondId){
    assert.equal((await settings()).pendingDrafts,1)
    const secondTask=duty.page.getByRole('button',{name:/CF7-02/})
    await secondTask.tap()
    await signed.check()
    await click(duty,'Gửi bác sĩ')
    await submitDraft(duty,'Gửi bác sĩ',secondId)
    await secondTask.waitFor({state:'hidden'})
    assert.equal((await settings()).pendingDrafts,0)
    const results=await fixture.pool.query(`SELECT status,version FROM visit_order_drafts WHERE current_version AND visit_id=ANY($1::uuid[])`,[[id,secondId]])
    assert.deepEqual(results.rows,[{status:'SUBMITTED',version:2},{status:'SUBMITTED',version:2}])
    console.info('POS-24-S1 · Nháp chờ 2 → 1 → 0, hai bác sĩ, không ký thay')
  }
  await showStation(page)
  const table=page.getByRole('table',{name:'Đối chiếu theo sổ'})
  await table.getByRole('row',{name:/Bỏ thủ thuật.*Cứu/}).waitFor()
  await table.getByRole('row',{name:/Thêm thủ thuật.*Xoa bóp/}).waitFor()
  assert.equal((await board()).visits.find(v=>v.visitId===id).bed,null)
  await page.getByText(/thay đổi cần đối chiếu/).first().waitFor()
  assert.match(await table.innerText(),/Xoa bóp.*phút/)
  if(process.argv.includes('--switch-drafts')){
    const check=button(a,'Đã đối chiếu lượt khám')
    if(await check.isVisible())await check.click()
    assert.equal(await button(a,'Nhờ Hồ sơ nhập').count(),0)
    assert.equal(await page.getByLabel('Nhận định của bác sĩ').inputValue(),'Khám thử tại bàn')
  }
  await capture(page,'729-doi-chieu',table)
  const measure = process.argv.includes('--measure-book') && await measureActions(page, 'book')
  const scopeName=temporary?'Chỉ buổi này':'Từ buổi này đến hết đợt'
  const choices=page.getByRole('group',{name:'Áp dụng bản nháp'})
  assert.ok(await button(a,'Ký chỉ định').isDisabled())
  await capture(page,'729-pham-vi',choices)
  await choices.getByRole('button',{ name:scopeName, exact:true }).click()
  const scope=page.getByRole('radio',{name:scopeName,exact:true})
  assert.ok(await scope.isChecked())
  assert.equal(await page.getByRole('alertdialog').count(),0)
  if(!measure){
    const other=page.getByRole('radio',{name:temporary?'Từ buổi này đến hết đợt':'Chỉ buổi này',exact:true})
    await other.check()
    assert.ok(!await scope.isChecked())
    await scope.check()
  }
  await capture(page,temporary?'729-mot-buoi':'729-ca-dot',page.getByRole('group',{name:'Áp dụng chỉ định'}))
  await click(a,'Ký chỉ định')
  const dialog=page.getByRole('alertdialog')
  await page.getByRole('alertdialog',{name:temporary?'Ký riêng buổi này?':'Ký đến hết đợt?'}).waitFor()
  assert.match(await dialog.innerText(),temporary?/Chỉ áp dụng cho buổi này/:/Áp dụng từ buổi này đến hết đợt/)
  await capture(page,temporary?'729-ky-buoi':'729-ky-dot',dialog)
  const [response]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/confirm-order')),
    confirm(a,temporary?'Ký riêng buổi này':'Ký đến hết đợt')])
  assert.equal(response.status(),200,await response.text())
  if(measure) await measure(3,1)
  const value=(await response.json()).value
  assert.equal(value.total,10)
  const db=fixture.pool
  const signedRow=(await db.query(`SELECT v.patient_id AS "patientId",v.course_id AS "courseId",o.id,o.clinical_review->>'draftVersion' AS version,o.clinical_review->'orderScope' AS scope
    FROM visits v JOIN treatment_orders o ON o.visit_id=v.id WHERE v.id=$1`,[id])).rows[0]
  assert.equal(signedRow.version,'2')
  assert.deepEqual(signedRow.scope,{...state.orderBase,duration:temporary?'VISIT':'COURSE'})
  // Stand in for the end of the visit. Read the real next-book query against the saved version.
  await db.query("UPDATE visits SET status='COMPLETED' WHERE id=$1",[id])
  const repo=new PgFlow(()=>db)
  const next=await repo.lastOrder(null,{...signedRow,visitId:null})
  assert.equal(next?.orderId,temporary?state.orderBase.orderId:signedRow.id)
  if(temporary){
    await db.query('UPDATE treatment_orders SET version=version+1 WHERE id=$1',[next.orderId])
    assert.equal(await repo.lastOrder(null,{...signedRow,visitId:null}),null)
  }
  console.info('POS-08 · đúng người, đúng sổ, thêm Xoa bóp, bỏ Cứu, chỉ ký bản hiện hành, buổi kế dùng '+(temporary?'A':'B'))
}
