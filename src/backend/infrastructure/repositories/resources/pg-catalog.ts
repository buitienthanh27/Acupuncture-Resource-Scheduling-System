import type { PoolClient, QueryResultRow } from 'pg'
import type { TransactionContext } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { BedInfo, EmployeeInfo, MachineInfo, ResourceKeys } from '../../../application/contracts/resources.js'
import type {
  Assignment,
  CatalogStore,
  Operations,
  Preference,
  Resource,
  ResourceKind
} from '../../../application/ports/resources.js'
import type { RepositoryScope } from '../../../application/ports/repository-scope.js'
import type { Calendar, Snapshot } from '../../../domain/resources/calendar.js'
import type { Qualification } from '../../../domain/resources/resources.js'
import type { Kind, Revision } from '../../../domain/resources/versions.js'
import { PgRevisions } from './pg-revisions.js'

export class PgCatalogScope implements RepositoryScope<CatalogStore> {
  constructor(private readonly resolve: (tx: TransactionContext) => PoolClient) {}
  async employeeCodes(tx: TransactionContext, ids: string[]) {
    const { rows } = await this.resolve(tx).query<{ id: string; code: string }>(
      'SELECT id,code FROM employees WHERE id=ANY($1::uuid[])',
      [ids]
    )
    return new Map(rows.map((row) => [row.id, row.code]))
  }
  // Hold qualifications stable while allowing concurrent foreign keys to
  // reference the examiner. The resource writer still takes FOR UPDATE.
  async linkedEmployee(tx: TransactionContext, id: string) {
    const result = await this.resolve(tx).query<Pick<EmployeeInfo, 'id' | 'employment' | 'canExamine' | 'canTreat'>>(
      `SELECT ${fields.employees} FROM employees WHERE id=$1 FOR NO KEY UPDATE`,
      [id]
    )
    return result.rows[0]
  }
  forTransaction(tx: TransactionContext): CatalogStore {
    return new PgCatalog(() => this.resolve(tx))
  }
}

const fields = {
  beds: `id, code, display_name AS name, version, station_kind AS kind, room_zone AS zone,
    sort_order AS "sortOrder", admin_status AS admin, operational_status AS state`,
  machines: `id, code, display_name AS name, version, device_type AS device, mobility_mode AS mobility,
    admin_status AS admin, current_bed_id AS location, storage_zone AS "storageZone"`,
  employees: `id, code, full_name AS name, version, employment_status AS employment, job_title AS "jobTitle",
    duty_status AS duty, pending_duty_status AS pending, max_concurrent_monitored_beds AS "monitorLimit",
    can_treat_on_bed AS "canTreat", can_examine AS "canExamine"`
}

class PgCatalog implements CatalogStore {
  constructor(private readonly connection: () => PoolClient) {}
  private async sql<T extends QueryResultRow>(query: string, values: unknown[] = []): Promise<T[]> {
    try {
      return (await this.connection().query<T>(query, values)).rows
    } catch (error) {
      const code = (error as { code?: string }).code
      if (code === '23P01' || code === '23505') throw new DomainError('RESOURCE_CONFLICT')
      if (code === '40001' || code === '40P01') throw new DomainError('RETRY_REQUIRED')
      if (code === '23503' || code === '23514' || code === '22001' || code === '22003')
        throw new DomainError('INVALID_DATA')
      throw error
    }
  }

  private async one<T extends QueryResultRow>(query: string, values: unknown[] = []): Promise<T> {
    const [row] = await this.sql<T>(query, values)
    if (!row) throw new DomainError('STALE_REVISION')
    return row
  }

  async operations(lock: boolean) {
    if (lock) await this.one('SELECT id FROM clinic_operational_state WHERE id=1 FOR UPDATE')
    return this.one<Operations>(`SELECT dataset_id AS "datasetId", recovery_epoch AS epoch,
      recovery_review_required AS recovery, auto_resume_required AS "autoResumeRequired",
      config_version AS "configVersion", board_revision::text AS revision,
      floor(extract(epoch FROM clock_timestamp())*1000)::float8 AS now,
      operating_calendar AS calendar, calendar_version AS "calendarVersion", active_window_snapshot AS snapshot,
      intake_gate_status AS gate, backup_min_free_gb AS "backupMinFreeGb", backup_config_version AS "backupConfigVersion",
      jsonb_build_object('tieBreakMode',tie_break_mode,'waitAlertBypasses',wait_alert_bypasses,
        'waitAlertMinutes',wait_alert_minutes,'overdueReminderMinutes',overdue_reminder_minutes) AS preferences
      FROM clinic_operational_state WHERE id=1`)
  }

