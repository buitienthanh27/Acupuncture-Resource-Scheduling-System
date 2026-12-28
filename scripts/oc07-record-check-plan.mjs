// Run after web:build. Only sandbox() on an isolated local PostgreSQL test database.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {startLocalWeb} from './web.mjs'
import {sandbox} from './demo/database.mjs'
import {PgFlow} from '../dist/backend/infrastructure/repositories/clinical/flow.js'
import {PgWorklist} from '../dist/backend/infrastructure/repositories/clinical/worklist.js'

let db
const server=await startLocalWeb({port:0,createDb:async()=>{db=await sandbox();return db}})
const client=await db.pool.connect()
try{
  const fixture=await readFile('tests/integration/fixtures/oc07-course-closure.sql','utf8')
  const many=fixture.replace(/AS \(VALUES[\s\S]*?\), people AS/, "AS (SELECT 'BENCH-'||n,'Mẫu '||n,true FROM generate_series(1,25000) n), people AS")
  await client.query('BEGIN')
  await client.query(many)
  const {rows:[actor]}=await client.query("SELECT id FROM users WHERE username='records'")
  const {rows:[visit]}=await client.query(`SELECT v.id FROM visits v JOIN patients p ON p.id=v.patient_id WHERE p.internal_code='BENCH-10'`)
  const start=performance.now()
  const written=await client.query(`INSERT INTO visit_work_assignments (id,visit_id,recipient_id,position,assigned_by,status,ended_at)
    SELECT uuidv4(),v.id,$1,'RECORDS',d.id,'DONE',clock_timestamp()+interval '1 millisecond'
    FROM patients p JOIN visits v ON v.patient_id=p.id CROSS JOIN users d WHERE p.internal_code LIKE 'BENCH-%'
      AND d.username='dispatch' AND v.id<>$2`,[actor.id,visit.id])
  assert.equal(written.rowCount,24999)
  console.log('History writes',written.rowCount,'ms',Math.round(performance.now()-start))
  await client.query(`INSERT INTO course_record_queries (id,course_id,visit_id,requested_by,requested_at,reason,signer_id,reply,replied_at)
    SELECT uuidv4(),v.course_id,v.id,$1,now()-interval '1 hour','Phiếu mẫu',v.checked_in_by_user_id,'Đã kiểm',now()
    FROM patients p JOIN visits v ON v.patient_id=p.id WHERE p.internal_code LIKE 'BENCH-%' AND v.id<>$2`,[actor.id,visit.id])
  for(const table of ['patients','treatment_courses','visits','treatment_orders','treatment_sessions','visit_work_assignments','course_record_queries'])
    await client.query('ANALYZE '+table)
  const explain={async query(sql,args){
    const {rows}=await client.query('EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) '+sql,args)
    const info=rows[0]['QUERY PLAN'][0]
    const indexes=new Set()
    function inspect(node){if(node['Index Name'])indexes.add(node['Index Name']);node.Plans?.forEach(inspect)}
    inspect(info.Plan)
    console.log(JSON.stringify({rows:info.Plan['Actual Rows'],ms:info['Execution Time'],hit:info.Plan['Shared Hit Blocks'],
      read:info.Plan['Shared Read Blocks'],indexes:[...indexes]}))
    return client.query(sql,args)
  }}
  const f=new PgFlow(()=>explain)
  const queue=new PgWorklist(()=>explain)
  const work=()=>f.reviewWork(null,'BENCH-10')
  assert.deepEqual((await work()).map(r=>r.visitId),[visit.id])
  const before=await f.visit(null,visit.id,false)
  const repository=new PgFlow(()=>client)
  const previous=await queue.read(null,{position:'RECORDS',accountId:actor.id},{})
  const {rows:[dispatch]}=await client.query("SELECT id FROM users WHERE username='dispatch'")
  const id=await repository.assignCheck(null,before,dispatch.id,actor.id)
  assert.equal((await work()).length,0)
  const mine=await queue.read(null,{position:'RECORDS',accountId:actor.id},{})
  assert.deepEqual(mine.map(r=>r.id).sort(),[...previous.map(r=>r.id),id].sort())
  const after=await f.visit(null,visit.id,false)
  assert.equal(after.completed,before.completed)
  await repository.resolveCheck(null,after,actor.id)
  assert.equal((await work()).length,1)
  assert.deepEqual(await queue.read(null,{position:'RECORDS',accountId:actor.id},{}),previous)
  console.log((await client.query(`SELECT indexrelname,pg_relation_size(indexrelid)::int AS bytes FROM pg_stat_user_indexes
    WHERE schemaname=current_schema() AND relname IN ('visit_work_assignments','course_record_queries') ORDER BY indexrelname`)).rows)
}finally{
  await client.query('ROLLBACK')
  client.release()
  await server.close()
}
