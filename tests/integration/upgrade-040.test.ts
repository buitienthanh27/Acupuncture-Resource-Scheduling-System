import { readMigration } from '../migrations.js'
import {randomUUID as id} from 'node:crypto'
import {Pool} from 'pg'
import {it,expect} from 'vitest'
import {fixture} from './catalog-fixture.js'
import {testDatabase} from './provider.js'

it('031 → 040 preserves exam history, excludes simultaneous holds and isolates historical steps',async()=>{
  const db=fixture(),role='runtime_'+db.schema
  const patient=id(),course=id(),visit=id(),exam=id(),actor=id(),desk=id(),staff=id()
  const {pool}=db
  try{
    await db.create()
    await db.tx.run(async tx=>{
      const c=db.tx.resolve(tx)
      await c.query('CREATE ROLE '+role+' NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE')
      await c.query("SELECT set_config('clinicflow.runtime_role',$1,true)",[role])
      for(const name of ['020_identity_audit','030_intake_diagnoses','031_exam_reservations'] as const)
        await c.query(await readMigration(name))
      await c.query("INSERT INTO users(id,username,password_hash,must_change_password,display_name) VALUES ($1,'fixture','disabled',false,'Test')",[actor])
      await c.query("INSERT INTO patients(id,internal_code,display_name) VALUES($1,'P','Test')",[patient])
      await c.query('INSERT INTO treatment_courses(id,patient_id,course_no) VALUES($1,$2,1)',[course,patient])
      await c.query(`INSERT INTO visits(id,patient_id,course_id,status,session_number_target,checked_in_by_user_id,intake_window_snapshot)
        VALUES ($1,$2,$3,'IN_INITIAL_EXAM',1,$4,'{"windowKey":"2026-12-17/AM"}')`,[visit,patient,course,actor])
      await c.query('INSERT INTO initial_examinations(id,visit_id,course_id) VALUES ($1,$2,$3)',[exam,visit,course])
      await c.query(`INSERT INTO resource_reservations(id,initial_exam_id,resource_kind,resource_id,reservation_phase,occupied_range)
        VALUES(uuidv4(),$1,'EXAM_DESK',$2,'ACTUAL',tstzrange(now(),NULL,'[)')),
              (uuidv4(),$1,'STAFF_DIRECT',$3,'ACTUAL',tstzrange(now(),NULL,'[)')),
              (uuidv4(),$1,'STAFF_DIRECT',$3,'PLANNED',tstzrange(now(),now()+interval '5 min','[)'))`,[exam,desk,staff])
    })
    const holds=async()=> (await pool.query('SELECT id,initial_exam_id,resource_kind,resource_id,reservation_phase,occupied_range::text FROM resource_reservations ORDER BY id')).rows
    const migration=await readMigration('040_treatment_execution')
    const edge=migration.indexOf('-- OC04-GUARDS-20261218:')
    expect(edge).toBeGreaterThan(0)
    const original=await holds()
    expect(original).toHaveLength(3)
    await db.tx.run(async tx=>{
      const c=db.tx.resolve(tx)
      await c.query("SELECT set_config('clinicflow.runtime_role',$1,true)",[role])
      await c.query(migration.slice(0,edge))
    })
    expect(await holds()).toEqual(original)
    expect((await pool.query('SELECT * FROM information_schema.tables WHERE table_schema=current_schema()')).rowCount).toBe(26)
    const order=id(),session=id()
    await pool.query(`INSERT INTO treatment_orders(id,visit_id,confirmed_by_user_id,ordered_items) VALUES ($1,$2,$3,'[{"orderItemId":"test"}]')`,
      [order,visit,actor])
    await pool.query(`INSERT INTO treatment_sessions(id,order_id,visit_id,bed_id,primary_employee_id,policy_id,
      planned_start_at,planned_treatment_end_at,planned_bed_release_at,dispatch_source)
      SELECT $1,$2,$3,(SELECT id FROM beds WHERE code='G01'),(SELECT id FROM employees LIMIT 1),
      (SELECT id FROM scheduling_policies LIMIT 1),now(),now()+interval '5 min',now()+interval '6 min','AUTO_ASSIGN'`,[session,order,visit])
    const hold=(owner:string,kind:string,resource:string)=>pool.query(`INSERT INTO resource_reservations
      (id,session_id,resource_kind,resource_id,reservation_phase,occupied_range)
      VALUES(uuidv4(),$1,$2,$3,'ACTUAL',tstzrange(now(),NULL,'[)'))`,[owner,kind,resource])
    await expect(hold(session,'STAFF_DIRECT',staff)).rejects.toMatchObject({code:'23P01'})
    await expect(hold(session,'EXAM_DESK',desk)).rejects.toMatchObject({code:'23514'})
    await expect(pool.query('UPDATE resource_reservations SET session_id=$1 WHERE initial_exam_id=$2',[session,exam]))
      .rejects.toMatchObject({code:'23514'})
    const bed=id()
    // Stage the winning INSERT, then contend on its uncommitted GiST entry.
    // Simultaneous uncoordinated speculative inserts can deadlock each other.
    const winner=await pool.connect()
    try {
      await winner.query('BEGIN')
      await winner.query(`INSERT INTO resource_reservations(id,session_id,resource_kind,resource_id,reservation_phase,occupied_range)
        VALUES(uuidv4(),$1,'BED',$2,'ACTUAL',tstzrange(now(),NULL,'[)'))`,[session,bed])
      const attempts=Promise.allSettled(Array.from({length:49},()=>hold(session,'BED',bed)))
      await expect.poll(async()=> (await winner.query(`SELECT EXISTS (SELECT FROM pg_locks
        WHERE pg_backend_pid()=ANY(pg_blocking_pids(pid))) AS waiting`)).rows[0].waiting,{timeout:3000}).toBe(true)
      await winner.query('COMMIT')
      expect((await attempts).map(t=>t.status==='rejected'?t.reason.code:'unexpected success')).toEqual(Array(49).fill('23P01'))
      expect((await pool.query("SELECT FROM resource_reservations WHERE resource_id=$1",[bed])).rowCount).toBe(1)
    } finally {winner.release(true)}
    await expect(pool.query("UPDATE resource_reservations SET status='RELEASED' WHERE resource_id=$1",[bed]))
      .rejects.toMatchObject({code:'23514'})
    await pool.query("UPDATE resource_reservations SET status='RELEASED',unused_verified_by=$1,unused_verified_at=now() WHERE resource_id=$2",[actor,bed])
    const existing=await holds()
    await db.tx.run(async tx=>{await db.tx.resolve(tx).query(migration.slice(edge))})
    expect(await holds()).toEqual(existing)
    await expect(pool.query("UPDATE resource_reservations SET bed_contact_at=now() WHERE resource_id=$1",[bed]))
      .rejects.toMatchObject({code:'23514'})
    const [a,b]=(await pool.query('SELECT id,procedure_id FROM procedure_versions ORDER BY id')).rows
    const step=(sid:string,kind:string,version:string)=>pool.query(`INSERT INTO treatment_session_steps
      (id,session_id,procedure_id,procedure_version_id,procedure_execution_id,order_item_id,method_snapshot,sequence_no,
        step_kind,status,historical_participants,planned_range,actual_started_at,actual_ended_at)
      VALUES (uuidv4(),$1,$2,$3,uuidv4(),uuidv4(),'{}',1,$4::varchar,'COMPLETED',
        CASE WHEN $4='HISTORICAL' THEN '[{"employeeId":"demo"}]'::jsonb END,
        CASE WHEN $4<>'HISTORICAL' THEN tstzrange(now()-interval '1 min',now(),'[)') END,
        now()-interval '1 min',now())`,[sid,a.procedure_id,version,kind])
    await expect(step(session,'HISTORICAL',a.id)).rejects.toMatchObject({code:'23514'})
    for(const kind of ['DIRECT','MACHINE_RUN']) await expect(step(session,kind,b.id)).rejects.toMatchObject({code:'23503'})
    await step(session,'DIRECT',a.id)
    await pool.query("UPDATE treatment_sessions SET status='CANCELLED' WHERE id=$1",[session])
    const hist=id()
    await pool.query(`INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,status)
      SELECT $1,$2,$3,id,'RETROACTIVE','COMPLETED' FROM employees LIMIT 1`,[hist,visit,order])
    await expect(step(hist,'HISTORICAL',b.id)).rejects.toMatchObject({code:'23503'})
    await expect(step(hist,'DIRECT',a.id)).rejects.toMatchObject({code:'23514'})
    await step(hist,'HISTORICAL',a.id)
    await expect(hold(hist,'BED',id())).rejects.toMatchObject({code:'23514'})
    expect((await pool.query("SELECT * FROM treatment_session_steps")).rowCount).toBe(2)
  }finally{
    await db.close()
    const admin=new Pool(testDatabase(process.env))
    try{await admin.query('DROP ROLE IF EXISTS '+role)}finally{await admin.end()}
  }
},30000)
