-- Calendar warning by primary group. Keep the separate diagnosis-session limit.
ALTER TABLE scheduling_policies ADD COLUMN category_review_day integer NOT NULL DEFAULT 21
  CHECK (category_review_day > 0);
