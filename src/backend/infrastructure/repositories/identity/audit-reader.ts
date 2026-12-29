import { selectableActions, templateActions } from '../../../domain/identity/templates.js'
import type { Position } from '../../../domain/identity/positions.js'
import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { AuditEntry, AuditFilter, AuditReader } from '../../../application/ports/reporting.js'

const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i
const role = (s: string) => ['OWNER', 'ADMIN', 'TEAM_LEAD'].includes(s)
const actions = new Set((Object.keys(templateActions) as Position[]).flatMap(selectableActions))
function state(input: unknown, type: string, action: string) {
  if (!input || typeof input !== 'object') return null
  const data = input as Record<string, unknown>
  const result: Record<string, unknown> = {}
  if (type === 'shift' && action === 'WORK_PREFERENCES') {
    if (data.position === 'DISPATCH') result.position = data.position
    if (typeof data.code === 'string') result.employeeCode = data.code
    if (typeof data.exam === 'boolean') result.exam = data.exam
    if (typeof data.treat === 'boolean') result.treat = data.treat
  }
  if (
    ['HISTORY_IMPORTED', 'HISTORY_VERIFIED', 'PAPER_IMPORTED'].includes(action) ||
    action.startsWith('WEB_HISTORY_') ||
    action.startsWith('WEB_PAPER_')
  ) {
    if (['DOCTOR', 'RECORDS', 'RECEPTION'].includes(String(data.position))) result.position = data.position
    if (typeof data.source === 'string' && /^[a-f0-9]{64}$/.test(data.source)) result.fileId = data.source.slice(0, 16)
    if (typeof data.approvedBy === 'string' && uuid.test(data.approvedBy)) result.verifiedBy = data.approvedBy
    if (
      typeof data.status === 'string' &&
      ['DENIED', 'OK', 'PARTIAL', 'REJECTED', 'VERIFIED', 'IMPORTED', 'FAILED', 'HAS_ERRORS'].includes(data.status)
    )
      result.importStatus = data.status
    else if (action.startsWith('WEB_PAPER_') && typeof data.status === 'string') result.importStatus = 'REJECTED'
  }
  if (type === 'position_template') {
    if (typeof data.position === 'string' && Object.hasOwn(templateActions, data.position))
      result.position = data.position
    if (Array.isArray(data.actions))
      result.actions = data.actions.filter((x) => typeof x === 'string' && actions.has(x))
    for (const key of ['templateId', 'userId']) {
      const value = data[key]
      if (typeof value === 'string' && uuid.test(value)) result[key] = value
    }
  }
  if (type === 'catalog') {
    for (const key of ['qr', 'drafts', 'simulation', 'history'])
      if (typeof data[key] === 'boolean') result[key] = data[key]
    if (data.basis === 'CALENDAR' || data.basis === 'TREATMENT') result.basis = data.basis
    if (Number.isSafeInteger(data.days)) result.days = data.days
  }
  if (type === 'identity' && Array.isArray(data.grants))
    result.grants = data.grants.flatMap((g) =>
      g && typeof g.position === 'string' && Object.hasOwn(templateActions, g.position)
        ? [
            {
              position: g.position,
              templateId: typeof g.templateId === 'string' && uuid.test(g.templateId) ? g.templateId : null,
              medicalStaff: g.medicalStaff === true,
              permissions: Array.isArray(g.permissions)
                ? g.permissions.filter(
                    (k: unknown) =>
                      typeof k === 'string' && (actions.has(k) || k === 'CONFIRM_FOR_OTHER' || k === 'RECORD_DISCHARGE')
                  )
                : []
            }
          ]
        : []
    )
  if (Number.isSafeInteger(data.minimumFreeGB)) result.minimumFreeGB = data.minimumFreeGB
  if (Number.isSafeInteger(data.version)) result.version = data.version
  if (typeof data.active === 'boolean') result.active = data.active
  if (Array.isArray(data.roles)) result.roles = data.roles.filter(role)
  if (typeof data.evidence === 'string') result.hasEvidence = Boolean(data.evidence.trim())
  if (Array.isArray(data.dates))
    result.dates = data.dates.filter((x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x))
  for (const key of ['previous', 'corrected']) {
    const segment = data[key] as Record<string, unknown> | undefined
    if (segment && Number.isSafeInteger(segment.start) && Number.isSafeInteger(segment.end)) {
      result[key] = {
        start: segment.start,
        end: segment.end,
        employeeId: typeof segment.employeeId === 'string' && uuid.test(segment.employeeId) ? segment.employeeId : null
      }
    }
  }
  return result
}

export class PgAuditReader implements AuditReader {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async list(tx: Tx, f: AuditFilter) {
    const rows = await this.resolve(tx).query<AuditEntry>(
      `
      SELECT id,floor(extract(epoch FROM occurred_at)*1000)::float8 AS at,actor_user_id AS actor,
        actor_kind AS kind,actor_roles AS roles,action_code AS action,entity_type AS "entityType",
        entity_id AS reference,before_state AS before,after_state AS after
      FROM audit_logs
      WHERE occurred_at>=$1 AND occurred_at<$2 AND ($3::uuid IS NULL OR actor_user_id=$3)
        AND ($4::text IS NULL OR action_code=$4) AND ($5::text IS NULL OR entity_type=$5)
        AND ($6::uuid IS NULL OR (occurred_at,id)<(SELECT occurred_at,id FROM audit_logs WHERE id=$6))
      ORDER BY occurred_at DESC,id DESC LIMIT $7`,
      [new Date(f.from), new Date(f.to), f.actorId, f.action, f.entityType, f.after, f.limit + 1]
    )
    return rows.rows.map((r) => ({
      ...r,
      roles: r.roles.filter(role),
      reference: r.reference && uuid.test(r.reference) ? r.reference : null,
      before: state(r.before, r.entityType, r.action),
      after: state(r.after, r.entityType, r.action)
    }))
  }
}
