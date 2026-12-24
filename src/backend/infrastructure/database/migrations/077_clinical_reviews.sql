ALTER TABLE scheduling_policies ADD COLUMN clinical_limit_mode text NOT NULL DEFAULT 'BOTH'
  CHECK (clinical_limit_mode IN ('CATEGORY','PROCEDURE','BOTH'));

CREATE TABLE visit_clinical_reviews (
  id uuid PRIMARY KEY,
  visit_id uuid NOT NULL REFERENCES visits(id),
  submitted_by uuid NOT NULL REFERENCES users(id),
  submitted_at timestamptz NOT NULL,
  draft_digest text NOT NULL,
  draft jsonb NOT NULL CHECK (jsonb_typeof(draft)='object'),
  context jsonb NOT NULL CHECK (jsonb_typeof(context)='object'),
  note text,
  needs_category boolean NOT NULL,
  needs_diagnosis boolean NOT NULL,
  category jsonb,
  diagnosis jsonb,
  status text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','RETURNED','DECLINED','SUPERSEDED','USED','DEPARTED')),
  response text,
  version integer NOT NULL DEFAULT 1 CHECK (version>0),
  CHECK (needs_category OR needs_diagnosis),
  CHECK (needs_category OR category IS NULL),
  CHECK (needs_diagnosis OR diagnosis IS NULL)
);
CREATE UNIQUE INDEX visit_clinical_review_current ON visit_clinical_reviews(visit_id)
  WHERE status IN ('OPEN','RETURNED','DECLINED');
CREATE INDEX visit_clinical_review_needs_category ON visit_clinical_reviews(submitted_at,id)
  WHERE status='OPEN' AND needs_category AND category IS NULL;
CREATE INDEX visit_clinical_review_needs_diagnosis ON visit_clinical_reviews(submitted_at,id)
  WHERE status='OPEN' AND needs_diagnosis AND diagnosis IS NULL;

DO $grant$
DECLARE runtime_name text:=current_setting('clinicflow.runtime_role');
BEGIN
  EXECUTE format('GRANT SELECT,INSERT,UPDATE(status,category,diagnosis,response,version)
    ON visit_clinical_reviews TO %I',runtime_name);
END $grant$;
