// Volume-only synthetic history. Use the dedicated schema returned by sandbox().
import assert from 'node:assert/strict'

export async function seedReportHistory(pool, rows, today) {
  const client = await pool.connect()
  try {
    const {
      rows: [scope]
    } = await client.query('SELECT current_schema() AS name, current_database() AS db')
    assert.equal(scope.db, 'clinicflow_test')
    assert.match(scope.name, /^cf_demo_[0-9a-f]{32}$/)
    assert.ok(Number.isSafeInteger(rows) && rows >= 120 && rows <= 100000)
    await client.query('BEGIN')
    await client.query("SET LOCAL statement_timeout='120s'")
    await client.query("SET LOCAL TIME ZONE 'Asia/Ho_Chi_Minh'")
    // One handoff patient comes from seedReportSample. Add 119 today and at most 120 per past day.
    await client.query(
      `CREATE TEMP TABLE load_seed ON COMMIT DROP AS
        SELECT n,uuidv4() AS patient,uuidv4() AS course,uuidv4() AS visit,uuidv4() AS item,
          ($2::date-((n-1)/120)) + time '00:00' +
          ((n-1)%120)*interval '1 minute' AS arrived
        FROM generate_series(2,$1::int) n`,
      [rows, today]
    )
    await client.query(`
      INSERT INTO patients(id,internal_code,display_name,birth_year)
      SELECT patient,'R1-'||lpad(n::text,6,'0'),'Hồ sơ thử '||n,1985 FROM load_seed;

      INSERT INTO treatment_courses(id,patient_id,course_no,status,started_at,completed_at,total_sessions,
        completed_sessions,initial_exam_done,closure_decision,record_completed_at,record_completed_by,
        discharge_recorded_at,discharge_recorded_by)
      SELECT course,patient,1,'COMPLETED',arrived,arrived+interval '26 minutes',1,1,true,
        'Đợt thử tải',arrived+interval '27 minutes',u.id,arrived+interval '28 minutes',u.id
      FROM load_seed CROSS JOIN users u WHERE u.username='owner';

      INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,intake_window_snapshot,
        checked_in_by_user_id,is_retroactive_backfill,counted_in_course,course_counted_at)
      SELECT visit,patient,course,1,'COMPLETED',arrived,'{"windowKey":"R1-LOAD"}',u.id,true,true,arrived+interval '26 minutes'
      FROM load_seed CROSS JOIN users u WHERE u.username='reception';

      WITH method AS (
        SELECT p.id AS procedure_id,pv.id AS version,pv.display_name,e.id AS employee
        FROM procedures p JOIN procedure_versions pv ON pv.procedure_id=p.id AND pv.status='ACTIVE'
        CROSS JOIN employees e WHERE p.code='MASSAGE' AND e.code='CF7-T3'
      ), orders AS (
        INSERT INTO treatment_orders(id,visit_id,ordered_items,confirmed_by_user_id)
        SELECT uuidv4(),visit,jsonb_build_array(jsonb_build_object('orderItemId',item,'procedureId',procedure_id,
          'procedureVersionId',version,'requestedOrder',1)),u.id
        FROM load_seed CROSS JOIN method CROSS JOIN users u WHERE u.username='owner'
        RETURNING id,visit_id
      ), sessions AS (
        INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,status,
          actual_started_at,actual_treatment_end_at)
        SELECT uuidv4(),visit,o.id,employee,'RETROACTIVE','COMPLETED',arrived+interval '5 minutes',arrived+interval '25 minutes'
        FROM orders o JOIN load_seed ON visit=o.visit_id CROSS JOIN method
        RETURNING id,visit_id,actual_started_at,actual_treatment_end_at
      )
      INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,procedure_execution_id,
        order_item_id,method_snapshot,sequence_no,step_kind,status,historical_participants,actual_started_at,actual_ended_at)
      SELECT uuidv4(),s.id,procedure_id,version,uuidv4(),item,jsonb_build_object('name',display_name),1,'HISTORICAL',
        'COMPLETED',jsonb_build_array(jsonb_build_object('employeeId',employee,'role','DIRECT')),
        s.actual_started_at,s.actual_treatment_end_at
      FROM sessions s JOIN load_seed ON visit=s.visit_id CROSS JOIN method`)
    const links = await client.query(`SELECT count(*)::int AS total FROM load_seed l
      JOIN visits v ON v.id=l.visit AND v.course_id=l.course AND v.patient_id=l.patient
      JOIN treatment_orders o ON o.visit_id=v.id
      JOIN treatment_sessions t ON t.visit_id=v.id AND t.order_id=o.id
      JOIN treatment_session_steps s ON s.session_id=t.id AND s.order_item_id=l.item`)
    assert.equal(links.rows[0].total, rows - 1)
    await client.query('COMMIT')
    await client.query(
      'ANALYZE patients,visits,treatment_courses,treatment_orders,treatment_sessions,treatment_session_steps'
    )
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
