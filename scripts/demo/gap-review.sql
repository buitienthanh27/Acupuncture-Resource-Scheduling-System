-- POS-29-S1. One synthetic sequential order, no clinical events or reservations for it.
DO $review$
DECLARE
  owner_id uuid:=(SELECT id FROM users WHERE username='owner');
  proc uuid:=uuidv4(); pv uuid:=uuidv4(); pkg uuid:=uuidv4();
  label text:='Thủ thuật mẫu 45 phút';
BEGIN
  IF current_schema() !~ '^cf_demo_[0-9a-f]{32}$' THEN RAISE EXCEPTION 'Expected disposable web fixture'; END IF;
  INSERT INTO procedures(id,code,display_name,status) VALUES(proc,'DEMO_LONG',label,'ACTIVE');
  INSERT INTO procedure_versions(id,procedure_id,display_name,version_no,steps_definition,total_minutes,status,approved_by_user_id,approved_at)
    VALUES(pv,proc,label,1,'[{"stepOrder":1,"stepKind":"DIRECT","durationMinutes":45,"allowCloseoutHandoff":false,"requiresDoctor":false}]',
      45,'ACTIVE',owner_id,now()-interval '1 day');
  INSERT INTO service_packages(id,code,display_name,default_sessions) VALUES(pkg,'DEMO_LONG',label,10);
  INSERT INTO service_package_items(package_id,procedure_id,default_order) VALUES(pkg,proc,1);
  UPDATE service_packages SET status='ACTIVE',approved_by_user_id=owner_id,approved_at=now() WHERE id=pkg;
  INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,approved_by_user_id,approved_at,valid_from)
    SELECT id,proc,true,owner_id,now()-interval '1 day',now()-interval '1 day' FROM employees WHERE code='CF7-T2';
  UPDATE treatment_orders o SET version=o.version+1,service_package_id=pkg,
    package_snapshot=jsonb_build_object('id',pkg,'version',g.version,'sequence','FIXED'),
    ordered_items=jsonb_build_array(jsonb_build_object('procedureId',proc,'procedureVersionId',pv,'orderItemId',uuidv4(),'requestedOrder',1))
    FROM visits v JOIN patients p ON p.id=v.patient_id CROSS JOIN service_packages g
    WHERE o.visit_id=v.id AND p.internal_code='CF7-07' AND g.id=pkg;
  UPDATE treatment_courses c SET default_package_id=pkg FROM visits v JOIN patients p ON p.id=v.patient_id
    WHERE c.id=v.course_id AND p.internal_code='CF7-07';
END $review$;
