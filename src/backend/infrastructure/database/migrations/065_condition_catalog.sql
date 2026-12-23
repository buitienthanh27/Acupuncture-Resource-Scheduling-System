-- OC-07, after 064. No clinical defaults inferred from existing codes or orders.
CREATE TABLE condition_groups (
  id uuid PRIMARY KEY,
  code varchar(32) NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9_-]+$'),
  name varchar(128) NOT NULL CHECK (btrim(name) <> ''),
  notes varchar(1000) NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0)
);
CREATE UNIQUE INDEX condition_group_name ON condition_groups (lower(btrim(name)));

CREATE TABLE condition_templates (
  id uuid PRIMARY KEY,
  group_id uuid NOT NULL REFERENCES condition_groups(id),
  version integer NOT NULL CHECK (version > 0),
  fields text[] NOT NULL,
  sessions integer CHECK (sessions > 0),
  notes varchar(1000) NOT NULL,
  created_by uuid NOT NULL REFERENCES users(id),
  started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  ended_at timestamptz CHECK (ended_at >= started_at),
  UNIQUE (group_id,version)
);
CREATE UNIQUE INDEX condition_template_current ON condition_templates(group_id) WHERE ended_at IS NULL;
CREATE TABLE condition_template_items (
  template_id uuid NOT NULL REFERENCES condition_templates(id),
  item_order integer NOT NULL CHECK (item_order > 0),
  procedure_version_id uuid REFERENCES procedure_versions(id),
  diagnosis_id uuid REFERENCES diagnosis_codes(id),
  CHECK (num_nonnulls(procedure_version_id,diagnosis_id) = 1),
  PRIMARY KEY (template_id,item_order),
  UNIQUE (template_id,procedure_version_id),
  UNIQUE (template_id,diagnosis_id)
);
DO $permissions$
DECLARE runtime_name text := current_setting('clinicflow.runtime_role');
BEGIN
  REVOKE ALL ON condition_groups,condition_templates,condition_template_items FROM PUBLIC;
  EXECUTE format('GRANT SELECT,INSERT,UPDATE(name,notes,active,version) ON condition_groups TO %I',runtime_name);
  EXECUTE format('GRANT SELECT,INSERT,UPDATE(ended_at) ON condition_templates TO %I',runtime_name);
  EXECUTE format('GRANT SELECT,INSERT ON condition_template_items TO %I',runtime_name);
END $permissions$;
