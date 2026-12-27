import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { Pool } from 'pg'
import { PgPatientIdentities } from '../dist/backend/infrastructure/repositories/clinical/patient-identity.js'
import { PgFlow } from '../dist/backend/infrastructure/repositories/clinical/flow.js'
import { PgWorklist } from '../dist/backend/infrastructure/repositories/clinical/worklist.js'
import { PgOrders } from '../dist/backend/infrastructure/repositories/clinical/orders.js'
import { sandbox } from './demo/database.mjs'
import { physicalTables, workstation } from './web-migrations.mjs'

// Hold only the seven indexes being measured. Query both plans against the same current web schema.
const measuredMigrations = ['072_patient_lookup_indexes','073_patient_today']
assert.ok(measuredMigrations.every(name=>workstation.includes(name)))

// sandbox() rejects non-local/non-test databases and drops only its own generated schema.
const db = await sandbox()
const runtime = new Pool({ ...db.restricted.db, max:1, statement_timeout:30000 })
const migration = name => readFile('src/backend/infrastructure/database/migrations/'+name+'.sql','utf8')
const ids = randomUUID()
async function seed() {
  const client=await db.pool.connect()
  try {
    await client.query('BEGIN')
    await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)",[db.role])
    for(const name of workstation){
      if(!measuredMigrations.includes(name))await client.query(await migration(name))
    }
    const {rows:[schema]}=await client.query('SELECT count(*)::int AS n FROM pg_tables WHERE schemaname=current_schema()')
    assert.equal(schema.n,physicalTables)
    await client.query("INSERT INTO users(id,username,display_name,password_hash,must_change_password) VALUES($1,'bench','Bench','test',false)",[ids])
    await client.query(`INSERT INTO patients(id,internal_code,external_ref_code,display_name,birth_year,birth_date,phone_normalized)
      SELECT uuidv4(),'BN-'||lpad(n::text,6,'0'),'EXT-'||n,'Hồ sơ mẫu '||n,extract(year FROM d)::int,d,
        '090'||lpad(n::text,7,'0') FROM (SELECT n,date '1960-01-01'+n%18000 AS d FROM generate_series(1,50000) n) s;
      INSERT INTO patient_national_ids SELECT id,'000000'||substring(internal_code FROM 4) FROM patients;
      INSERT INTO treatment_courses(id,patient_id,course_no) SELECT uuidv4(),id,1 FROM patients;`)
    await client.query(`INSERT INTO visits(id,patient_id,course_id,session_number_target,status,
        is_retroactive_backfill,arrived_at,checked_in_by_user_id)
      SELECT uuidv4(),p.id,c.id,n,'COMPLETED',true,timestamptz '2026-12-22 08:00+07'-n*interval '1 day',$1
      FROM patients p JOIN treatment_courses c ON c.patient_id=p.id
      CROSS JOIN LATERAL generate_series(1,CASE WHEN p.internal_code='BN-045678' THEN 5004 ELSE 4 END) n`,[ids])
    await client.query(`INSERT INTO treatment_orders(id,visit_id,ordered_items,confirmed_by_user_id)
      SELECT uuidv4(),id,'[{"orderItemId":"x"}]',$1 FROM visits WHERE session_number_target=2`,[ids])
    await client.query(`INSERT INTO treatment_orders(id,visit_id,ordered_items,confirmed_by_user_id,clinical_review)
      SELECT uuidv4(),v.id,'[{"orderItemId":"x"}]',$1,jsonb_build_object('primaryGroupId',$1::uuid,
        'actor',$1::uuid,'employeeId',$1::uuid,'source','Sổ mô phỏng','at',extract(epoch FROM v.arrived_at)*1000)
      FROM visits v JOIN patients p ON p.id=v.patient_id
      WHERE p.internal_code='BN-045678' AND v.session_number_target=3`,[ids])
    // The read model verifies clinical evidence only for real visits, even with a filled group ID.
    await client.query(`UPDATE visits v SET is_retroactive_backfill=false,intake_window_snapshot='{"windowKey":"BENCH-CATEGORY"}'
      FROM patients p WHERE p.id=v.patient_id AND p.internal_code='BN-045678' AND v.session_number_target=3`)
    await client.query(`INSERT INTO visits(id,patient_id,course_id,session_number_target,status,
        intake_window_snapshot,arrived_at,checked_in_by_user_id)
      SELECT uuidv4(),c.patient_id,c.id,1,
        CASE WHEN p.internal_code='BN-000365' THEN 'WAITING_INITIAL_EXAM' ELSE 'COMPLETED' END,'{"windowKey":"BENCH"}',
        timestamptz '2026-12-22 09:00+07'-(substring(p.internal_code FROM 4)::int%365)*interval '1 day',$1
      FROM treatment_courses c JOIN patients p ON p.id=c.patient_id WHERE p.internal_code<>'BN-045678'`,[ids])
    await client.query(`INSERT INTO patients(id,internal_code,display_name,phone_normalized,birth_year)
      SELECT uuidv4(),'MATCH-'||n,'Hồ sơ đối chiếu','0800000123',1984 FROM generate_series(1,1001) n`)
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {client.release()}
}

