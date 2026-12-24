-- OC-07 POS-27. Matches the folded substring searches in the directory.
-- Reuse the existing name/phone GIN and unique identifiers from 030/071.
CREATE INDEX patient_codes_search ON patients USING gin
  (lower(internal_code) gin_trgm_ops, lower(external_ref_code) gin_trgm_ops);
CREATE INDEX patients_birth_year ON patients(birth_year) WHERE birth_year IS NOT NULL;
CREATE INDEX patients_birth_date ON patients(birth_date) WHERE birth_date IS NOT NULL;
CREATE INDEX patient_short_search ON patients USING gin
  (patient_search_pairs(internal_code,external_ref_code,display_name,phone_normalized));

-- One ordered index for both the three-day summary and the drill-down.
CREATE INDEX visits_patient_days ON visits
  (patient_id, ((arrived_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date) DESC, arrived_at DESC, id);
CREATE INDEX visits_course_latest ON visits(course_id, arrived_at DESC, id);
