import assert from 'node:assert/strict'
import { showStation } from './browser.mjs'

export async function seedDualClinician({pool}) {
  await pool.query(`
    WITH prior AS (UPDATE scheduling_policies SET ended_at=now(),is_active=false WHERE is_active RETURNING *)
    INSERT INTO scheduling_policies SELECT (jsonb_populate_record(NULL::scheduling_policies,to_jsonb(prior)||
      jsonb_build_object('id',uuidv4(),'version_no',version_no+1,'ended_at',NULL,'is_active',true,
        'approved_at',now(),'staff_transition_minutes',0))).* FROM prior;
    UPDATE employees d SET can_treat_on_bed=true,accepts_treatment=true,
      max_concurrent_monitored_beds=t.max_concurrent_monitored_beds,
      monitor_limit_approved_by=t.monitor_limit_approved_by,monitor_limit_approved_at=t.monitor_limit_approved_at
    FROM employees t WHERE d.code='CF7-D1' AND t.code='CF7-T2';
    UPDATE employees SET accepts_treatment=false WHERE code='CF7-T2';
    INSERT INTO user_positions(user_id,position,employee_id,granted_by)
    SELECT u.id,'TECHNICIAN',u.employee_id,o.id FROM users u CROSS JOIN users o
    WHERE u.username='doctor' AND o.username='owner';
    INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,can_monitor,
      can_perform_setup,can_perform_closeout,approved_by_user_id,approved_at,valid_from)
    SELECT d.id,q.procedure_id,q.can_perform_direct,q.can_monitor,q.can_perform_setup,q.can_perform_closeout,
      q.approved_by_user_id,q.approved_at,q.valid_from
    FROM employee_qualifications q JOIN employees t ON t.id=q.employee_id CROSS JOIN employees d
    WHERE d.code='CF7-D1' AND t.code='CF7-T2';
  `)
  return (await pool.query("SELECT employee_id FROM users WHERE username='doctor'")).rows[0].employee_id
}

export async function exerciseSelfResume({fixture,station,c,id,employee,read,write,click,confirm,patient,step,board,layout}) {
  const recorder=await station(1)
  await recorder.login('proxy','DISPATCH')
  const current=await read(c)
  const setup=current.steps.find(s=>s.kind==='SETUP_DIRECT')
  const reported={action:'PROXY_COMPLETE',visitId:id,sessionVersion:current.sessionVersion,
    stepId:setup.id,employeeId:employee,effectiveAt:Date.now(),reason:'Đối chiếu công đoạn mẫu',source:'STAFF_REPORT'}
  const receipt=await write(recorder,await board(),reported)
  assert.equal(receipt.status(),200,await receipt.text())
  const {rows}=await fixture.pool.query(`
    SELECT u.username,a.after_state FROM audit_logs a JOIN users u ON u.id=a.actor_user_id
    WHERE a.entity_id=$1 AND a.action_code='WEB_PROXY_COMPLETE'`,[id])
  assert.deepEqual(rows.map(r=>[r.username,r.after_state.employeeId,r.after_state.stepId]),[['proxy',employee,setup.id]])
  await showStation(c.page)
  await step('Bắt đầu Chạy máy')
  await click(c,'Thêm thao tác')
  await click(c,'Dừng máy')
  await confirm(c,'Tạm dừng')
  await c.page.getByText('Chờ bác sĩ duyệt',{exact:true}).first().waitFor()

  // Sign in at a fresh workstation using the doctor's position instead of Technician.
  const nextDesk=await station(1)
  await nextDesk.login('doctor','DOCTOR')
  await patient(nextDesk).click()
  const before=await read(nextDesk)
  const paused=before.steps.find(s=>s.kind==='MACHINE_RUN')
  assert.ok(paused.pauseId)
  assert.equal(paused.status,'PAUSED')
  assert.equal(paused.resumeApproved,false)
  await nextDesk.page.getByText('Người đã thực hiện công đoạn này không thể tự duyệt chạy lại.').waitFor()
  assert.equal(await nextDesk.page.getByRole('button',{name:'Duyệt chạy lại máy',exact:true}).count(),0)
  assert.equal(await nextDesk.page.getByLabel('Căn cứ cho phép chạy lại').count(),0)
  await layout(nextDesk,'tu-duyet-chay-lai')
  const snapshot=async()=>{
    const {rows}=await fixture.pool.query(`
      SELECT t.id,t.version,t.status,t.dispatch_explanation,t.bed_id,p.status AS step_status,p.effective_segments,
        (SELECT jsonb_agg(to_jsonb(r) ORDER BY r.id) FROM resource_reservations r WHERE r.session_id=t.id) AS reservations
      FROM treatment_sessions t JOIN treatment_session_steps p ON p.session_id=t.id
      WHERE t.visit_id=$1 AND p.id=$2`,[id,paused.id])
    return rows
  }
  const prior=await snapshot()
  assert.equal(prior.length,1)
  for(const kind of ['BED','MACHINE']){
    assert.ok(prior[0].reservations.some(r=>r.resource_kind===kind&&r.status!=='RELEASED'))
  }
  const denied=await write(nextDesk,before,{action:'APPROVE_RESUME',visitId:id,stepId:paused.id,
    pauseId:paused.pauseId,sessionVersion:before.sessionVersion,source:'Thử tự duyệt từ trạm khác'})
  assert.equal(denied.status(),403,await denied.text())
  assert.equal((await denied.json()).error.code,'FORBIDDEN')
  assert.deepEqual(await snapshot(),prior)
  const stillHeld=(await board()).visits.find(v=>v.visitId===id)
  assert.equal(stillHeld.bed,before.bedId)
  assert.equal(stillHeld.phases.find(s=>s.id===paused.id).status,'PAUSED')
  console.info('POS-14-S3 · Quầy ghi thay đúng người. Bàn khám ở phiên khác ẩn nút, API trả 403 và giữ nguyên giường, pha và lịch sử')
}