// Collect actual SQL from the adapters. No patient data, parameters or raw plans go to stdout.
async function queries(person) {
  const cases=new Map()
  let label
  const resolve=()=>({async query(text,values) {
    assert.match(text,/^\s*(SELECT|WITH)\s/i)
    assert(!cases.has(label))
    cases.set(label,{text,values})
    return {rows:label==='today'?[{}]:[]}
  }})
  const index=new PgPatientIdentities(resolve), flow=new PgFlow(resolve)
  for(const [key,term] of Object.entries({page:'',code:'bn-045678',external:'ext-45678',name:'mau 45678',
    phone:'0900045678',birth:'22/10/1986',year:'1986',number:'000000045678',short:'ma',rare:'zz'})){
    label=key
    await index.directory(null,term,0,25,true)
  }
  label='offset'
  await index.directory(null,'',45000,25,true)
  label='cursor'
  await index.directory(null,'',0,25,true,'BN-045000')
  label='duplicate'
  await index.matches(null,'Hồ sơ mẫu 45678','0900045678','000000045678')
  label='crowdedReview'
  await index.matches(null,'Hồ sơ đối chiếu','0800000123',undefined,{after:null,limit:51})
  label='crowdedWriteCheck'
  await index.matches(null,'Hồ sơ đối chiếu','0800000123')
  label='today'
  await flow.today(null,'2026-12-22',{filter:'COMPLETED',offset:0})
  label='worklist'
  await new PgWorklist(resolve).read(null,{position:'RECEPTION',employeeId:null,accountId:ids},{})
  const worklist=cases.get(label)
  const previousSql=worklist.text.replace(/v\.status IN \('WAITING_INITIAL_EXAM',[\s\S]*?'IN_TREATMENT'\)/,
    "v.status NOT IN ('LEFT_WAITING','COMPLETED','INTERRUPTED')")
  assert.notEqual(previousSql,worklist.text)
  cases.set('worklistPrevious',{...worklist,text:previousSql})
  label='history'
  await index.activity(null,{...person,from:'2010-01-01',to:'2026-12-22',offset:0,limit:25})
  label='historyNext'
  await index.activity(null,{...person,from:'2010-01-01',to:'2026-12-22',offset:25,limit:25})
  label='lastVisit'
  await flow.deferred(null,person.courseId,person.patientId)
  label='lastOrder'
  await flow.lastOrder(null,{...person,visitId:null})
  label='categoryOrigin'
  await new PgOrders(resolve).categoryOrigins(null,person.patientId,person.courseId,Date.parse('2026-12-22T18:00:00+07:00'))
  return cases
}

function nodes(plan) {
  return [plan,...(plan.Plans??[]).flatMap(nodes)]
}
const median=values=>values.toSorted((a,b)=>a-b)[Math.floor(values.length/2)]

async function measure(cases,stage) {
  for(const table of ['patients','visits','patient_national_ids','treatment_courses','treatment_orders'])
    await db.pool.query('VACUUM (ANALYZE) '+table)
  const snapshots=new Map()
  for(const [label,{text,values}] of cases){
    const rows=(await runtime.query(text,values)).rows
    snapshots.set(label,rows)
    const times=[],buffers=[]
    let plan
    for(let i=0;i<5;i++){
      const result=await runtime.query('EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, FORMAT JSON) '+text,values)
      const doc=result.rows[0]['QUERY PLAN'][0]
      plan=doc.Plan
      times.push(doc['Execution Time'])
      buffers.push(plan['Shared Hit Blocks']+plan['Shared Read Blocks'])
    }
    const all=nodes(plan)
    const scans=all.filter(p=>p['Node Type']==='Seq Scan' && p['Actual Loops']>0).map(p=>p['Relation Name'])
    const indexes=all.filter(p=>p['Index Name'] && p['Actual Loops']>0).map(p=>p['Index Name'])
    console.log(stage,label,rows.length,median(times)+'ms',median(buffers)+' buffers','seq='+scans.join(','),'idx='+indexes.join(','))
  }
  return snapshots
}

