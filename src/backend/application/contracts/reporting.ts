// All rows in a read share the caller's opaque transaction.
// Stored inside EXECUTION_CORRECT. Completion dates are directional, unlike daily reminders.
export interface RecordPeriodCorrection {
  readonly epoch: string
  readonly revision: string
  readonly patientId: string
  readonly courseId: string
  readonly visitId: string
  readonly sessionId: string
  readonly version: number
  readonly executionId: string
  readonly from: string
  readonly to: string
}
export interface ExecutionEdit extends RecordPeriodCorrection {
  timeChanged: boolean
  employeeChanged: boolean
}
export interface RecordPeriodSnapshot {
  readonly epoch: string
  readonly revision: string
  readonly patientId: string
  readonly courseId: string
  readonly id: string
  readonly periodVersion: number
  readonly start: string
  readonly end: string
}
export interface PeriodCourseKey {
  readonly patientId: string
  readonly courseId: string
}
export interface PeriodService extends PeriodCourseKey {
  readonly id: string
  readonly kind: 'EXAM' | 'TREATMENT'
  readonly completedAt: number
  readonly version: number
}
export interface PeriodPolicyPin {
  readonly version: number
  readonly days: number
  readonly basis: 'CALENDAR' | 'TREATMENT'
}
export interface PeriodWindow {
  readonly start: string
  readonly end: string
  readonly policy: PeriodPolicyPin
  readonly status: 'DUE' | 'FINAL'
}
export interface PeriodContent extends PeriodWindow, PeriodCourseKey {
  readonly presentDays: readonly string[]
  readonly services: readonly PeriodService[]
  readonly missing: readonly { day: string; code: string }[]
}
export interface RecordPeriodReader<Tx> {
  // The caller has checked this course. The clinical owner resolves facts in the same snapshot.
  periods(
    tx: Tx,
    key: PeriodCourseKey,
    asOf: number,
    pinned: readonly PeriodWindow[]
  ): Promise<{
    periods: readonly PeriodContent[]
    corrections: readonly RecordPeriodCorrection[]
  }>
}
export interface ServiceSnapshot {
  readonly epoch: string
  readonly revision: string
}
// Clinical evidence identifies a use, independent of the number of employees involved.
export interface MachineUseFact extends ServiceSnapshot {
  readonly useId: string
  readonly executionId: string
  readonly machineId: string
  readonly evidenceId: string
  readonly actualStart: number
  readonly completedAt: number | null
  readonly pricing: { kind: 'INCLUDED' | 'MISSING' } | { kind: 'SEPARATE'; priceId: string; version: number }
}
export interface ServiceFactsPort<Tx> {
  machineUses(tx: Tx, snapshot: ServiceSnapshot): Promise<readonly MachineUseFact[]>
}

