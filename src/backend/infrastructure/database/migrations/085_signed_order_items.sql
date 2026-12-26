-- Q98: an active course needs an approved total; package selection is optional.
-- Install only after 084. Do not assign a guessed order revision to existing steps.
ALTER TABLE treatment_courses
  ADD CONSTRAINT course_requires_approved_total
    CHECK (status NOT IN ('ACTIVE','COMPLETED') OR total_sessions IS NOT NULL);

DO $course$
DECLARE prior_constraint name;
BEGIN
  SELECT conname INTO STRICT prior_constraint FROM pg_constraint
  WHERE conrelid='treatment_courses'::regclass AND contype='c'
    AND pg_get_constraintdef(oid) LIKE '%total_sessions IS NOT NULL%default_package_id IS NOT NULL%';
  EXECUTE format('ALTER TABLE treatment_courses DROP CONSTRAINT %I',prior_constraint);
END $course$;

ALTER TABLE treatment_session_steps
  ADD COLUMN order_version integer CHECK (order_version > 0);

CREATE FUNCTION bind_signed_step_item() RETURNS trigger
LANGUAGE plpgsql SET search_path FROM CURRENT AS $step$
DECLARE
  signed_version integer;
  signed_items jsonb;
BEGIN
  IF TG_OP='UPDATE' THEN
    IF ROW(NEW.session_id,NEW.order_item_id,NEW.procedure_id,NEW.procedure_version_id,NEW.order_version)
       IS DISTINCT FROM
       ROW(OLD.session_id,OLD.order_item_id,OLD.procedure_id,OLD.procedure_version_id,OLD.order_version) THEN
      RAISE EXCEPTION 'Signed step lineage is immutable' USING ERRCODE='23514';
    END IF;
    RETURN NEW;
  END IF;

  SELECT o.version,o.ordered_items INTO signed_version,signed_items
  FROM treatment_sessions s JOIN treatment_orders o ON o.id=s.order_id AND o.visit_id=s.visit_id
  WHERE s.id=NEW.session_id FOR SHARE OF o;
  IF signed_version IS NULL OR (NEW.order_version IS NOT NULL AND NEW.order_version<>signed_version)
    OR NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(signed_items) AS x(item)
      WHERE item->>'orderItemId'=NEW.order_item_id::text
        AND item->>'procedureId'=NEW.procedure_id::text
        AND item->>'procedureVersionId'=NEW.procedure_version_id::text
    ) THEN
    RAISE EXCEPTION 'Step must use an item from its signed order version' USING ERRCODE='23514';
  END IF;
  NEW.order_version:=signed_version;
  RETURN NEW;
END $step$;

CREATE TRIGGER signed_step_item
BEFORE INSERT OR UPDATE OF session_id,order_item_id,procedure_id,procedure_version_id,order_version
ON treatment_session_steps FOR EACH ROW EXECUTE FUNCTION bind_signed_step_item();
