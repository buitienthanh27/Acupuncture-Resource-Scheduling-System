-- A run of switch-only saves can preserve an assigned draft. The range starts
-- empty on upgrade. A later catalog/calendar version is outside it by default.
ALTER TABLE clinic_operational_state
  ADD COLUMN draft_switch_versions int4range NOT NULL DEFAULT 'empty';
