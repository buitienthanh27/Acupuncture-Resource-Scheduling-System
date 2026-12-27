// Run after web:build. All SQL is scoped to sandbox(), which owns and drops this schema.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {PgReferrals} from '../dist/backend/infrastructure/repositories/clinical/referrals.js'
import {sandbox} from './demo/database.mjs'
import {demoFixture} from './demo/seed.mjs'
import {seedPositions} from './demo/positions.mjs'

const db=await sandbox()
try{
  await demoFixture(db).seed(randomUUID())
  await seedPositions(db)
  const client=await db.pool.connect()
  sample:try{
    await client.query('BEGIN')
    const q=(sql,args=[])=>client.query(sql,args)
    const guide=process.argv.includes('--guide'),legacy=process.argv.includes('--legacy')
    const desk=process.argv.includes('--desk')
    assert.ok([guide,legacy,desk].filter(Boolean).length<=1)
    const index=legacy?'legacy_entry_receipts_pkey':guide?'guide_jobs_by_visit':'record_jobs_by_visit'
    const definition=legacy?'ALTER TABLE legacy_entry_receipts ADD PRIMARY KEY (visit_id,clinic_day,recovery_epoch,source_id,field_code,source_revision)':
      (await q('SELECT indexdef FROM pg_indexes WHERE schemaname=current_schema() AND indexname=$1',[index])).rows[0].indexdef
    if(legacy){
      assert.equal((await q('SELECT current_schema() AS name')).rows[0].name,db.role.slice('runtime_'.length))
      await q('ALTER TABLE legacy_entry_receipts DROP CONSTRAINT legacy_entry_receipts_pkey')
    }else if(!desk)await q('DROP INDEX '+index)
    await q(`CREATE TEMP TABLE batch AS SELECT uuidv4() AS patient,uuidv4() AS course,uuidv4() AS visit,n
      FROM generate_series(1,30000) n;
      INSERT INTO patients(id,internal_code,display_name)
      SELECT patient,'REC-'||n,'Hồ sơ thử' FROM batch;
      INSERT INTO treatment_courses(id,patient_id,course_no,default_package_id,total_sessions,completed_sessions,status,started_at)
      SELECT course,patient,1,p.id,1,1,'COMPLETED',now()-interval '1 day' FROM batch JOIN service_packages p ON p.code='PKG_M';
      INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,checked_in_by_user_id,intake_window_snapshot)
      SELECT visit,patient,course,1,'COMPLETED',now(),u.id,'{"windowKey":"BENCH"}' FROM batch JOIN users u ON u.username='doctor'`)
    const insert=legacy?`INSERT INTO legacy_entry_receipts
      (visit_id,patient_id,course_id,clinic_day,recovery_epoch,source_id,field_code,source_revision,actor_id,active_position,recorded_at)
      SELECT visit,patient,course,current_date,s.recovery_epoch,uuidv4(),'time','1',u.id,'RECORDS',now()
      FROM batch CROSS JOIN clinic_operational_state s JOIN users u ON u.username='records' WHERE n<=$1`:
      `INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by,status,assigned_at,ended_at)
      SELECT uuidv4(),visit,'${guide?'GUIDE':'RECORDS'}',u.id,u.id,'DONE',now()-interval '1 minute',now()
      FROM batch JOIN users u ON u.username='${guide?'guide':'records'}' WHERE n<=$1`
    await q(insert,[30000])
    if(desk){
      // Keep the existing partial indexes. Model open jobs among completed historical jobs.
      await q(`INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by)
        SELECT uuidv4(),visit,'RECORDS',u.id,u.id FROM batch JOIN users u ON u.username='records' WHERE n<=50`)
      await q('ANALYZE visit_work_assignments')
      const expected=await q(`SELECT id FROM visit_work_assignments
        WHERE position='RECORDS' AND status IN ('ASSIGNED','IN_PROGRESS') ORDER BY visit_id`)
      const statements=[]
      const repo=new PgReferrals(()=>({query(sql){statements.push(sql);return q(sql)}}))
      const live=await repo.openRecords()
      assert.deepEqual(live.map(r=>r.id),expected.rows.map(r=>r.id))
      assert.equal(statements.length,1)
      await measure('lock open records',statements[0],[])
      await measure('1000 inserts',insert,[1000])
      console.info((await q(`SELECT pg_relation_size('single_visit_recipient') AS unique_bytes,
        pg_relation_size('open_recipient_work') AS recipient_bytes`)).rows[0])
      break sample
    }
    await q('ANALYZE visits; ANALYZE visit_work_assignments; ANALYZE legacy_entry_receipts')
    const {course,visit,patient}=(await q('SELECT course,visit,patient FROM batch WHERE n=5000')).rows[0]
    const args=legacy?[visit,db.epoch,patient,course]:[guide?visit:course]
    const lookup=legacy?`SELECT DISTINCT ON (source_id,field_code) * FROM legacy_entry_receipts
      WHERE visit_id=$1 AND clinic_day=current_date AND recovery_epoch=$2 AND patient_id=$3 AND course_id=$4
      ORDER BY source_id,field_code,sequence_no DESC`:
      guide?`SELECT recipient_id,status FROM visit_work_assignments
      WHERE visit_id=$1 AND position='GUIDE' ORDER BY assigned_at DESC,id DESC LIMIT 1 FOR SHARE`:
      `SELECT a.visit_id,a.recipient_id,a.status FROM visits v JOIN visit_work_assignments a ON a.visit_id=v.id
      WHERE v.course_id=$1 AND a.position='RECORDS' AND a.status<>'CANCELLED'
      ORDER BY a.ended_at DESC NULLS FIRST,a.assigned_at DESC,a.id DESC LIMIT 1 FOR UPDATE OF a`
    const result=(await q(lookup,args)).rows
    assert.equal(result.length,1)
    async function measure(label,sql,args){
      const {rows}=await q('EXPLAIN (ANALYZE,BUFFERS,WAL,FORMAT JSON) '+sql,args)
      const report=rows[0]['QUERY PLAN'][0],plan=report.Plan
      console.info(label,{ms:report['Execution Time'],hit:plan['Shared Hit Blocks'],read:plan['Shared Read Blocks'],
        walBytes:plan['WAL Bytes'],...(desk?{rows:plan['Actual Rows'],indexes:JSON.stringify(plan).match(/"Index Name":"[^"]+"/g)}
          :{usesNewIndex:JSON.stringify(plan).includes(index)})})
    }
    for(const step of ['before','after']){
      if(step==='after'){
        await q(definition)
        console.info('index bytes', (await q('SELECT pg_relation_size($1) AS bytes',[index])).rows[0].bytes)
      }
      assert.deepEqual((await q(lookup,args)).rows,result)
      await measure(step+' lookup',lookup,args)
      await q('SAVEPOINT sample')
      await measure(step+' 1000 inserts',insert,[1000])
      await q('ROLLBACK TO SAVEPOINT sample')
    }
  }finally{
    await client.query('ROLLBACK')
    client.release()
  }
}finally{await db.close()}
