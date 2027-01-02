-- Management occupies one approved workstation but cannot be assigned as a clinical position.
ALTER TABLE user_sessions
  DROP CONSTRAINT user_sessions_active_position_check,
  ADD CONSTRAINT user_sessions_active_position_check CHECK (
    active_position IN ('RECEPTION','DISPATCH','GUIDE','DOCTOR','TECHNICIAN','RECORDS','MANAGEMENT')
  );
