-- Earlier visit in the same course. The last visit owns the records assignment.
DO $fixture$
DECLARE
  last_visit visits%ROWTYPE;
  source uuid:=uuidv4();
  item uuid:=uuidv4();
  ord uuid:=uuidv4();
  session uuid:=uuidv4();
  doctor uuid:=(SELECT id FROM users WHERE username='doctor');
  worker uuid:=(SELECT id FROM employees WHERE code='CF7-T1');
  method uuid:=(SELECT id FROM procedures WHERE code='MASSAGE');
  pv uuid:=(SELECT id FROM procedure_versions WHERE procedure_id=method AND version_no=1);
  -- Optional 8.20 fixture. All settings are transaction-local, in a disposable schema.
  period_day integer:=nullif(current_setting('clinicflow.test_period_day',true),'')::integer;
  ordinal integer:=CASE period_day WHEN 7 THEN 2 WHEN 11 THEN 3 ELSE 1 END;
  started timestamptz:=CASE WHEN period_day IS NOT NULL THEN
      ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date-(21-period_day)+
        CASE WHEN period_day=7 THEN time '23:41' ELSE time '08:10' END) AT TIME ZONE 'Asia/Ho_Chi_Minh'
    WHEN current_setting('clinicflow.test_midnight',true)='on'
    THEN ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date-8+time '23:41') AT TIME ZONE 'Asia/Ho_Chi_Minh'
    ELSE date_trunc('minute',now()-interval '7 days 6 hours') END;
  finished timestamptz:=started+interval '20 minutes';
BEGIN
  SELECT v.* INTO STRICT last_visit FROM visits v JOIN patients p ON p.id=v.patient_id WHERE p.internal_code=CASE WHEN period_day IS NULL THEN 'POS15-SEPARATE' ELSE 'CF7-12' END
    AND v.id=coalesce(nullif(current_setting('clinicflow.test_last_visit',true),'')::uuid,v.id);
  UPDATE visits SET session_number_target=ordinal+1 WHERE id=last_visit.id;
  UPDATE treatment_courses SET completed_sessions=CASE WHEN period_day IS NULL THEN 2 ELSE ordinal END
    WHERE id=last_visit.course_id;
  INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,checked_in_by_user_id,
    intake_window_snapshot,counted_in_course,course_counted_at,patient_diagnosis_id,diagnosis_snapshot)
  VALUES(source,last_visit.patient_id,last_visit.course_id,ordinal,'COMPLETED',started-interval '5 minutes',doctor,
    '{"windowKey":"POS05-TEST"}',true,finished,
    CASE WHEN period_day IS NOT NULL THEN last_visit.patient_diagnosis_id END,
    CASE WHEN period_day IS NOT NULL THEN last_visit.diagnosis_snapshot END);
  INSERT INTO treatment_orders(id,visit_id,service_package_id,ordered_items,confirmed_by_user_id)
  SELECT ord,source,id,jsonb_build_array(jsonb_build_object('procedureId',method,'procedureVersionId',pv,
    'orderItemId',item,'requestedOrder',1)),doctor FROM service_packages WHERE code='PKG_M';
  INSERT INTO treatment_sessions(id,visit_id,order_id,bed_id,primary_employee_id,policy_id,dispatch_source,status,
    planned_start_at,planned_treatment_end_at,planned_bed_release_at,actual_started_at,actual_treatment_end_at,treatment_outcome,cleanup_confirmed_at,cleanup_confirmed_by)
  SELECT session,source,ord,b.id,worker,s.id,'RECOMMENDED_APPROVED','COMPLETED',started,finished,
    finished+interval '2 minutes',started,finished,'NORMAL',finished+interval '2 minutes',doctor
  FROM beds b CROSS JOIN scheduling_policies s WHERE b.code='G01' AND s.version_no=1;
  INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,method_snapshot,
    procedure_execution_id,order_item_id,sequence_no,step_kind,assigned_employee_id,planned_range,status,actual_started_at,actual_ended_at)
  VALUES(uuidv4(),session,method,pv,'{"name":"Xoa bóp"}',uuidv4(),item,1,'DIRECT',worker,
    tstzrange(started,finished,'[)'),'COMPLETED',started,finished);
  IF ordinal=1 THEN
    UPDATE employee_qualifications SET approved_at=started-interval '1 day',valid_from=started-interval '1 day'
      WHERE procedure_id=method AND employee_id IN (SELECT id FROM employees WHERE code IN ('CF7-T1','CF7-T2'));
  END IF;
  UPDATE treatment_sessions SET dispatch_explanation='{"orderVersion":1}' WHERE id=session;
  UPDATE treatment_session_steps SET effective_segments=jsonb_build_array(jsonb_build_object(
    'id',uuidv4(),'kind','DIRECT','employeeId',worker,'actorId',doctor,'source','DEMO',
    'start',floor(extract(epoch FROM started)*1000),'end',floor(extract(epoch FROM finished)*1000)))
    WHERE session_id=session;
  INSERT INTO resource_reservations(id,session_id,resource_kind,resource_id,reservation_phase,occupied_range,
    bed_contact_at,bed_vacated_at,cleanup_started_at,cleanup_min_minutes,cleanup_employee_id,cleanup_confirmed_at,
    cleanup_confirmed_by,status)
  SELECT uuidv4(),session,'BED',bed_id,'ACTUAL',tstzrange(started,finished+interval '2 minutes','[)'),
    started,finished,finished,2,worker,finished+interval '2 minutes',doctor,'RELEASED'
  FROM treatment_sessions WHERE id=session;
  INSERT INTO audit_logs(id,actor_user_id,action_code,entity_type,entity_id)
  VALUES(uuidv4(),doctor,'DAILY_EXPORT_SAVED','DAILY_EXPORT',(finished AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text);
END $fixture$;
