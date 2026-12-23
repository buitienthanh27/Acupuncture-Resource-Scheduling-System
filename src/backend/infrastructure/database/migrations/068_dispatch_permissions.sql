-- Extend the allowed set without giving any existing account or template a new grant.
DO $$
DECLARE prior_name name;
BEGIN
  SELECT conname INTO STRICT prior_name FROM pg_constraint
    WHERE conrelid='user_positions'::regclass AND contype='c'
      AND pg_get_constraintdef(oid) LIKE '%permissions <@%';
  EXECUTE format('ALTER TABLE user_positions DROP CONSTRAINT %I',prior_name);
END $$;

ALTER TABLE user_positions
  ADD CONSTRAINT web_grants_known CHECK (permissions <@ ARRAY['MEASURE','REVIEW_CATEGORY','COMPLETE_RECORD',
    'CONFIRM_FOR_OTHER','RECORD_DISCHARGE','CLOSE_COURSE','APPROVE_RESUME','INTERRUPT','ACK_OVERRUN',
    'DISPATCH_MODE','RESUME_AUTO']::text[]),
  ADD CONSTRAINT web_dispatch_grants CHECK (position='DISPATCH' OR
    NOT (permissions && ARRAY['DISPATCH_MODE','RESUME_AUTO']::text[]));
