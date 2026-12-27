-- Synthetic state in the disposable restore cluster only. Do not seed the application.
UPDATE clinic_operational_state SET simulation_enabled=false,service_values_enabled=false,
  allocation_enabled=true WHERE id=1;
UPDATE treatment_courses SET started_at=(((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date-20)+time '08:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'
  WHERE patient_id=(SELECT id FROM patients WHERE internal_code='CF7-05');
UPDATE visits v SET arrived_at=c.started_at
  FROM treatment_courses c JOIN patients p ON p.id=c.patient_id
  WHERE v.course_id=c.id AND p.internal_code='CF7-05';
INSERT INTO treatment_orders(id,visit_id,service_package_id,ordered_items,confirmed_by_user_id,created_at,clinical_review)
  SELECT uuidv4(),v.id,c.default_package_id,jsonb_build_array(jsonb_build_object('procedureId',m.id,
    'procedureVersionId',pv.id,'orderItemId',uuidv4(),'requestedOrder',1)),u.id,c.started_at+interval '5 minutes',
    jsonb_build_object('primaryGroupId',g.id,'actor',u.id,'employeeId',e.id,'source','Test',
      'at',floor(extract(epoch FROM c.started_at+interval '5 minutes')*1000))
  FROM visits v JOIN treatment_courses c ON v.course_id=c.id JOIN patients p ON p.id=c.patient_id
  JOIN procedures m ON m.code='MASSAGE' JOIN procedure_versions pv ON pv.procedure_id=m.id AND pv.version_no=1
  JOIN users u ON u.username='doctor' JOIN employees e ON e.code='CF7-D1'
  JOIN condition_groups g ON g.code='NHOM_VAI_GAY' WHERE p.internal_code='CF7-05';
INSERT INTO course_record_queries(id,course_id,visit_id,requested_by,signer_id,reason)
  SELECT uuidv4(),v.course_id,v.id,r.id,d.id,'Đối chiếu giấy thử'
  FROM visits v JOIN patients p ON p.id=v.patient_id
  JOIN users r ON r.username='records' JOIN users d ON d.username='doctor'
  WHERE p.internal_code='CF7-05';
INSERT INTO visit_clinical_reviews(id,visit_id,submitted_by,submitted_at,draft_digest,draft,context,needs_category,needs_diagnosis)
  SELECT uuidv4(),v.id,d.id,clock_timestamp(),repeat('a',64),'{}','{}',true,false
  FROM visits v JOIN patients p ON p.id=v.patient_id JOIN users d ON d.username='doctor'
  WHERE p.internal_code='CF7-01';
INSERT INTO workstations(id,fingerprint,recovery_epoch,approved_by,approved_at,expires_at)
  SELECT uuidv4(),repeat(k,64),o.recovery_epoch,u.id,now()-interval '1 hour',now()+interval '2 hours'
  FROM clinic_operational_state o CROSS JOIN users u CROSS JOIN (VALUES ('a'),('b')) f(k)
  WHERE o.id=1 AND u.username='owner';
INSERT INTO service_prices(id,kind,procedure_id,version,effective,amount_vnd,created_by)
  SELECT uuidv4(),'PROCEDURE',s.procedure_id,version_no,
    CASE WHEN version_no=1 THEN tstzrange(now()-interval '2 days',now()+interval '1 hour','[)')
      ELSE tstzrange(now()+interval '1 hour',NULL,'[)') END,amount,u.id
  FROM treatment_session_steps s JOIN treatment_sessions t ON t.id=s.session_id
    JOIN visits v ON v.id=t.visit_id JOIN patients p ON p.id=v.patient_id JOIN users u ON u.username='owner'
    CROSS JOIN (VALUES(1,70000),(2,80000)) prices(version_no,amount)
  WHERE p.internal_code='CF7-04' AND s.status='IN_PROGRESS';
