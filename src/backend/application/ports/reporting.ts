import type { Assignment } from '../contracts/referrals.js'
import type { ServiceEvent } from '../contracts/reporting.js'
import type { ServiceKey, ServicePrice } from '../contracts/resources.js'
import type { TransactionContext as Tx } from '../../domain/shared/transaction-context.js'
import type { UnitOfWork } from '../../domain/shared/unit-of-work.js'
import type { DailyRow } from '../../domain/reporting/daily.js'
import type { KpiInput } from '../../domain/reporting/kpis.js'
import type {
  DischargeFilter,
  DischargeRow,
  ExecutionParticipant,
  DailyFilter,
  TreatmentExecutionReader,
  ClinicalMetricsReader,
  ReportPeriod
} from '../contracts/reporting.js'
import type { CapacityHistoryReader, ResourceMetricsPort, TreatmentCatalogPort } from '../contracts/resources.js'
import type { Audit } from './identity.js'
import type {
  PeriodContent,
  PeriodCourseKey,
  PeriodWindow,
  RecordPeriodReader,
  RecordPeriodSnapshot
} from '../contracts/reporting.js'

export type PeriodOperation = 'LIST' | 'ISSUE' | 'DOWNLOAD' | 'CONFIRM'
export interface ServiceRecord {
  readonly heldPriceStart?: number
  readonly source: ServiceEvent
  readonly key: ServiceKey
  readonly day: string
  readonly recipients: readonly string[]
  readonly policy: { mode: 'A' | 'C'; version: number; from: number | null } | null
  readonly price: ServicePrice | null
  readonly version: number
}
export interface ServiceJournal {
  // A conflict is a replay only if the clinical evidence matches the immutable original.
  insert(
    tx: Tx,
    entry: ServiceRecord,
    allocation: { shares: readonly { employeeId: string; amountVnd: string }[]; unassignedVnd: string | null }
  ): Promise<'CREATED' | 'REPLAY' | 'CONFLICT'>
  logCreation(tx: Tx, entry: ServiceRecord): Promise<void>
}
export interface PeriodVersion extends RecordPeriodSnapshot, PeriodWindow {
  readonly actor?: string
  readonly sessionId?: string
  readonly contentId: string
}
export interface PeriodFile extends PeriodVersion {
  readonly actor: string
  readonly sessionId: string
  readonly requestId: string
  readonly sha256: string
  readonly bytes: Uint8Array
  readonly saved: boolean
}
export interface PeriodArchive {
  // Recovery lineage is for period metadata only. Never authorize a past file or session.
  reconciledEpochs(tx: Tx, epoch: string): Promise<readonly string[]>
  // Metadata only. Shared delivery status and session-specific download are independent.
  history(
    tx: Tx,
    key: PeriodCourseKey,
    epochs: readonly string[],
    viewer?: Pick<PeriodFile, 'actor' | 'sessionId' | 'epoch'>
  ): Promise<
    readonly {
      latest: PeriodVersion
      confirmed: PeriodVersion | null
      own?: PeriodVersion
      previous?: PeriodVersion
    }[]
  >
  issued(tx: Tx, id: string): Promise<PeriodFile | null>
  byRequest(tx: Tx, actor: string, requestId: string): Promise<PeriodFile | null>
  // Append only. An issue and its audit share a transaction. Serialize on the course.
  insert(tx: Tx, file: PeriodFile): Promise<void>
  confirm(tx: Tx, id: string): Promise<void>
}
export interface PeriodDependencies extends Pick<
  ReportDependencies,
  'uow' | 'read' | 'state' | 'record' | 'sha256' | 'id'
> {
  // Must check the current position, action and course assignment, including replays.
  authorize(
    tx: Tx,
    actor: string,
    key: PeriodCourseKey,
    action: PeriodOperation,
    lock: boolean
  ): Promise<{ sessionId: string; files?: { issue: boolean; download: boolean } }>
  clinical: RecordPeriodReader<Tx>
  archive: PeriodArchive
  write(content: PeriodContent, signal: AbortSignal): Promise<Uint8Array>
  trustedPeriodSave(proof: SaveAttestation): boolean
}

export type ReportPermission =
  'reports:daily-execution:export' | 'reports:read' | 'reports:service-values:read' | 'audit:read'
