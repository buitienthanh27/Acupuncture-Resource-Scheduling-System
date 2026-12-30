import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { TemplateRef, TreatmentTemplatePort } from '../../contracts/resources.js'
import type {
  HistoryCatalog,
  TreatmentCatalog,
  BedInfo,
  DiagnosisCatalogPort,
  DispatchConfigurationPort,
  EmployeeDutyPort,
  IntakeWindowPort,
  ResourceCommitPort,
  ResourceKeys,
  ResourceMetricsPort
} from '../../contracts/resources.js'
import { check } from '../../../domain/resources/resources.js'
import { accepting, currentShift, type Snapshot } from '../../../domain/resources/calendar.js'
import { historical, type Kind } from '../../../domain/resources/versions.js'
import type { Dependencies, ResourceKind } from '../../ports/resources.js'
import { first, verifyBinding, version } from './command.js'

// Public calls share the transaction already opened by the coordinator.
export class ResourcePorts
  implements
    ResourceCommitPort<Tx>,
    ResourceMetricsPort<Tx>,
    EmployeeDutyPort<Tx>,
    DiagnosisCatalogPort<Tx>,
    DispatchConfigurationPort<Tx>,
    IntakeWindowPort<Tx>,
    TreatmentTemplatePort<Tx>
{
  constructor(
    private readonly d: Dependencies,
    private readonly directory?: Conditions | null
  ) {}
  private repo(tx: Tx) {
    return this.d.catalog.forTransaction(tx)
  }

  async datasetId(tx: Tx) {
    return (await this.repo(tx).operations(false)).datasetId
  }

  async backupSettings(tx: Tx, lock: boolean) {
    const state = await this.repo(tx).operations(lock)
    verifyBinding(state.datasetId, this.d.datasetId)
    return state
  }
  setBackupLimit(tx: Tx, gb: number, version: number) {
    return this.repo(tx).backupLimit(gb, version)
  }

  async current(tx: Tx, lock: boolean) {
    const state = await this.repo(tx).operations(lock)
    verifyBinding(state.datasetId, this.d.datasetId)
    const { calendarVersion, configVersion, epoch, recovery, autoResumeRequired, now, snapshot } = state
    return {
      revision: state.revision,
      transferHoldMinutes: state.calendar.transferHoldMinutes,
      calendarVersion,
      configVersion,
      epoch,
      recovery,
      autoResumeRequired,
      now,
      snapshot,
      accepting: accepting(snapshot, state.gate, now, recovery),
      windowKey: snapshot && snapshot.start <= now && now < snapshot.end ? snapshot.key : null
    }
  }

  async desk(tx: Tx, actor: string, lock = false) {
    const state = await this.repo(tx).operations(lock)
    verifyBinding(state.datasetId, this.d.datasetId)
    const { calendar, calendarVersion, now, epoch, configVersion, recovery } = state
    const prior = state.snapshot
    const current = prior && prior.start <= now && now < prior.end ? prior : null
    const snapshot = current ?? currentShift(calendar, calendarVersion, now, actor)
    return {
      now,
      epoch,
      configVersion,
      recovery,
      opened: !!current,
      revision: state.revision,
      accepting: accepting(current, state.gate, now, recovery),
      intakeInHours: accepting(snapshot, 'OPEN', now, recovery),
      gate: current ? state.gate : ('PAUSED' as const),
      snapshot
    }
  }

  async lockedWindow(tx: Tx, actor: string) {
    const state = await this.desk(tx, actor, true)
    check(state.snapshot, 'OUTSIDE_WINDOW')
    return { ...state, snapshot: state.snapshot }
  }

  async saveWindow(tx: Tx, snapshot: Snapshot, gate: 'OPEN' | 'PAUSED') {
    await this.repo(tx).saveWindow(snapshot, gate)
  }

  async requireAutoConfirmation(tx: Tx) {
    await this.current(tx, true)
    await this.repo(tx).setAutoHold()
  }

  async configuration(tx: Tx) {
    const repo = this.repo(tx)
    const state = await repo.operations(false)
    verifyBinding(state.datasetId, this.d.datasetId)
    const policy = (await repo.revisions('policies')).find((r) => r.status === 'ACTIVE')
    return {
      version: state.configVersion,
      preferences: state.preferences,
      policy: policy?.kind === 'policies' ? { id: policy.id, version: policy.version, ...policy.data } : null
    }
  }

  async skills(tx: Tx, employeeId: string, procedureId: string) {
    return this.repo(tx).qualifications(employeeId, procedureId)
  }

  async roster(tx: Tx) {
    const repo = this.repo(tx)
    return {
      employees: await repo.list('employees'),
      beds: await repo.list('beds'),
      machines: await repo.list('machines')
    }
  }

  lockAndRead(tx: Tx, keys: ResourceKeys) {
    return this.repo(tx).lock(keys)
  }

  async applyBedState(tx: Tx, id: string, expected: number, state: BedInfo['state']) {
    const repo = this.repo(tx)
    const bed = first(await repo.list('beds', [id], true))
    version(bed.version, expected)
    verifyBinding(await this.datasetId(tx), this.d.datasetId)
    check(state !== 'RESERVED' || (bed.admin === 'ACTIVE' && bed.state === 'READY'), 'RESOURCE_CONFLICT')
    return repo.saveBed({ ...bed, state }, false)
  }

  async markFault(tx: Tx, kind: 'beds' | 'machines', id: string, expected: number) {
    const repo = this.repo(tx)
    verifyBinding(await this.datasetId(tx), this.d.datasetId)
    const row = first(await repo.list(kind, [id], true))
    version(row.version, expected)
    check(row.admin === 'ACTIVE', 'RESOURCE_CONFLICT')
    if ('mobility' in row) await repo.saveMachine({ ...row, admin: 'MAINTENANCE' }, false)
    else await repo.saveBed({ ...row, admin: 'MAINTENANCE' }, false)
  }

  async relocate(tx: Tx, id: string, expected: number, bed: string) {
    const repo = this.repo(tx)
    verifyBinding(await this.datasetId(tx), this.d.datasetId)
    const m = first(await repo.list('machines', [id], true))
    version(m.version, expected)
    check(m.mobility === 'PORTABLE_POOL' && m.admin === 'ACTIVE', 'RESOURCE_CONFLICT')
    await repo.saveMachine({ ...m, location: bed }, false)
  }

  async readDuty(tx: Tx, id: string) {
    const employee = first(await this.repo(tx).list('employees', [id]))
    return { employee, load: await this.d.clinical.responsibilities(tx, id) }
  }

  async finalizePending(tx: Tx, id: string, expected: number, actor: string, reason: string) {
    const repo = this.repo(tx)
    const before = first(await repo.list('employees', [id], true))
    version(before.version, expected)
    check(before.pending && reason.trim(), 'INVALID_HANDOFF')
    const load = await this.d.clinical.responsibilities(tx, id)
    check(!load.actual, 'HANDOFF_REQUIRED')
    const binding = await repo.operations(false)
    verifyBinding(binding.datasetId, this.d.datasetId)
    await this.d.security.require(tx, actor, 'employees:duty')
    const after = await repo.saveEmployee({ ...before, duty: before.pending, pending: null }, false)
    await this.d.security.record(tx, { before, after, actor, reason, event: 'DUTY_STATUS_CHANGED', at: binding.now })
    return after
  }

  async historyOptions(tx: Tx): Promise<HistoryCatalog> {
    const result: HistoryCatalog = { diagnoses: [], methods: [], packages: [] }
    for (const kind of ['diagnosis-codes', 'packages', 'procedures'] as const) {
      for (const r of await this.repo(tx).revisions(kind)) {
        if (r.kind === 'policies' || r.status === 'DRAFT' || r.approvedAt === null) continue
        const target =
          kind === 'diagnosis-codes' ? result.diagnoses : kind === 'packages' ? result.packages : result.methods
        target.push({
          id: r.id,
          code: r.code,
          name: r.data.name,
          version: r.version,
          approvedAt: r.approvedAt,
          endedAt: r.endedAt,
          status: r.status,
          procedureId: r.procedureId
        })
      }
    }
    return result
  }

  // Historical lookup must work after withdrawal. Only treatmentOptions offers new choices.
  async templateVersion(tx: Tx, ref: TemplateRef) {
    if (!this.directory) return null
    const match = (await this.directory.templates(tx, ref.groupId)).find(
      (t) => t.groupId === ref.groupId && t.id === ref.id && t.version === ref.version
    )
    if (!match) return null
    const { id, groupId, version, sessions, fields, procedures, diagnoses } = match
    return {
      id,
      groupId,
      version,
      sessions,
      fields: [...fields],
      procedures: [...procedures],
      diagnoses: [...diagnoses]
    }
  }

  async treatmentOptions(tx: Tx, includeTemplates = false): Promise<TreatmentCatalog> {
    const repo = this.repo(tx)
    const result: TreatmentCatalog = { diagnoses: [], packages: [], methods: [] }
    for (const kind of ['diagnosis-codes', 'packages', 'procedures'] as const) {
      for (const r of await repo.revisions(kind)) {
        if (r.kind === 'policies' || r.status !== 'ACTIVE' || r.approvedAt === null) continue
        const info = { id: r.id, code: r.code, name: r.data.name, version: r.version }
        if (r.kind === 'diagnosis-codes') result.diagnoses.push(info)
        if (r.kind === 'packages')
          result.packages.push({
            ...info,
            procedureIds: r.data.procedureIds,
            concurrentPairs: r.data.concurrentPairs,
            defaultSessions: r.data.defaultSessions,
            sequence: r.data.sequence ?? 'FIXED'
          })
        if (r.kind === 'procedures' && r.procedureId)
          result.methods.push({
            ...info,
            procedureId: r.procedureId,
            totalMinutes: r.data.totalMinutes,
            steps: r.data.steps
          })
      }
    }
    if (this.directory) {
      result.primaryGroups = (await this.directory.groups(tx))
        .filter((g) => g.active)
        .map(({ id, name, code }) => ({ id, name, code }))
      const groups = new Set(result.primaryGroups.map((g) => g.id))
      const active = new Set(result.methods.map((m) => m.id))
      if (includeTemplates) {
        const codes = new Set(result.diagnoses.map((d) => d.id))
        result.templates = (await this.directory.templates(tx))
          .filter((t) => !t.endedAt && groups.has(t.groupId))
          .map(({ id, groupId, version, fields, sessions, procedures, diagnoses }) => ({
            id,
            groupId,
            version,
            fields,
            sessions,
            procedures,
            diagnoses: diagnoses.filter((d) => codes.has(d)),
            available: procedures.length > 0 && procedures.every((p) => active.has(p))
          }))
      }
      result.phaseRules = (await this.directory.rules(tx))
        .filter(
          (r) => !r.endedAt && groups.has(r.groupId) && active.has(r.machineVersionId) && active.has(r.directVersionId)
        )
        .map(({ id, groupId, machineVersionId, directVersionId, allowSameEmployee }) => ({
          id,
          groupId,
          machineVersionId,
          directVersionId,
          allowSameEmployee
        }))
    }
    return result
  }

  async diagnosisAt(tx: Tx, code: string, when: number | null) {
    const row = historical(await this.repo(tx).revisions('diagnosis-codes', code), when)
    return row?.kind === 'diagnosis-codes' ? { id: row.id, name: row.data.name, version: row.version } : null
  }

  async activeDiagnosis(tx: Tx, id: string) {
    return (await this.repo(tx).revisions('diagnosis-codes')).some((r) => r.id === id && r.status === 'ACTIVE')
  }

  async procedurePair(tx: Tx, procedureId: string, versionId: string, allowHistory: boolean) {
    return (await this.repo(tx).revisions('procedures')).some(
      (r) =>
        r.id === versionId &&
        r.procedureId === procedureId &&
        r.approvedAt !== null &&
        (allowHistory || r.status === 'ACTIVE')
    )
  }
}

