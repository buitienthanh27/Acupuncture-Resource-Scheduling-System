import {createHash} from 'node:crypto'
import {readFile,readdir} from 'node:fs/promises'

// Candidate for G3 review. 001 is a database prerequisite. 010 uses initializeCatalog.
export const base=Object.freeze(["001_extensions","010_resources_catalog","020_identity_audit","030_intake_diagnoses","031_exam_reservations","040_treatment_execution"])
export const workstation=Object.freeze([
  '060_workstations',
  '061_web_configuration',
  '062_visit_assignments',
  '063_browser_access',
  '064_system_admin',
  '065_condition_catalog',
  '066_details_rooms',
  '067_condition_phase_rules',
  '068_dispatch_permissions',
  '069_reservation_identity',
  '070_patient_number',
  '071_patient_identity',
  '072_patient_lookup_indexes',
  '073_patient_today',
  '074_screening_review',
  '075_patient_number_correction',
  '076_category_review_day',
  '077_clinical_reviews',
  '078_order_verification',
  '079_completion_exit',
  '080_course_closure_documents',
  '081_record_execution_reviews',
  '082_workbook_permissions',
  '083_order_drafts',
  '084_order_revisions',
  '085_signed_order_items',
  '086_order_technique_limit',
  '087_calendar_period_versions',
  '088_guide_proxy_scope',
  '089_legacy_entry',
  '090_record_responsibility',
  '091_draft_switches',
  '092_record_period_files',
  '093_paper_permissions',
  '094_record_delivery',
  '095_report_windows',
  '096_service_values',
  '097_patient_identity_images',
  '098_management_sessions',
])
export const physicalTables=62
export const migrationNames=Object.freeze([...base,...workstation])
export const legacyTables=26
// Hash of ordered {name,sha256} pairs after CRLF normalization. Review changes to existing steps.
export const batchSha256='c9e266908a1da7449bdb3044f4c51550f7c4745ddc78388618fc71eb12869fab'

const sha256=text=>createHash('sha256').update(text).digest('hex')
export async function loadWebMigrations(){
  const source='src/backend/infrastructure/database/migrations/'
  const files=(await readdir(source)).filter(n=>n.endsWith('.sql')).sort()
  if(JSON.stringify(files)!==JSON.stringify(migrationNames.map(n=>n+'.sql')))
    throw Error('MIGRATION_INVENTORY_MISMATCH')
  const sql=Object.freeze(Object.fromEntries(await Promise.all(migrationNames.map(async name=>
    [name,(await readFile(source+name+'.sql','utf8')).replaceAll('\r\n','\n')]))))
  const migrations=migrationNames.map(name=>({name,sha256:sha256(sql[name])}))
  if(sha256(JSON.stringify(migrations))!==batchSha256)throw Error('MIGRATION_BATCH_MISMATCH')
  // Execute the very bytes we checked, even if files change during the transaction.
  return {sql,migrations}
}

// Both demo startup and the independent upgrade drill must use the same ordered batch.
export async function migrateWorkstations(client,role){
  const {sql}=await loadWebMigrations()
  await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)",[role])
  for(const name of workstation)await client.query(sql[name])
}

export const localProfiles=Object.freeze({
  legacy:Object.freeze({tables:legacyTables,structure:'a044084f6fa4afb2adb317c188287a1fe2e0d58cb81f182043aa18735803746b'}),
  web:Object.freeze({tables:physicalTables,structure:'7cc20fa6c0530274b3df0a2be93fcf621aba05150d0938c345af58f3299291b2'})
})
