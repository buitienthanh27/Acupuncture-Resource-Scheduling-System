import assert from 'node:assert/strict'
import { verifyPeriodValues } from './period-values.mjs'
import { checkCourseValues } from './course-values.mjs'
import { checkPeriodWorkbook } from './period-workbook-check.mjs'
import {createHash,randomUUID} from 'node:crypto'
import {mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {clinicDate} from '../../dist/backend/domain/shared/clinic-date.js'

async function check(response,expected=200){
  const r=await response
  if(r.status()!==expected)assert.fail(`HTTP ${r.status()} instead of ${expected}: ${(await r.json()).error?.code}`)
  return r
}

// The test receiver only attests bytes it has actually persisted and read back.
// Check the actual XLSX contract. The receipt belongs only to this isolated receiver.
export async function receiver(desk,key,proofs){
  const dir=await mkdtemp('tmp/oc07-periods-')
  const post=(op,body,status,request)=>check(desk.post('record-periods/'+op,{...key,...body},request),status)
  async function issue(period,stale=false){
    const {epoch,start,end,contentId,delivery}=period
    const data={epoch,start,end,contentId},request=randomUUID()
    if(stale)return post('issue',data,409,request)
    const response=await post('issue',data,200,request)
    const exportId=response.headers()['x-clinicflow-export']
    const sha256=response.headers()['x-clinicflow-sha256']
    const bytes=await response.body()
    const replay = await post('issue',data,200,request)
    assert.equal(replay.headers()['x-clinicflow-export'],exportId)
    assert.deepEqual(await replay.body(),bytes)
    const path=join(dir,randomUUID()+'.xlsx')
    await writeFile(path,bytes,{flag:'wx'})
    const saved=await readFile(path)
    assert.equal(createHash('sha256').update(saved).digest('hex'),sha256)
    assert.ok(['READY','REISSUE'].includes(delivery))
    checkPeriodWorkbook(saved, period, key)
    const proof=randomUUID()
    proofs.set(proof,exportId+':'+sha256)
    return {exportId,sha256,proof,bytes}
  }
  async function checkOriginal({exportId,bytes}){
    const download=await post('download',{exportId})
    assert.deepEqual(await download.body(),bytes)
  }
  const confirm=({exportId,sha256,proof},status=204)=>post('confirm',{exportId,sha256,proof},status)
  return {issue,checkOriginal,confirm}
}

async function compareEntry({desk,actor,key,move,day}){
  const target={...key,visitId:move.visitId,day:day(8)}
  const read=async value=>(await check(desk.post('legacy-entry/fields',{...target,day:value}))).json()
  const view=await read(day(8))
  assert.deepEqual(view.items.map(i=>i.field).sort(),['employee','method','time'])
  const values=items=>Object.fromEntries(items.map(i=>[i.field,i.value]))
  const original={method:'Xoa bóp',employee:'CF7-T1',time:'23:41:00 – 00:01:00'}
  assert.deepEqual(values(view.items),original)
  const replay=[]
  for(const {sourceId,field,revision,status,value} of view.items){
    assert.equal(sourceId,move.sourceId)
    assert.equal(status,'PENDING')
    assert.ok(value)
    const data={...target,sourceId,field,revision,compared:true,expectedRecoveryEpoch:view.epoch,expectedConfigVersion:view.configVersion}
    const id=randomUUID()
    const submit=expected=>check(desk.post('legacy-entry/confirm',data,id),expected)
    const receipt=await (await submit(200)).json()
    assert.equal(receipt.actorId,actor)
    assert.deepEqual(await (await submit(200)).json(),receipt)
    replay.push(submit)
  }
  assert.ok((await read(day(8))).items.every(i=>i.status==='CONFIRMED'))
  return async()=>{
    const old=(await read(day(8))).items
    const current=(await read(day(7))).items
    assert.equal(old.length,3)
    assert.equal(current.length,3)
    assert.ok(old.every(i=>i.status==='RECHECK'&&i.value===null))
    assert.ok(current.every(i=>i.status==='PENDING'&&i.value!==null))
    assert.deepEqual(values(current),{...original,time:'23:41:00 – 23:59:00'})
    for(const submit of replay)await submit(409)
  }
}

async function correct({station,a,move,day}){
  const writer=await station('leader')
  const {epoch,configVersion}=await a.read()
  const {sessionId,visitId,stepId,bedId,employeeId,segmentId,version}=move
  const end=+move.finish-120000
  assert.equal(clinicDate(end),day(7))
  const data={expectedRecoveryEpoch:epoch,expectedConfigVersion:configVersion,reason:'Đối chiếu phiếu thử tại giường',
    data:{visitId,stepId,bedId,segmentId,employeeId,expectedSessionVersion:version,start:+move.start,end,evidence:'Giờ kết thúc trên bản thử'}}
  const request=randomUUID()
  const send=()=>check(writer.post('sessions/'+sessionId+'/corrections',data,request))
  const first=await (await send()).json()
  assert.deepEqual(await (await send()).json(),first)
}

export async function comparePeriods(context){
  const {key,sql,visitId,day,desk,list,move,proofs}=context
  const source=async()=>sql(`SELECT v.id,v.session_number_target AS ordinal,v.arrived_at,c.status,c.completed_sessions,
    c.discharge_recorded_at,st.machine_id,st.assigned_employee_id,st.monitor_employee_id,st.procedure_execution_id AS execution,st.step_kind AS phase,st.actual_started_at,st.actual_ended_at,
    st.id AS step, p.code AS method, p.display_name AS title, e.code || ' · ' || e.full_name AS worker
    FROM visits v JOIN treatment_courses c ON c.id=v.course_id AND c.patient_id=v.patient_id
    JOIN treatment_sessions s ON s.visit_id=v.id JOIN treatment_session_steps st ON st.session_id=s.id
    JOIN procedures p ON p.id=st.procedure_id
    LEFT JOIN employees e ON e.id=CASE WHEN st.step_kind='MACHINE_RUN' THEN st.monitor_employee_id ELSE st.assigned_employee_id END
    WHERE v.course_id=$1 AND v.patient_id=$2 AND v.counted_in_course AND st.status='COMPLETED'
    ORDER BY v.session_number_target,st.sequence_no`,[key.courseId,key.patientId])
  const raw=await source()
  assert.equal(new Set(raw.map(s=>s.id)).size,4)
  assert.ok(raw.every(s=>s.completed_sessions===4 && s.status==='ACTIVE' && !s.discharge_recorded_at))
  assert.equal(raw.length,7)
  const last=raw.filter(s=>s.id===visitId)
  assert.equal(last.length,4)
  assert.equal(new Set(last.map(s=>s.execution)).size,2)
  assert.deepEqual(last.map(s=>s.phase),['DIRECT','SETUP_DIRECT','MACHINE_RUN','CLOSEOUT'])
  assert.equal(new Set(last.slice(1).map(s=>s.execution)).size,1)
  const [machine]=await sql("SELECT id FROM machines WHERE code='M08'")
  assert.equal(last[2].machine_id,machine.id)
  assert.ok(last[2].monitor_employee_id)
  assert.ok(last.every(s=>s.phase==='MACHINE_RUN'||s.assigned_employee_id))
  assert.deepEqual([...new Set(raw.map(s=>clinicDate(+s.arrived_at)))],[1,7,11,21].map(day))
  const before=await list()
  assert.deepEqual(await list(),before)
  await check(desk.post('record-periods/list',{...key,courseId:randomUUID()}),403)
  await check(desk.post('record-periods/list',{...key,patientId:randomUUID()}),403)
  assert.deepEqual(before.map(p=>[p.start,p.end,p.status,p.delivery]),
    [1,8,15].map(n=>[day(n),day(n+6),'DUE','READY']))
  const compare=(periods,days)=>{
    assert.deepEqual(periods.map(p=>p.presentDays),[[day(1),day(7)],[day(11)],[day(21)]])
    assert.deepEqual(periods.map(p=>p.services.map(s=>clinicDate(s.completedAt))),days.map(ns=>ns.map(day)))
    const services=periods.flatMap(p=>p.services)
    assert.equal(services.length,5)
    assert.deepEqual(new Set(services.map(s=>s.id)),new Set(raw.map(s=>s.execution)))
    assert.ok(services.every(s=>s.kind==='TREATMENT'&&s.courseId===key.courseId&&s.patientId===key.patientId))
    assert.ok(periods.every(p=>p.missing.length===0))
  }
  compare(before,[[1],[8,11],[21,21]])
  const files=await receiver(desk,key,proofs)
  const saved=[]
  for(const row of before)saved.push(await files.issue(row))
  const status=async()=> (await list()).map(p=>p.delivery)
  assert.deepEqual(await status(),Array(3).fill('AWAITING_CONFIRMATION'))
  await files.confirm({...saved[0],proof:saved[1].proof},403)
  await check(context.a.post('record-periods/download', { ...key, exportId: saved[0].exportId }), 403)
  assert.deepEqual(await status(),Array(3).fill('AWAITING_CONFIRMATION'))
  for(const file of saved)await files.confirm(file)
  assert.deepEqual(await status(),Array(3).fill('SAVED'))
  console.log('8.20 · 4 visits, 7 steps, 5 executions. 3 saved periods match original facts.')
  const owner = await context.station('owner')
  const originalKeys = await verifyPeriodValues(owner, before, [80000n, 160000n, 170000n], raw)
  const verifyAfter = await checkCourseValues(context, owner, last[2])
  const verifyEntry=await compareEntry(context)
  await correct(context)
  const after=await list()
  compare(after,[[1,7],[11],[21,21]])
  const revisedKeys = await verifyPeriodValues(owner, after, [160000n, 80000n, 170000n], raw)
  assert.deepEqual(revisedKeys, originalKeys)
  await verifyAfter()
  console.log('8.20 · same 5 executions, 80000 moved from period 2 to 1, period 3 unchanged, procedure total 410000')
  assert.equal(after[0].services[1].id,move.sourceId)
  assert.equal(after[0].services[1].completedAt,+move.finish-120000)
  assert.deepEqual(after[2],{...before[2],delivery:'SAVED'})
  assert.deepEqual(await status(),['REISSUE','REISSUE','SAVED'])
  for(const file of saved)await files.checkOriginal(file)
  await files.confirm(saved[0],409)
  await files.issue(before[1],true)
  assert.deepEqual(await status(),['REISSUE','REISSUE','SAVED'])
  await verifyEntry()
  const second=await files.issue(after[1])
  assert.deepEqual(await status(),['REISSUE','REISSUE','SAVED'])
  await files.confirm(second)
  assert.deepEqual(await status(),['REISSUE','SAVED','SAVED'])
  await files.confirm(await files.issue(after[0]))
  assert.deepEqual(await status(),Array(3).fill('SAVED'))
  await verifyEntry()
  for(const file of saved)await files.checkOriginal(file)
  assert.deepEqual(await source(),raw)
  const [counts]=await sql(`SELECT count(*)::int AS files,count(s.file_id)::int AS saved,
    (SELECT count(*)::int FROM legacy_entry_receipts WHERE visit_id=$2) AS entries,
    (SELECT count(*)::int FROM audit_logs WHERE entity_id=$3 AND action_code='EXECUTION_CORRECT') AS corrections
    FROM record_period_files f LEFT JOIN record_period_saves s ON s.file_id=f.id WHERE course_id=$1`,
    [key.courseId,move.visitId,move.sessionId])
  assert.deepEqual(counts,{files:5,saved:5,entries:3,corrections:1})
  const [{event}]=await sql(`SELECT after_state->'periodCorrection' AS event FROM audit_logs
    WHERE action_code='EXECUTION_CORRECT' AND entity_id=$1`,[move.sessionId])
  assert.deepEqual([event.patientId,event.courseId,event.visitId,event.executionId,event.from,event.to],
    [key.patientId,key.courseId,move.visitId,move.sourceId,day(8),day(7)])
  console.log('8.20 · correction replayed once, two reissues only, 3 original files intact. Old fields require review, new fields pending.')
}
