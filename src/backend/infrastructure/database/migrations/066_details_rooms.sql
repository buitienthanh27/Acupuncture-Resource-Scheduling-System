-- No patient/order is changed by these catalogs. Never infer membership from a label.
CREATE TABLE condition_details (
  id uuid PRIMARY KEY,
  group_id uuid NOT NULL REFERENCES condition_groups(id),
  code varchar(32) NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9_-]+$'),
  name varchar(128) NOT NULL CHECK (btrim(name) <> ''),
  notes varchar(1000) NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0)
);
CREATE UNIQUE INDEX condition_detail_name ON condition_details (group_id, lower(btrim(name)));

CREATE TABLE clinic_rooms (
  id uuid PRIMARY KEY,
  code varchar(64) NOT NULL UNIQUE,
  name varchar(128) NOT NULL CHECK (btrim(name) <> ''),
  notes varchar(1000) NOT NULL DEFAULT '',
  version integer NOT NULL DEFAULT 1 CHECK (version > 0)
);
INSERT INTO clinic_rooms(id,code,name)
SELECT gen_random_uuid(),room_zone,room_zone FROM (SELECT DISTINCT room_zone FROM beds) zones;
ALTER TABLE beds ADD CONSTRAINT beds_room_fk FOREIGN KEY(room_zone) REFERENCES clinic_rooms(code);
CREATE INDEX beds_by_room ON beds(room_zone);

DO $permissions$
DECLARE runtime_name text := current_setting('clinicflow.runtime_role');
BEGIN
  REVOKE ALL ON condition_details,clinic_rooms FROM PUBLIC;
  EXECUTE format('GRANT SELECT,INSERT,UPDATE(name,notes,active,version,group_id) ON condition_details TO %I',runtime_name);
  EXECUTE format('GRANT SELECT,INSERT,UPDATE(name,notes,version) ON clinic_rooms TO %I',runtime_name);
  IF current_database()='clinicflow_test' AND current_schema() ~ '^cf_demo_[a-f0-9]{32}$'
    AND runtime_name='runtime_'||current_schema() THEN
    EXECUTE format('GRANT DELETE ON condition_groups,condition_details,clinic_rooms TO %I',runtime_name);
  END IF;
END $permissions$;
