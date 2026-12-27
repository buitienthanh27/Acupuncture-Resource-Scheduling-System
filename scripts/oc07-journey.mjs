// POS-02/03/04/05. One visit from an empty clinic queue, through real HTTPS endpoints.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import {Pool} from 'pg'
import {call,certificates,hostConfig} from '../tests/web-certificates.ts'
import {composeWebAccess} from '../dist/backend/bootstrap/web-access.js'
import {startWebHost} from '../dist/backend/bootstrap/web-host.js'
import {secrets} from '../dist/backend/infrastructure/security/argon.js'
import {PgUnitOfWork} from '../dist/backend/infrastructure/database/pg-unit-of-work.js'
import {sandbox} from './demo/database.mjs'
import {seedPositions} from './demo/positions.mjs'

const db=await sandbox()
const runtime=new Pool(db.restricted.db)
const config={...hostConfig,datasetId:db.datasetId}
const password=randomUUID(),admin=secrets.digest(randomUUID())
let host,web
const sql=async(query,values)=>(await db.pool.query(query,values)).rows
const base={'X-ClinicFlow-Dataset':db.datasetId,'X-ClinicFlow-Protocol':'1'}
async function setup(){
  await sql(`INSERT INTO users (id,username,display_name,password_hash,must_change_password)
    VALUES(uuidv4(),'owner','Chủ mẫu',$1,false)`,[await secrets.hash(password)])
  await sql("INSERT INTO user_roles(user_id,role_code) SELECT id,'OWNER' FROM users WHERE username='owner'")
  await seedPositions(db,false,false,{emptyQueue:true})
  await sql(`UPDATE employee_qualifications SET can_perform_setup=true,can_perform_closeout=true
     WHERE employee_id IN (SELECT id FROM employees WHERE code IN ('CF7-T1','CF7-T2'));
    UPDATE employees SET max_concurrent_monitored_beds=1,monitor_limit_approved_by=(SELECT id FROM users WHERE username='owner'),
      monitor_limit_approved_at=now() WHERE code='CF7-T1';
    WITH prior AS (UPDATE scheduling_policies SET ended_at=now(),is_active=false WHERE is_active RETURNING *)
    INSERT INTO scheduling_policies SELECT (jsonb_populate_record(NULL::scheduling_policies,to_jsonb(prior)||
      jsonb_build_object('id',uuidv4(),'version_no',version_no+1,'ended_at',NULL,'is_active',true,
        'approved_at',now(),'staff_transition_minutes',0,'bed_cleanup_turnover_minutes',1))).* FROM prior`)
  await sql(`INSERT INTO user_sessions(id,recovery_epoch,user_id,token_sha256,expires_at)
    SELECT uuidv4(),$1,id,$2,clock_timestamp()+interval '1 hour' FROM users WHERE username='owner'`,[db.epoch,admin])
  assert.equal((await sql('SELECT id FROM visits')).length,0)
  const tls=await certificates()
  web=composeWebAccess(new PgUnitOfWork(runtime),config,{failureLimit:5,cooldownMs:60000,attemptsPerMinute:20})
  host=await startWebHost(config,tls.server,web.app)
  return async(username,position)=>{
    const peer=await tls.issue(username+'.test')
    await web.administration.register.execute(admin,peer.fingerprint,Date.now()+3600000)
    const login=await call(host.port,peer,'/api/v1/auth/login',base,{username,password,position})
    assert.equal(login.status,200,username)
    const session={Cookie:login.headers['set-cookie'][0].split(';')[0],'X-CSRF-Token':JSON.parse(login.text).csrfToken}
    return async(path,body,status=200,key=randomUUID())=>{
      const res=await call(host.port,peer,'/api/v1/'+path,{...base,...session,'Idempotency-Key':key},body)
      const json=res.text?JSON.parse(res.text):{}
      assert.equal(res.headers['cache-control'],'no-store')
      assert.equal(res.status,status,[username,path.split('/')[0],body?.command?.action??body?.action,json.error?.code].join(' '))
      return json
    }
  }
}

