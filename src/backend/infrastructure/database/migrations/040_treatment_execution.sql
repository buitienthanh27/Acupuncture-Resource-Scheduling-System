-- OC-04 / DSP-06. ALTER the 031 relation in place, including existing open examination holds.
-- 14. Phiên điều trị trên Giường (TreatmentSession)
CREATE TABLE treatment_sessions (
    id                      UUID PRIMARY KEY,
    visit_id                UUID NOT NULL REFERENCES visits(id),
    order_id                UUID NOT NULL REFERENCES treatment_orders(id),
    bed_id                  UUID REFERENCES beds(id), -- Bắt buộc cho điều phối tại quầy.
    primary_employee_id     UUID NOT NULL REFERENCES employees(id), -- INT-13 bắt buộc cả lịch sử.
    policy_id               UUID REFERENCES scheduling_policies(id),
    dispatch_source         VARCHAR(20) NOT NULL CHECK (dispatch_source IN ('AUTO_ASSIGN', 'RECOMMENDED_APPROVED', 'MANUAL_OVERRIDE', 'RETROACTIVE')),
    dispatch_explanation    JSONB NOT NULL DEFAULT '{}'::jsonb,
    planned_start_at        TIMESTAMPTZ,
    planned_treatment_end_at TIMESTAMPTZ,
    planned_bed_release_at  TIMESTAMPTZ,
    actual_started_at       TIMESTAMPTZ,
    actual_treatment_end_at TIMESTAMPTZ,
    cleanup_confirmed_at    TIMESTAMPTZ, -- Xác nhận cuối phiên, tách khỏi dọn giường cũ khi chuyển.
    cleanup_confirmed_by    UUID REFERENCES users(id),
    treatment_outcome       VARCHAR(24) CHECK (treatment_outcome IN ('NORMAL', 'INTERRUPTED_COUNTED', 'INTERRUPTED_PRESERVED')),
    status                  VARCHAR(24) NOT NULL DEFAULT 'RESERVED'
                            CHECK (status IN ('RESERVED', 'IN_PROGRESS', 'AWAITING_CLEANUP', 'COMPLETED', 'INTERRUPTED', 'CANCELLED')),
    CHECK (dispatch_source = 'RETROACTIVE' OR
           (bed_id IS NOT NULL AND policy_id IS NOT NULL AND planned_start_at IS NOT NULL
            AND planned_treatment_end_at IS NOT NULL AND planned_bed_release_at IS NOT NULL)),
    CHECK (dispatch_source <> 'RETROACTIVE' OR status IN ('COMPLETED', 'INTERRUPTED')),
    version                 INT NOT NULL DEFAULT 1,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Chỉ hủy trước tiếp xúc. Giữ nguyên phiên đã hủy khi xếp lại cùng visit.
CREATE UNIQUE INDEX ux_one_non_cancelled_session_per_visit
    ON treatment_sessions (visit_id) WHERE status <> 'CANCELLED';
ALTER TABLE treatment_sessions ADD CONSTRAINT fk_session_visit_order
    FOREIGN KEY (visit_id, order_id) REFERENCES treatment_orders(visit_id, id);
CREATE INDEX idx_sessions_active_beds ON treatment_sessions (bed_id, status)
    WHERE status IN ('RESERVED', 'IN_PROGRESS', 'AWAITING_CLEANUP');
CREATE INDEX idx_sessions_reporting_time ON treatment_sessions (actual_started_at, status);

-- 15. Các công đoạn thực thi chi tiết của Phiên (TreatmentSessionStep)
CREATE TABLE treatment_session_steps (
    id                      UUID PRIMARY KEY,
    session_id              UUID NOT NULL REFERENCES treatment_sessions(id) ON DELETE CASCADE,
    procedure_version_id    UUID NOT NULL,
    procedure_id            UUID NOT NULL,
    CONSTRAINT fk_step_procedure_version FOREIGN KEY (procedure_id, procedure_version_id)
        REFERENCES procedure_versions(procedure_id, id),
    method_snapshot        JSONB NOT NULL, -- code/name/version tại lúc áp dụng, qua catalog port.
    procedure_execution_id UUID NOT NULL, -- Một lần method; chung ID giữa SETUP/RUN/CLOSEOUT.
    order_item_id           UUID NOT NULL, -- ID trong ordered_items; khác ID khi lặp lại method.
    sequence_no             SMALLINT NOT NULL CHECK (sequence_no >= 1),
    step_kind               VARCHAR(20) NOT NULL
                            CHECK (step_kind IN ('SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT', 'DIRECT', 'HISTORICAL')),
    historical_participants JSONB, -- Chỉ INT-10. Cặp employeeId và vai trò theo nguồn, không dựng đoạn giữ chỗ.
    assigned_employee_id    UUID REFERENCES employees(id), -- Người làm trực tiếp (cho SETUP_DIRECT, CLOSEOUT, DIRECT)
    monitor_employee_id     UUID REFERENCES employees(id), -- Người chịu trách nhiệm giám sát (cho MACHINE_RUN)
    machine_id              UUID REFERENCES machines(id),  -- Máy điện châm sử dụng (cho SETUP_DIRECT..CLOSEOUT)
    planned_range           TSTZRANGE, -- Chỉ được thiếu cho lịch sử RETROACTIVE, kiểm với parent tại 040.
    actual_started_at       TIMESTAMPTZ,
    actual_ended_at         TIMESTAMPTZ,
    confirmed_by_user_id    UUID REFERENCES users(id),
    status                  VARCHAR(20) NOT NULL DEFAULT 'PLANNED'
                            CHECK (status IN ('PLANNED', 'IN_PROGRESS', 'PAUSED', 'COMPLETED', 'SKIPPED', 'INTERRUPTED')),
    CHECK (status <> 'PAUSED' OR step_kind = 'MACHINE_RUN'),
    effective_segments      JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(effective_segments) = 'array'),
    CHECK ((step_kind <> 'HISTORICAL' AND historical_participants IS NULL)
        OR (step_kind = 'HISTORICAL' AND status IN ('COMPLETED', 'INTERRUPTED')
            AND historical_participants IS NOT NULL AND jsonb_typeof(historical_participants) = 'array'
            AND jsonb_array_length(historical_participants) > 0
            AND actual_started_at IS NOT NULL AND actual_ended_at > actual_started_at
            AND actual_ended_at IS NOT NULL AND planned_range IS NULL)),
    CHECK (step_kind='HISTORICAL' OR (planned_range IS NOT NULL AND NOT isempty(planned_range)
      AND lower_inc(planned_range) AND NOT upper_inc(planned_range) AND NOT upper_inf(planned_range)
      AND isfinite(lower(planned_range)) AND isfinite(upper(planned_range)))),
    CHECK (step_kind<>'HISTORICAL' OR (machine_id IS NULL AND assigned_employee_id IS NULL AND monitor_employee_id IS NULL)),
    CHECK (jsonb_typeof(method_snapshot)='object'),
    UNIQUE (session_id, sequence_no),
    UNIQUE (session_id, id)
);
CREATE UNIQUE INDEX ux_history_execution ON treatment_session_steps (procedure_execution_id)
    WHERE step_kind = 'HISTORICAL';
