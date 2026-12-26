-- Disposable web fixture. Two exam, one verification, two pending measurement,
-- four awaiting placement and one reserved, plus one absent and one actual in progress.
-- Seed a dated baseline only in this isolated sample. The nine beds were active at shift opening.
WITH opening AS (
  SELECT to_timestamp((active_window_snapshot->>'start')::float8/1000) AS started FROM clinic_operational_state
), seeded AS (
  UPDATE beds SET created_at=opening.started FROM opening WHERE station_kind='TREATMENT_BED'
  RETURNING beds.id,beds.created_at,beds.version,beds.admin_status
)
INSERT INTO audit_logs(id,actor_kind,occurred_at,action_code,entity_type,entity_id,reason,after_state)
SELECT uuidv4(),'SYSTEM',created_at,'BED_CHANGED','bed',id::text,'DEMO',
  jsonb_build_object('id',id,'version',version,'admin',admin_status) FROM seeded;
INSERT INTO clinic_rooms(id,code,name) VALUES (uuidv4(),'P02','Phòng 2');
UPDATE beds SET room_zone='P02' WHERE code IN ('G06','G07','G08','G09');
-- Only M08 matches the machine prescribed for CF7-08.
UPDATE machines SET device_type='DEMO_OTHER' WHERE code<>'M08';
UPDATE machines SET admin_status='MAINTENANCE' WHERE code='M08';
UPDATE clinic_operational_state SET operating_calendar='{"timezone":"Asia/Ho_Chi_Minh","cutoffBeforeEndMinutes":20,"windows":[{"code":"A","start":"00:00","end":"23:59"}]}';
UPDATE visits v SET bp_measured_at=NULL,bp_recorded_at=NULL,bp_actor_id=NULL,bp_employee_id=NULL
  FROM patients p WHERE v.patient_id=p.id AND p.internal_code IN ('CF7-10','CF7-11');
UPDATE visits v SET status='PENDING_EXTERNAL',queued_for_bed_at=NULL
  FROM patients p WHERE v.patient_id=p.id AND p.internal_code='CF7-11';
DELETE FROM treatment_orders o USING visits v,patients p WHERE o.visit_id=v.id AND v.patient_id=p.id AND p.internal_code='CF7-11';
UPDATE visits v SET status='TEMPORARILY_ABSENT' FROM patients p WHERE v.patient_id=p.id AND p.internal_code='CF7-13';
INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by)
  SELECT uuidv4(),v.id,'GUIDE',u.id,o.id FROM visits v JOIN patients p ON p.id=v.patient_id
  CROSS JOIN users u CROSS JOIN users o WHERE p.internal_code='CF7-09' AND u.username='guide2' AND o.username='dispatch';

-- D2 may explicitly switch between examination and execution. T2 has the technical
-- skill for the same procedure, but lacks the physician credential.
UPDATE employees SET can_treat_on_bed=true,accepts_treatment=true WHERE code='CF7-D2';
INSERT INTO user_positions(user_id,position,employee_id,medical_staff,permissions,granted_by)
  SELECT d.id,'TECHNICIAN',d.employee_id,true,'{}',o.id FROM users d CROSS JOIN users o
  WHERE d.username='doctor2' AND o.username='owner';
DO $demo$
DECLARE
  owner_id uuid:=(SELECT id FROM users WHERE username='owner');
  proc uuid; pkg uuid; label text; minutes int;
BEGIN
  FOR n IN 1..2 LOOP
    proc:=uuidv4(); pkg:=uuidv4();
    label:=CASE WHEN n=1 THEN 'Kéo' ELSE 'Bài tập mẫu' END;
    minutes:=CASE WHEN n=1 THEN 18 ELSE 22 END;
    INSERT INTO procedures(id,code,display_name,status) VALUES(proc,'DEMO_DIRECT_'||n,label,'ACTIVE');
    INSERT INTO procedure_versions(id,procedure_id,display_name,version_no,steps_definition,total_minutes,status,approved_by_user_id,approved_at)
      VALUES(uuidv4(),proc,label,1,jsonb_build_array(jsonb_build_object('stepOrder',1,'stepKind','DIRECT','durationMinutes',minutes,
        'allowCloseoutHandoff',false,'requiresDoctor',n=1)),minutes,'ACTIVE',owner_id,now()-interval '1 day');
    INSERT INTO service_packages(id,code,display_name,default_sessions)
      VALUES(pkg,'DEMO_P_'||n,label,10);
    INSERT INTO service_package_items(package_id,procedure_id,default_order) VALUES(pkg,proc,1);
    UPDATE service_packages SET status='ACTIVE',approved_by_user_id=owner_id,approved_at=now() WHERE id=pkg;
    INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,approved_by_user_id,approved_at,valid_from)
      SELECT id,proc,true,owner_id,now()-interval '1 day',now()-interval '1 day' FROM employees
      WHERE (n=1 AND code IN ('CF7-D2','CF7-T2')) OR (n=2 AND code='CF7-T4');
  END LOOP;