async function journey(login){
  const reception=await login('nurse','RECEPTION'),desk=await login('dispatch','DISPATCH')
  const state=await reception('flow')
  const stamp={expectedRecoveryEpoch:state.epoch,expectedConfigVersion:state.configVersion}
  const send=(actor,command,path='flow',status=200,key)=>actor(path,{...stamp,command},status,key)
  const name='Trùng tên kiểm thử'
  const create=async code=>(await send(reception,{action:'CREATE_PATIENT',internalCode:code,displayName:name,birthYear:1992})).value
  const first=await create('TEST-A'),patient=await create('TEST-B')
  const list=await reception('patients/lookup',{term:name})
  assert.deepEqual(list.map(p=>p.id).sort(),[patient.id,first.id].sort())
  const selected=list.find(p=>p.internalCode==='TEST-B')
  assert.equal(selected.id,patient.id)
  const input={action:'CHECK_IN',patientId:selected.id,patientVersion:selected.version,
    courseId:null,courseVersion:null,windowKey:state.windowKey,present:true}
  const key=randomUUID()
  const arrived=await send(reception,input,'flow',200,key)
  const {visitId}=arrived.value
  assert.deepEqual(await send(reception,input,'flow',200,key),arrived)
  const detail=(actor,status)=>actor('flow/'+visitId,undefined,status)
  const [{username}]=await sql(`SELECT username FROM users u JOIN initial_examinations e
    ON e.examiner_employee_id=u.employee_id WHERE e.visit_id=$1`,[visitId])
  const doctor=await login(username,'DOCTOR')
  const other=await login(username==='doctor'?'doctor2':'doctor','DOCTOR')
  await detail(other,404)
  const own=(await doctor('worklist')).items
  assert.equal(own.length,1)
  assert.equal(own[0].visitId,visitId)
  assert.equal(own[0].patientCode,'TEST-B')
  await reception('visits/'+visitId+'/measurement',{...stamp,version:(await detail(reception)).visitVersion,confirmed:true})
  const exam=async()=>{
    const {visitVersion,examVersion}=await detail(doctor)
    return {visitId,visitVersion,examVersion}
  }
  await send(doctor,{action:'START_EXAM',...await exam()})
  const {options}=await detail(doctor)
  const order={action:'SIGN_ORDER',...await exam(),result:'Kết quả mẫu',diagnosisId:options.diagnoses[0].id,
    packageId:options.packages.find(p=>p.code==='PKG_E').id,historyRevision:options.historyRevision,total:1,source:'Sổ mẫu'}
  await send(doctor,order,'visits/'+visitId+'/confirm-order')
  const {courseId}=await detail(doctor)
  const holds=await sql(`SELECT upper(occupied_range)=work_ended_at+
      (CASE WHEN resource_kind='STAFF_DIRECT' THEN e.result_snapshot->>'staffBuffer'
        ELSE e.result_snapshot->>'deskBuffer' END)::int * interval '1 minute' AS buffered
    FROM resource_reservations r JOIN initial_examinations e ON e.id=r.initial_exam_id
    WHERE e.visit_id=$1 AND reservation_phase='ACTUAL'`,[visitId])
  assert.equal(holds.length,2)
  assert.ok(holds.every(h=>h.buffered))
  console.info('8.14 · correct namesake, one arrival, BP, assigned doctor only, exam holds and signed order OK')
  const guide=await login('guide','GUIDE')
  const directory=await desk('referrals')
  const guideId=directory.targets.find(t=>t.name==='Hướng dẫn').id
  const revision={...stamp,visitVersion:(await detail(desk)).visitVersion}
  const route='visits/'+visitId+'/referrals'
  const ref=({id,version})=>({id,version})
  const assignment=await desk(route,{...revision,action:'ASSIGN_GUIDE',recipientId:guideId,current:null})
  const started=await guide(route,{...revision,action:'START_GUIDE',current:ref(assignment.value)})
  assert.ok(!(await desk('flow')).plan?.immediate.some(p=>p.visit===visitId))
  await guide(route,{...revision,action:'FINISH_GUIDE',current:ref(started.value)})
  const {plan}=await desk('flow')
  const proposal=plan.immediate.find(p=>p.visit===visitId)
  assert.ok(proposal,'No immediate bed after handover: '+plan.skipped.map(p=>p.reason))
  assert.deepEqual(proposal.parts.map(p=>p.kind),['SETUP_DIRECT','MACHINE_RUN','CLOSEOUT'])
  assert.equal(new Set(proposal.parts.map(p=>p.employee)).size,1)
  await send(desk,{action:'ALLOCATE',revision:plan.revision,proposal:plan.proposal})
  const staff=await sql("SELECT username,employee_id FROM users WHERE username IN ('tech','tech2')")
  const from=staff.find(s=>s.employee_id===proposal.parts[0].employee)
  const to=staff.find(s=>s!==from)
  const one=await login(from.username,'TECHNICIAN'),two=await login(to.username,'TECHNICIAN')
  const {steps}=await detail(one)
  const session=async(actor,action,step)=>({action,visitId,sessionVersion:(await detail(actor)).sessionVersion,
    ...(step?{stepId:step.id}:{}),...(action==='COMPLETE_STEP'?{earlyReason:'Kết thúc sớm trong kiểm thử'}:{})})
  await send(one,await session(one,'BED_CONTACT'))
  for(const step of steps.slice(0,2)){
    await send(one,await session(one,'START_STEP',step))
    await send(one,await session(one,'COMPLETE_STEP',step))
  }
  const close=steps[2]
  await send(one,await session(one,'START_STEP',close))
  const stale=await session(one,'COMPLETE_STEP',close)
  const handoff={...await session(desk,'HANDOFF',close),recipientId:to.employee_id,reason:'Bàn giao mẫu'}
  await send(desk,handoff)
  const denied=await send(one,stale,'flow',404)
  assert.equal(denied.error.code,'WORK_NOT_FOUND')
  const finish=await session(two,'COMPLETE_STEP',close)
  const lastKey=randomUUID()
  const done=await send(two,finish,'flow',200,lastKey)
  assert.deepEqual(await send(two,finish,'flow',200,lastKey),done)
  await send(two,await session(two,'VACATE'))
  const clean=await session(two,'CLEAN')
  await send(two,clean,'flow',409)
  const {cleanAfter}=await detail(two)
  assert.ok(cleanAfter>Date.now()&&cleanAfter-Date.now()<=61000)
  console.info('8.14 · guided, allocated, two performers, old request rejected. Waiting for full cleaning interval.')
  await wait(cleanAfter-Date.now()+250)
  await send(two,clean)
  await records({send,doctor,other,login,detail,visitId,courseId,patient,first,from,to,reception})
}
try{
  await journey(await setup())
}finally{
  web?.events.close()
  await host?.close()
  await runtime.end()
  await db.close()
}

