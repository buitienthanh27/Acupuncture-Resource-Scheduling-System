import assert from 'node:assert/strict'
import {sandbox} from './demo/database.mjs'
import {startLocalWeb} from './web.mjs'
import {PgWorklist} from '../dist/backend/infrastructure/repositories/clinical/worklist.js'

let db
const demo=await startLocalWeb({port:0,createDb:async()=>db=await sandbox()})
try{
  const {pool}=db
  const sql=stmt=>pool.query(stmt)
  await sql(`INSERT INTO patients(id,internal_code,display_name,birth_year)
    SELECT uuidv4(),'PS-'||n,'Hồ sơ thử',1984 FROM generate_series(1,50000) n;
    INSERT INTO treatment_courses(id,patient_id,course_no)
    SELECT uuidv4(),id,1 FROM patients WHERE internal_code LIKE 'PS-%';
    INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,intake_window_snapshot,checked_in_by_user_id)
    SELECT uuidv4(),p.id,c.id,1,'COMPLETED',clock_timestamp()-interval '2 days','{"windowKey":"PS"}',
      (SELECT id FROM users WHERE username='reception')
    FROM patients p JOIN treatment_courses c ON c.patient_id=p.id WHERE p.internal_code LIKE 'PS-%';
    INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by,status,ended_at)
    SELECT uuidv4(),v.id,k.position,u.id,u.id,'DONE',clock_timestamp()+interval '1 second'
    FROM visits v JOIN patients p ON p.id=v.patient_id CROSS JOIN (VALUES ('GUIDE'),('RECORDS')) k(position)
    JOIN users u ON u.username='reception' WHERE p.internal_code LIKE 'PS-%';
    ANALYZE patients; ANALYZE visits; ANALYZE treatment_courses; ANALYZE visit_work_assignments;`)
  const viewer={accountId:'unused',position:'RECEPTION',employeeId:null,actions:['READ_DETAIL','LOOKUP']}
  const reader=new PgWorklist(()=>pool)
  const [job]=await reader.read({},viewer,{})
  const filter={id:job.id}
  const [before]=await reader.read({},viewer,filter)
  const [after]=await reader.read({},viewer,{...filter,summary:true})
  const {summary,...original}=after
  assert.deepEqual(original,before)
  assert.equal(summary.state,job.status)
  assert.equal(summary.record,null)
  const [limited]=await reader.read({},{...viewer,actions:['READ_DETAIL']},{...filter,summary:true})
  assert.ok(!('identity' in limited.summary))
  for(const summary of [false,true]){
    const explain=new PgWorklist(()=>({query:(query,args)=>pool.query('EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) '+query,args)}))
    const [result]=await explain.read({},viewer,{...filter,summary})
    const plan=result['QUERY PLAN'][0],root=plan.Plan
    function walk(node){return [node,...(node.Plans??[]).flatMap(walk)]}
    const nodes=walk(root)
    const scans=nodes.filter(n=>n['Node Type']==='Seq Scan'&&['visits','visit_work_assignments','patients','treatment_courses'].includes(n['Relation Name']))
    console.info({summary,ms:plan['Execution Time'],hits:root['Shared Hit Blocks'],reads:root['Shared Read Blocks'],
      indexes:nodes.map(p=>p['Index Name']).filter(Boolean),scans:scans.map(n=>n['Relation Name'])})
    assert.equal(scans.length,0)
  }
  console.info('OK · 50.000 hồ sơ thử, 50.000 lượt cũ, 100.000 việc đã đóng')
}finally{await demo.close()}
