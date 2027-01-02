import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { sandbox } from './demo/database.mjs'
import { demoFixture } from './demo/seed.mjs'
import { seedPositions } from './demo/positions.mjs'
import { PgDeliveryScope } from '../dist/backend/infrastructure/repositories/clinical/delivery-scope.js'
import { PgRecordFacts } from '../dist/backend/infrastructure/repositories/clinical/record-facts.js'
import { PgExportLog } from '../dist/backend/infrastructure/repositories/identity/export-log.js'

// Synthetic, disposable schema only. Profile the repository SQL, never a shortened copy.
const fixture = await sandbox()
try {
  await demoFixture(fixture).seed(randomUUID())
  await seedPositions(fixture)
  const db = fixture.pool
  const {
    rows: [{ schema, actor }]
  } = await db.query("SELECT current_schema() AS schema,id AS actor FROM users WHERE username='records'")
  assert.match(schema, /^cf_demo_[0-9a-f]{32}$/)
  assert.equal(fixture.role, 'runtime_' + schema)
  const {
    rows: [refs]
  } = await db.query(`SELECT e.id AS worker,p.id AS method,v.id AS version,u.id AS signer
    FROM employees e CROSS JOIN procedures p JOIN procedure_versions v ON v.procedure_id=p.id AND v.version_no=1
    CROSS JOIN users u WHERE p.code='MASSAGE' AND e.code='CF7-T1' AND u.username='doctor'`)
  const client = await db.connect()
  try {
    await client.query('BEGIN')
    await client.query(`WITH people AS (
      INSERT INTO patients(id,internal_code,display_name)
      SELECT uuidv4(),'DAY-'||n,'Mẫu' FROM generate_series(1,5000) n RETURNING id
    ) INSERT INTO treatment_courses(id,patient_id,course_no,default_package_id,total_sessions,status,started_at)
      SELECT uuidv4(),p.id,1,g.id,3,'ACTIVE','2025-01-01' FROM people p CROSS JOIN service_packages g WHERE g.code='PKG_M'`)
    await client.query(
      `INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,is_retroactive_backfill,
      checked_in_by_user_id,counted_in_course,course_counted_at)
      SELECT uuidv4(),p.id,c.id,n,'COMPLETED',t,true,$1,true,t+interval '20 minutes'
      FROM patients p JOIN treatment_courses c ON p.id=c.patient_id CROSS JOIN generate_series(1,3) n
      CROSS JOIN LATERAL (SELECT '2025-01-01T08:00:00+07:00'::timestamptz + (n-1)*interval '1 day' AS t) clock
      WHERE p.internal_code LIKE 'DAY-%'`,
      [refs.signer]
    )
    await client.query(`UPDATE visits SET is_retroactive_backfill=false,intake_window_snapshot='{"windowKey":"W9"}' WHERE session_number_target=3
      AND patient_id IN (SELECT id FROM patients WHERE internal_code LIKE 'DAY-%')`)
    await client.query(
      `WITH orders AS (
      INSERT INTO treatment_orders(id,visit_id,ordered_items,confirmed_by_user_id)
      SELECT uuidv4(),v.id,jsonb_build_array(jsonb_build_object('procedureId',$1::uuid,'procedureVersionId',$2::uuid,
        'orderItemId',uuidv4(),'requestedOrder',1)),$3
      FROM visits v JOIN patients p ON v.patient_id=p.id WHERE p.internal_code LIKE 'DAY-%' RETURNING *
    ), sessions AS (
      INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,
      actual_started_at,actual_treatment_end_at,status,treatment_outcome)
      SELECT uuidv4(),v.id,o.id,$4,'RETROACTIVE',v.arrived_at,v.course_counted_at,'COMPLETED','NORMAL'
      FROM orders o JOIN visits v ON v.id=o.visit_id RETURNING *
    ) INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,procedure_execution_id,
      order_item_id,method_snapshot,sequence_no,step_kind,historical_participants,status,actual_started_at,actual_ended_at,
      confirmed_by_user_id)
      SELECT uuidv4(),s.id,$1,$2,uuidv4(),(o.ordered_items->0->>'orderItemId')::uuid,'{"name":"Mẫu"}',1,
        'HISTORICAL',jsonb_build_array(jsonb_build_object('employeeId',$4::uuid,'role','DIRECT')),
        'COMPLETED',s.actual_started_at,s.actual_treatment_end_at,$3
      FROM sessions s JOIN orders o ON o.id=s.order_id`,
      [refs.method, refs.version, refs.signer, refs.worker]
    )
    await client.query(
      `INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by)
      SELECT uuidv4(),v.id,'RECORDS',CASE WHEN substring(p.internal_code from 5)::int<=100 THEN $1::uuid ELSE $2::uuid END,$2
      FROM visits v JOIN patients p ON p.id=v.patient_id WHERE p.internal_code LIKE 'DAY-%' AND v.session_number_target=3`,
      [actor, refs.signer]
    )
    for (const table of [
      'visits',
      'treatment_courses',
      'visit_work_assignments',
      'treatment_sessions',
      'treatment_session_steps'
    ])
      await client.query('ANALYZE ' + table)
    const profile = []
    const resolve = () => ({
      async query(sql, params) {
        const { rows } = await client.query('EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) ' + sql, params)
        const plan = rows[0]['QUERY PLAN'][0]
        profile.push({
          ms: plan['Execution Time'],
          rows: plan.Plan['Actual Rows'],
          hits: plan.Plan['Shared Hit Blocks'],
          read: plan.Plan['Shared Read Blocks'],
          indexes: [...new Set(JSON.stringify(plan.Plan).match(/"Index Name":"[^"]+"/g))]
        })
        return client.query(sql, params)
      }
    })
    const log = new PgExportLog(resolve)
    const facts = new PgRecordFacts(resolve, (tx, ids) => log.executionEdits(tx, ids))
    const assigned = await new PgDeliveryScope(resolve).assignedVisits(null, actor)
    const days = await facts.entryDays(null, assigned)
    console.log(
      {
        visits: assigned.length,
        days: days.length,
        requests: profile.length,
        bytes: Buffer.byteLength(JSON.stringify(days))
      },
      profile
    )
    assert.equal(profile.length, 3)
    assert.equal(new Set(days.map((row) => row.recordId)).size, 100)
    for (const date of ['2025-01-01', '2025-01-02', '2025-01-03'])
      assert.equal(days.filter((row) => row.day === date).length, 100)
    assert.equal(days.length, 300)
  } finally {
    await client.query('ROLLBACK')
    client.release()
  }
} finally {
  await fixture.close()
}
