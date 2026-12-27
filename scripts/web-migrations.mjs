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
])
export const physicalTables=54
export const migrationNames=Object.freeze([...base,...workstation])
// Hash of ordered {name,sha256} pairs after CRLF normalization. Review changes to existing steps.
export const batchSha256='0c3106a9f2b2e222bb38231909820f6dfd18e7699d8f5dd9abb96610b49f2832'
