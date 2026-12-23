-- Additional qualified staff and five ordered visits for the multi-workstation review.
INSERT INTO employees (id,code,full_name,job_title,can_examine,can_treat_on_bed,duty_status,accepts_exam,accepts_treatment)
SELECT uuidv4(),'CF7-T'||n,'Kỹ thuật viên mẫu '||chr(64+n),'KTV',false,true,'ON_DUTY',false,true FROM generate_series(3,4) n;
INSERT INTO users(id,username,display_name,password_hash,employee_id,must_change_password)
SELECT uuidv4(),'tech'||right(e.code,1),e.full_name,o.password_hash,e.id,false FROM employees e CROSS JOIN users o
WHERE e.code IN ('CF7-T3','CF7-T4') AND o.username='owner';
INSERT INTO user_positions(user_id,position,employee_id,medical_staff,permissions,granted_by)
SELECT u.id,'TECHNICIAN',u.employee_id,false,'{}',o.id FROM users u CROSS JOIN users o
WHERE o.username='owner' AND u.username IN ('tech3','tech4');
INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,can_monitor,approved_by_user_id,approved_at,valid_from)
SELECT e.id,p.id,true,false,u.id,now()-interval '1 day',now()-interval '1 day'
FROM employees e CROSS JOIN procedures p CROSS JOIN users u WHERE e.code IN ('CF7-T3','CF7-T4')
  AND u.username='owner' AND p.code='MASSAGE';

DO $group$
DECLARE
  patient uuid; course uuid; visit uuid; fact uuid; item uuid;
  signer users%ROWTYPE:=(SELECT u FROM users u WHERE username='doctor');
  nurse users%ROWTYPE:=(SELECT u FROM users u WHERE username='nurse');
  diagnosis diagnosis_codes%ROWTYPE:=(SELECT d FROM diagnosis_codes d WHERE code='DEMO-01');
  pkg service_packages%ROWTYPE:=(SELECT p FROM service_packages p WHERE code='PKG_M');
  method uuid:=(SELECT id FROM procedures WHERE code='MASSAGE');
  pv uuid:=(SELECT id FROM procedure_versions WHERE procedure_id=method AND status='ACTIVE');
  at_time timestamptz;
BEGIN
  FOR n IN 6..(CASE WHEN current_setting('clinicflow.demo_ten',true)='on' THEN 13 ELSE 10 END) LOOP
    patient:=uuidv4(); course:=uuidv4(); visit:=uuidv4(); fact:=uuidv4(); item:=uuidv4();
    at_time:=now()-(15-n)*interval '1 minute';
    INSERT INTO patients(id,internal_code,display_name) VALUES(patient,'CF7-'||lpad(n::text,2,'0'),'Người bệnh mẫu '||n);
    INSERT INTO treatment_courses(id,patient_id,course_no,status,default_package_id,total_sessions,started_at)
      VALUES(course,patient,1,'ACTIVE',pkg.id,10,at_time-interval '5 minutes');
    INSERT INTO patient_diagnoses(id,patient_id,diagnosis_code_id,confirmed_by_employee_id,confirmed_by_user_id,
      verified_at,effective_from,reason,source_ref)
      VALUES(fact,patient,diagnosis.id,signer.employee_id,signer.id,at_time,at_time,'Dữ liệu mẫu','Sổ thử');
    INSERT INTO visits(id,patient_id,course_id,session_number_target,requires_initial_exam,status,checked_in_by_user_id,
      intake_window_snapshot,arrived_at,queued_for_bed_at,bp_measured_at,bp_recorded_at,bp_actor_id,bp_employee_id,
      patient_diagnosis_id,diagnosis_snapshot)
      VALUES(visit,patient,course,1,false,'QUEUED_FOR_BED',nurse.id,'{"windowKey":"DEMO"}',at_time-interval '4 minutes',
        at_time,at_time,at_time,nurse.id,nurse.employee_id,fact,jsonb_build_object('id',diagnosis.id,'version',diagnosis.version,
          'code',diagnosis.code,'source','Sổ thử','employeeId',signer.employee_id));
    INSERT INTO treatment_orders(id,visit_id,service_package_id,package_snapshot,ordered_items,confirmed_by_user_id,clinical_review)
      VALUES(uuidv4(),visit,pkg.id,jsonb_build_object('id',pkg.id,'version',pkg.version,'sequence','FIXED'),
        jsonb_build_array(jsonb_build_object('procedureId',method,'procedureVersionId',pv,'orderItemId',item,'requestedOrder',1)),
        signer.id,jsonb_build_object('employeeId',signer.employee_id,'actor',signer.id,'source','Sổ thử'));
  END LOOP;
END $group$;