export interface DischargeReader {
  dischargeActivity(tx: Tx, q: DischargeFilter): Promise<{ at: number; waiting: number; discharged: number }[]>
  discharges(tx: Tx, q: DischargeFilter, limit: number, offset: number): Promise<DischargeRow[]>
  participants(tx: Tx, q: DailyFilter, limit: number, courseIds: string[]): Promise<ExecutionParticipant[]>
}
export interface DischargeWriter {
  discharges(items: DischargeRow[], details: DailyRow[], signal: AbortSignal): Promise<Uint8Array>
}
export interface DailySnapshot {
  filter: DailyFilter
  revision: string
  generatedAt: number
  rows: DailyRow[]
  distinctExecutions: number
}
export interface XlsxWriterPort {
  write(snapshot: DailySnapshot, signal: AbortSignal): Promise<Uint8Array>
}
export interface SaveAttestation {
  exportId: string
  sha256: string
  proof: string
}
export interface IssuedExport {
  actor: string
  sessionId: string
  epoch: string
  day: string
  sha256: string
  revision: string
  correctionRevision: string
  employeeId: string | null
  procedureId: string | null
  saved: boolean
}
export interface ReportDependencies {
  issued(tx: Tx, exportId: string): Promise<IssuedExport | null>
  trusted(input: SaveAttestation): boolean
  read<T>(work: (tx: Tx) => Promise<T>): Promise<T>
  uow: UnitOfWork
  access(tx: Tx, actor: string, permission: ReportPermission, lock: boolean): Promise<{ sessionId: string }>
  record(tx: Tx, event: Audit): Promise<void>
  state(
    tx: Tx,
    lock: boolean
  ): Promise<{
    revision: string
    epoch: string
    now: number
    windowKey?: string | null
    snapshot?: { start: number; end: number } | null
  }>
  corrections(tx: Tx, date: string): Promise<string>
  pending(tx: Tx): Promise<{ date: string; revision: string; at: number }[]>
  clinical: TreatmentExecutionReader<Tx>
  resources: ResourceMetricsPort<Tx> & Pick<TreatmentCatalogPort<Tx>, 'historyOptions'>
  writer: XlsxWriterPort
  sha256(data: Uint8Array): string
  id(): string
  limit: number
}

export interface CapacityEvent {
  id: string
  at: number
  version: number
  initial: boolean
  admin: string | null
  duty: string | null
  active: boolean
  canExamine: boolean
  canTreat: boolean
}
export interface VisitEvent {
  visit: string
  at: number
  action: string
  version: number
}
export interface TimelineReader {
  timeline(
    tx: Tx,
    period: ReportPeriod,
    visits: string[]
  ): Promise<{
    beds: CapacityEvent[]
    employees: CapacityEvent[]
    visits: VisitEvent[]
    conflicts: KpiInput['conflicts']
  }>
}
export interface MetricsDependencies extends Pick<ReportDependencies, 'access' | 'read' | 'state'> {
  resources: Pick<TreatmentCatalogPort<Tx>, 'historyOptions'>
  guidanceAssignments(tx: Tx): Promise<readonly Pick<Assignment, 'recipientId' | 'visitId' | 'status'>[] | null>
  metrics: ClinicalMetricsReader<Tx>
  capacity: CapacityHistoryReader<Tx>
  timeline: TimelineReader
  manifest?(tx: Tx, period: ReportPeriod): Promise<Pick<KpiInput, 'assumptions' | 'simulation'>>
}
export interface AuditFilter {
  from: number
  to: number
  limit: number
  after?: string | undefined
  actorId?: string | undefined
  action?: string | undefined
  entityType?: string | undefined
}
export interface AuditEntry {
  id: string
  at: number
  actor: string | null
  kind: 'USER' | 'SYSTEM'
  roles: string[]
  action: string
  entityType: string
  reference: string | null
  before: unknown
  after: unknown
}
export interface AuditReader {
  list(tx: Tx, filter: AuditFilter): Promise<AuditEntry[]>
}

export interface AggregateTable {
  from: number
  to: number
  generatedAt: number
  revision: string
  rows: [string, string, number | string, string][]
}
export interface KpiWriterPort {
  write(table: AggregateTable, signal: AbortSignal): Promise<Uint8Array>
}