CREATE INDEX idx_steps_execution ON treatment_session_steps (procedure_execution_id,status);
CREATE INDEX idx_steps_usage ON treatment_session_steps (session_id,procedure_id,actual_ended_at);

ALTER TABLE resource_reservations
    DROP CONSTRAINT chk_resource_kind,
    ALTER COLUMN initial_exam_id DROP NOT NULL,
    ADD COLUMN session_id UUID REFERENCES treatment_sessions(id),
    ADD COLUMN session_step_id UUID,
    ADD COLUMN portable_move_id UUID,
    ADD CONSTRAINT chk_reservation_owner CHECK (num_nonnulls(session_id, initial_exam_id)=1
        AND (session_step_id IS NULL OR session_id IS NOT NULL)),
    ADD CONSTRAINT chk_resource_kind CHECK (
        (initial_exam_id IS NOT NULL AND resource_kind IN ('EXAM_DESK','STAFF_DIRECT')) OR
        (session_id IS NOT NULL AND resource_kind IN ('BED','MACHINE','STAFF_DIRECT'))),
    ADD FOREIGN KEY (session_id,session_step_id) REFERENCES treatment_session_steps(session_id,id),
    ADD CHECK (portable_move_id IS NULL OR (session_id IS NOT NULL AND resource_kind IN ('MACHINE','STAFF_DIRECT'))),
    ADD COLUMN bed_contact_at      TIMESTAMPTZ, -- Chỉ BED/ACTUAL, có thể sớm hơn giờ bắt đầu thủ thuật.
    ADD COLUMN unused_verified_by  UUID REFERENCES users(id),
    ADD COLUMN unused_verified_at  TIMESTAMPTZ,
    ADD CHECK ((unused_verified_by IS NULL) = (unused_verified_at IS NULL)),
    ADD CHECK (unused_verified_at IS NULL OR (reservation_phase = 'ACTUAL'
           AND resource_kind = 'BED' AND bed_contact_at IS NULL)),
    ADD COLUMN bed_vacated_at      TIMESTAMPTZ,
    ADD COLUMN cleanup_started_at  TIMESTAMPTZ,
    ADD COLUMN cleanup_min_minutes INT CHECK (cleanup_min_minutes > 0),
    ADD COLUMN cleanup_employee_id UUID REFERENCES employees(id),
    ADD COLUMN cleanup_confirmed_at TIMESTAMPTZ,
    ADD COLUMN cleanup_confirmed_by UUID REFERENCES users(id),
    ADD CHECK (num_nonnulls(bed_contact_at, bed_vacated_at, cleanup_started_at, cleanup_min_minutes, cleanup_employee_id, cleanup_confirmed_at, cleanup_confirmed_by) = 0
           OR (reservation_phase = 'ACTUAL' AND resource_kind = 'BED' AND session_id IS NOT NULL)),
    ADD CHECK (bed_vacated_at IS NULL OR (bed_contact_at IS NOT NULL AND bed_vacated_at >= bed_contact_at)),
    ADD CHECK ((cleanup_confirmed_at IS NULL) = (cleanup_confirmed_by IS NULL)),
    ADD CHECK ((cleanup_started_at IS NULL) = (cleanup_min_minutes IS NULL)),
    ADD CHECK (cleanup_started_at IS NULL OR (bed_vacated_at IS NOT NULL AND cleanup_started_at >= bed_vacated_at
           AND cleanup_employee_id IS NOT NULL)),
    ADD CHECK (cleanup_confirmed_at IS NULL OR (cleanup_started_at IS NOT NULL
           AND cleanup_confirmed_at >= cleanup_started_at + make_interval(mins => cleanup_min_minutes))),
    ADD CHECK (NOT (reservation_phase = 'ACTUAL' AND resource_kind = 'BED' AND status = 'RELEASED')
           OR (bed_contact_at IS NULL AND unused_verified_at IS NOT NULL)
           OR (bed_contact_at IS NOT NULL AND cleanup_confirmed_at IS NOT NULL)),
    ADD CHECK (bed_contact_at IS NULL OR bed_contact_at>=lower(occupied_range)),
    ADD CHECK (cleanup_confirmed_at IS NULL OR upper_inf(occupied_range) OR upper(occupied_range)>=cleanup_confirmed_at),
    ADD CHECK (resource_kind<>'BED' OR reservation_phase<>'ACTUAL' OR status<>'ACTIVE'
      OR upper_inf(occupied_range) OR cleanup_confirmed_at IS NOT NULL OR unused_verified_at IS NOT NULL);

