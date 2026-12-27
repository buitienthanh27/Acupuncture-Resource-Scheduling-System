-- Synthetic visits for the isolated role tests, including the desk's current shift.
UPDATE clinic_operational_state SET active_window_key='DEMO',active_window_snapshot=jsonb_build_object(
  'key','DEMO','start',floor(extract(epoch FROM now())/60)*60000-3600000,
  'openedAt',floor(extract(epoch FROM now())/60)*60000-3600000,'calendarVersion',1,'openedBy','demo',
  'cutoff',floor(extract(epoch FROM now())/60)*60000+2400000,
  'end',floor(extract(epoch FROM now())/60)*60000+3600000) WHERE id=1;
UPDATE clinic_operational_state SET intake_gate_status='OPEN';
INSERT INTO employees (id,code,full_name,job_title,can_examine,can_treat_on_bed,duty_status,accepts_exam,accepts_treatment)
SELECT uuidv4(),code,label,label,doctor,tech,'ON_DUTY',doctor,tech FROM (VALUES
  ('CF7-D1','Bác sĩ mẫu A',true,false),('CF7-D2','Bác sĩ mẫu B',true,false),
  ('CF7-T1','Kỹ thuật viên mẫu A',false,true),('CF7-T2','Kỹ thuật viên mẫu B',false,true),
  ('CF7-N','Y tế quầy',false,false),
  ('CF7-G2','Hướng dẫn mẫu B',false,false),
  ('CF7-G','Hướng dẫn mẫu',false,false)) x(code,label,doctor,tech);

INSERT INTO users(id,username,display_name,password_hash,employee_id,must_change_password)
SELECT uuidv4(),x.username,x.label,o.password_hash,e.id,false
FROM (VALUES ('reception','Tiếp nhận',null),('dispatch','Điều phối',null),('records','Hồ sơ',null),
  ('nurse','Y tế quầy','CF7-N'),
  ('proxy','Điều phối ghi thay',null),
  ('discharge','Hồ sơ có quyền ra viện',null),
  ('guide2','Hướng dẫn B','CF7-G2'),
  ('doctor','Bác sĩ mẫu A','CF7-D1'),('doctor2','Bác sĩ mẫu B','CF7-D2'),('guide','Hướng dẫn','CF7-G'),
  ('tech','Kỹ thuật viên mẫu A','CF7-T1'),('tech2','Kỹ thuật viên mẫu B','CF7-T2')) x(username,label,code)
LEFT JOIN employees e ON e.code=x.code JOIN users o ON o.username='owner';

INSERT INTO user_positions(user_id,position,employee_id,medical_staff,permissions,granted_by)
SELECT u.id,x.position,u.employee_id,x.position='DOCTOR' OR x.name IN ('nurse','guide'),
  CASE WHEN x.position='DOCTOR' THEN ARRAY['MEASURE','REVIEW_CATEGORY','CLOSE_COURSE','APPROVE_RESUME']
       WHEN x.name IN ('nurse','guide') THEN ARRAY['MEASURE']
       WHEN x.name='proxy' THEN ARRAY['CONFIRM_FOR_OTHER']
       WHEN x.name='dispatch' THEN ARRAY['INTERRUPT','ACK_OVERRUN']
       WHEN x.name='discharge' THEN ARRAY['COMPLETE_RECORD','RECORD_DISCHARGE']
       WHEN x.position='RECORDS' THEN ARRAY['COMPLETE_RECORD'] ELSE '{}'::text[] END,o.id
FROM (VALUES ('reception','RECEPTION'),('nurse','RECEPTION'),('dispatch','DISPATCH'),('proxy','DISPATCH'),('records','RECORDS'),('discharge','RECORDS'),('doctor','DOCTOR'),
  ('doctor','RECORDS'),('doctor2','DOCTOR'),('guide','GUIDE'),('guide2','GUIDE'),('tech','TECHNICIAN'),('tech2','TECHNICIAN')) x(name,position)
JOIN users u ON u.username=x.name JOIN users o ON o.username='owner';

UPDATE procedures SET status='ACTIVE';
UPDATE procedure_versions SET status='ACTIVE',approved_at=now(),approved_by_user_id=(SELECT id FROM users WHERE username='owner') WHERE status<>'ACTIVE';
UPDATE service_packages SET status='ACTIVE',default_sessions=10,approved_at=now(),approved_by_user_id=(SELECT id FROM users WHERE username='owner') WHERE status<>'ACTIVE';
INSERT INTO diagnosis_codes(id,code,display_name,status,approved_by_user_id,approved_at)
  SELECT uuidv4(),'DEMO-01','Mã minh họa','ACTIVE',id,now() FROM users WHERE username='owner' ON CONFLICT DO NOTHING;
