import assert from 'node:assert/strict'
import {demoFixture} from './demo/seed.mjs'
import {sandbox} from './demo/database.mjs'
import {seedPositions} from './demo/positions.mjs'

const fixture=await sandbox()
try {
  await demoFixture(fixture).seed(crypto.randomUUID())
  await seedPositions(fixture)
  const c=await fixture.pool.connect()
  try {
    const {rows:[session]}=await c.query(`
      SELECT s.id,o.id AS order_id,o.visit_id,v.patient_id,v.course_id,
        s.primary_employee_id,o.confirmed_by_user_id,o.ordered_items FROM treatment_sessions s
      JOIN treatment_orders o ON o.id=s.order_id JOIN visits v ON v.id=o.visit_id
      WHERE s.status='IN_PROGRESS' LIMIT 1`)
    assert.ok(session)
    const lookup=`SELECT o.version,o.ordered_items
      FROM treatment_sessions s JOIN treatment_orders o ON o.id=s.order_id AND o.visit_id=s.visit_id
      WHERE s.id=$1 FOR SHARE OF o`
    const truth=(await c.query(lookup,[session.id])).rows
    const explain=async(label,sql,args)=>{
      const result=await c.query('EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) '+sql,args)
      const plan=result.rows[0]['QUERY PLAN'][0]
      console.log(label,{hit:plan.Plan['Shared Hit Blocks'],read:plan.Plan['Shared Read Blocks'],
        ms:plan['Execution Time'],indexes:JSON.stringify(plan).match(/"Index Name":"[^"]+"/g),triggers:plan.Triggers})
    }
    await explain('lookup before growth',lookup,[session.id])
    // These visits and sessions supply table cardinality, not treatment records for reporting.
    await c.query(`
      WITH visits_added AS (
        INSERT INTO visits (id,patient_id,course_id,session_number_target,status,arrived_at,checked_in_by_user_id,is_retroactive_backfill)
        SELECT uuidv4(),$1,$2,1,'COMPLETED',now()-interval '1 year',$3,true
        FROM generate_series(1,50000) RETURNING id
      ), orders_added AS (
        INSERT INTO treatment_orders(id,visit_id,ordered_items,confirmed_by_user_id)
        SELECT uuidv4(),id,$4,$3 FROM visits_added RETURNING id,visit_id
      )
      INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,status)
      SELECT uuidv4(),visit_id,id,$5,'RETROACTIVE','COMPLETED' FROM orders_added`,
    [session.patient_id,session.course_id,session.confirmed_by_user_id,JSON.stringify(session.ordered_items),session.primary_employee_id])
    await c.query('ANALYZE treatment_sessions; ANALYZE treatment_orders')
    await explain('lookup after 50000 synthetic sessions and orders',lookup,[session.id])
    assert.deepEqual((await c.query(lookup,[session.id])).rows,truth)
    await c.query('BEGIN')
    try {
      await explain('insert with signed step trigger',`INSERT INTO treatment_session_steps
        (id,session_id,order_item_id,procedure_id,procedure_version_id,method_snapshot,procedure_execution_id,
         sequence_no,step_kind,assigned_employee_id,planned_range)
        SELECT uuidv4(),s.session_id,s.order_item_id,s.procedure_id,s.procedure_version_id,s.method_snapshot,
          uuidv4(),99,s.step_kind,s.assigned_employee_id,s.planned_range FROM treatment_session_steps s
        WHERE s.session_id=$1 LIMIT 1`,[session.id])
      assert.equal((await c.query('SELECT order_version FROM treatment_session_steps WHERE session_id=$1 AND sequence_no=99',
        [session.id])).rows[0].order_version,truth[0].version)
    } finally { await c.query('ROLLBACK') }
  } finally { c.release() }
} finally { await fixture.close() }
