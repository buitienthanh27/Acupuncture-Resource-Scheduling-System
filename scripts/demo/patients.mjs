// Disposable test rows. Use only a database returned by sandbox().
export async function seedPatientDirectory(db){
  await db.pool.query(`INSERT INTO patients(id,internal_code,display_name,birth_year)
    SELECT uuidv4(),'WEB-LARGE-'||lpad(n::text,4,'0'),'Mẫu danh sách dài',1985 FROM generate_series(1,1200) n;
    INSERT INTO treatment_courses(id,patient_id,course_no,status,total_sessions,initial_exam_done,default_package_id)
    SELECT uuidv4(),id,1,'ACTIVE',10,true,(SELECT id FROM service_packages WHERE code='PKG_M')
    FROM patients WHERE internal_code='WEB-LARGE-0026';
    INSERT INTO visits(id,patient_id,course_id,session_number_target,status,
      arrived_at,intake_window_snapshot,checked_in_by_user_id)
    SELECT uuidv4(),c.patient_id,c.id,d,'COMPLETED',
      timestamptz '2025-01-10 09:00+07'+interval '1 day'*d,'{"windowKey":"BROWSER-HISTORY"}',
      (SELECT id FROM users WHERE username='reception')
    FROM treatment_courses c JOIN patients p ON p.id=c.patient_id CROSS JOIN generate_series(1,4) d
    WHERE p.internal_code='WEB-LARGE-0026'`)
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
