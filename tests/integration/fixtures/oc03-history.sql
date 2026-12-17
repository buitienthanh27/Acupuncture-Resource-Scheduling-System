WITH old AS (
      INSERT INTO visits (id,patient_id,course_id,session_number_target,status,checked_in_by_user_id,
        is_retroactive_backfill,arrived_at,diagnosis_snapshot)
      SELECT uuidv4(),$1,$2,n,'COMPLETED',$3,true,now()-n*interval '1 day',jsonb_build_object('code','D-TEST','id',$4::text,'source','Phiếu mẫu','version',1,'employeeId',$5::text)
      FROM generate_series(1,42) n RETURNING id,arrived_at
    ), orders AS (
      INSERT INTO treatment_orders(id,visit_id,ordered_items,confirmed_by_user_id)
      SELECT uuidv4(),id,'[{"orderItemId":"x"}]',$3 FROM old RETURNING id,visit_id
    ), sessions AS (
      INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,status,actual_treatment_end_at)
      SELECT uuidv4(),old.id,orders.id,$5::uuid,'RETROACTIVE','COMPLETED',old.arrived_at+interval '1 hour'
      FROM old JOIN orders ON orders.visit_id=old.id RETURNING id,actual_treatment_end_at
    )
    INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,procedure_execution_id,order_item_id,
      method_snapshot,sequence_no,step_kind,status,historical_participants,actual_started_at,actual_ended_at)
    SELECT uuidv4(),s.id,m.procedure_id,m.id,uuidv4(),uuidv4(),'{}',1,'HISTORICAL','COMPLETED',
      '[{"employeeId":"demo"}]',s.actual_treatment_end_at-interval '5 minutes',s.actual_treatment_end_at
    FROM sessions s JOIN procedures pr ON pr.code=CASE WHEN s.actual_treatment_end_at>now()-interval '20 days'
      THEN 'MASSAGE' ELSE 'MOXIBUSTION' END JOIN procedure_versions m ON m.procedure_id=pr.id
