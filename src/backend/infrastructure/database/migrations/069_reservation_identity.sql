-- A deferred visit already references the same patient. Also require the same course.
ALTER TABLE visits ADD CONSTRAINT fk_deferred_course
  FOREIGN KEY (deferred_from_visit_id,course_id) REFERENCES visits(id,course_id);

-- Earlier web assignments swapped the two resource IDs before the exam started.
-- Only a complete, inverted pair belonging to the same waiting exam is repairable.
-- Do not rewrite released rows, real work or timestamps.
WITH pairs AS (
  SELECT x.id,x.examiner_employee_id AS employee,x.exam_desk_id AS desk
  FROM initial_examinations x JOIN resource_reservations r ON r.initial_exam_id=x.id
  WHERE x.status='WAITING' AND r.status='ACTIVE' AND r.reservation_phase='PLANNED'
  GROUP BY x.id
  HAVING count(*)=2 AND count(*) FILTER (WHERE r.resource_kind='EXAM_DESK' AND r.resource_id=x.examiner_employee_id)=1
    AND count(*) FILTER (WHERE r.resource_kind='STAFF_DIRECT' AND r.resource_id=x.exam_desk_id)=1
), repaired AS (
  UPDATE resource_reservations r SET resource_id=CASE r.resource_kind WHEN 'EXAM_DESK' THEN p.desk ELSE p.employee END
  FROM pairs p WHERE r.initial_exam_id=p.id AND r.status='ACTIVE' AND r.reservation_phase='PLANNED'
  RETURNING r.id,r.resource_kind,r.resource_id,
    CASE r.resource_kind WHEN 'EXAM_DESK' THEN p.employee ELSE p.desk END AS previous
)
INSERT INTO audit_logs(id,actor_kind,action_code,entity_type,entity_id,reason,before_state,after_state)
SELECT uuidv4(),'SYSTEM','EXAM_HOLD_REPAIRED','reservation',id::text,'069',
  jsonb_build_object('kind',resource_kind,'resource',previous),
  jsonb_build_object('kind',resource_kind,'resource',resource_id)
FROM repaired;

-- Abort the whole upgrade rather than assign an ambiguous pair or hide a collision.
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM resource_reservations r JOIN initial_examinations x ON x.id=r.initial_exam_id
    WHERE r.status='ACTIVE' AND r.reservation_phase='PLANNED' AND (
      r.resource_id IS DISTINCT FROM CASE r.resource_kind WHEN 'EXAM_DESK' THEN x.exam_desk_id ELSE x.examiner_employee_id END
      OR EXISTS (SELECT FROM resource_reservations a WHERE a.status='ACTIVE' AND a.reservation_phase='ACTUAL'
        AND a.resource_kind=r.resource_kind AND a.resource_id=r.resource_id
        AND a.initial_exam_id IS DISTINCT FROM r.initial_exam_id AND a.occupied_range && r.occupied_range)
    )
  ) THEN
    RAISE EXCEPTION 'Reconcile active exam reservations before upgrading' USING ERRCODE='23514';
  END IF;
END $$;

-- Typed references for active holds. The historical ID remains intact after release.
ALTER TABLE beds ADD CONSTRAINT uq_station_kind UNIQUE (id,station_kind);
ALTER TABLE resource_reservations
  ADD COLUMN active_employee_id uuid GENERATED ALWAYS AS
    (CASE WHEN status='ACTIVE' AND resource_kind='STAFF_DIRECT' THEN resource_id END) STORED REFERENCES employees(id),
  ADD COLUMN active_machine_id uuid GENERATED ALWAYS AS
    (CASE WHEN status='ACTIVE' AND resource_kind='MACHINE' THEN resource_id END) STORED REFERENCES machines(id),
  ADD COLUMN active_station_id uuid GENERATED ALWAYS AS
    (CASE WHEN status='ACTIVE' AND resource_kind IN ('EXAM_DESK','BED') THEN resource_id END) STORED,
  ADD COLUMN active_station_kind varchar(20) GENERATED ALWAYS AS
    (CASE WHEN status='ACTIVE' THEN CASE resource_kind WHEN 'EXAM_DESK' THEN 'EXAM_DESK' WHEN 'BED' THEN 'TREATMENT_BED' END END) STORED,
  ADD CONSTRAINT fk_active_station FOREIGN KEY (active_station_id,active_station_kind) REFERENCES beds(id,station_kind);
