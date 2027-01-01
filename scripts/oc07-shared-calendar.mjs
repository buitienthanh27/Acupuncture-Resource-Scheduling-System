import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { request } from 'playwright-core'
import { PgUnitOfWork } from '../dist/backend/infrastructure/database/pg-unit-of-work.js'
import { PgClinicalReader } from '../dist/backend/infrastructure/repositories/clinical/scheduling.js'
import { sandbox } from './demo/database.mjs'
import { startLocalWeb } from './web.mjs'
import { rehearseRemainder } from './demo/remainder.mjs'

// Each rehearsal owns a new synthetic dataset. No reset of a running demonstration.
async function rehearse(scenario) {
  const drill=scenario==='three-periods'?(await import('./demo/three-periods.mjs')).threePeriods():null
  const db=await sandbox()
  const app=await startLocalWeb({port:0,dispatch:true,createDb:async()=>db,...drill?.policies})
  const clients=[]
  const sql=async(query,args=[])=>(await db.pool.query(query,args)).rows
  async function station(username,position) {
    const client=await request.newContext({baseURL:app.origin+'/api/v1/',extraHTTPHeaders:{Origin:app.origin}})
    clients.push(client)
    const login=await client.post('auth/login',{data:{username,position,password:app.password}})
    assert.equal(login.status(),200)
    const {csrfToken}=await login.json()
    const read=async(id='')=>{
      const res=await client.get(id?'flow/'+id:'flow')
      assert.equal(res.status(),200)
      return res.json()
    }
    const post=(path,data,key=randomUUID())=>client.post(path,{headers:{'X-CSRF-Token':csrfToken,'Idempotency-Key':key},data})
    const send=async(command,key,state)=>{
      const {epoch,configVersion}=state??await read()
      return post(command.action==='ASSIGN_EXAM'?'visits/'+command.visitId+'/assign-examiner':'flow',
        {expectedRecoveryEpoch:epoch,expectedConfigVersion:configVersion,command},key)
    }
    const valueResponse = (from, to) => client.get('reports/services', { params: { from, to } })
    const values = async (from, to) => {
      const res = await valueResponse(from, to)
      assert.equal(res.status(), 200)
      return (await res.json()).report
    }
    return {read,send,post,values,valueResponse,storage:()=>client.storageState()}
  }
  try {
    const visits=await sql('SELECT p.internal_code,v.id FROM visits v JOIN patients p ON v.patient_id=p.id')
    const id=n=>visits.find(v=>v.internal_code==='CF7-'+String(n).padStart(2,'0')).id
    const [{doctor}]=await sql("SELECT id AS doctor FROM employees WHERE code='CF7-D2'")
    const [a,b]=await Promise.all([station('dispatch','DISPATCH'),station('proxy','DISPATCH')])
    // Load both sessions before collecting a common revision. Startup can flag the overdue demo step.
    await Promise.all([a.read(),b.read()])
    if(drill)return await drill.run({db,station,sql,id,a,b})
    if (scenario === 'handoffs') return await (await import('./demo/handoff-values.mjs')).checkHandoffs(db, station)
    if(scenario==='p1')return await (await import('./demo/p1-workflow.mjs')).reviewP1({station,sql,id,a,b,origin:app.origin})
    if(scenario==='remainder')return await rehearseRemainder({station,sql,id,a,b})
    const target=async n=>{
      const {visitVersion,examVersion}=await b.read(id(n))
      return {action:'ASSIGN_EXAM',examinerId:doctor,visitId:id(n),visitVersion,examVersion}
    }
    const group=({revision,proposal})=>({action:'ALLOCATE',revision,proposal})
    const sessions=async()=>sql('SELECT visit_id FROM treatment_sessions WHERE visit_id=ANY($1::uuid[])',[[6,7,8,9,10].map(id)])
    const assigned=async()=>sql(`SELECT visit_id FROM initial_examinations WHERE examiner_employee_id=$1
      AND exam_desk_id IS NOT NULL AND status IN ('WAITING','IN_PROGRESS')`,[doctor])
    if(scenario==='stale-group'){
      await db.pool.query(`
        UPDATE machines SET admin_status='ACTIVE' WHERE code='M08';
        UPDATE employee_work_windows SET starts_at=now()-interval '5 minutes',ends_at=now()+interval '58 minutes'
          WHERE employee_id=(SELECT id FROM employees WHERE code='CF7-T4');
        UPDATE employee_qualifications SET employee_id=(SELECT id FROM employees WHERE code='CF7-T4')
          WHERE employee_id=(SELECT id FROM employees WHERE code='CF7-T2')
            AND procedure_id=(SELECT id FROM procedures WHERE code='MASSAGE');
        UPDATE visit_work_assignments SET status='DONE',ended_at=clock_timestamp() WHERE position='GUIDE'
          AND visit_id=(SELECT v.id FROM visits v JOIN patients p ON p.id=v.patient_id WHERE p.internal_code='CF7-09');
        UPDATE visits SET bp_measured_at=now(),bp_recorded_at=now(),bp_actor_id=u.id,bp_employee_id=u.employee_id
          FROM users u WHERE u.username='nurse' AND patient_id=(SELECT id FROM patients WHERE internal_code='CF7-10')`)
      const state=await a.read()
      assert.equal((await b.read()).plan.revision,state.plan.revision)
      const {immediate,future,revision}=state.plan
      assert.deepEqual([immediate.length,future.length],[3,2])
      const {bed,visit}=immediate.find(p=>p.visit===id(6))
      const choice={visit,bed,employee:null,machine:null,monitor:null,mover:null,closer:null}
      const preview=await b.post('flow/manual-preview',{revision,choice})
      assert.equal(preview.status(),200,await preview.text())
      const manual={action:'MANUAL',revision,choice,proposal:(await preview.json()).proposal,reason:'Kiểm hai quầy'}
      const key=randomUUID()
      const first=await b.send(manual,key,state)
      assert.equal(first.status(),200,await first.text())
      assert.equal((await a.send(group(state.plan),randomUUID(),state)).status(),409)
      const replay=await b.send(manual,key,state)
      assert.equal(replay.status(),200)
      assert.deepEqual(await replay.json(),await first.json())
      assert.deepEqual(await sessions(),[{visit_id:visit}])
      assert.deepEqual(await sql('SELECT bed_id FROM treatment_sessions WHERE visit_id=$1',[visit]),[{bed_id:bed}])
      return
    }
    if(scenario==='original-end'){
      const before=await a.read()
      const minute=60000
      // 18 minutes of direct work fit. Cleanup does not fit in the original shift.
      const end=Math.floor(Date.now()/minute)*minute+19*minute
      await sql(`UPDATE clinic_operational_state SET active_window_snapshot=active_window_snapshot||
        jsonb_build_object('originalEnd',$1::bigint)`,[end])
      const limited=await a.read()
      assert.ok(![...limited.plan.immediate,...limited.plan.future].some(p=>p.visit===id(6)))
      assert.equal((await a.send(group(before.plan),randomUUID(),before)).status(),409)
      assert.deepEqual(await sessions(),[])
      const tech=await station('doctor2','TECHNICIAN')
      const saved=await tech.post('shift/current',{action:'MY_HOURS',windowKey:before.windowKey,start:end-20*minute,
        end:before.end,expectedRecoveryEpoch:before.epoch,expectedConfigVersion:before.configVersion})
      assert.equal(saved.status(),200,await saved.text())
      const extended=await a.read()
      assert.ok(extended.plan.immediate.some(p=>p.visit===id(6)))
      assert.equal((await a.send(group(extended.plan),randomUUID(),extended)).status(),200)
      assert.ok((await sessions()).some(x=>x.visit_id===id(6)))
      return
    }
    if(scenario==='two-desks'){
      await sql("INSERT INTO beds(id,code,display_name,station_kind) VALUES(uuidv4(),'EXAM-TWO','Bàn mẫu 2','EXAM_DESK')")
      const desks=(await a.read()).desks
      assert.ok(desks.length>=2)
      const commands=await Promise.all([1,2].map(target))
      const results=await Promise.all([a,b].map((client,i)=>client.send({...commands[i],deskId:desks[i].id})))
      assert.deepEqual(results.map(r=>r.status()).sort(),[200,409])
      assert.equal((await assigned()).length,1)
      assert.equal((await sql("SELECT id FROM initial_examinations WHERE actual_started_at IS NOT NULL")).length,0)
      assert.equal((await sql("SELECT id FROM resource_reservations WHERE initial_exam_id IS NOT NULL AND status='ACTIVE'")).length,2)
      return
    }
    const monitor=scenario.startsWith('monitor')
    if(monitor){
      // D2 is the only monitor, T2 can set up and close. The two direct steps stay free.
      await db.pool.query(`
        UPDATE visits v SET bp_measured_at=NULL,bp_recorded_at=NULL,bp_actor_id=NULL,bp_employee_id=NULL
          FROM patients p WHERE v.patient_id=p.id AND p.internal_code IN ('CF7-06','CF7-07');
        UPDATE machines SET admin_status='ACTIVE' WHERE code='M08';
        UPDATE employee_qualifications SET can_monitor=false WHERE can_perform_setup AND
          procedure_id=(SELECT id FROM procedures WHERE code='ELECTRO_ACUPUNCTURE');
        UPDATE employees SET max_concurrent_monitored_beds=1,monitor_limit_approved_at=now(),
          monitor_limit_approved_by=(SELECT id FROM users WHERE username='owner') WHERE code='CF7-D2';
        INSERT INTO employee_qualifications(employee_id,procedure_id,can_monitor,approved_by_user_id,approved_at,valid_from)
          SELECT e.id,p.id,true,u.id,now()-interval '1 day',now()-interval '1 day'
          FROM employees e CROSS JOIN procedures p CROSS JOIN users u
          WHERE e.code='CF7-D2' AND p.code='ELECTRO_ACUPUNCTURE' AND u.username='owner'`)
    }
    const job=monitor?id(8):id(6)
    const state=await a.read()
    const {plan}=state
    const part=plan.immediate.find(p=>p.visit===job)?.parts.find(p=>p.kind===(monitor?'MACHINE_RUN':'DIRECT'))
    assert.equal(part?.employee,doctor,'Expected D2 to be available for '+scenario+' '+JSON.stringify({
      future:plan.future.length,skipped:plan.skipped.map(x=>x.reason),now:plan.immediate.map(x=>x.parts.map(p=>p.kind))}))
    const key=randomUUID()
    const allocate=()=>a.send(group(plan),key,state)
    const exam=await target(2)
    if(scenario.endsWith('exam-first')){
      assert.equal((await b.send(exam)).status(),200)
      assert.equal((await allocate()).status(),409)
      assert.deepEqual(await sessions(),[])
      const reader=new PgUnitOfWork(db.pool)
      const holds=new PgClinicalReader(reader.resolve)
      const readClaims=()=>reader.run(tx=>holds.holds(tx,Date.now()))
      const booked=await readClaims()
      assert.ok(booked.some(h=>h.id===doctor && h.examination && h.phase==='PLANNED'))
      const [{exam_desk_id:desk}]=await sql('SELECT exam_desk_id FROM initial_examinations WHERE visit_id=$1',[exam.visitId])
      assert.ok(booked.some(h=>h.id===desk && h.kind==='EXAM_DESK' && h.phase==='PLANNED'))
      const examiner=await station('doctor2','DOCTOR')
      const {visitVersion,examVersion}=await examiner.read(exam.visitId)
      assert.equal((await examiner.send({action:'START_EXAM',visitId:exam.visitId,visitVersion,examVersion})).status(),200)
      assert.ok((await readClaims()).some(h=>h.id===doctor && h.examination && h.phase==='ACTUAL' && h.end===null))
      const next=(await a.read()).plan
      assert.ok(![...next.immediate,...next.future].some(x=>x.visit===job))
      return
    }
    const [placed,paired]=scenario==='race'?await Promise.all([allocate(),b.send(exam,randomUUID(),state)]):[await allocate(),await b.send(exam)]
    assert.deepEqual([placed.status(),paired.status()].sort(),[200,409])
    if(placed.status()===200){
      assert.equal((await assigned()).length,0)
      const retry=await allocate()
      assert.equal(retry.status(),200)
      assert.deepEqual(await retry.json(),await placed.json())
      assert.deepEqual((await sessions()).map(s=>s.visit_id).sort(),plan.immediate.map(p=>p.visit).sort())
    }else{
      assert.equal(scenario,'race')
      assert.equal((await assigned()).length,1)
      assert.deepEqual(await sessions(),[])
    }
  } finally {
    try {await Promise.all(clients.map(c=>c.dispose()))} finally {await app.close()}
  }
}

const selected = ['handoffs', 'p1', 'three-periods', 'remainder'].find((key) => process.argv.includes('--' + key))
const scenarios = selected ? [selected] : [
  'stale-group', 'original-end', 'two-desks', 'direct-exam-first', 'direct-treatment-first',
  'monitor-exam-first', 'monitor-treatment-first', 'race'
]
for (const scenario of scenarios) {
  await rehearse(scenario)
  console.log('OC-07 · '+scenario+' OK')
}
