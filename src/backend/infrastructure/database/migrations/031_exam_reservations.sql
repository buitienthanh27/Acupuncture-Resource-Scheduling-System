-- 031 only owns exam holds. Migration 040 expands the owner and resource checks.
CREATE TABLE resource_reservations (
    id                  UUID PRIMARY KEY,
    resource_kind       VARCHAR(20) NOT NULL
                        CONSTRAINT chk_resource_kind CHECK (resource_kind IN ('EXAM_DESK','STAFF_DIRECT')),
    resource_id         UUID NOT NULL,
    reservation_phase   VARCHAR(16) NOT NULL CHECK (reservation_phase IN ('PLANNED','ACTUAL')),
    initial_exam_id     UUID NOT NULL REFERENCES initial_examinations(id),
    occupied_range      TSTZRANGE NOT NULL,
    work_ended_at       TIMESTAMPTZ,
    status              VARCHAR(16) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','RELEASED')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_valid_non_empty_range CHECK (
        NOT isempty(occupied_range) AND lower_inc(occupied_range) AND NOT upper_inc(occupied_range)
        AND isfinite(lower(occupied_range)) AND (upper_inf(occupied_range) OR isfinite(upper(occupied_range)))),
    CONSTRAINT chk_planned_finite CHECK (reservation_phase <> 'PLANNED' OR NOT upper_inf(occupied_range)),
    CONSTRAINT chk_work_end CHECK (work_ended_at IS NULL OR (reservation_phase = 'ACTUAL' AND work_ended_at >= lower(occupied_range) AND (upper_inf(occupied_range) OR work_ended_at <= upper(occupied_range)))),
    CONSTRAINT chk_closed_actual_direct_end CHECK (reservation_phase <> 'ACTUAL' OR resource_kind <> 'STAFF_DIRECT' OR upper_inf(occupied_range) OR work_ended_at IS NOT NULL),
    CONSTRAINT ex_no_overlapping_active_resource
        EXCLUDE USING gist (
            resource_kind WITH =,
            resource_id WITH =,
            reservation_phase WITH =,
            occupied_range WITH &&
        ) WHERE (status = 'ACTIVE')
);
CREATE INDEX idx_reservations_active_lookup ON resource_reservations (resource_kind, resource_id) WHERE status = 'ACTIVE';

DO $permissions$
DECLARE
  runtime_name text := current_setting('clinicflow.runtime_role');
BEGIN
  IF NOT has_table_privilege(runtime_name, 'audit_logs', 'INSERT')
     OR has_table_privilege(runtime_name, 'audit_logs', 'UPDATE,DELETE,TRUNCATE') THEN
    RAISE EXCEPTION '020 runtime role required';
  END IF;
  EXECUTE format('GRANT SELECT,INSERT,UPDATE ON resource_reservations TO %I',runtime_name);
END $permissions$;