END $demo$;

UPDATE treatment_orders o SET version=o.version+1,service_package_id=g.id,
  package_snapshot=jsonb_build_object('id',g.id,'version',g.version,'sequence','FIXED'),
  ordered_items=jsonb_build_array(jsonb_build_object('procedureId',i.procedure_id,'procedureVersionId',pv.id,
    'orderItemId',uuidv4(),'requestedOrder',1))
  FROM visits v JOIN patients p ON p.id=v.patient_id
  JOIN service_packages g ON g.code=CASE p.internal_code WHEN 'CF7-06' THEN 'DEMO_P_1' WHEN 'CF7-08' THEN 'PKG_E' END
  JOIN service_package_items i ON i.package_id=g.id JOIN procedure_versions pv ON pv.procedure_id=i.procedure_id
  WHERE o.visit_id=v.id AND pv.status='ACTIVE';
UPDATE treatment_courses c SET default_package_id=o.service_package_id
  FROM treatment_orders o JOIN visits v ON v.id=o.visit_id JOIN patients p ON p.id=v.patient_id
  WHERE c.id=v.course_id AND p.internal_code IN ('CF7-06','CF7-08');

-- One contiguous future window for D. Only the 15 + 2 minute package fits.
UPDATE employee_qualifications q SET procedure_id=(SELECT id FROM procedures WHERE code='MOXIBUSTION')
  WHERE q.employee_id=(SELECT id FROM employees WHERE code='CF7-T4') AND q.procedure_id=(SELECT id FROM procedures WHERE code='MASSAGE');
DELETE FROM employee_qualifications q USING employees e,procedures p WHERE q.employee_id=e.id AND q.procedure_id=p.id
  AND e.code IN ('CF7-T1','CF7-T2') AND p.code='MOXIBUSTION';
INSERT INTO employee_work_windows(employee_id,window_key,starts_at,ends_at)
  SELECT id,'DEMO',date_trunc('minute',now())+interval '25 minutes',date_trunc('minute',now())+interval '47 minutes'
  FROM employees WHERE code='CF7-T4';

DO $reserved$
DECLARE
  visit uuid:=(SELECT v.id FROM visits v JOIN patients p ON v.patient_id=p.id WHERE p.internal_code='CF7-12');
  ord treatment_orders%ROWTYPE:=(SELECT o FROM treatment_orders o WHERE visit_id=visit);
  item jsonb:=ord.ordered_items->0;
  worker uuid:=(SELECT id FROM employees WHERE code='CF7-T3');
  bed uuid:=(SELECT id FROM beds WHERE code='G09');
  sess uuid:=uuidv4(); step uuid:=uuidv4();
  at_time timestamptz:=date_trunc('second',now());
BEGIN
  UPDATE visits SET status='ALLOCATED' WHERE id=visit;
  UPDATE beds SET operational_status='RESERVED' WHERE id=bed;
  INSERT INTO treatment_sessions(id,visit_id,order_id,bed_id,primary_employee_id,policy_id,dispatch_source,
    dispatch_explanation,status,planned_start_at,planned_treatment_end_at,planned_bed_release_at)
    SELECT sess,visit,ord.id,bed,worker,id,'RECOMMENDED_APPROVED','{"orderVersion":1}','RESERVED',at_time,
      at_time+interval '20 minutes',at_time+interval '22 minutes' FROM scheduling_policies WHERE is_active;
  INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,method_snapshot,procedure_execution_id,
    order_item_id,sequence_no,step_kind,assigned_employee_id,planned_range,status)
    VALUES(step,sess,(item->>'procedureId')::uuid,(item->>'procedureVersionId')::uuid,'{"name":"Xoa bóp"}',uuidv4(),
      (item->>'orderItemId')::uuid,1,'DIRECT',worker,tstzrange(at_time,at_time+interval '20 minutes','[)'),'PLANNED');
  INSERT INTO resource_reservations(id,session_id,session_step_id,resource_kind,resource_id,reservation_phase,occupied_range)
    VALUES(uuidv4(),sess,step,'STAFF_DIRECT',worker,'PLANNED',tstzrange(at_time,at_time+interval '22 minutes','[)')),
          (uuidv4(),sess,NULL,'BED',bed,'PLANNED',tstzrange(at_time,at_time+interval '22 minutes','[)')),
          (uuidv4(),sess,NULL,'BED',bed,'ACTUAL',tstzrange(at_time,NULL,'[)'));
END $reserved$;