  async preferences(v: Preference) {
    await this.sql(
      `UPDATE clinic_operational_state SET tie_break_mode=$1,wait_alert_bypasses=$2,
      wait_alert_minutes=$3,overdue_reminder_minutes=$4 WHERE id=1`,
      [v.tieBreakMode, v.waitAlertBypasses, v.waitAlertMinutes, v.overdueReminderMinutes]
    )
  }

  async calendar(value: Calendar) {
    await this.sql(
      'UPDATE clinic_operational_state SET operating_calendar=$1,calendar_version=calendar_version+1 WHERE id=1',
      [value]
    )
  }

  async saveWindow(snapshot: Snapshot, gate: 'OPEN' | 'PAUSED') {
    await this.sql(
      `UPDATE clinic_operational_state SET active_window_key=$1,
      active_window_snapshot=$2,intake_gate_status=$3 WHERE id=1`,
      [snapshot.key, snapshot, gate]
    )
  }

  advance(actor: string, config: boolean) {
    return this.one<{ revision: string; configVersion: number }>(
      `UPDATE clinic_operational_state
      SET config_version=config_version+$1,board_revision=board_revision+1,updated_by_user_id=$2,updated_at=clock_timestamp()
      WHERE id=1 RETURNING board_revision::text AS revision,config_version AS "configVersion"`,
      [config ? 1 : 0, actor]
    )
  }

  async setAutoHold(onlyIfAutomatic = false) {
    const changed = await this.sql(
      `UPDATE clinic_operational_state SET auto_resume_required=true,board_revision=board_revision+1
       WHERE id=1 AND NOT auto_resume_required AND (NOT $1::boolean OR dispatch_mode='AUTO_ASSIGN') RETURNING id`,
      [onlyIfAutomatic]
    )
    return changed.length === 1
  }

  async backupLimit(gb: number, version: number) {
    await this.one(
      `UPDATE clinic_operational_state SET backup_min_free_gb=$1,backup_config_version=backup_config_version+1
      WHERE id=1 AND backup_config_version=$2 RETURNING id`,
      [gb, version]
    )
  }

  async lock(keys: ResourceKeys) {
    const employees = await this.list('employees', keys.employees, true)
    const beds = await this.list('beds', keys.beds, true)
    const machines = await this.list('machines', keys.machines, true)
    return { employees, beds, machines }
  }

  async list<K extends ResourceKind>(kind: K, ids?: string[], lock = false) {
    if (ids?.length === 0) return []
    const table = { beds: 'beds', employees: 'employees', machines: 'machines' }[kind]
    const rows = await this.sql<Resource[K]>(
      `SELECT ${fields[kind]} FROM ${table}
      ${ids ? 'WHERE id = ANY($1::uuid[])' : ''} ORDER BY id ${lock ? 'FOR UPDATE' : ''}`,
      ids ? [ids] : []
    )
    if (ids && rows.length !== new Set(ids).size) throw new DomainError('NOT_FOUND')
    if (kind === 'machines' && rows.length) {
      const mounts = await this.sql<{ id: string; bed: string }>(
        `SELECT machine_id AS id, bed_id AS bed
        FROM station_device_assignments WHERE machine_id = ANY($1::uuid[]) AND effective_range @> statement_timestamp()`,
        [rows.map((r) => r.id)]
      )
      const positions = new Map(mounts.map((r) => [r.id, r.bed]))
      for (const row of rows)
        if ('mobility' in row && row.mobility === 'FIXED_TO_STATION') {
          row.location = positions.get(row.id) ?? null
        }
    }
    return rows
  }

