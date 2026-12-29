import type { PoolClient } from 'pg'
import { and, count, DrizzleQueryError, eq, getTableColumns, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { groups, details, rooms, stations } from './condition-tables.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { Conditions } from '../../../application/ports/conditions.js'
import type {
  PhaseRule,
  ConditionGroup,
  ConditionDetail,
  ClinicRoom,
  Removable,
  TemplateVersion,
  TreatmentTemplate
} from '../../../domain/resources/conditions.js'

const catalogs = { group: groups, detail: details, room: rooms }

function revision(table: (typeof catalogs)[Removable], id: string, version: number) {
  return and(eq(table.id, id), eq(table.version, version))
}

// Keep the original pg errors (including SQLSTATE) at the adapter boundary.
// DrizzleQueryError also contains the query and parameter values.
async function execute<T>(query: PromiseLike<T>): Promise<T> {
  try {
    return await query
  } catch (error) {
    throw error instanceof DrizzleQueryError && error.cause ? error.cause : error
  }
}

async function write<T>(query: PromiseLike<T[]>): Promise<T> {
  try {
    const [row] = await execute(query)
    if (!row) throw new DomainError('STALE_REVISION')
    return row
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === '23505')
      throw new DomainError('DUPLICATE_CONDITION')
    throw error
  }
}

