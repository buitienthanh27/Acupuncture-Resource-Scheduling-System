-- Synthetic development fixture only. Never import into an existing clinic.
INSERT INTO beds (id,code,display_name,station_kind,sort_order)
  SELECT uuidv4(),'G0'||n,'Giường mẫu '||n,'TREATMENT_BED',n FROM generate_series(1,9) n;
INSERT INTO beds (id,code,display_name,station_kind)
  VALUES (uuidv4(),'EXAM-01','Bàn khám mẫu','EXAM_DESK');
INSERT INTO machines (id,code,display_name,device_type,mobility_mode)
  SELECT uuidv4(),'M'||lpad(n::text,2,'0'),'Máy mẫu '||n,'ELECTRO',
    CASE WHEN n=11 THEN 'PORTABLE_POOL' ELSE 'FIXED_TO_STATION' END FROM generate_series(1,11) n;
INSERT INTO station_device_assignments (id,bed_id,machine_id,effective_range)
  SELECT uuidv4(),b.id,m.id,tstzrange(now(),NULL,'[)') FROM beds b
  JOIN machines m ON m.code='M'||substr(b.code,2) WHERE b.station_kind='TREATMENT_BED';
INSERT INTO employees (id,code,full_name,job_title,can_examine)
  SELECT uuidv4(),'TEST-'||n,'Nhân viên mẫu '||n,'Nhân viên thử',n=1 FROM generate_series(1,3) n;
INSERT INTO procedures (id,code,display_name) VALUES
  (uuidv4(),'ELECTRO_ACUPUNCTURE','Điện châm'),(uuidv4(),'MOXIBUSTION','Cứu'),(uuidv4(),'MASSAGE','Xoa bóp');
INSERT INTO procedure_versions (id,procedure_id,display_name,version_no,required_device_type,steps_definition,total_minutes)
SELECT uuidv4(),p.id,p.display_name,1,s.device,s.steps::jsonb,s.minutes
FROM procedures p JOIN (VALUES
  ('ELECTRO_ACUPUNCTURE','ELECTRO','[{"stepOrder":1,"stepKind":"SETUP_DIRECT","durationMinutes":5,"allowCloseoutHandoff":false},{"stepOrder":2,"stepKind":"MACHINE_RUN","durationMinutes":20,"allowCloseoutHandoff":false},{"stepOrder":3,"stepKind":"CLOSEOUT","durationMinutes":2,"allowCloseoutHandoff":false}]',27),
  ('MOXIBUSTION',NULL,'[{"stepOrder":1,"stepKind":"DIRECT","durationMinutes":15,"allowCloseoutHandoff":false}]',15),
  ('MASSAGE',NULL,'[{"stepOrder":1,"stepKind":"DIRECT","durationMinutes":20,"allowCloseoutHandoff":false}]',20)
) AS s(code,device,steps,minutes) ON s.code=p.code;
INSERT INTO service_packages (id,code,display_name) VALUES
  (uuidv4(),'PKG_E','Điện châm'),
  (uuidv4(),'PKG_C','Cứu'),
  (uuidv4(),'PKG_M','Xoa bóp'),
  (uuidv4(),'PKG_EC','Điện châm + Cứu'),
  (uuidv4(),'PKG_EM','Điện châm + Xoa bóp'),
  (uuidv4(),'PKG_CM','Cứu + Xoa bóp'),
  (uuidv4(),'PKG_ECM','Điện châm + Cứu + Xoa bóp');
INSERT INTO service_package_items (package_id,procedure_id,default_order)
SELECT g.id,p.id,s.ord FROM service_packages g
  CROSS JOIN LATERAL unnest(string_to_array(substr(g.code,5),NULL)) WITH ORDINALITY AS s(letter,ord)
  JOIN procedures p ON p.code=CASE s.letter WHEN 'E' THEN 'ELECTRO_ACUPUNCTURE'
    WHEN 'C' THEN 'MOXIBUSTION' WHEN 'M' THEN 'MASSAGE' END;
INSERT INTO scheduling_policies (id,version_no,initial_exam_minutes,bed_inter_procedure_minutes,
  bed_cleanup_turnover_minutes,staff_transition_minutes,portable_machine_move_minutes,max_procedure_uses,
  procedure_return_days,diagnosis_review_after_sessions)
VALUES (uuidv4(),1,5,1,2,1,1,21,7,42);