async function writes(stage){
  // Repeated data changes are rolled back, including the first warm-up batch.
  const client=await runtime.connect()
  try {
    const timings={}
    for(const [label,sql] of Object.entries({
      add:`INSERT INTO patients(id,internal_code,external_ref_code,display_name,birth_year,birth_date)
        SELECT uuidv4(),'WRITE-'||n,'W-'||n,'Thử ghi '||n,1990,'1990-07-13' FROM generate_series(1,1000) n`,
      update:`UPDATE patients SET notes_operational='Thử',version=version+1
        WHERE internal_code BETWEEN 'BN-000001' AND 'BN-001000'`,
      visits:`INSERT INTO visits(id,patient_id,course_id,session_number_target,status,is_retroactive_backfill,checked_in_by_user_id)
        SELECT uuidv4(),patient_id,id,1,'LEFT_WAITING',true,$1 FROM treatment_courses LIMIT 1000`
    })){
      const times=[]
      for(let i=0;i<6;i++){
        await client.query('BEGIN')
        const r=await client.query('EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, FORMAT JSON) '+sql,label==='visits'?[ids]:[])
        await client.query('ROLLBACK')
        if(i)times.push(r.rows[0]['QUERY PLAN'][0]['Execution Time'])
      }
      timings[label]=median(times)
    }
    console.log(stage,'write1000ms',JSON.stringify(timings))
  }finally{client.release(true)}
}

try {
  await seed()
  const person=(await db.pool.query(`SELECT p.id AS "patientId",c.id AS "courseId" FROM patients p
    JOIN treatment_courses c ON c.patient_id=p.id WHERE p.internal_code='BN-045678'`)).rows[0]
  const cases=await queries(person)
  const before=await measure(cases,'before')
  await writes('before')
  for(const name of measuredMigrations)await db.pool.query(await migration(name))
  const after=await measure(cases,'after')
  assert.deepEqual(after,before)
  assert.deepEqual(after.get('offset'),after.get('cursor'))
  for(const k of ['code','external','name','phone','number','duplicate'])assert.equal(after.get(k)[0].id,person.patientId)
  assert.equal(after.get('code')[0].days.length,3)
  const page=after.get('history'),next=after.get('historyNext')
  assert.equal(page.length,26)
  assert.equal(next.length,26)
  assert.deepEqual(page.at(-1),next[0])
  const expected=await db.pool.query(`SELECT id FROM visits WHERE patient_id=$1
    AND arrived_at >= TIMESTAMP '2010-01-01' AT TIME ZONE 'Asia/Ho_Chi_Minh'
    AND arrived_at < TIMESTAMP '2026-12-23' AT TIME ZONE 'Asia/Ho_Chi_Minh'
    AND cancel_or_stop_reason IS DISTINCT FROM 'WRONG_PATIENT_AT_RECEPTION'
    ORDER BY arrived_at DESC,id LIMIT 51`,[person.patientId])
  assert.deepEqual([...page.slice(0,25),...next].map(row=>row.visitId),expected.rows.map(row=>row.id))
  assert.equal(after.get('crowdedReview').length,51)
  assert.equal(after.get('crowdedWriteCheck').length,1001)
  assert.equal(after.get('today')[0].items.length,50)
  assert.equal(after.get('worklist').length,1)
  assert.deepEqual(after.get('worklist'),after.get('worklistPrevious'))
  assert.equal(after.get('categoryOrigin').length,1)
  console.log('index MiB',JSON.stringify((await db.pool.query(`SELECT relname,round(pg_relation_size(oid)/1048576.0,2) AS mib
    FROM pg_class WHERE relnamespace=current_schema()::regnamespace AND relkind='i'
    AND relname IN ('patients_birth_year','patients_birth_date','patient_codes_search','visits_patient_days','visits_course_latest','patient_short_search','visits_live_arrival')
    ORDER BY relname`)).rows))
  await writes('after')
} finally {
  await runtime.end()
  await db.close()
}
