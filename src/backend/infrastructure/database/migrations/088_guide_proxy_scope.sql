-- POS-14-S5. Closed and cancelled guidance jobs are absent from the open-job indexes.
CREATE INDEX guide_jobs_by_visit ON visit_work_assignments (visit_id,assigned_at DESC,id DESC)
  WHERE position='GUIDE';
