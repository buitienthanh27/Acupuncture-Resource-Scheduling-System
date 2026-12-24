ALTER TABLE visits
  ADD COLUMN bp_review_required boolean NOT NULL DEFAULT false,
  ADD COLUMN bp_reviewed_by uuid REFERENCES users(id),
  ADD COLUMN bp_reviewed_at timestamptz,
  ADD CONSTRAINT visits_bp_review_link CHECK (
    (bp_review_required IS FALSE OR bp_measured_at IS NOT NULL)
    AND num_nonnulls(bp_reviewed_by,bp_reviewed_at) IN (0,2)
    AND (bp_reviewed_at IS NULL OR (bp_review_required AND bp_reviewed_at >= bp_measured_at))
  );
