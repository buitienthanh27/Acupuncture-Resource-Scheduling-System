import type { QueryResultRow } from 'pg'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { Kind, Revision } from '../../../domain/resources/versions.js'

type Query = <T extends QueryResultRow>(sql: string, values?: unknown[]) => Promise<T[]>

const sources = {
  procedures: {
    table: 'procedure_versions',
    join: 'JOIN procedures p ON p.id=v.procedure_id',
    code: 'p.code',
    version: 'version_no',
    data: `'name',v.display_name,'requiredDeviceType',v.required_device_type,'steps',v.steps_definition,
           'totalMinutes',v.total_minutes`
  },
  packages: {
    table: 'service_packages',
    join: '',
    code: 'v.code',
    version: 'version',
    data: `'name',v.display_name,'defaultSessions',v.default_sessions,'sequence',v.default_sequence_mode,
      'concurrentPairs',v.concurrent_pairs,'procedureIds',ARRAY(SELECT procedure_id FROM service_package_items i
        WHERE i.package_id=v.id ORDER BY default_order)`
  },
  'diagnosis-codes': {
    table: 'diagnosis_codes',
    join: '',
    code: 'v.code',
    version: 'version',
    data: "'name',v.display_name"
  },
  policies: {
    table: 'scheduling_policies',
    join: '',
    code: "'DEFAULT'::text",
    version: 'version_no',
    data: `'exam',v.initial_exam_minutes,'between',v.bed_inter_procedure_minutes,
      'cleanup',v.bed_cleanup_turnover_minutes,'transition',v.staff_transition_minutes,
      'move',v.portable_machine_move_minutes,'uses',v.max_procedure_uses,'returnDays',v.procedure_return_days,
      'reviewAfter',v.diagnosis_review_after_sessions,'categoryReviewDay',to_jsonb(v)->'category_review_day',
      'clinicalLimitMode',to_jsonb(v)->'clinical_limit_mode',
      'horizon',v.online_horizon_minutes,'budgetMs',v.search_budget_ms,
      'candidates',v.max_candidate_evaluations,'sequence',v.default_sequence_mode,'concurrentPairs',v.concurrent_pairs`
  }
}

export class PgRevisions {
  constructor(private readonly query: Query) {}

  list(kind: Kind, code?: string, lock = false) {
    const source = sources[kind]
    const status =
      kind === 'policies'
        ? `CASE WHEN v.is_active THEN 'ACTIVE'
      WHEN v.ended_at IS NULL THEN 'DRAFT' WHEN v.retired_at IS NOT NULL THEN 'RETIRED' ELSE 'SUPERSEDED' END`
        : 'v.status'
    return this.query<Revision>(
      `SELECT v.id, $1::text AS kind, ${source.code} AS code,
      ${kind === 'procedures' ? 'v.procedure_id' : 'NULL'} AS "procedureId", v.${source.version} AS version,
      v.row_version AS "rowVersion", ${status} AS status, jsonb_build_object(${source.data})${
        kind === 'policies'
          ? `|| CASE WHEN to_jsonb(v) ? 'max_order_procedures'
        THEN jsonb_build_object('maxOrderProcedures',to_jsonb(v)->'max_order_procedures') ELSE '{}'::jsonb END`
          : ''
      } AS data,
      (extract(epoch FROM v.approved_at)*1000)::float8 AS "approvedAt",
      (extract(epoch FROM v.ended_at)*1000)::float8 AS "endedAt"
      FROM ${source.table} v ${source.join} WHERE ($2::text IS NULL OR ${source.code}=$2)
      ORDER BY v.id ${lock ? 'FOR UPDATE OF v' : ''}`,
      [kind, code ?? null]
    )
  }

  async save(row: Revision, mode: 'create' | 'edit' | 'transition', actor: string) {
    if (mode === 'transition') await this.transition(row, actor)
    else await this.draft(row, mode === 'create')
    const saved = (await this.list(row.kind, row.code)).find((r) => r.id === row.id)
    if (!saved) throw new DomainError('NOT_FOUND')
    return saved
  }

