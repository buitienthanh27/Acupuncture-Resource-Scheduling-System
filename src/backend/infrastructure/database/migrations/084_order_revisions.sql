-- POS-08 / POS-11. Keep the issued facts before a revision replaces them.
-- Never infer earlier versions for existing orders. Exclude the cumulative trail.
CREATE TABLE treatment_order_revisions (
  order_id uuid NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  visit_id uuid NOT NULL,
  course_id uuid NOT NULL,
  patient_id uuid NOT NULL,
  draft_version integer,
  signer_id uuid NOT NULL REFERENCES users(id),
  diagnosis_id uuid,
  diagnosis_snapshot jsonb,
  diagnosis_review jsonb,
  package_snapshot jsonb,
  ordered_items jsonb NOT NULL,
  concurrent_pairs jsonb NOT NULL,
  clinical_review jsonb NOT NULL,
  archived_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (order_id,version),
  FOREIGN KEY (visit_id,order_id) REFERENCES treatment_orders(visit_id,id),
  FOREIGN KEY (visit_id,course_id) REFERENCES visits(id,course_id),
  FOREIGN KEY (patient_id,visit_id) REFERENCES visits(patient_id,id),
  FOREIGN KEY (patient_id,diagnosis_id) REFERENCES patient_diagnoses(patient_id,id),
  FOREIGN KEY (visit_id,draft_version) REFERENCES visit_order_drafts(visit_id,version)
);

CREATE FUNCTION retain_order_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.id<>OLD.id OR NEW.visit_id<>OLD.visit_id OR NEW.version<>OLD.version+1 OR
     NEW.clinical_review->'draftVersion' IS DISTINCT FROM OLD.clinical_review->'draftVersion' OR
     NEW.clinical_review->'orderScope' IS DISTINCT FROM OLD.clinical_review->'orderScope' OR
     NEW.clinical_review->'resumeOrder' IS DISTINCT FROM OLD.clinical_review->'resumeOrder' THEN
    RAISE EXCEPTION 'Invalid order revision' USING ERRCODE='23514';
  END IF;
  INSERT INTO treatment_order_revisions(order_id,version,visit_id,course_id,patient_id,draft_version,
    signer_id,diagnosis_id,diagnosis_snapshot,diagnosis_review,package_snapshot,ordered_items,concurrent_pairs,clinical_review)
  SELECT OLD.id,OLD.version,v.id,v.course_id,v.patient_id,(OLD.clinical_review->>'draftVersion')::integer,
    OLD.confirmed_by_user_id,v.patient_diagnosis_id,v.diagnosis_snapshot,v.diagnosis_review,
    OLD.package_snapshot,OLD.ordered_items,OLD.concurrent_pairs,OLD.clinical_review-'trail'
  FROM visits v WHERE v.id=OLD.visit_id;
  RETURN NEW;
END $$;
CREATE TRIGGER retain_order_revision BEFORE UPDATE ON treatment_orders
  FOR EACH ROW EXECUTE FUNCTION retain_order_revision();

CREATE FUNCTION check_order_draft_source() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM visit_order_drafts d
    JOIN initial_examinations e ON e.id=d.exam_id AND e.visit_id=d.visit_id
    WHERE d.visit_id=NEW.visit_id AND d.version=(NEW.clinical_review->>'draftVersion')::integer
      AND d.current_version AND d.status='SUBMITTED' AND d.doctor_id=NEW.confirmed_by_user_id
  ) THEN
    RAISE EXCEPTION 'Invalid order draft source' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER check_order_draft_source BEFORE INSERT ON treatment_orders
  FOR EACH ROW WHEN (NEW.clinical_review ? 'draftVersion') EXECUTE FUNCTION check_order_draft_source();

DO $grant$
BEGIN
  EXECUTE format('GRANT SELECT,INSERT ON treatment_order_revisions TO %I',current_setting('clinicflow.runtime_role'));
END $grant$;
