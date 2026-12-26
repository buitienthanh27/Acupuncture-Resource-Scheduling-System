-- POS-08. Each version belongs to exactly one exam. Only the head can be superseded.
CREATE TABLE visit_order_drafts (
  visit_id uuid NOT NULL REFERENCES visits(id),
  exam_id uuid NOT NULL REFERENCES initial_examinations(id),
  version integer NOT NULL CHECK (version>0),
  doctor_id uuid NOT NULL REFERENCES users(id),
  recipient_id uuid NOT NULL REFERENCES users(id),
  actor_id uuid NOT NULL REFERENCES users(id),
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  status text NOT NULL CHECK (status IN ('REQUESTED','SUBMITTED','UNCLEAR','RECALLED')),
  content jsonb NOT NULL CHECK (jsonb_typeof(content)='object'),
  current_version boolean NOT NULL DEFAULT true,
  PRIMARY KEY (visit_id,version),
  CHECK (recipient_id<>doctor_id),
  CHECK (actor_id=CASE WHEN status IN ('SUBMITTED','UNCLEAR') THEN recipient_id ELSE doctor_id END)
);
CREATE UNIQUE INDEX ux_current_order_draft ON visit_order_drafts(visit_id) WHERE current_version;
CREATE INDEX ix_assigned_order_draft ON visit_order_drafts(recipient_id,recorded_at,visit_id)
  WHERE current_version AND status='REQUESTED';

DO $grant$
BEGIN
  EXECUTE format('GRANT SELECT,INSERT,UPDATE(current_version) ON visit_order_drafts TO %I',
    current_setting('clinicflow.runtime_role'));
END $grant$;