export class PgConditions implements Conditions {
  constructor(private readonly db: (tx: Tx) => PoolClient) {}
  private catalog(tx: Tx) {
    return drizzle(this.db(tx))
  }
  async rules(tx: Tx) {
    return (
      await this.db(tx).query<PhaseRule>(`SELECT id,group_id AS "groupId",machine_version_id AS "machineVersionId",
      direct_version_id AS "directVersionId",allow_same_employee AS "allowSameEmployee",version,
      approved_by AS "approvedBy",approved_at::text AS "approvedAt",ended_at::text AS "endedAt"
      FROM condition_phase_rules ORDER BY approved_at DESC,id`)
    ).rows
  }
  async endRule(tx: Tx, id: string) {
    const r = await this.db(tx).query(
      'UPDATE condition_phase_rules SET ended_at=clock_timestamp() WHERE id=$1 AND ended_at IS NULL',
      [id]
    )
    if (r.rowCount !== 1) throw new DomainError('STALE_REVISION')
  }
  async approveRule(
    tx: Tx,
    r: Pick<PhaseRule, 'groupId' | 'machineVersionId' | 'directVersionId' | 'allowSameEmployee'>,
    actor: string
  ) {
    const result = await this.db(tx).query<{ id: string }>(
      `INSERT INTO condition_phase_rules
      (id,group_id,machine_version_id,direct_version_id,allow_same_employee,approved_by,version)
      SELECT gen_random_uuid(),$1,$2,$3,$4,$5,coalesce(max(version),0)+1 FROM condition_phase_rules
      WHERE group_id=$1 AND machine_version_id=$2 AND direct_version_id=$3 RETURNING id`,
      [r.groupId, r.machineVersionId, r.directVersionId, r.allowSameEmployee, actor]
    )
    return (await this.rules(tx)).find((x) => x.id === result.rows[0]!.id)!
  }
  async groups(tx: Tx) {
    return execute(this.catalog(tx).select().from(groups).orderBy(groups.name, groups.id))
  }
  async templates(tx: Tx, groupId?: string) {
    return (
      await this.db(tx).query<TemplateVersion>(
        `SELECT t.id,t.group_id AS "groupId",t.version,t.fields,t.sessions,t.notes,
      t.started_at::text AS "startedAt",t.ended_at::text AS "endedAt",
      ARRAY(SELECT procedure_version_id FROM condition_template_items i WHERE i.template_id=t.id
        AND procedure_version_id IS NOT NULL ORDER BY item_order) AS procedures,
      ARRAY(SELECT diagnosis_id FROM condition_template_items i WHERE i.template_id=t.id
        AND diagnosis_id IS NOT NULL ORDER BY item_order) AS diagnoses
      FROM condition_templates t WHERE ($1::uuid IS NULL OR t.group_id=$1) ORDER BY version DESC`,
        [groupId ?? null]
      )
    ).rows
  }
  async rooms(tx: Tx) {
    return execute(
      this.catalog(tx)
        .select({ ...getTableColumns(rooms), stations: count(stations.id) })
        .from(rooms)
        .leftJoin(stations, eq(stations.zone, rooms.code))
        .groupBy(rooms.id)
        .orderBy(rooms.name, rooms.code)
    )
  }
  async details(tx: Tx) {
    return execute(this.catalog(tx).select().from(details).orderBy(details.name, details.code))
  }
  saveDetail(tx: Tx, r: ConditionDetail, create: boolean) {
    const db = this.catalog(tx)
    const { id, code, name, notes, groupId, active, version } = r
    if (create) return write(db.insert(details).values({ id, code, name, notes, groupId }).returning())
    return write(
      db
        .update(details)
        .set({ name, notes, groupId, active, version: sql`${details.version} + 1` })
        .where(revision(details, id, version))
        .returning()
    )
  }
  saveRoom(tx: Tx, r: Omit<ClinicRoom, 'stations'>, create: boolean) {
    const db = this.catalog(tx)
    const { id, code, name, notes, version } = r
    if (create) return write(db.insert(rooms).values({ id, code, name, notes }).returning())
    return write(
      db
        .update(rooms)
        .set({ name, notes, version: sql`${rooms.version} + 1` })
        .where(revision(rooms, id, version))
        .returning()
    )
  }
  async disposable(tx: Tx) {
    const r = await this.db(tx).query<{ demo: boolean }>(`SELECT current_database()='clinicflow_test'
      AND current_schema() ~ '^cf_demo_[a-f0-9]{32}$' AND current_user='runtime_'||current_schema() AS demo`)
    return r.rows[0]?.demo === true
  }
  async remove(tx: Tx, entity: Removable, id: string, version: number) {
    const table = catalogs[entity]
    try {
      const result = await execute(
        this.catalog(tx)
          .delete(table)
          .where(revision(table, id, version))
      )
      if (result.rowCount !== 1) throw new DomainError('STALE_REVISION')
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === '23503') throw new DomainError('LINKED_CATALOG')
      throw error
    }
  }
  create(tx: Tx, { id, code, name, notes }: ConditionGroup) {
    return write(this.catalog(tx).insert(groups).values({ id, code, name, notes }).returning())
  }
  update(tx: Tx, { id, name, notes, active, version }: ConditionGroup) {
    return write(
      this.catalog(tx)
        .update(groups)
        .set({ name, notes, active, version: sql`${groups.version} + 1` })
        .where(revision(groups, id, version))
        .returning()
    )
  }
  async withdraw(tx: Tx, id: string) {
    await this.db(tx).query(
      'UPDATE condition_templates SET ended_at=clock_timestamp() WHERE group_id=$1 AND ended_at IS NULL',
      [id]
    )
  }
  async publish(tx: Tx, groupId: string, t: TreatmentTemplate, actor: string) {
    const client = this.db(tx)
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO condition_templates(id,group_id,version,fields,sessions,notes,created_by)
      SELECT gen_random_uuid(),$1,coalesce(max(version),0)+1,$2,$3,$4,$5 FROM condition_templates WHERE group_id=$1 RETURNING id`,
      [groupId, t.fields, t.sessions, t.notes, actor]
    )
    await client.query(
      `INSERT INTO condition_template_items(template_id,item_order,procedure_version_id,diagnosis_id)
      SELECT $1::uuid,n,proc,NULL::uuid FROM unnest($2::uuid[]) WITH ORDINALITY AS p(proc,n)
      UNION ALL SELECT $1::uuid,n+cardinality($2::uuid[]),NULL::uuid,diag FROM unnest($3::uuid[]) WITH ORDINALITY AS d(diag,n)`,
      [rows[0]!.id, t.procedures, t.diagnoses]
    )
    return (await this.templates(tx, groupId))[0]!
  }
}
