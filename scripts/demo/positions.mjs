import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { Pool } from 'pg'
import { PgUnitOfWork } from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import { secrets } from '../../dist/backend/infrastructure/security/argon.js'
import { composeWebAccess } from '../../dist/backend/bootstrap/web-access.js'

// Only used after sandbox() has checked the database and created its disposable schema.
export async function seedPositions(db,team=false,dispatch=false) {
  const client=await db.pool.connect()
  try {
    await client.query('BEGIN')
    await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)",[db.role])
    for (const migration of ['060_workstations','061_web_configuration','062_visit_assignments','063_browser_access','064_system_admin','065_condition_catalog','066_details_rooms','067_condition_phase_rules','068_dispatch_permissions','069_reservation_identity','070_patient_number','071_patient_identity','072_patient_lookup_indexes','073_patient_today','074_screening_review','075_patient_number_correction','076_category_review_day','077_clinical_reviews','078_order_verification','079_completion_exit','080_course_closure_documents','081_record_execution_reviews','082_workbook_permissions','083_order_drafts','084_order_revisions','085_signed_order_items','086_order_technique_limit','087_calendar_period_versions','088_guide_proxy_scope','089_legacy_entry','090_record_responsibility']) {
      await client.query(await readFile('src/backend/infrastructure/database/migrations/'+migration+'.sql','utf8'))
    }
    await client.query(await readFile('tests/integration/fixtures/oc07-worklist.sql','utf8'))
    await client.query(await readFile('tests/integration/fixtures/oc07-conditions.sql','utf8'))
    // Only the isolated local dataset gets this illustrative approval and synthetic technician.
    await client.query(`
      UPDATE user_positions SET permissions=permissions||ARRAY['DISPATCH_MODE','RESUME_AUTO']
        WHERE position='DISPATCH' AND user_id=(SELECT id FROM users WHERE username='dispatch');
      INSERT INTO condition_phase_rules(id,group_id,machine_version_id,direct_version_id,allow_same_employee,version,approved_by)
        SELECT uuidv4(),g.id,ma.id,di.id,true,1,u.id FROM condition_groups g CROSS JOIN users u
        JOIN procedures a ON a.code='ELECTRO_ACUPUNCTURE' JOIN procedures b ON b.code='MOXIBUSTION'
        JOIN procedure_versions ma ON ma.procedure_id=a.id AND ma.status='ACTIVE'
        JOIN procedure_versions di ON di.procedure_id=b.id AND di.status='ACTIVE'
        WHERE g.code='NHOM_VAI_GAY' AND u.username='owner';
      INSERT INTO condition_templates(id,group_id,version,fields,sessions,notes,created_by)
        SELECT uuidv4(),g.id,1,ARRAY['Vị trí','Diễn biến'],10,'',u.id
        FROM condition_groups g CROSS JOIN users u WHERE g.code='NHOM_VAI_GAY' AND u.username='owner';
      INSERT INTO condition_template_items(template_id,item_order,procedure_version_id)
        SELECT t.id,CASE WHEN p.code='ELECTRO_ACUPUNCTURE' THEN 1 ELSE 2 END,pv.id
        FROM condition_templates t JOIN condition_groups g ON g.id=t.group_id
        CROSS JOIN procedures p JOIN procedure_versions pv ON pv.procedure_id=p.id AND pv.status='ACTIVE'
        WHERE g.code='NHOM_VAI_GAY' AND p.code IN ('ELECTRO_ACUPUNCTURE','MOXIBUSTION');
      INSERT INTO condition_template_items(template_id,item_order,diagnosis_id)
        SELECT t.id,3,d.id FROM condition_templates t JOIN condition_groups g ON g.id=t.group_id
        CROSS JOIN diagnosis_codes d WHERE g.code='NHOM_VAI_GAY' AND d.code='DEMO-01' AND d.status='ACTIVE';
      UPDATE employees SET max_concurrent_monitored_beds=1, monitor_limit_approved_at=now(),
        monitor_limit_approved_by=(SELECT id FROM users WHERE username='owner') WHERE code='CF7-T2';
      UPDATE employee_qualifications SET can_perform_setup=true,can_perform_closeout=true
        WHERE employee_id=(SELECT id FROM employees WHERE code='CF7-T2');
    `)
    await client.query(await readFile('scripts/demo/active-bed.sql','utf8'))
    if(dispatch)await client.query("SET LOCAL clinicflow.demo_ten='on'")
    if(team||dispatch)await client.query(await readFile('scripts/demo/team.sql','utf8'))
    if(dispatch)await client.query(await readFile('scripts/demo/dispatch.sql','utf8'))
    await client.query('COMMIT')
  } catch(error) {
    await client.query('ROLLBACK')
    throw error
  } finally {client.release()}
}

export function localPortal(db,origin,desk,limits,events,legacyPolicy) {
  const runtime=new Pool(db.restricted.db)
  const local={origin,desk,events,async prepare(username,requested){
    const result=await db.pool.query(`SELECT p.position FROM users u JOIN user_positions p ON p.user_id=u.id
      LEFT JOIN position_templates t ON p.template_id=t.id
      WHERE lower(u.username)=lower($1) AND NOT u.must_change_password AND coalesce(t.active,true)
      ORDER BY array_position(ARRAY['RECEPTION','DISPATCH','DOCTOR','GUIDE','TECHNICIAN','RECORDS'],p.position)`,[username])
    const position=requested??result.rows[0]?.position
    if(!position)return null
    // A distinct synthetic workstation per login. Never use client-supplied machine IDs.
    const fingerprint=secrets.digest(randomUUID())
    await db.pool.query(`INSERT INTO workstations(id,fingerprint,recovery_epoch,approved_by,approved_at,expires_at)
      SELECT uuidv4(),$1,$2,id,clock_timestamp(),clock_timestamp()+interval '10 hours'
      FROM users WHERE username='owner'`,[fingerprint,db.epoch])
    return {fingerprint,position}
  }}
  const web=composeWebAccess(new PgUnitOfWork(runtime),
    {kind:'HOST',origin:'https://localhost',protocol:1,datasetId:db.datasetId},limits,local,legacyPolicy)
  return {router:web.router,async close(){web.events.close();await runtime.end()}}
}