  saveBed(b: BedInfo, create: boolean) {
    if (create)
      return this.one<BedInfo>(
        `INSERT INTO beds (id,code,display_name,station_kind,room_zone,sort_order)
      VALUES ($1,$2,$3,$4,$5,$6) RETURNING ${fields.beds}`,
        [b.id, b.code, b.name, b.kind, b.zone, b.sortOrder]
      )
    return this.one<BedInfo>(
      `UPDATE beds SET display_name=$3,admin_status=$4,operational_status=$5,
      room_zone=$6,sort_order=$7,version=version+1,updated_at=clock_timestamp(),
      retired_at=CASE WHEN $4::varchar='RETIRED' THEN clock_timestamp() ELSE retired_at END
      WHERE id=$1 AND version=$2 RETURNING ${fields.beds}`,
      [b.id, b.version, b.name, b.admin, b.state, b.zone, b.sortOrder]
    )
  }

  async saveMachine(m: MachineInfo, create: boolean) {
    if (create)
      return this.one<MachineInfo>(
        `INSERT INTO machines (id,code,display_name,device_type,mobility_mode,storage_zone)
      VALUES ($1,$2,$3,$4,$5,$6) RETURNING ${fields.machines}`,
        [m.id, m.code, m.name, m.device, m.mobility, m.storageZone ?? null]
      )
    await this.one(
      `UPDATE machines SET display_name=$3,admin_status=$4,device_type=$5,mobility_mode=$6,storage_zone=$7,
      current_bed_id=CASE WHEN $6::varchar='PORTABLE_POOL' THEN $8::uuid ELSE NULL END,
      retired_at=CASE WHEN $4::varchar='RETIRED' THEN clock_timestamp() ELSE retired_at END,
      version=version+1,updated_at=clock_timestamp() WHERE id=$1 AND version=$2 RETURNING id`,
      [m.id, m.version, m.name, m.admin, m.device, m.mobility, m.storageZone ?? null, m.location]
    )
    return (await this.list('machines', [m.id]))[0]!
  }

  saveEmployee(e: EmployeeInfo, create: boolean, approver?: string) {
    if (create)
      return this.one<EmployeeInfo>(
        `INSERT INTO employees
      (id,code,full_name,job_title,can_examine,can_treat_on_bed) VALUES ($1,$2,$3,$4,$5,$6)
      RETURNING ${fields.employees}`,
        [e.id, e.code, e.name, e.jobTitle, e.canExamine, e.canTreat]
      )
    return this.one<EmployeeInfo>(
      `UPDATE employees SET full_name=$3,job_title=$4,can_examine=$5,can_treat_on_bed=$6,
      duty_updated_at=CASE WHEN duty_status<>$7::varchar OR pending_duty_status IS DISTINCT FROM $8::varchar
        THEN clock_timestamp() ELSE duty_updated_at END, duty_status=$7,pending_duty_status=$8,employment_status=$9,
      inactive_at=CASE WHEN $9::varchar='INACTIVE' THEN COALESCE(inactive_at,clock_timestamp()) END,
      max_concurrent_monitored_beds=CASE WHEN $11::uuid IS NOT NULL THEN $10 ELSE max_concurrent_monitored_beds END,
      monitor_limit_approved_by=COALESCE($11,monitor_limit_approved_by),
      monitor_limit_approved_at=CASE WHEN $11 IS NOT NULL THEN clock_timestamp() ELSE monitor_limit_approved_at END,
      version=version+1,updated_at=clock_timestamp() WHERE id=$1 AND version=$2 RETURNING ${fields.employees}`,
      [
        e.id,
        e.version,
        e.name,
        e.jobTitle,
        e.canExamine,
        e.canTreat,
        e.duty,
        e.pending,
        e.employment,
        e.monitorLimit,
        approver ?? null
      ]
    )
  }

  assignments(bed: string | null, machine: string | null) {
    return this.sql<Assignment>(
      `SELECT id,bed_id AS "bedId",machine_id AS "machineId",
      (extract(epoch FROM lower(effective_range))*1000)::float8 AS start,
      (extract(epoch FROM upper(effective_range))*1000)::float8 AS "end"
      FROM station_device_assignments WHERE bed_id=$1 OR machine_id=$2 ORDER BY lower(effective_range)`,
      [bed, machine]
    )
  }

