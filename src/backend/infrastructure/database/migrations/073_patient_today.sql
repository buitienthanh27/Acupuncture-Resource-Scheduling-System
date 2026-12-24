-- Bound the desk's daily totals and list to a range of live arrival times.
CREATE INDEX visits_live_arrival ON visits (arrived_at DESC, id)
  WHERE NOT is_retroactive_backfill;