-- A historical session never occupies resources and cannot mix live and historical steps.
CREATE FUNCTION clinical_execution_owner() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE historical boolean;
BEGIN
  IF NEW.session_id IS NULL THEN RETURN NEW; END IF;
  SELECT dispatch_source='RETROACTIVE' INTO historical FROM treatment_sessions WHERE id=NEW.session_id FOR KEY SHARE;
  IF TG_TABLE_NAME='treatment_session_steps' THEN
    IF historical IS DISTINCT FROM (NEW.step_kind='HISTORICAL') THEN
      RAISE EXCEPTION 'step source mismatch' USING ERRCODE='23514';
    END IF;
  ELSIF historical THEN
    RAISE EXCEPTION 'historical reservation' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER enforce_step_source BEFORE INSERT OR UPDATE OF session_id,step_kind ON treatment_session_steps
  FOR EACH ROW EXECUTE FUNCTION clinical_execution_owner();
CREATE TRIGGER enforce_hold_source BEFORE INSERT OR UPDATE OF session_id ON resource_reservations
  FOR EACH ROW EXECUTE FUNCTION clinical_execution_owner();

CREATE FUNCTION clinical_session_source() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.dispatch_source='RETROACTIVE') IS DISTINCT FROM (OLD.dispatch_source='RETROACTIVE') THEN
    RAISE EXCEPTION 'session source mismatch' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER preserve_session_source BEFORE UPDATE OF dispatch_source ON treatment_sessions
  FOR EACH ROW EXECUTE FUNCTION clinical_session_source();

DO $permissions$
DECLARE runtime_name text := current_setting('clinicflow.runtime_role');
BEGIN
  IF NOT has_table_privilege(runtime_name,'resource_reservations','INSERT')
     OR has_table_privilege(runtime_name,'audit_logs','UPDATE,DELETE,TRUNCATE') THEN
    RAISE EXCEPTION '031 runtime role required';
  END IF;
  EXECUTE format('GRANT SELECT,INSERT,UPDATE ON treatment_sessions,treatment_session_steps TO %I',runtime_name);
END $permissions$;
