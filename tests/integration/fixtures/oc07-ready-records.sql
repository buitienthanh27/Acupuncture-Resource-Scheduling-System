-- Synthetic closed courses for POS-15-S4. Loaded only into disposable test schemas.
WITH sample(code,name,recipient) AS (VALUES
  ('POS15-BOTH','Người bệnh mẫu · Gộp thao tác','discharge'),
  ('POS15-SEPARATE','Người bệnh mẫu · Chờ ra viện','discharge'),
  ('POS15-CHECK','Người bệnh mẫu · Chỉ hoàn thiện','records')
), people AS (
  INSERT INTO patients(id,internal_code,display_name)
  SELECT uuidv4(),code,name FROM sample RETURNING id,internal_code
), courses AS (
  INSERT INTO treatment_courses(id,patient_id,course_no,default_package_id,total_sessions,completed_sessions,
    status,started_at,completed_at,completed_by_user_id,closure_decision)
  SELECT uuidv4(),p.id,1,pkg.id,3,1,'COMPLETED',now()-interval '8 days',now()-interval '7 days',
    doctor.id,'Quyết định bác sĩ đã ký trong hồ sơ thử'
  FROM people p CROSS JOIN service_packages pkg CROSS JOIN users doctor
  WHERE pkg.code='PKG_M' AND doctor.username='doctor'
  RETURNING id,patient_id,completed_by_user_id
), arrivals AS (
  INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,checked_in_by_user_id,
    intake_window_snapshot,counted_in_course,course_counted_at)
  SELECT uuidv4(),patient_id,id,1,'COMPLETED',now()-interval '7 days 1 hour',
    completed_by_user_id,'{"windowKey":"POS15-FIXTURE"}',true,now()-interval '7 days'
  FROM courses RETURNING id,patient_id
)
INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by)
SELECT uuidv4(),v.id,'RECORDS',recipient.id,doctor.id
FROM arrivals v JOIN people p ON p.id=v.patient_id JOIN sample s ON s.code=p.internal_code
JOIN users recipient ON recipient.username=s.recipient JOIN users doctor ON doctor.username='doctor';
