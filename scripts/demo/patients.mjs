// Disposable test rows. Use only a database returned by sandbox().
export async function seedPatientDirectory(db){
  await db.pool.query(`INSERT INTO patients(id,internal_code,display_name,birth_year)
    SELECT uuidv4(),'WEB-LARGE-'||lpad(n::text,4,'0'),'Mẫu danh sách dài',1985 FROM generate_series(1,1200) n;
    INSERT INTO treatment_courses(id,patient_id,course_no,status,total_sessions,initial_exam_done,default_package_id)
    SELECT uuidv4(),id,1,'ACTIVE',10,true,(SELECT id FROM service_packages WHERE code='PKG_M')
    FROM patients WHERE internal_code='WEB-LARGE-0026';
    INSERT INTO visits(id,patient_id,course_id,session_number_target,status,
      arrived_at,intake_window_snapshot,checked_in_by_user_id,is_retroactive_backfill)
    SELECT uuidv4(),c.patient_id,c.id,d,'COMPLETED',
      timestamptz '2025-01-01 09:00+07'+interval '1 day'*(ARRAY[9,11,14,21])[d],'{"windowKey":"BROWSER-HISTORY"}',
      (SELECT id FROM users WHERE username='reception'),d=4
    FROM treatment_courses c JOIN patients p ON p.id=c.patient_id CROSS JOIN generate_series(1,4) d
    WHERE p.internal_code='WEB-LARGE-0026';
    WITH items AS (
      SELECT uuidv4() AS item_id,pr.id AS procedure_id,pv.id AS version_id,pv.display_name,e.id AS employee_id,n
      FROM (VALUES (1,'MASSAGE','TEST-1'),(2,'MOXIBUSTION','TEST-2')) m(n,method,employee)
      JOIN procedures pr ON pr.code=m.method JOIN procedure_versions pv ON pv.procedure_id=pr.id AND pv.status='ACTIVE'
      JOIN employees e ON e.code=m.employee
    ), orders AS (
      INSERT INTO treatment_orders(id,visit_id,ordered_items,confirmed_by_user_id)
      SELECT uuidv4(),v.id,(SELECT jsonb_agg(jsonb_build_object('orderItemId',item_id,
        'procedureId',procedure_id,'procedureVersionId',version_id,'requestedOrder',n) ORDER BY n) FROM items),
        (SELECT id FROM users WHERE username='owner')
      FROM visits v JOIN patients p ON v.patient_id=p.id WHERE p.internal_code='WEB-LARGE-0026' AND v.session_number_target=4
      RETURNING id,visit_id
    ), sessions AS (
      INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,status,actual_started_at,actual_treatment_end_at)
      SELECT uuidv4(),v.id,o.id,(SELECT employee_id FROM items WHERE n=1),'RETROACTIVE','COMPLETED',
        v.arrived_at+interval '5 minutes',v.arrived_at+interval '42 minutes'
      FROM orders o JOIN visits v ON v.id=o.visit_id RETURNING id,actual_started_at,actual_treatment_end_at
    )
    INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,procedure_execution_id,order_item_id,
      method_snapshot,sequence_no,step_kind,status,historical_participants,actual_started_at,actual_ended_at)
    SELECT uuidv4(),s.id,i.procedure_id,i.version_id,uuidv4(),i.item_id,jsonb_build_object('name',i.display_name),
      i.n,'HISTORICAL','COMPLETED',jsonb_build_array(jsonb_build_object('employeeId',i.employee_id,'role','DIRECT')),
      CASE WHEN i.n=1 THEN s.actual_started_at ELSE s.actual_started_at+interval '22 minutes' END,
      CASE WHEN i.n=1 THEN s.actual_started_at+interval '20 minutes' ELSE s.actual_treatment_end_at END
    FROM sessions s CROSS JOIN items i`)
}

export async function seedPatientDay(db){
  await db.pool.query(`INSERT INTO treatment_courses(id,patient_id,course_no)
    SELECT uuidv4(),id,1 FROM patients WHERE internal_code IN ('WEB-LARGE-0027','WEB-LARGE-0028','WEB-LARGE-0029');
    INSERT INTO visits(id,patient_id,course_id,session_number_target,status,
      arrived_at,queued_for_bed_at,intake_window_snapshot,cancel_or_stop_reason,checked_in_by_user_id)
    SELECT uuidv4(),p.id,c.id,seq,stage,
      date_trunc('day',clock_timestamp(),'Asia/Ho_Chi_Minh')+seq*interval '1 minute',
      CASE WHEN stage='TEMPORARILY_ABSENT' THEN date_trunc('day',clock_timestamp(),'Asia/Ho_Chi_Minh') END,
      '{"windowKey":"BROWSER-PRESENT"}',CASE WHEN stage='LEFT_WAITING' THEN 'SHIFT_CAPACITY_DEFERRED' END,
      (SELECT id FROM users WHERE username='reception')
    FROM (VALUES ('WEB-LARGE-0027','COMPLETED',1),('WEB-LARGE-0027','WAITING_INITIAL_EXAM',2),
      ('WEB-LARGE-0028','TEMPORARILY_ABSENT',1),('WEB-LARGE-0029','LEFT_WAITING',1)) specimen(code,stage,seq)
    JOIN patients p ON p.internal_code=code JOIN treatment_courses c ON p.id=c.patient_id`)
}
