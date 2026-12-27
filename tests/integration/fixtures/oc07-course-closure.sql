-- Synthetic treatment history on five distinct courses. The live scenario writes
-- each closure, correction, verification and discharge through ClinicFlow.
WITH sample(code,name,clean) AS (VALUES
  ('POS15-EARLY','Người bệnh mẫu · Giấy kết thúc',true),
  ('POS15-DIRECT','Người bệnh mẫu · Bác sĩ xác nhận',true),
  ('POS15-HOLD','Người bệnh mẫu · Chưa chốt buổi',true),
  ('POS15-MOVE','Người bệnh mẫu · Chuyển viện',true),
  ('POS15-BUSY','Người bệnh mẫu · Chưa xác nhận vệ sinh',false)
), people AS (
  INSERT INTO patients(id,internal_code,display_name)
  SELECT uuidv4(),code,name FROM sample RETURNING id,internal_code
), courses AS (
  INSERT INTO treatment_courses(id,patient_id,course_no,default_package_id,total_sessions,completed_sessions,status,started_at)
  SELECT uuidv4(),p.id,1,pkg.id,15,CASE WHEN p.internal_code IN ('POS15-BUSY','POS15-HOLD') THEN 15 ELSE 6 END,'ACTIVE',now()-interval '14 days'
  FROM people p CROSS JOIN service_packages pkg WHERE pkg.code='PKG_M'
  RETURNING id,patient_id,default_package_id,completed_sessions
), arrivals AS (
  INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,checked_in_by_user_id,
    intake_window_snapshot,counted_in_course,course_counted_at)
  SELECT uuidv4(),patient_id,c.id,c.completed_sessions,'COMPLETED',now()-interval '2 days 1 hour',u.id,
    '{"windowKey":"POS15-734"}',true,now()-interval '2 days'
  FROM courses c CROSS JOIN users u WHERE u.username='doctor'
  RETURNING id,patient_id,course_id,checked_in_by_user_id
), orders AS (
  INSERT INTO treatment_orders(id,visit_id,service_package_id,ordered_items,confirmed_by_user_id)
  SELECT uuidv4(),v.id,c.default_package_id,jsonb_build_array(jsonb_build_object('orderItemId',uuidv4())),v.checked_in_by_user_id
  FROM arrivals v JOIN courses c ON c.id=v.course_id
  RETURNING id,visit_id
)
INSERT INTO treatment_sessions(id,visit_id,order_id,bed_id,primary_employee_id,policy_id,dispatch_source,
  planned_start_at,planned_treatment_end_at,planned_bed_release_at,actual_started_at,actual_treatment_end_at,
  cleanup_confirmed_at,cleanup_confirmed_by,treatment_outcome,status)
SELECT uuidv4(),v.id,o.id,b.id,u.employee_id,s.id,'MANUAL_OVERRIDE',
  now()-interval '2 days 30 minutes',now()-interval '2 days 2 minutes',now()-interval '2 days',
  now()-interval '2 days 30 minutes',now()-interval '2 days 2 minutes',
  CASE WHEN x.clean THEN now()-interval '2 days' END,CASE WHEN x.clean THEN u.id END,'NORMAL','COMPLETED'
FROM arrivals v JOIN people p ON p.id=v.patient_id JOIN sample x ON x.code=p.internal_code
JOIN orders o ON o.visit_id=v.id CROSS JOIN beds b CROSS JOIN users u CROSS JOIN scheduling_policies s
WHERE b.code='G01' AND u.username='tech' AND s.is_active;

UPDATE visits SET counted_in_course=NULL,course_counted_at=NULL
WHERE patient_id=(SELECT id FROM patients WHERE internal_code='POS15-HOLD');
