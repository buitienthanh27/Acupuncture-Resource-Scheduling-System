import type { Pool } from 'pg'
import { expect } from 'vitest'

import { checkForeignKeys } from './foreign-key-probes.js'

// Verify the six-position fixture at vacating the bed or, in extended mode, after discharge.
export async function checkClinicalRelations(pool: Pool, schema: string, visitId: string) {
  const coverage = await checkForeignKeys(pool, schema)
  // Two individually valid foreign keys can still refer to different visits or versions.
  const result = await pool.query(
    `SELECT count(*)::int AS phases,
       count(*) FILTER (WHERE c.patient_id IS DISTINCT FROM v.patient_id
         OR o.visit_id IS DISTINCT FROM v.id OR pv.procedure_id IS DISTINCT FROM st.procedure_id
         OR NOT EXISTS (SELECT FROM jsonb_array_elements(o.ordered_items) entry
           WHERE entry->>'orderItemId'=st.order_item_id::text
             AND entry->>'procedureId'=st.procedure_id::text
             AND entry->>'procedureVersionId'=st.procedure_version_id::text))::int AS mismatched
      FROM treatment_session_steps st JOIN treatment_sessions t ON t.id=st.session_id
      JOIN visits v ON v.id=t.visit_id JOIN treatment_courses c ON c.id=v.course_id
      JOIN treatment_orders o ON o.id=t.order_id JOIN procedure_versions pv ON pv.id=st.procedure_version_id
      WHERE v.id=$1 AND t.status<>'CANCELLED'`,
    [visitId]
  )
  expect(result.rows[0].phases).toBeGreaterThan(0)
  expect(result.rows[0].mismatched).toBe(0)
  console.info('Clinical relations', { ...coverage, phases: result.rows[0].phases })
}
