-- Preserve the original initial examination while allowing a real examination
-- on a later visit when the physician cannot use outside evidence.
ALTER TABLE initial_examinations ADD COLUMN is_initial boolean NOT NULL DEFAULT true;
DROP INDEX ux_course_effective_initial_exam;
CREATE UNIQUE INDEX ux_course_effective_initial_exam ON initial_examinations(course_id)
  WHERE is_initial AND status IN ('WAITING','IN_PROGRESS','COMPLETED');

CREATE TABLE visit_order_verifications (
  id uuid PRIMARY KEY,
  visit_id uuid NOT NULL REFERENCES visits(id),
  kind text NOT NULL CHECK (kind IN ('FORGOT_BOOK','OUTSIDE_ORDER')),
  source text NOT NULL CHECK (length(btrim(source)) BETWEEN 1 AND 64),
  requested_by uuid NOT NULL REFERENCES users(id),
  requested_at timestamptz NOT NULL,
  version integer NOT NULL DEFAULT 1 CHECK (version>0),
  outcome text CHECK (outcome IN ('REUSE','EXAM','SIGN','CANCELLED')),
  resolved_by uuid REFERENCES users(id),
  resolved_at timestamptz,
  reason text,
  CHECK ((outcome IS NULL)=(resolved_by IS NULL)),
  CHECK ((outcome IS NULL)=(resolved_at IS NULL)),
  CHECK ((outcome IS NULL)=(reason IS NULL)),
  CHECK (outcome<>'REUSE' OR kind='FORGOT_BOOK'),
  CHECK (outcome<>'SIGN' OR kind='OUTSIDE_ORDER')
);
CREATE UNIQUE INDEX visit_order_verification_pending ON visit_order_verifications(visit_id) WHERE outcome IS NULL;
CREATE INDEX visit_order_verification_queue ON visit_order_verifications(requested_at,id) WHERE outcome IS NULL;

DO $grant$
DECLARE runtime_name text:=current_setting('clinicflow.runtime_role');
BEGIN
  EXECUTE format('GRANT SELECT,INSERT,UPDATE(version,outcome,resolved_by,resolved_at,reason)
    ON visit_order_verifications TO %I',runtime_name);
END $grant$;
