import {demoFixture} from './demo/seed.mjs'
import {sandbox} from './demo/database.mjs'
import {seedPositions} from './demo/positions.mjs'
import {PgOrderDrafts} from '../dist/backend/infrastructure/repositories/clinical/order-drafts.js'
import {PgSettings} from '../dist/backend/infrastructure/repositories/resources/web-settings.js'
import {PgFlow} from '../dist/backend/infrastructure/repositories/clinical/flow.js'
import {prepareBook} from './demo/book-draft.mjs'
import assert from 'node:assert/strict'
const f=await sandbox()
try{
  await demoFixture(f).seed(crypto.randomUUID())
  await seedPositions(f)
  const db=f.pool
  const {rows:[who]}=await db.query(`SELECT v.id,v.patient_id AS "patientId",v.course_id AS "courseId",e.id AS exam,
    (SELECT id FROM users WHERE username='doctor') doctor,(SELECT id FROM users WHERE username='records') recipient
    FROM visits v JOIN patients p ON p.id=v.patient_id JOIN initial_examinations e ON e.visit_id=v.id WHERE p.internal_code='CF7-01'`)
  await prepareBook(f,who.id)
  await db.query("UPDATE visits SET status='PENDING_ORDER_DETAILS' WHERE id=$1",[who.id])
  const subject={...who,visitId:who.id}
  const store=new PgOrderDrafts(()=>db)
  const flow=new PgFlow(()=>db)
  const base=await flow.lastOrder(null,subject)
  await db.query(`INSERT INTO visit_order_drafts(visit_id,exam_id,version,doctor_id,recipient_id,actor_id,status,content,current_version)
    SELECT $1,$2,n,$3,$4,$3,'REQUESTED',jsonb_build_object('before','{"procedures":[]}'::jsonb,'entry','{"procedures":[]}'::jsonb,
      'configVersion',(SELECT config_version FROM clinic_operational_state WHERE id=1)),n=50000
      FROM generate_series(1,50000) n`,[who.id,who.exam,who.doctor,who.recipient])
  await db.query('ANALYZE visit_order_drafts')
  const row=await store.current(null,who.id),jobs=await store.pending(null,who.recipient)
  assert.equal(row.version,50000);assert.equal(jobs.length,1);assert.ok(base)
  async function explain(label,fn,connection=db){
    let plan
    await fn({query:async(sql,vals)=>{
      const result=await connection.query('EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) '+sql,vals)
      plan=result.rows[0]['QUERY PLAN'][0]
      return {rows:label==='pending'?[{count:0}]:[]}
    }})
    const q=plan.Plan
    console.log(label,q['Actual Rows'],q['Shared Hit Blocks'],q['Shared Read Blocks'],plan['Execution Time'],JSON.stringify(q).match(/"Index Name":"[^"]+"/g))
  }
  const read=async()=>{
    await explain('latest',p=>new PgOrderDrafts(()=>p).current(null,who.id))
    await explain('pending',p=>new PgOrderDrafts(()=>p).pendingCount(null))
    await explain('queue',p=>new PgOrderDrafts(()=>p).pending(null,who.recipient))
  }
  assert.equal(await store.pendingCount(null),jobs.length)
  const settings=new PgSettings(()=>db)
  const old=await settings.read(null,false)
  assert.equal(old.version,row.content.configVersion)
  const draftVersion=async()=>(await store.current(null,who.id)).content.configVersion
  const first=await settings.save(null,{...old,drafts:!old.drafts})
  assert.equal(await draftVersion(),first.version)
  const next=await settings.save(null,{...first,simulation:!first.simulation})
  assert.equal(await draftVersion(),next.version)
  await db.query('UPDATE clinic_operational_state SET config_version=config_version+1 WHERE id=1')
  assert.equal(await draftVersion(),old.version)
  const changed=await settings.save(null,{...next,drafts:old.drafts})
  assert.equal(await draftVersion(),old.version)
  await settings.save(null,{...changed,days:changed.days===7?5:7,simulation:old.simulation})
  assert.equal(await draftVersion(),old.version)
  assert.equal((await db.query('SELECT isempty(draft_switch_versions) AS reset FROM clinic_operational_state WHERE id=1')).rows[0].reset,true)
  await read()
  await explain('order',p=>new PgFlow(()=>p).lastOrder(null,subject))
  console.log((await db.query("SELECT relname,pg_relation_size(oid) bytes FROM pg_class WHERE relnamespace=current_schema()::regnamespace AND relname LIKE '%order_draft%'")).rows)
  const client=await db.connect()
  try{
    await client.query('BEGIN')
    await explain('write',p=>p.query("UPDATE visit_order_drafts SET current_version=false WHERE visit_id=$1 AND version=50000 AND current_version RETURNING version",[who.id]),client)
    await client.query('ROLLBACK')
  }finally{client.release()}
  const {rows:[{schema}]}=await db.query('SELECT current_schema() AS schema')
  assert.match(schema,/^cf_demo_[0-9a-f]{32}$/)
  assert.equal(f.role,'runtime_'+schema)
  await db.query('DROP INDEX '+schema+'.ix_assigned_order_draft; DROP INDEX '+schema+'.ux_current_order_draft; ANALYZE '+schema+'.visit_order_drafts')
  await read()
  const plain=await db.connect()
  try{
    await plain.query('BEGIN')
    await explain('write-without',p=>p.query("UPDATE visit_order_drafts SET current_version=false WHERE visit_id=$1 AND version=50000 AND current_version RETURNING version",[who.id]),plain)
    await plain.query('ROLLBACK')
  }finally{plain.release()}
  assert.deepEqual(await store.current(null,who.id),row)
  assert.deepEqual(await store.pending(null,who.recipient),jobs)
  assert.deepEqual(await flow.lastOrder(null,subject),base)
}finally{await f.close()}