// Clinical supplies the actual execution, never a package, a plan or the login of the recorder.
export interface ServiceWork {
  readonly phaseId: string
  readonly employeeId: string
  readonly role: 'DIRECT' | 'SUPERVISION' | 'RECORDER' | 'TRANSPORT' | 'CLEANUP' | 'ASSIGNED'
  readonly start: number
  readonly end: number
}
export type ServiceCapture<Tx> = (
  tx: Tx,
  event: { kind: 'EXAM'; id: string } | { kind: 'PROCEDURE' | 'REVISE'; sessionId: string; ids: string[] }
) => Promise<void>
export type ServiceEvent = {
  readonly machines?: readonly {
    stepId: string
    machineId: string
    actualStart: number
    priceId: string
    version: number
    amountVnd: string
  }[]
  readonly id: string
  readonly visitId: string
  readonly actualStart: number | null
  readonly completedAt: number | null
  readonly work: readonly ServiceWork[]
  readonly gaps: readonly { phaseId: string; start: number; end: number }[]
} & (
  | { kind: 'EXAM'; status: 'WAITING' | 'DRAFT' | 'RESULT_SAVED' | 'SUPPLEMENT'; finishedBy: string | null }
  | {
      kind: 'PROCEDURE'
      procedureId: string
      status: 'PLANNED' | 'RUNNING' | 'INTERRUPTED' | 'COMPLETED'
      primary: { phaseId: string; finishedBy: string | null } | null
    }
)
export interface ServiceValuePort<Tx> {
  // Only for the clinical writer, within the transaction that saves the result.
  completed(tx: Tx, source: ServiceEvent): Promise<void>
}
export interface DailyFilter {
  date: string
  employeeId?: string | undefined
  procedureId?: string | undefined
}
export interface ExecutionParticipant {
  sessionId: string
  procedureExecutionId: string
  procedureId: string
  versionId: string
  employeeId: string
  finishedAt: number
  courseId: string
  visitId: string
  patientCode: string
  patientName: string
  diagnosisCode: string
  diagnosisName: string
  executionStatus: 'INTERRUPTED' | 'COMPLETED'
  isBackfill: boolean
  parts: { start: number; end: number; role: string; direct: boolean }[]
}
export interface DischargeFilter {
  from: string
  to: string
  status: 'ALL' | 'WAITING' | 'DISCHARGED'
  courseId?: string | undefined
}
export interface DischargeRow {
  courseId: string
  courseNo: number
  patientCode: string
  patientName: string
  birthYear: number | null
  admitted: string
  checked: string
  discharged: string | null
  doctor: string | null
  recordedBy: string | null
  checkedTime: string
  checkedBy: string | null
  dischargedTime: string | null
  completed: number
  total: number | null
  diagnosis: string | null
  secondary: string[]
}
export interface OverrunFilter {
  patient?: string | undefined
  courseNo?: number | undefined
  patientId?: string | undefined
  courseId?: string | undefined
  status?: string | undefined
  after?: string | undefined
  limit: number
}
export interface CourseOverrun {
  patientId: string
  patientCode: string
  patientName: string
  courseId: string
  courseNo: number
  status: string
  completedSessions: number
  totalSessions: number
  excess: number
}
export interface TreatmentExecutionReader<Tx> {
  ongoing(tx: Tx, filter: DailyFilter): Promise<number>
  participants(tx: Tx, filter: DailyFilter, maxRows: number): Promise<ExecutionParticipant[]>
  overruns(tx: Tx, filter: OverrunFilter): Promise<CourseOverrun[]>
}

export interface ReportPeriod {
  from: number
  to: number
  asOf: number
}
export interface WorkSpan {
  id: string
  start: number
  end: number | null
}
export interface SessionMetric {
  id: string
  end: number | null
  outcome: 'NORMAL' | 'INTERRUPTED_COUNTED' | 'INTERRUPTED_PRESERVED' | null
  packageId: string
  complete: boolean
}
export interface MethodMetric {
  execution: string
  methodId: string
  end: number | null
  completed: boolean
}
export interface VolumeFacts {
  sessions: SessionMetric[]
  methods: MethodMetric[]
}
export interface VisitMetric {
  visit: string
  queued: number | null
  started: number | null
  examined: boolean
  left: boolean
  deferred: boolean
}
export interface AttendanceFact {
  visit: string
  patient: string
  arrived: number
  state: string | null
  measured: boolean
  queued: number | null
}
export interface ClinicalMetrics {
  attendance: AttendanceFact[]
  actual: VolumeFacts
  history: VolumeFacts
  steps: { session: string; end: number | null; due: number }[]
  bedWork: WorkSpan[]
  direct: WorkSpan[]
  exams: WorkSpan[]
  cleaning: WorkSpan[]
  waitingForCleaner: WorkSpan[]
  visits: VisitMetric[]
}
export interface ClinicalMetricsReader<Tx> {
  read(tx: Tx, period: ReportPeriod, windowKey: string | null): Promise<ClinicalMetrics>
}
