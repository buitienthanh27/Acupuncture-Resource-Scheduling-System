-- The synthetic CF7-12 case has a handoff on its first execution.
-- Add one direct item to the same test order and one execution by a third employee.
WITH item AS (
  SELECT o.id AS order_id,s.id AS session_id,p.id AS procedure_id,pv.id AS version_id,pv.display_name,
    uuidv4() AS item_id,e.id AS employee_id,u.id AS actor_id,upper(first.planned_range) AS planned,
    first.actual_ended_at + interval '1 second' AS started,first.actual_ended_at + interval '12 seconds' AS finished
  FROM visits v JOIN treatment_sessions s ON s.visit_id=v.id
  JOIN treatment_orders o ON o.visit_id=v.id AND o.id=s.order_id
  JOIN treatment_session_steps first ON first.session_id=s.id AND first.sequence_no=1
  JOIN procedures p ON p.code='DEMO_DIRECT_2'
  JOIN procedure_versions pv ON pv.procedure_id=p.id AND pv.status='ACTIVE'
  JOIN employee_qualifications q ON q.procedure_id=p.id AND q.can_perform_direct
  JOIN employees e ON e.id=q.employee_id AND e.code='CF7-T4'
  JOIN users u ON u.username='owner'
  WHERE v.course_id=$1
), seeded AS (
  UPDATE treatment_orders o SET version=o.version+1,
    ordered_items=o.ordered_items || jsonb_build_array(jsonb_build_object(
      'procedureId',i.procedure_id,'procedureVersionId',i.version_id,'orderItemId',i.item_id,'requestedOrder',2))
  FROM item i WHERE o.id=i.order_id RETURNING i.*
)
INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,method_snapshot,procedure_execution_id,
    order_item_id,sequence_no,step_kind,assigned_employee_id,planned_range,status,
    actual_started_at,actual_ended_at,confirmed_by_user_id,effective_segments)
SELECT uuidv4(),session_id,procedure_id,version_id,jsonb_build_object('name',display_name),uuidv4(),
  item_id,2,'DIRECT',employee_id,tstzrange(planned,planned+interval '22 minutes','[)'),'COMPLETED',
  started,finished,actor_id,jsonb_build_array(jsonb_build_object('id',uuidv4(),'actorId',actor_id,
    'source','Web test','kind','DIRECT','employeeId',employee_id,
    'start',floor(extract(epoch FROM started)*1000),'end',floor(extract(epoch FROM finished)*1000)))
FROM seeded;
