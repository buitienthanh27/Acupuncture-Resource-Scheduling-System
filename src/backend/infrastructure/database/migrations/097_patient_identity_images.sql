-- OC-07 POS-17. No backfill, default grants or retention interval.
-- Both renditions are cleared together. Keep the version even after erasure.
CREATE TABLE patient_identity_images (
  patient_id uuid PRIMARY KEY REFERENCES patients(id),
  version integer NOT NULL CHECK (version > 0),
  recovery_epoch uuid NOT NULL,
  original bytea,
  thumbnail bytea,
  expires_at timestamptz,
  CHECK (
    (original IS NULL AND thumbnail IS NULL AND expires_at IS NULL)
    OR (original IS NOT NULL AND thumbnail IS NOT NULL AND expires_at IS NOT NULL
      AND isfinite(expires_at) AND octet_length(original) > 0 AND octet_length(thumbnail) > 0)
  )
);
CREATE INDEX patient_images_expiry ON patient_identity_images (expires_at,patient_id) WHERE expires_at IS NOT NULL;

CREATE TABLE patient_image_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  patient_id uuid NOT NULL REFERENCES patients(id),
  version integer NOT NULL CHECK (version >= 0),
  actor_id uuid NOT NULL REFERENCES users(id),
  station_id uuid NOT NULL REFERENCES workstations(id),
  action text NOT NULL CHECK (action IN ('ADD','REPLACE','DELETE','VIEW','THUMBNAIL','HISTORY')),
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  reason varchar(256),
  CHECK ((action = 'DELETE' AND reason IS NOT NULL AND length(btrim(reason)) > 0)
    OR (action <> 'DELETE' AND reason IS NULL))
);
CREATE INDEX patient_image_history ON patient_image_events (patient_id,version DESC)
  WHERE action IN ('ADD','REPLACE','DELETE');

REVOKE ALL ON patient_identity_images,patient_image_events FROM PUBLIC;
DO $permissions$
DECLARE runtime_name text := current_setting('clinicflow.runtime_role');
BEGIN
  EXECUTE format('GRANT SELECT,INSERT ON patient_identity_images,patient_image_events TO %I',runtime_name);
  EXECUTE format('GRANT UPDATE (version,original,thumbnail,expires_at) ON patient_identity_images TO %I',runtime_name);
END $permissions$;
