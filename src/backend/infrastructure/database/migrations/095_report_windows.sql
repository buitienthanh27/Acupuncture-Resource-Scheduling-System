-- POS-32. Match the exact filter and mixed-direction ordering of the discharge page.
CREATE INDEX records_discharge_timeline ON treatment_courses
  ((coalesce(discharge_recorded_at,record_completed_at)) DESC, id)
  WHERE status='COMPLETED' AND record_completed_at IS NOT NULL;

-- A daily report must also find a correction that moves an execution into the day.
CREATE INDEX report_steps_ended ON treatment_session_steps (actual_ended_at, session_id)
  WHERE actual_ended_at IS NOT NULL;
CREATE INDEX report_sessions_corrected ON treatment_sessions (id)
  WHERE dispatch_explanation->'execution' ? 'stepEnds';
