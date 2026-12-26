-- The per-order count is independent of the accumulated use of each procedure.
ALTER TABLE scheduling_policies ADD COLUMN max_order_procedures integer
  CHECK (max_order_procedures > 0);
