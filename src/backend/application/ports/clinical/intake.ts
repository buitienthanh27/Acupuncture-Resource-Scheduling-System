import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { UnitOfWork } from '../../../domain/shared/unit-of-work.js'
import type {
  IntakeWindowPort,
  DiagnosisCatalogPort,
  DispatchConfigurationPort,
  OperatingWindowPort,
  ResourceCommitPort
} from '../../contracts/resources.js'
import type { Patient, PatientData, Course, Visit } from '../../../domain/clinical/intake.js'
import type { DiagnosisFact, DiagnosisVisit, UsageHistory } from '../../../domain/clinical/history.js'
import type { RepositoryScope } from '../repository-scope.js'

export interface PatientStore {
  get(id: string, lock: boolean): Promise<Patient | null>
  candidates(data: readonly PatientData[]): Promise<Patient[]>
  search(key: string): Promise<{ patient: Patient; course: Course | null }[]>
  save(patient: Patient, expectedVersion: number | null): Promise<void>
}
export interface UsageHistoryPort {
  // The caller must lock the patient first, including before historical corrections.
  history(tx: Tx, patientId: string): Promise<UsageHistory>
}
export interface DiagnosisPort {
  current(tx: Tx, patientId: string, code: string): Promise<DiagnosisFact | null>
  completedVisits(tx: Tx, patientId: string): Promise<{ visits: DiagnosisVisit[]; historyRevision: string }>
  replace(tx: Tx, previous: DiagnosisFact | null, confirmed: DiagnosisFact): Promise<void>
}
export interface RevisionPort {
  advance(tx: Tx, actor: string, configChanged?: boolean): Promise<{ revision: string; configVersion: number }>
}
export type ResourcePort = ResourceCommitPort<Tx> &
  DiagnosisCatalogPort<Tx> &
  DispatchConfigurationPort<Tx> &
  OperatingWindowPort<Tx>
export interface Identity {
  actor: string
  epoch: string
  key: string
  reason: string
  expectedConfigVersion: number
}
export interface Action extends Identity {
  operation: string
  payload: unknown
}
export interface Receipt {
  value: unknown
  revision: string
  configVersion: number
  pending: boolean
}
export interface Authorization {
  require(
    tx: Tx,
    actor: string,
    permission:
      | 'board:read'
      | 'dispatch:evaluate'
      | 'capacity:forecast'
      | 'dispatch:commit'
      | 'dispatch:mode'
      | 'dispatch:approve-bypass'
      | 'queue:wait'
      | 'simulations:run'
      | 'patients:read'
      | 'intake:write'
      | 'diagnosis:confirm'
      | 'diagnosis:review'
      | 'category:review'
      | 'intake:extend'
      | 'intake:gate'
      | 'visits:cancel'
      | 'exam:start'
      | 'exam:complete'
      | 'queue:presence'
      | 'order:verify'
      | 'course:ack-overrun'
      | 'course:close'
      | 'print:operational'
      | 'backfill:write'
      | 'history:preview'
      | 'history:verify'
      | 'history:confirm'
      | 'execution:any'
      | 'execution:ack-overdue'
      | 'execution:approve-resume'
      | 'execution:correct'
      | 'cleanup:confirm'
      | 'cleanup:reassign'
      | 'incident:approve-transfer'
      | 'incident:transfer'
      | 'scenario-b:approve'
      | 'course:confirm-total',
    closeout?: boolean
  ): Promise<void>
}
export interface AuditPort extends Authorization {
  claim(tx: Tx, action: Action): Promise<Receipt | null>
  remember(tx: Tx, action: Action, result: Receipt): Promise<void>
  record(
    tx: Tx,
    event: {
      actor: string
      event: string
      reason: string
      at: number
      entityType: 'session' | 'dispatch' | 'patient' | 'intake' | 'visit' | 'course'
      entity: string
      before: unknown
      after: unknown
    },
    closeout?: boolean
  ): Promise<void>
}
export interface ClinicalScope {
  uow: UnitOfWork
  patients: RepositoryScope<PatientStore>
  windows: OperatingWindowPort<Tx>
  security: Authorization
}
export interface PatientDependencies extends ClinicalScope {
  security: AuditPort
  revisions: RevisionPort
  uid(): string
  publish(change: { operation: string; epoch: string; revision: string }): void
  notifyFailure(): void
}
export interface IntakeDependencies extends PatientDependencies {
  windows: IntakeWindowPort<Tx>
}
export interface VisitStore {
  openCourse(patientId: string, lock?: boolean): Promise<Course | null>
  addCourse(course: Course): Promise<void>
  active(patientId: string, lock?: boolean): Promise<Visit | null>
  deferred(patientId: string, id: string): Promise<Visit | null>
  needsExam(courseId: string): Promise<boolean>
  addVisit(
    visit: Visit,
    sessionNumber: number,
    operator: string,
    snapshot: object,
    examId: string | null
  ): Promise<void>
  leave(visit: Visit, cancelWaitingExam: boolean): Promise<void>
}
export interface VisitDependencies extends IntakeDependencies {
  visits: RepositoryScope<VisitStore>
}
export interface UsageDependencies extends ClinicalScope {
  usage: UsageHistoryPort
  configuration: DispatchConfigurationPort<Tx>
}
