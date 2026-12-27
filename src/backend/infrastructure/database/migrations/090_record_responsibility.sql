-- The RECORDS queue remains the work type. Only the active receiving position changes.
-- Existing clinics retain their dedicated desk. No grants or drafts are changed.
ALTER TABLE clinic_operational_state ADD COLUMN dedicated_record_desk boolean NOT NULL DEFAULT true;
