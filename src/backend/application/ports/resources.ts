import type { TransactionContext as Tx } from '../../domain/shared/transaction-context.js'
import type { UnitOfWork } from '../../domain/shared/unit-of-work.js'
import type {
  BedInfo,
  MachineInfo,
  EmployeeInfo,
  DutyLoad,
  ResourceKeys,
  ResourceSnapshot,
  WorkPreferences
} from '../contracts/resources.js'
import type { Calendar, Snapshot } from '../../domain/resources/calendar.js'
import type { Revision, Kind } from '../../domain/resources/versions.js'
import type { Qualification } from '../../domain/resources/resources.js'
import type { RepositoryScope } from './repository-scope.js'

export type Resource = { beds: BedInfo; machines: MachineInfo; employees: EmployeeInfo }
export type ResourceKind = keyof Resource
export type Preference = {
  tieBreakMode: 'CONTINUITY' | 'BALANCE_LOAD'
  waitAlertBypasses: number
  waitAlertMinutes: number
  overdueReminderMinutes: number
}
export interface Operations {
  datasetId: string
  epoch: string
  recovery: boolean
  autoResumeRequired: boolean
  configVersion: number
  revision: string
  now: number
  calendar: Calendar
  calendarVersion: number
  snapshot: Snapshot | null
  gate: 'OPEN' | 'PAUSED'
  preferences: Preference
  backupConfigVersion: number
  backupMinFreeGb: number | null
}
export interface Assignment {
  id: string
  bedId: string
  machineId: string
  start: number
  end: number | null
}
export interface CatalogStore {
  operations(lock: boolean): Promise<Operations>
  preferences(value: Preference): Promise<void>
  calendar(value: Calendar): Promise<void>
  saveWindow(snapshot: Snapshot, gate: 'OPEN' | 'PAUSED'): Promise<void>
  advance(actor: string, configChanged: boolean): Promise<{ revision: string; configVersion: number }>
  setAutoHold(onlyIfAutomatic?: boolean): Promise<boolean>
  backupLimit(gb: number, version: number): Promise<void>
  lock(keys: ResourceKeys): Promise<ResourceSnapshot>
  list<K extends ResourceKind>(kind: K, ids?: string[], lock?: boolean): Promise<Resource[K][]>
  saveBed(value: BedInfo, create: boolean): Promise<BedInfo>
  saveMachine(value: MachineInfo, create: boolean): Promise<MachineInfo>
  saveEmployee(value: EmployeeInfo, create: boolean, approver?: string): Promise<EmployeeInfo>
  assignments(bedId: string | null, machineId: string | null): Promise<Assignment[]>
  closeAssignment(id: string, actor: string, at: number): Promise<void>
  assign(bedId: string, machineId: string, at: number, actor: string, reason: string): Promise<void>
  qualifications(employeeId: string, procedureId: string): Promise<Qualification[]>
  qualify(employeeId: string, value: Qualification, actor: string): Promise<void>
  closeQualification(employeeId: string, procedureId: string, start: number, now: number): Promise<void>
  revisions(kind: Kind, code?: string, lock?: boolean): Promise<Revision[]>
  saveRevision(value: Revision, mode: 'create' | 'edit' | 'transition', actor: string): Promise<Revision>
  historicalEmployee(code: string, at: number): Promise<EmployeeInfo | null>
}

export interface Identity {
  actor: string
  key: string
  epoch: string
  reason: string
  expectedConfigVersion: number
}
export type Permission =
  | 'resources:manage'
  | 'employees:duty'
  | 'employees:approve-monitor-limit'
  | 'qualifications:approve'
  | 'clinical:draft'
  | 'clinical:approve'
  | 'dispatch:preferences'
  | 'operating-calendar:manage'
  | 'resources:read'
  | 'catalog:read'
  | 'history:verify'
export interface Result {
  value: unknown
  revision: string
  configVersion: number
  pending: boolean
}
export interface Action extends Identity {
  operation: string
  payload: unknown
}
export interface Audit {
  actor: string
  event: string
  reason: string
  at: number
  before: unknown
  after: unknown
}
// 020 provides the authenticated actor, role check, transactional audit and command claim.
// A rejected check must be logged by the security boundary outside a rolled-back business transaction.
export interface Security {
  require(tx: Tx, actor: string, permission: Permission): Promise<void>
  claim(tx: Tx, action: Action): Promise<Result | null>
  record(tx: Tx, audit: Audit): Promise<void>
  remember(tx: Tx, action: Action, result: Result): Promise<void>
}
export interface ClinicalReader {
  responsibilities(tx: Tx, employeeId: string): Promise<DutyLoad>
  affectedOrders(tx: Tx, kind: Kind, code: string): Promise<string[]>
  machineOccupied(tx: Tx, machineId: string): Promise<boolean>
}
export interface Dependencies {
  uow: UnitOfWork
  catalog: RepositoryScope<CatalogStore>
  security: Security
  clinical: ClinicalReader
  datasetId: string
  uid(): string
  publish(event: { operation: string; revision: string; value: unknown }): void
  notifyFailure(): void
}

export interface WorkingTimeStore {
  changePreferences(tx: Tx, id: string, version: number, value: WorkPreferences): Promise<WorkPreferences>
  read(tx: Tx, employeeId: string, windowKey: string): Promise<{ start: number; end: number } | null>
  save(tx: Tx, employeeId: string, windowKey: string, start: number, end: number): Promise<void>
}
export interface ShiftDependencies {
  catalog: RepositoryScope<CatalogStore>
  hours: WorkingTimeStore
  claim(tx: Tx, input: Action): Promise<Result | null>
  remember(tx: Tx, input: Action, receipt: Result): Promise<void>
  audit(tx: Tx, input: Audit & { entity: string; entityType: 'shift' }): Promise<void>
}
