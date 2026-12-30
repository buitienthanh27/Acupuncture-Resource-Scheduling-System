import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'

// Real HTTP sessions on a disposable database. Leave the clock and all safety buffers intact.
export async function rehearseRemainder({station,sql,id,a,b},priorSessions=0){
  const visitId=id(12)
  const doctor=await station('doctor','DOCTOR')
  const wrong=await station('doctor2','DOCTOR')
  const tech=await station('tech3','TECHNICIAN')
  const run=async(client,command,key)=>{
    const r=await client.send({visitId,...command},key)
    assert.equal(r.status(),200,command.action+' '+await r.text())
    return (await r.json()).value
  }
  const change=async(client,command)=>run(client,{sessionVersion:(await client.read(visitId)).sessionVersion,...command})
  const snapshot=async()=> (await sql(`SELECT t.id,t.status,t.version,t.bed_id,t.dispatch_explanation AS info,
    v.status AS visit,c.completed_sessions AS sessions, t.planned_bed_release_at>t.planned_treatment_end_at AS buffered
    FROM treatment_sessions t JOIN visits v ON t.visit_id=v.id JOIN treatment_courses c ON c.id=v.course_id
    WHERE t.visit_id=$1`,[visitId]))[0]
  const old=await tech.read(visitId)
  const stepId=old.steps[0].id
  await change(tech,{action:'START_STEP',stepId})
  const first=await snapshot()
  const readStep=async()=> (await sql('SELECT actual_started_at,procedure_execution_id,assigned_employee_id FROM treatment_session_steps WHERE id=$1',[stepId]))[0]
  const started=await readStep()
  const signed=await doctor.read(visitId)
  const [{version}]=await sql(`SELECT pv.id AS version FROM procedure_versions pv JOIN procedures p ON pv.procedure_id=p.id
    WHERE p.code='ELECTRO_ACUPUNCTURE' AND pv.status='ACTIVE'`)
  assert.ok(signed.methods.some(m=>m.id===version))
  const add={action:'SUPPLEMENT',visitId,sessionVersion:signed.sessionVersion,orderVersion:signed.orderVersion,
    source:'Sổ thử',appendVersionIds:[version]}
  assert.ok([403,404].includes((await wrong.send(add)).status()))
  assert.equal((await a.send(add)).status(),403)
  const key=randomUUID()
  const accepted=await run(doctor,add,key)
  assert.deepEqual(await run(doctor,add,key),accepted)
  assert.equal((await doctor.send(add)).status(),409)
  const proposal=async()=> (await a.read(visitId)).remainder
  assert.equal((await proposal()).status,'WAIT_CURRENT')
  assert.deepEqual(await readStep(),started)
  await change(tech,{action:'COMPLETE_STEP',stepId,earlyReason:'Dữ liệu thử đã đối chiếu'})
  assert.equal((await snapshot()).status,'IN_PROGRESS')
  assert.equal((await snapshot()).bed_id,first.bed_id)
  console.log('POS-29 · doctor, replay, in-flight step and no automatic completion OK')
  for(let n=0;n<75&&(await proposal()).status==='WAIT_CLEANER';n++)await delay(2000)
  assert.equal((await proposal()).status,'WAIT_MACHINE')
  const machine=async active=>sql("UPDATE machines SET admin_status=$1 WHERE code='M08'",[active?'ACTIVE':'MAINTENANCE'])
  await machine(true)
  const ready=await proposal()
  assert.equal(ready.status,'READY',JSON.stringify(ready))
  assert.notEqual(ready.plan.bed,old.bedId)
  const confirm={action:'ASSIGN_REMAINDER',visitId,sessionVersion:(await snapshot()).version,proposal:ready.proposal,
    targetBedId:ready.plan.bed,transferred:true,reason:'Bàn giao thực tế, bắt đầu vệ sinh giường cũ'}
  await machine(false)
  assert.equal((await a.send(confirm)).status(),409)
  assert.equal((await snapshot()).bed_id,old.bedId)
  await machine(true)
  confirm.proposal=(await proposal()).proposal
  assert.ok(!(await a.send({...confirm,transferred:false})).ok())
  assert.equal(ready.holdMinutes,undefined)
  const hold=async()=>({...confirm,operation:'HOLD',transferred:false,sessionVersion:(await snapshot()).version,proposal:(await proposal()).proposal})
  assert.ok(!(await a.send(await hold())).ok())
  await sql("UPDATE clinic_operational_state SET operating_calendar=jsonb_set(operating_calendar,'{transferHoldMinutes}','3'),calendar_version=calendar_version+1")
  const occupied=()=>sql(`SELECT resource_kind, resource_id FROM resource_reservations WHERE session_id=$1
    AND reservation_phase='PLANNED' AND status='ACTIVE' AND upper(occupied_range)>clock_timestamp() AND session_step_id IS NULL`,[first.id])
  const heldCommand=async(operation)=>({...confirm,sessionVersion:(await snapshot()).version,proposal:(await proposal()).proposal,
    transferred:!operation,...(operation?{operation}:{})})
  const initial=await hold()
  const once=randomUUID()
  const receipt=await run(a,initial,once)
  assert.deepEqual(await run(a,initial,once),receipt)
  assert.equal(receipt.expiresAt-receipt.at,180000)
  assert.ok(!(await a.send(await heldCommand())).ok())
  assert.ok(!(await tech.send(await heldCommand('BEGIN'))).ok())
  await run(b,await heldCommand('CANCEL'))
  assert.equal((await occupied()).length,0)
  await run(a,await hold())
  const late=await heldCommand('BEGIN')
  // Age only the synthetic reservation and its persisted deadline.
  await sql(`UPDATE resource_reservations SET occupied_range=tstzrange(now()-interval '4 minutes',now()-interval '1 second','[)')
    WHERE session_id=$1 AND reservation_phase='PLANNED' AND status='ACTIVE' AND session_step_id IS NULL`,[first.id])
  const expire=()=>sql(`UPDATE treatment_sessions SET dispatch_explanation=jsonb_set(dispatch_explanation,
    '{execution,remainderHold,expiresAt}',to_jsonb(floor(extract(epoch FROM now())*1000)-1000)) WHERE id=$1`,[first.id])
  await expire()
  assert.ok(!(await a.send(late)).ok())
  assert.equal((await occupied()).length,0)
  assert.equal((await proposal()).transfer,undefined)
  await run(a,await hold())
  await run(b,await heldCommand('BEGIN'))
  await expire()
  assert.ok((await proposal()).transfer.startedAt)
  assert.ok(!(await a.send(await heldCommand('CANCEL'))).ok())
  await run(a,await heldCommand('RECONCILE'))
  assert.equal((await occupied()).length,0)
  const beforeBoard=await a.read()
  const shared=await hold()
  const held=await Promise.all([a.send(shared),b.send(shared)])
  assert.deepEqual(held.map(x=>x.status()).sort(),[200,409],JSON.stringify(await Promise.all(held.map(x=>x.text()))))
  const locked=await occupied()
  assert.deepEqual([...new Set(locked.map(x=>x.resource_kind))].sort(),['BED','MACHINE','STAFF_DIRECT'])
  assert.equal((await snapshot()).bed_id,old.bedId)
  const conflict=p=>p.bed===confirm.targetBedId||p.parts.some(part=>locked.some(x=>x.resource_id===part.employee||x.resource_id===part.equipment))
  console.log('P1 · competing proposals',beforeBoard.plan.immediate.filter(conflict).length,locked.map(x=>x.resource_kind))
  assert.ok(beforeBoard.plan.immediate.some(conflict))
  assert.equal((await b.send({action:'ALLOCATE',proposal:beforeBoard.plan.proposal,revision:beforeBoard.plan.revision})).status(),409)
  const current=await b.read()
  assert.ok(!current.plan.immediate.some(conflict))
  await run(a,await heldCommand('BEGIN'))
  await expire()
  assert.equal((await occupied()).length,locked.length)
  const finish=await heldCommand()
  const results=await Promise.all([a.send(finish),b.send(finish)])
  assert.deepEqual(results.map(r=>r.status()).sort(),[200,409],await Promise.all(results.map(r=>r.text())).then(JSON.stringify))
  assert.equal((await occupied()).length,0)
  const clashes=await sql(`SELECT a.resource_kind FROM resource_reservations a JOIN resource_reservations b ON
    a.resource_kind=b.resource_kind AND a.resource_id=b.resource_id AND a.session_id<>b.session_id AND a.occupied_range && b.occupied_range
    WHERE a.status='ACTIVE' AND b.status='ACTIVE' AND a.session_id=$1`,[first.id])
  assert.deepEqual(clashes,[])
  console.log('P1 · expiry, cancel, reconciliation, simultaneous hold, stale group, simultaneous finish and SQL overlaps OK')
  const moved=await snapshot()
  assert.equal(moved.id,first.id)
  assert.equal(moved.bed_id,confirm.targetBedId)
  assert.equal(moved.sessions,priorSessions)
  assert.equal(moved.buffered,true)
  assert.equal(moved.info.execution.replans.length,1)
  assert.deepEqual(await readStep(),started)
  const beds=()=>sql(`SELECT b.operational_status AS state,r.status,b.admin_status FROM resource_reservations r
    JOIN beds b ON b.id=r.resource_id WHERE session_id=$1 AND resource_kind='BED' AND reservation_phase='ACTUAL'
    ORDER BY lower(occupied_range)`,[first.id])
  assert.deepEqual((await beds()).map(x=>x.state),['CLEANING','IN_TREATMENT'])
  const [oldJob]=(await tech.read(visitId)).priorCleanups
  const clean={action:'CLEAN_OLD',reservationId:oldJob.reservationId}
  const other=await station('tech2','TECHNICIAN')
  const rejected=await other.send({visitId,...clean,sessionVersion:moved.version})
  assert.ok([403,404].includes(rejected.status()))
  const early=await tech.send({visitId,...clean,sessionVersion:moved.version})
  assert.ok(!early.ok())
  console.log('POS-29 · stale equipment, race, cleanup not due OK')
  await delay(Math.max(0,oldJob.cleanAfter-Date.now()+150))
  assert.equal((await beds())[0].status,'ACTIVE')
  await change(tech,clean)
  assert.deepEqual((await beds()).map(x=>[x.state,x.status,x.admin_status]),
    [['READY','RELEASED','ACTIVE'],['IN_TREATMENT','ACTIVE','ACTIVE']])
  assert.equal((await snapshot()).sessions,priorSessions)
  const clients=new Map([['tech2',other]])
  for(const part of ready.plan.parts){
    const [{username}]=await sql('SELECT username FROM users WHERE employee_id=$1',[part.employee])
    if(!clients.has(username))clients.set(username,await station(username,'TECHNICIAN'))
    const who=clients.get(username)
    const task=(await who.read(visitId)).steps.find(s=>s.kind===part.kind&&s.status==='PLANNED')
    assert.ok(task)
    if(task.earliest)await delay(Math.max(0,task.earliest-Date.now()+150))
    await change(who,{action:'START_STEP',stepId:task.id})
    await change(who,{action:'COMPLETE_STEP',stepId:task.id,earlyReason:'Kiểm thử kết quả thực tế'})
  }
  assert.equal((await snapshot()).status,'AWAITING_CLEANUP')
  const last=clients.get((await sql('SELECT username FROM users WHERE employee_id=$1',[ready.plan.parts.at(-1).employee]))[0].username)
  await change(last,{action:'VACATE'})
  const {cleanAfter}=await last.read(visitId)
  console.log('POS-29 · prior bed released, three machine phases OK')
  await delay(Math.max(0,cleanAfter-Date.now()+150))
  await change(last,{action:'CLEAN'})
  assert.equal((await snapshot()).sessions,priorSessions+1)
  assert.equal((await snapshot()).status,'COMPLETED')
  const audit=await sql(`SELECT action_code FROM audit_logs WHERE action_code IN
    ('WEB_SUPPLEMENT','WEB_ASSIGN_REMAINDER','WEB_CLEAN_OLD') AND entity_id=$1 ORDER BY action_code`,[visitId])
  assert.deepEqual(audit.map(x=>x.action_code),[...Array(9).fill('WEB_ASSIGN_REMAINDER'),'WEB_CLEAN_OLD','WEB_SUPPLEMENT'])
}
