// Only for the disposable Chrome dataset. No ongoing visits are changed during measurement.
export async function prepareVisitCase(pool,returning,{namesakes=false,contended=false,waiting=24}={}){
  if(!Number.isInteger(waiting)||waiting<1||waiting>50)throw new RangeError('Expected 1–50 synthetic arrivals')
  if(namesakes&&!returning||contended&&returning)throw new Error('Invalid fixture combination')
  if(!returning&&!contended){
    // Queue for a different procedure. The only KTV on duty is qualified for direct work only.
    await pool.query(`UPDATE employee_qualifications SET can_perform_setup=false,can_perform_closeout=false,
      can_monitor=false,can_perform_direct=true WHERE employee_id=(SELECT id FROM employees WHERE code='CF7-T2')
      AND procedure_id=(SELECT id FROM procedures WHERE code='ELECTRO_ACUPUNCTURE')`)
  }
  const query=`WITH setup AS (
    SELECT n,uuidv4() AS patient,uuidv4() AS course,uuidv4() AS diagnosis,uuidv4() AS visit,uuidv4() AS ord,
      u.id AS doctor,u.employee_id AS clinician,r.id AS nurse,r.employee_id AS employee,d.id AS dc,d.version AS dv,
      g.id AS pkg,g.version AS gv,m.id AS method,pv.id AS pv, cg.id AS grp,
      CASE WHEN $1 THEN now()-interval '1 day' ELSE now()-($4::int+1-n)*interval '1 minute' END AS arrival,
      $1 OR $3 OR n>8 AS measured
    FROM generate_series(1,CASE WHEN $2 THEN 2 WHEN $1 THEN 1 ELSE $4::int END) n
    CROSS JOIN users u JOIN users r ON r.username='nurse' JOIN diagnosis_codes d ON d.code='DEMO-01'
    JOIN service_packages g ON g.code=CASE WHEN $1 OR $3 THEN 'PKG_M' ELSE 'PKG_E' END
    JOIN procedures m ON m.code=CASE WHEN $1 OR $3 THEN 'MASSAGE' ELSE 'ELECTRO_ACUPUNCTURE' END
    JOIN procedure_versions pv ON pv.procedure_id=m.id AND pv.status='ACTIVE'
    JOIN condition_groups cg ON cg.code='NHOM_VAI_GAY' WHERE u.username='doctor'
  ), people AS (
    INSERT INTO patients(id,internal_code,display_name,birth_year,birth_date)
    SELECT patient,CASE WHEN $1 THEN 'RE-'||lpad(n::text,3,'0') ELSE 'WAIT-'||lpad(n::text,2,'0') END,
      CASE WHEN $1 THEN 'Người bệnh mẫu An' ELSE 'Người bệnh chờ '||n END,1988,
      CASE WHEN $2 THEN DATE '1988-04-18' END FROM setup
  ), courses AS (
    INSERT INTO treatment_courses(id,patient_id,course_no,status,default_package_id,total_sessions,completed_sessions,started_at)
    SELECT course,patient,1,'ACTIVE',pkg,CASE WHEN $1 THEN 2 ELSE 10 END,$1::int,arrival-interval '5 minutes' FROM setup
  ), diagnoses AS (
    INSERT INTO patient_diagnoses(id,patient_id,diagnosis_code_id,confirmed_by_employee_id,confirmed_by_user_id,
      verified_at,effective_from,reason,source_ref)
    SELECT diagnosis,patient,dc,clinician,doctor,arrival,arrival,'Kiểm thử','Sổ mẫu' FROM setup
  ), arrivals AS (
    INSERT INTO visits(id,patient_id,course_id,session_number_target,requires_initial_exam,status,checked_in_by_user_id,
      intake_window_snapshot,arrived_at,queued_for_bed_at,bp_measured_at,bp_recorded_at,bp_actor_id,bp_employee_id,
      patient_diagnosis_id,diagnosis_snapshot,counted_in_course,course_counted_at)
    SELECT visit,patient,course,1,false,CASE WHEN $1 THEN 'COMPLETED' ELSE 'QUEUED_FOR_BED' END,nurse,
      jsonb_build_object('windowKey',CASE WHEN $1 THEN 'PREVIOUS' ELSE 'DEMO' END),arrival-interval '1 minute',arrival,
      CASE WHEN measured THEN arrival END,CASE WHEN measured THEN arrival END,CASE WHEN measured THEN nurse END,
      CASE WHEN measured THEN employee END,diagnosis,
      jsonb_build_object('id',dc,'version',dv,'code','DEMO-01','source','Sổ mẫu','employeeId',clinician),$1,
      CASE WHEN $1 THEN arrival+interval '2 minutes' END FROM setup
  ), signed AS (
    INSERT INTO treatment_orders(id,visit_id,service_package_id,package_snapshot,ordered_items,confirmed_by_user_id,clinical_review)
    SELECT ord,visit,pkg,jsonb_build_object('id',pkg,'version',gv,'sequence','FIXED'),
      jsonb_build_array(jsonb_build_object('procedureId',method,'procedureVersionId',pv,
        'orderItemId',uuidv4(),'requestedOrder',1,'dependsOn','[]'::jsonb)),doctor,
      jsonb_build_object('employeeId',clinician,'actor',doctor,'source','Sổ mẫu','primaryGroupId',grp,
        'at',floor(extract(epoch from arrival)*1000)) FROM setup
  )
  INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,status,actual_started_at,
    actual_treatment_end_at,treatment_outcome)
  SELECT uuidv4(),visit,ord,(SELECT id FROM employees WHERE code='CF7-T2'),'RETROACTIVE','COMPLETED',
    arrival+interval '1 minute',arrival+interval '2 minutes','NORMAL' FROM setup WHERE $1`
  await pool.query(query,[returning,namesakes,contended,waiting])
}