UPDATE scheduling_policies SET is_active=true,approved_at=now(),search_budget_ms=2000,approved_by_user_id=(SELECT id FROM users WHERE username='owner') WHERE NOT is_active;
INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,can_monitor,approved_by_user_id,approved_at,valid_from)
SELECT e.id,p.id,true,true,u.id,now()-interval '1 day',now()-interval '1 day'
FROM employees e CROSS JOIN procedures p JOIN users u ON u.username='owner' WHERE e.code IN ('CF7-T1','CF7-T2');

DO $demo$
DECLARE
  patient uuid; course uuid; visit uuid; ord uuid; item uuid; session uuid;
  owner_id uuid:=(SELECT id FROM users WHERE username='owner');
  package uuid:=(SELECT id FROM service_packages WHERE code='PKG_M');
  method uuid:=(SELECT id FROM procedures WHERE code='MASSAGE');
  pv uuid:=(SELECT id FROM procedure_versions WHERE procedure_id=method AND version_no=1);
  start_time timestamptz:=date_trunc('second',now())-interval '25 minutes';
BEGIN
  IF current_setting('clinicflow.fixture_empty_queue',true)='on' THEN RETURN; END IF;
  FOR n IN 1..5 LOOP
    patient:=uuidv4(); course:=uuidv4(); visit:=uuidv4(); ord:=uuidv4(); item:=uuidv4(); session:=uuidv4();
    INSERT INTO patients(id,internal_code,display_name) VALUES (patient,'CF7-0'||n,'Người bệnh mẫu '||n);
    INSERT INTO treatment_courses(id,patient_id,course_no,status,default_package_id,total_sessions,started_at)
      VALUES (course,patient,1,CASE WHEN n<=2 THEN 'PENDING_INITIAL_EXAM' ELSE 'ACTIVE' END,
        CASE WHEN n>2 THEN package END,CASE WHEN n>2 THEN 10 END,start_time-interval '1 hour');
    INSERT INTO visits(id,patient_id,course_id,session_number_target,requires_initial_exam,status,checked_in_by_user_id,
        intake_window_snapshot,arrived_at,queued_for_bed_at)
      VALUES(visit,patient,course,1,n<=2,
        CASE WHEN n<=2 THEN 'WAITING_INITIAL_EXAM' WHEN n=3 THEN 'QUEUED_FOR_BED'
          WHEN n=4 THEN 'IN_TREATMENT' ELSE 'COMPLETED' END,owner_id,'{"windowKey":"DEMO"}',
        start_time-interval '20 minutes',CASE WHEN n>2 THEN start_time-interval '10 minutes' END);
    IF n<=2 THEN
      INSERT INTO initial_examinations(id,visit_id,course_id,examiner_employee_id)
        SELECT uuidv4(),visit,course,id FROM employees WHERE code='CF7-D'||n;
    ELSIF n=3 OR n=4 THEN
      INSERT INTO treatment_orders(id,visit_id,service_package_id,ordered_items,confirmed_by_user_id)
        VALUES(ord,visit,package,jsonb_build_array(jsonb_build_object('procedureId',method,'procedureVersionId',pv,
          'orderItemId',item,'requestedOrder',1)),owner_id);
    END IF;
    IF n=3 OR n=5 THEN
      INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by)
        SELECT uuidv4(),visit,CASE WHEN n=3 THEN 'GUIDE' ELSE 'RECORDS' END,id,owner_id
        FROM users WHERE username=CASE WHEN n=3 THEN 'guide' ELSE 'records' END;
    ELSIF n=4 THEN
      INSERT INTO treatment_sessions(id,visit_id,order_id,bed_id,primary_employee_id,policy_id,
          dispatch_source,status,planned_start_at,planned_treatment_end_at,planned_bed_release_at,actual_started_at)
        SELECT session,visit,ord,b.id,e.id,s.id,'RECOMMENDED_APPROVED','IN_PROGRESS',start_time,
          start_time+interval '20 minutes',start_time+interval '22 minutes',start_time
        FROM beds b CROSS JOIN employees e CROSS JOIN scheduling_policies s
        WHERE b.code='G01' AND e.code='CF7-T1' AND s.version_no=1;
      INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,method_snapshot,
          procedure_execution_id,order_item_id,sequence_no,step_kind,assigned_employee_id,planned_range,status,actual_started_at)
        SELECT uuidv4(),session,method,pv,'{"name":"Xoa bóp"}',uuidv4(),item,1,'DIRECT',id,
          tstzrange(start_time,start_time+interval '20 minutes','[)'),'IN_PROGRESS',start_time
        FROM employees WHERE code='CF7-T1';
    END IF;
  END LOOP;
END $demo$;
