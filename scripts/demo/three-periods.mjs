// OC-07 8.20. Only called by the disposable local rehearsal, never by the demo server.
import assert from 'node:assert/strict'
import { periodWorkbook } from '../../dist/backend/infrastructure/excel/daily-workbook.js'
import {randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {PgUnitOfWork} from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import {composeRecordReconciliation} from '../../dist/backend/bootstrap/legacy-entry.js'
import {addDays,clinicDate} from '../../dist/backend/domain/shared/clinic-date.js'
import {rehearseRemainder} from './remainder.mjs'
import { seedPeriodValues } from './period-values.mjs'

const fields=['method','time','employee']
async function prepare(db,visitId){
  const uow=new PgUnitOfWork(db.pool)
  const fixture=await readFile('tests/integration/fixtures/oc07-record-recheck.sql','utf8')
  const {periods}=composeRecordReconciliation(uow,async()=>null,()=>{})
  return uow.run(async tx=>{
    const client=uow.resolve(tx)
    const {rows:[target]}=await client.query(`SELECT v.patient_id AS "patientId",v.course_id AS "courseId",
      (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS today,u.id AS actor
      FROM visits v JOIN patients p ON p.id=v.patient_id CROSS JOIN users u
      WHERE v.id=$1 AND p.internal_code='CF7-12' AND u.username='records' AND current_schema() ~ '^cf_demo_[0-9a-f]{32}$'`,[visitId])
    assert.ok(target)
    const {actor,today,...key}=target
    const day=n=>addDays(today,n-21)
    await client.query("UPDATE treatment_courses SET started_at=$2 WHERE id=$1 AND status='ACTIVE'",[key.courseId,day(1)+'T07:00:00+07:00'])
    await client.query(`UPDATE patient_diagnoses d SET effective_from=c.started_at,verified_at=c.started_at
      FROM treatment_courses c JOIN visits v ON v.course_id=c.id WHERE v.id=$1 AND d.id=v.patient_diagnosis_id`,[visitId])
    await client.query("SELECT set_config('clinicflow.test_last_visit',$1,true)",[visitId])
    for(const n of [1,7,11]){
      await client.query("SELECT set_config('clinicflow.test_period_day',$1,true)",[String(n)])
      await client.query(fixture)
    }
    await seedPeriodValues(uow, tx, key.courseId, day(1))
    const read=()=>periods.periods(tx,key,Date.parse(day(7)+'T23:59:30+07:00'),[])
    const onSeven=await read()
    assert.deepEqual(await read(),onSeven)
    assert.equal(onSeven.periods.length,1)
    const [p]=onSeven.periods
    assert.deepEqual([p.start,p.end,p.status,p.policy.basis],[day(1),day(7),'DUE','CALENDAR'])
    assert.deepEqual(p.presentDays,[day(1),day(7)])
    assert.deepEqual(p.services.map(s=>clinicDate(s.completedAt)),[day(1)])
    const {rows}=await client.query(`SELECT v.id AS "visitId",t.id AS "sessionId",t.version,t.bed_id AS "bedId",
      st.id AS "stepId",st.procedure_execution_id AS "sourceId",st.effective_segments->0->>'id' AS "segmentId",
      st.assigned_employee_id AS "employeeId",st.actual_started_at AS start,st.actual_ended_at AS finish
      FROM visits v JOIN treatment_sessions t ON t.visit_id=v.id JOIN treatment_session_steps st ON st.session_id=t.id
      WHERE v.course_id=$1 AND v.session_number_target=2`,[key.courseId])
    assert.equal(rows.length,1)
    assert.equal(clinicDate(+rows[0].finish),day(8))
    return {actor,day,key,move:rows[0]}
  })
}

export function threePeriods(){
  let ctx
  const proofs=new Map()
  const allowed=(actor,key)=>Boolean(ctx && actor.position==='RECORDS' && actor.accountId===ctx.actor &&
    key.patientId===ctx.key.patientId && key.courseId===ctx.key.courseId)
  const policies={
    legacyPolicy:async(_tx,{actor},target)=>allowed(actor,target) && target.visitId===ctx.move.visitId &&
      [ctx.day(7),ctx.day(8)].includes(target.day)?{readable:fields,confirmable:fields}:null,
    periodPolicy:{
      allows:async(_tx,actor,_station,key)=>allowed(actor,key),
      write:periodWorkbook,
      trustedPeriodSave:({exportId,sha256,proof})=>proofs.get(proof)===exportId+':'+sha256
    }
  }
  async function run(team){
    const {db,id,station,a}=team
    const visitId=id(12)
    ctx=await prepare(db,visitId)
    const desk=await station('records','RECORDS')
    if (process.argv.includes('--machine-rate')) {
      const owner = await station('owner')
      const [machine] = await team.sql("SELECT id FROM machines WHERE code='M08'")
      const from = Date.parse(ctx.day(1) + 'T00:00:00+07:00')
      const rate = { type: 'RATE', kind: 'MACHINE', target: machine.id, version: 0, from, amountVnd: '12000' }
      const create = await owner.post('prices/configure', rate)
      assert.equal(create.status(), 204, await create.text())
      assert.equal((await owner.post('prices/configure', rate)).status(), 409)
      const next = { ...rate, version: 1, amountVnd: '15000', from: Date.parse(ctx.day(22) + 'T00:00:00+07:00') }
      const schedule = await owner.post('prices/configure', next)
      assert.equal(schedule.status(), 204, await schedule.text())
      const initial = await owner.values(ctx.day(1), ctx.day(21))
      assert.equal(initial.byKind.MACHINE.count, 0)
      ctx.separateMachine = machine.id
      console.log('M08 · current 12000, future 15000, stale rate rejected, no charge before use')
    }
    const list=async()=>{
      const r=await desk.post('record-periods/list',ctx.key)
      assert.equal(r.status(),200,await r.text())
      return r.json()
    }
    assert.equal((await a.post('record-periods/list',ctx.key)).status(),403)
    const before=await list()
    assert.deepEqual(before.map(p=>p.services.length),[1,2,0])
    console.log('8.20 · calendar day 7 checked twice, absent day 3, no invented services, wrong position denied')
    await rehearseRemainder(team,3)
    const {comparePeriods}=await import('./compare-periods.mjs')
    await comparePeriods({...team,...ctx,visitId,desk,list,proofs})
  }
  return {policies,run}
}
