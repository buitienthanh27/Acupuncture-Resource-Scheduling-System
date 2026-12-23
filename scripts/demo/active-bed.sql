-- Only for the isolated web demo. Make the overdue visit own its real bed and staff intervals.
UPDATE beds SET operational_status='IN_TREATMENT' WHERE code='G01';
UPDATE treatment_sessions SET dispatch_explanation='{"orderVersion":1}' WHERE status='IN_PROGRESS';
UPDATE treatment_session_steps s SET effective_segments=jsonb_build_array(jsonb_build_object(
  'id',uuidv4(),'kind','DIRECT','employeeId',s.assigned_employee_id,'actorId',u.id,'source','DEMO',
  'start',floor(extract(epoch FROM s.actual_started_at)*1000),'end',null))
FROM users u WHERE s.assigned_employee_id=u.employee_id AND u.username='tech' AND s.status='IN_PROGRESS';
INSERT INTO resource_reservations(id,session_id,session_step_id,resource_kind,resource_id,reservation_phase,occupied_range,bed_contact_at)
SELECT uuidv4(),id,NULL,'BED',bed_id,'ACTUAL',tstzrange(actual_started_at,NULL,'[)'),actual_started_at
FROM treatment_sessions WHERE status='IN_PROGRESS';
INSERT INTO resource_reservations(id,session_id,session_step_id,resource_kind,resource_id,reservation_phase,occupied_range)
SELECT uuidv4(),session_id,id,'STAFF_DIRECT',assigned_employee_id,'ACTUAL',tstzrange(actual_started_at,NULL,'[)')
FROM treatment_session_steps WHERE status='IN_PROGRESS';