export type ReadInput =
  | { resource: ResourceKind; id?: string }
  | { kind: Kind; drafts: boolean; id?: string }
  | { history: Kind | 'employees'; code: string; at: number | null }
  | { schedule: true }
  | { catalog: true; drafts: boolean }
  | { stations: true }
  | { staffing: true }
  | { impact: Kind; code: string }
  | { mounts: string }
  | { qualifications: string; procedure: string }

import type { Conditions } from '../../ports/conditions.js'
export class ReadCatalog {
  constructor(
    private readonly d: Dependencies,
    private readonly directory?: Conditions | null
  ) {}
  execute(actor: string, input: ReadInput) {
    return this.d.uow.run(async (tx) => {
      const repo = this.d.catalog.forTransaction(tx)
      const state = await repo.operations(false)
      verifyBinding(state.datasetId, this.d.datasetId)
      const authorize = (permission: Parameters<Dependencies['security']['require']>[2]) =>
        this.d.security.require(tx, actor, permission)
      if ('history' in input) {
        await authorize('history:verify')
        if (input.at === null) return null
        if (input.history === 'employees') {
          const employee = await repo.historicalEmployee(input.code, input.at)
          return employee ? { id: employee.id, code: employee.code, name: employee.name } : null
        }
        return historical(await repo.revisions(input.history, input.code), input.at)
      }
      if ('impact' in input) {
        await authorize('clinical:draft')
        return this.d.clinical.affectedOrders(tx, input.impact, input.code)
      }
      const meta = {
        revision: state.revision,
        configVersion: state.configVersion,
        recoveryEpoch: state.epoch,
        actorId: actor,
        now: state.now
      }
      // READ COMMITTED can span a concurrent commit. Don't show rows from two revisions together.
      const verifySnapshot = async () => {
        const after = await repo.operations(false)
        verifyBinding(after.datasetId, this.d.datasetId)
        check(!after.recovery && state.epoch === after.epoch, 'RECOVERY_REQUIRED')
        check(state.revision === after.revision && state.configVersion === after.configVersion, 'STALE_REVISION')
      }
      if ('kind' in input || 'catalog' in input) {
        await authorize(input.drafts ? 'clinical:draft' : 'catalog:read')
        const list = async (kind: Kind) =>
          (await repo.revisions(kind)).filter((row) => input.drafts || row.status === 'ACTIVE')
        if ('kind' in input) {
          const rows = await list(input.kind)
          return input.id ? first(rows.filter((row) => row.id === input.id)) : rows
        }
        check(!state.recovery, 'RECOVERY_REQUIRED')
        const catalog = {
          ...meta,
          procedures: await list('procedures'),
          packages: await list('packages'),
          policies: await list('policies'),
          'diagnosis-codes': await list('diagnosis-codes')
        }
        await verifySnapshot()
        return catalog
      }
      if ('mounts' in input) {
        await authorize('resources:manage')
        return repo.assignments(input.mounts, null)
      }
      if ('qualifications' in input) {
        await authorize('qualifications:approve')
        return repo.qualifications(input.qualifications, input.procedure)
      }
      await authorize('resources:read')
      if ('stations' in input || 'staffing' in input || 'schedule' in input) check(!state.recovery, 'RECOVERY_REQUIRED')
      if ('stations' in input) {
        const beds = await repo.list('beds')
        const rooms = await this.directory?.rooms(tx)
        const machines = []
        for (const m of await repo.list('machines')) {
          machines.push({ ...m, occupied: await this.d.clinical.machineOccupied(tx, m.id) })
        }
        await verifySnapshot()
        return { ...meta, beds, machines, ...(rooms && { rooms }) }
      }
      if ('staffing' in input) {
        const employees = []
        for (const employee of await repo.list('employees')) {
          const { actual, monitors, plannedIds } = await this.d.clinical.responsibilities(tx, employee.id)
          employees.push({ ...employee, actual, monitors, planned: plannedIds.length })
        }
        await verifySnapshot()
        return { ...meta, employees }
      }
      if ('schedule' in input)
        return {
          ...meta,
          calendar: state.calendar,
          version: state.calendarVersion,
          gate: state.gate,
          accepting: accepting(state.snapshot, state.gate, state.now, state.recovery),
          preferences: state.preferences,
          snapshot: state.snapshot
        }
      const rows = await repo.list(input.resource, input.id ? [input.id] : undefined)
      return input.id ? first(rows) : rows
    })
  }
}
