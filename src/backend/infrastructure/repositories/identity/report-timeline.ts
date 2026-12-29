import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { ReportPeriod } from '../../../application/contracts/reporting.js'
import type { CapacityEvent, TimelineReader, VisitEvent } from '../../../application/ports/reporting.js'

export class PgReportTimeline implements TimelineReader {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async timeline(tx: Tx, w: ReportPeriod, ids: string[]) {
    const db = this.resolve(tx)
    const changes = await db.query<CapacityEvent & { bed: boolean }>(
      `
      WITH events AS (
        SELECT coalesce(after_state->'employee',after_state) AS item,action_code='BED_CHANGED' AS bed,
          before_state IS NULL AND action_code IN ('BED_CHANGED','EMPLOYEE_CHANGED') AS initial,coalesce((after_state->>'effectiveAt')::float8,
            floor(extract(epoch FROM occurred_at)*1000)::float8) AS at
        FROM audit_logs WHERE action_code IN ('BED_CHANGED','EMPLOYEE_CHANGED','DUTY_STATUS_CHANGED','DUTY_CHANGE_REQUESTED')
          AND occurred_at<$1
      )
      SELECT item->>'id' AS id,at,bed,initial,(item->>'version')::int AS version,
        item->>'admin' AS admin,item->>'duty' AS duty,(item->>'employment')='ACTIVE' AS active,
        (item->>'canExamine')::boolean AS "canExamine",(item->>'canTreat')::boolean AS "canTreat"
      FROM events WHERE item->>'id' IS NOT NULL ORDER BY at,version`,
      [new Date(w.to)]
    )
    const visits = ids.length
      ? (
          await db.query<VisitEvent>(
            `
      SELECT entity_id AS visit,floor(extract(epoch FROM occurred_at)*1000)::float8 AS at,
        action_code AS action,(after_state->>'version')::int AS version FROM audit_logs
      WHERE entity_type='visit' AND entity_id=ANY($1::text[])
        AND action_code IN ('WAITING_ABSENT','WAITING_RETURN','UNUSED_BED_ABSENT','DEFER','CANCEL','UNUSED_BED_DEFER','UNUSED_BED_CANCEL')
      ORDER BY occurred_at,version`,
            [ids]
          )
        ).rows
      : []
    // Historical command rejections have no guaranteed complete stream. Absence of a log is not zero.
    return {
      visits,
      beds: changes.rows.filter((x) => x.bed),
      employees: changes.rows.filter((x) => !x.bed),
      conflicts: null
    }
  }
}
