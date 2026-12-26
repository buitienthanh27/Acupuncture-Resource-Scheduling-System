-- POS-26-S4/S5. The singleton remains the write lock. Only retain actual configuration
-- versions, never derive a patient's history from opening hours or a switch change.
CREATE TABLE operating_calendar_versions (
  version integer PRIMARY KEY CHECK (version>0),
  calendar jsonb NOT NULL CHECK (jsonb_typeof(calendar)='object'),
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE record_period_policy_versions (
  version integer PRIMARY KEY CHECK (version>0),
  days integer NOT NULL CHECK (days>0),
  basis text NOT NULL CHECK (basis IN ('CALENDAR','TREATMENT')),
  effective_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX period_policy_opening ON record_period_policy_versions (effective_at,version);

-- Version 1 has never changed. For a later legacy version only its value at upgrade is
-- known. Do not assign it retroactively to older, unverified course openings.
LOCK TABLE clinic_operational_state IN SHARE ROW EXCLUSIVE MODE;
INSERT INTO operating_calendar_versions(version,calendar)
  SELECT calendar_version,operating_calendar FROM clinic_operational_state WHERE id=1;
INSERT INTO record_period_policy_versions(version,days,basis,effective_at)
  SELECT record_period_version,record_period_days,record_period_basis,
         CASE WHEN record_period_version=1 THEN '-infinity'::timestamptz ELSE clock_timestamp() END
  FROM clinic_operational_state WHERE id=1;

CREATE FUNCTION retain_calendar_and_period_versions() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $$
BEGIN
  IF NEW.operating_calendar IS DISTINCT FROM OLD.operating_calendar AND NEW.calendar_version=OLD.calendar_version THEN
    NEW.calendar_version:=OLD.calendar_version+1;
  END IF;
  IF NEW.calendar_version<>OLD.calendar_version THEN
    IF NEW.calendar_version<>OLD.calendar_version+1 THEN
      RAISE EXCEPTION 'Invalid calendar version' USING ERRCODE='23514';
    END IF;
    INSERT INTO operating_calendar_versions(version,calendar) VALUES(NEW.calendar_version,NEW.operating_calendar);
  END IF;
  IF (NEW.record_period_basis,NEW.record_period_days) IS DISTINCT FROM (OLD.record_period_basis,OLD.record_period_days) THEN
    IF NEW.record_period_version<>OLD.record_period_version+1 THEN
      RAISE EXCEPTION 'Invalid policy version' USING ERRCODE='23514';
    END IF;
    INSERT INTO record_period_policy_versions(version,days,basis)
      VALUES(NEW.record_period_version,NEW.record_period_days,NEW.record_period_basis);
  ELSIF NEW.record_period_version<>OLD.record_period_version THEN
    RAISE EXCEPTION 'Unchanged period policy' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION retain_calendar_and_period_versions() FROM PUBLIC;
CREATE TRIGGER retain_calendar_and_period_versions BEFORE UPDATE OF
  operating_calendar,calendar_version,record_period_basis,record_period_days,record_period_version
  ON clinic_operational_state FOR EACH ROW EXECUTE FUNCTION retain_calendar_and_period_versions();

DO $grant$
BEGIN
  EXECUTE format('ALTER FUNCTION retain_calendar_and_period_versions() SET search_path=pg_catalog,%I,pg_temp',current_schema());
  EXECUTE format('GRANT SELECT ON operating_calendar_versions,record_period_policy_versions TO %I',
    current_setting('clinicflow.runtime_role'));
END $grant$;