  private async transition(row: Revision, actor: string) {
    const active = row.status === 'ACTIVE'
    const status = row.kind === 'policies' ? 'is_active=$3' : 'status=$3'
    const retired =
      (row.kind === 'diagnosis-codes' || row.kind === 'policies') && row.status === 'RETIRED' ? ', retired_at=$4' : ''
    const updated = await this.query(
      `UPDATE ${sources[row.kind].table} SET ${status},ended_at=$4,
      approved_at=COALESCE(approved_at,$5),approved_by_user_id=COALESCE(approved_by_user_id,$6),
      row_version=row_version+1${retired} WHERE id=$1 AND row_version=$2 RETURNING id`,
      [
        row.id,
        row.rowVersion,
        row.kind === 'policies' ? active : row.status,
        row.endedAt === null ? null : new Date(row.endedAt),
        active && row.approvedAt !== null ? new Date(row.approvedAt) : null,
        active ? actor : null
      ]
    )
    if (!updated.length) throw new DomainError('STALE_REVISION')
    if (row.kind === 'procedures') {
      if (active) {
        await this.query(`UPDATE procedures SET active_version_id=$2,status='ACTIVE',display_name=$3 WHERE id=$1`, [
          row.procedureId,
          row.id,
          row.data.name
        ])
      } else if (row.status === 'RETIRED' && row.approvedAt !== null) {
        await this.query("UPDATE procedures SET status='RETIRED',active_version_id=NULL WHERE id=$1", [row.procedureId])
      }
    }
  }

  private async draft(row: Revision, create: boolean) {
    // Column names come exclusively from these four mappings. All input values are parameters.
    const data: Record<string, unknown> = {}
    switch (row.kind) {
      case 'procedures':
        if (create && row.version === 1) {
          await this.query('INSERT INTO procedures (id,code,display_name) VALUES ($1,$2,$3)', [
            row.procedureId,
            row.code,
            row.data.name
          ])
        }
        if (create) data.procedure_id = row.procedureId
        data.display_name = row.data.name
        data.steps_definition = JSON.stringify(row.data.steps)
        data.total_minutes = row.data.totalMinutes
        data.required_device_type = row.data.requiredDeviceType
        break
      case 'packages':
        if (create) data.code = row.code
        data.display_name = row.data.name
        data.default_sessions = row.data.defaultSessions
        data.default_sequence_mode = row.data.sequence ?? 'FIXED'
        data.concurrent_pairs = JSON.stringify(row.data.concurrentPairs)
        break
      case 'diagnosis-codes':
        if (create) data.code = row.code
        data.display_name = row.data.name
        break
      case 'policies': {
        const p = row.data
        Object.assign(data, {
          initial_exam_minutes: p.exam,
          bed_inter_procedure_minutes: p.between,
          bed_cleanup_turnover_minutes: p.cleanup,
          staff_transition_minutes: p.transition,
          portable_machine_move_minutes: p.move,
          max_procedure_uses: p.uses,
          procedure_return_days: p.returnDays,
          diagnosis_review_after_sessions: p.reviewAfter,
          online_horizon_minutes: p.horizon,
          max_candidate_evaluations: p.candidates,
          search_budget_ms: p.budgetMs,
          default_sequence_mode: p.sequence ?? 'FIXED',
          concurrent_pairs: JSON.stringify(p.concurrentPairs)
        })
        if (p.maxOrderProcedures !== undefined) data.max_order_procedures = p.maxOrderProcedures
        if (p.categoryReviewDay != null) data.category_review_day = p.categoryReviewDay
        if (p.clinicalLimitMode != null) data.clinical_limit_mode = p.clinicalLimitMode
        break
      }
    }
    const { table, version } = sources[row.kind]
    const columns = Object.keys(data)
    const values = Object.values(data)
    if (create) {
      await this.query(
        `INSERT INTO ${table} (id,${version},${columns.join(',')})
        VALUES ($1,$2,${columns.map((_, i) => '$' + (i + 3)).join(',')})`,
        [row.id, row.version, ...values]
      )
    } else {
      const updates = columns.map((col, i) => col + '=$' + (i + 3)).join(',')
      const changed = await this.query(
        `UPDATE ${table} SET ${updates},row_version=row_version+1
        WHERE id=$1 AND row_version=$2 AND approved_at IS NULL AND ended_at IS NULL RETURNING id`,
        [row.id, row.rowVersion, ...values]
      )
      if (!changed.length) throw new DomainError('STALE_REVISION')
    }
    if (row.kind === 'packages') {
      if (!create) await this.query('DELETE FROM service_package_items WHERE package_id=$1', [row.id])
      await this.query(
        `INSERT INTO service_package_items (package_id,procedure_id,default_order)
        SELECT $1, item, ord FROM unnest($2::uuid[]) WITH ORDINALITY AS x(item,ord)`,
        [row.id, row.data.procedureIds]
      )
    }
  }
}