async function records({send,doctor,other,login,detail,visitId,courseId,patient,first,from,to,reception}){
  const checkpoint=async()=>sql(`SELECT c.completed_sessions,b.operational_status,
    o.id,o.version,o.ordered_items,e.confirmed_by_user_id,
    s.id AS step,s.procedure_execution_id,s.actual_started_at,s.actual_ended_at,s.effective_segments
    FROM visits v JOIN treatment_courses c ON c.id=v.course_id AND c.patient_id=v.patient_id
    JOIN treatment_sessions t ON t.visit_id=v.id JOIN beds b ON b.id=t.bed_id
    JOIN treatment_session_steps s ON s.session_id=t.id AND s.status='COMPLETED'
    JOIN treatment_orders o ON o.id=t.order_id AND o.visit_id=v.id
    JOIN initial_examinations e ON e.visit_id=v.id AND e.course_id=c.id
    WHERE v.id=$1 AND v.patient_id=$2 AND c.id=$3 ORDER BY s.actual_started_at`,[visitId,patient.id,courseId])
  const snapshot=await checkpoint()
  assert.equal(snapshot.length,3)
  assert.equal(new Set(snapshot.map(s=>s.procedure_execution_id)).size,1)
  assert.ok(snapshot.every(s=>s.completed_sessions===1&&s.operational_status==='READY'&&s.actual_ended_at>s.actual_started_at))
  assert.deepEqual(snapshot[2].effective_segments.map(s=>s.employeeId),[from.employee_id,to.employee_id])
  assert.equal((await sql('SELECT id FROM visits WHERE patient_id=$1',[first.id])).length,0)
  const course=await detail(doctor)
  const recordRecipient=course.recipients.find(r=>r.name==='Hồ sơ có quyền ra viện').id
  const close={action:'CLOSE_COURSE',visitId,courseId,visitVersion:course.visitVersion,courseVersion:course.courseVersion,
    recordRecipient,decision:'Đủ buổi theo quyết định mẫu'}
  const path='courses/'+courseId+'/'
  await send(doctor,close,path+'close')
  const checker=await login('discharge','RECORDS'),outside=await login('records','RECORDS')
  await detail(outside,404)
  const initial=await detail(checker)
  assert.equal(initial.verified,false)
  const ref={visitId,courseId,visitVersion:initial.visitVersion,recordId:initial.recordId}
  const ask={...ref,recordVersion:initial.recordVersion,action:'REQUEST_DETAIL',reason:'Kiểm lại giấy đã ký'}
  await send(checker,ask,path+'issues')
  const open=await detail(checker)
  assert.ok(open.query?.id&&open.recordVersion>initial.recordVersion)
  const queryId=open.query.id
  const proof={...ref,action:'COMPLETE_RECORD',confirmed:true,recordVersion:open.recordVersion}
  await send(checker,proof,path+'complete-record',409)
  const answer={action:'SUBMIT_DETAIL',visitId,courseId,visitVersion:ref.visitVersion,queryId,reply:'Đã đối chiếu giấy mẫu'}
  const respond=path+'issues/'+queryId+'/resubmit'
  await send(checker,answer,respond,403)
  await send(other,answer,respond,404)
  await send(doctor,answer,respond)
  const reviewed=await detail(checker)
  assert.equal(reviewed.query.reply,answer.reply)
  const verify=path+'issues/'+queryId+'/verify'
  await send(checker,{...proof,queryId,recordVersion:reviewed.recordVersion},verify)
  const waiting=await detail(checker)
  assert.equal(waiting.verified,true)
  assert.equal(waiting.discharged,false)
  const [{day}]=await sql(`SELECT (arrived_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS day
    FROM visits WHERE id=$1`,[visitId])
  const query={patientId:patient.id,visitId,from:day,to:day}
  const history=(actor,params=query,status=200)=>actor('patients/activity',params,status)
  assert.equal((await history(reception)).items[0].discharge,null)
  await history(checker,query,403)
  const discharge={...proof,action:'DISCHARGE',recordVersion:waiting.recordVersion}
  const id=randomUUID()
  const saved=await send(checker,discharge,path+'discharge',200,id)
  assert.equal(saved.value.discharged,true)
  assert.deepEqual(await send(checker,discharge,path+'discharge',200,id),saved)
  await send(checker,discharge,path+'discharge',409)
  await detail(checker,404)
  const [row]=await sql(`SELECT record_completed_by,discharge_recorded_by,
    discharge_recorded_at>=record_completed_at AS valid FROM treatment_courses WHERE id=$1`,[courseId])
  assert.deepEqual(row,{record_completed_by:recordRecipient,discharge_recorded_by:recordRecipient,valid:true})
  assert.deepEqual(await checkpoint(),snapshot)
  const [receipt]=await sql(`SELECT c.course_no AS "courseNo",floor(extract(epoch FROM c.discharge_recorded_at)*1000)::float8 AS "at",
    u.display_name AS "by" FROM treatment_courses c JOIN users u ON u.id=c.discharge_recorded_by WHERE c.id=$1`,[courseId])
  const {items}=await history(reception)
  assert.equal(items.length,1)
  assert.equal(items[0].visitId,visitId)
  assert.deepEqual(items[0].discharge,receipt)
  assert.equal(items[0].procedures.length,1)
  assert.equal(new Set(items[0].procedures[0].participants.map(p=>p.name)).size,2)
  assert.deepEqual((await history(reception,{...query,patientId:first.id})).items,[])
  const events=await sql(`SELECT action_code FROM audit_logs WHERE entity_id=$1
    AND action_code IN ('WEB_COMPLETE_RECORD','WEB_DISCHARGE') ORDER BY occurred_at`,[visitId])
  assert.deepEqual(events.map(r=>r.action_code),['WEB_COMPLETE_RECORD','WEB_DISCHARGE'])
  const lookup=await reception('patients/lookup',{term:'TEST-B'})
  assert.equal(lookup[0].id,patient.id)
  console.info('8.14 · clean bed, clinician closure, wrong recipients denied, returned documentation, one discharge, unchanged order, two employees, three phases and one session OK')
}