  async closeAssignment(id: string, actor: string, at: number) {
    await this.one(
      `UPDATE station_device_assignments SET unassigned_by_user_id=$2,
      effective_range=tstzrange(lower(effective_range),$3,'[)')
      WHERE id=$1 AND effective_range @> $3::timestamptz RETURNING id`,
      [id, actor, new Date(at)]
    )
  }

  async assign(bed: string, machine: string, at: number, actor: string, reason: string) {
    await this.sql(
      `INSERT INTO station_device_assignments
      (id,bed_id,machine_id,effective_range,assigned_by_user_id,assignment_reason)
      VALUES (uuidv4(),$1,$2,tstzrange($3,NULL,'[)'),$4,$5)`,
      [bed, machine, new Date(at), actor, reason]
    )
  }

  qualifications(employee: string, procedure: string) {
    return this.sql<Qualification>(
      `SELECT procedure_id AS "procedureId",
      (extract(epoch FROM valid_from)*1000)::float8 AS start, (extract(epoch FROM valid_to)*1000)::float8 AS "end",
      array_remove(ARRAY[CASE WHEN can_perform_direct THEN 'DIRECT' END,CASE WHEN can_perform_setup THEN 'SETUP_DIRECT' END,
      CASE WHEN can_monitor THEN 'MACHINE_RUN' END,CASE WHEN can_perform_closeout THEN 'CLOSEOUT' END],NULL) AS skills
      FROM employee_qualifications WHERE employee_id=$1 AND procedure_id=$2 ORDER BY valid_from`,
      [employee, procedure]
    )
  }

  async closeQualification(employee: string, procedure: string, start: number, now: number) {
    const rows = await this.sql(
      `UPDATE employee_qualifications SET valid_to=greatest(valid_from,$4::timestamptz)
      WHERE employee_id=$1 AND procedure_id=$2 AND (extract(epoch FROM valid_from)*1000)::float8=$3
        AND (valid_to IS NULL OR valid_to>greatest(valid_from,$4::timestamptz)) RETURNING valid_from`,
      [employee, procedure, start, new Date(now)]
    )
    if (rows.length !== 1) throw new DomainError('STALE_REVISION')
  }

  async qualify(employee: string, q: Qualification, actor: string) {
    const rows = await this.sql(
      `INSERT INTO employee_qualifications (employee_id,procedure_id,valid_from,valid_to,
      approved_by_user_id,approved_at,can_perform_direct,can_perform_setup,can_monitor,can_perform_closeout)
      VALUES ($1,$2,$3,$4,$5,clock_timestamp(),$6,$7,$8,$9)
      ON CONFLICT (employee_id,procedure_id,valid_from) DO UPDATE SET
        valid_to=excluded.valid_to,approved_at=excluded.approved_at,approved_by_user_id=excluded.approved_by_user_id,
        can_perform_direct=excluded.can_perform_direct,can_monitor=excluded.can_monitor,
        can_perform_setup=excluded.can_perform_setup,can_perform_closeout=excluded.can_perform_closeout
      WHERE employee_qualifications.valid_to=employee_qualifications.valid_from RETURNING valid_from`,
      [
        employee,
        q.procedureId,
        new Date(q.start),
        q.end === null ? null : new Date(q.end),
        actor,
        q.skills.includes('DIRECT'),
        q.skills.includes('SETUP_DIRECT'),
        q.skills.includes('MACHINE_RUN'),
        q.skills.includes('CLOSEOUT')
      ]
    )
    if (rows.length !== 1) throw new DomainError('RESOURCE_CONFLICT')
  }

  async historicalEmployee(code: string, at: number) {
    const [employee] = await this.sql<EmployeeInfo>(
      `SELECT ${fields.employees} FROM employees
      WHERE code=$1 AND created_at <= $2 AND (inactive_at IS NULL OR inactive_at > $2)`,
      [code, new Date(at)]
    )
    return employee ?? null
  }

  private readonly versions = new PgRevisions(this.sql.bind(this))
  revisions(kind: Kind, code?: string, lock?: boolean) {
    return this.versions.list(kind, code, lock)
  }
  saveRevision(value: Revision, mode: 'create' | 'edit' | 'transition', actor: string) {
    return this.versions.save(value, mode, actor)
  }
}
