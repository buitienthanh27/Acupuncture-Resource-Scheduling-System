import type { RecordAction } from '../../../domain/clinical/web-flow.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { ClosureDecision, FlowActor, TodayQuery } from '../../contracts/clinical-flow.js'
import type { PatientIdentities } from './patient-identity.js'
import type { PeriodCourseKey, PeriodService, RecordPeriodCorrection } from '../../contracts/reporting.js'

export interface PeriodSource extends PeriodCourseKey {
  startedAt: number
  closedOn: string | null
  services: readonly PeriodService[]
  presentDays: readonly string[]
  missing: readonly { day: string; code: string }[]
  corrections: readonly RecordPeriodCorrection[]
}
export interface PeriodFacts {
  course(tx: Tx, key: PeriodCourseKey, asOf: number): Promise<PeriodSource | null>
}

export type RecordExchange = { id: string; reason: string; reply: string; requestedAt: number; repliedAt: number }
export type ClosureDocument = ClosureDecision & {
  revision: number
  source: 'DOCTOR' | 'SIGNED_PAPER'
  signedBy: string
  signer: string
  signedOn: string
  recordedAt: number
  recorder: string
  correctionReason: string | null
  requestReason: string | null
  reviewedAt: number | null
  previous?: {
    outcome: ClosureDecision['outcome']
    decision: string
    destination: string | null
    signer: string
    signedOn: string
  } | null
}
export type ClosureWork = {
  visitId: string
  patientName: string
  patientCode: string
  courseNo: number
  startedOn: string
  completed: number
  total: number | null
  day?: string
  status: 'CHECK' | 'OPEN' | 'PAPER' | 'CORRECTION_REQUESTED' | 'REVIEW_PENDING'
  discharged: boolean
}
export type ExecutionReview = {
  id: string
  procedure: string
  reason: string
  evidence: string
  actor: string
  at: number
  dates: string[]
  previous: { employee: string; start: number; end: number }
  corrected: { employee: string; start: number; end: number }
  reviewer: string | null
  reviewedAt: number | null
}
export type RecordHistory = {
  verifiedAt: number | null
  verifiedBy: string | null
  dischargedAt: number | null
  dischargedBy: string | null
  paperChecks: { revision: number; reviewer: string; at: number }[]
  reviews: ExecutionReview[]
}
export interface FlowVisit {
  patientNeedsReview?: boolean
  checkDetails?: { signer: string | null; start: number | null; end: number | null }
  checkDay?: string
  pendingExecutionReview?: boolean
  screeningPending?: boolean
  systolic?: number | null
  diastolic?: number | null
  measuredAt?: number | null
  returning?: boolean
  patientId: string
  patientCode?: string
  courseId: string
  courseVersion: number
  visitId: string
  version: number
  state: string
  windowKey: string
  measured: boolean
  courseStatus: string
  completed: number
  total: number | null
  examId: string | null
  examVersion: number | null
  examinerId: string | null
  deskId: string | null
  sessionId: string | null
  sessionVersion: number | null
  bedId: string | null
  sessionStatus: string | null
  signerId: string | null
  recipient: string | null
  dedicatedRecords: boolean
  recordActive: boolean
  recordVersion: number | null
  recordId: string | null
  overrunApproved: boolean
  decision: string | null
  verified: boolean
  discharged: boolean
  closure?: ClosureDocument | null
  query: { id: string; reason: string; reply: string | null; signerId: string } | null
}
export interface Availability {
  id: string
  exam: boolean
  treat: boolean
  start: number | null
  end: number | null
}
export type WorkIssue = {
  id: string
  stepId: string
  category: 'REFUSED' | 'DEVICE' | 'HANDOFF' | 'STOP' | 'TIME'
  reason: string
  at: number
  employee: string
  ackAt?: number
  ackBy?: string
}
export interface BoardVisit {
  plannedRelease?: number | null
  reviewStatus?: { id: string; version: number; status: string } | null
  overrun?: { courseVersion: number; completed: number; total: number; approved: boolean } | null
  sessionVersion: number | null
  issues: WorkIssue[]
  visitId: string
  state: string
  version: number
  since: number
  measured: boolean
  screeningPending: boolean
  guiding: boolean
  guidanceDone: boolean
  desk: string | null
  doctor: string | null
  examVersion: number | null
  bed: string | null
  sessionStatus: string | null
  reservedContact?: boolean
  transferState?: 'HELD' | 'MOVING' | null
  hasStarted?: boolean
  awaitingPlan?: boolean
  treatmentOutcome: 'NORMAL' | 'INTERRUPTED_PRESERVED' | 'INTERRUPTED_COUNTED' | null
  cleanupStage?: 'WAITING' | 'VACATED' | 'CLEANING' | null
  methods: string[]
  signedPair: boolean
  itemNames: Record<string, string>
  phases: {
    id: string
    plannedStart: number
    plannedEnd: number
    actualStart: number | null
    actualEnd: number | null
    kind: string
    status: string
    method: string
    employee: string
    equipment: string | null
    start: number
    end: number
  }[]
}
export interface FlowStore {
  today(tx: Tx, day: string, input: TodayQuery): Promise<unknown>
  markWrongPatient(tx: Tx, actor: string, visitId: string, version: number): Promise<boolean>
  resolveScreening(tx: Tx, visitId: string, version: number, account: string): Promise<boolean>
  nextPatientCode(tx: Tx): Promise<string>
  outstanding(tx: Tx): Promise<{ visitId: string; sessionVersion: number; bedCode: string; issues: WorkIssue[] }[]>
  issues(tx: Tx, id: string): Promise<WorkIssue[]>
  saveIssues(tx: Tx, id: string, version: number, issues: WorkIssue[]): Promise<void>
  timers(
    tx: Tx,
    employee: string
  ): Promise<{ visitId: string; stepId: string; method: string; bed: string; end: number; paused: boolean }[]>
  dispatchVisits(tx: Tx, key: string): Promise<BoardVisit[]>
  awaitingGuidance(tx: Tx, ids: string[]): Promise<string[]>
  visit(tx: Tx, id: string, lock: boolean): Promise<FlowVisit | null>
  guideAssigned(tx: Tx, visitId: string, accountId: string): Promise<boolean>
  assigned(tx: Tx, id: string, employeeId: string, stepId?: string): Promise<boolean>
  examBusy(tx: Tx, id: string): Promise<{ employee: string; desk: string }[]>
  assign(
    tx: Tx,
    v: FlowVisit,
    employee: string,
    desk: string,
    start: number,
    due: number,
    staffEnd: number,
    deskEnd: number
  ): Promise<void>
  measured(tx: Tx, ids: string[]): Promise<string[]>
  usedToday(tx: Tx, patientId: string, now: number): Promise<boolean>
  daily(tx: Tx, patientId: string, now: number): Promise<{ day: string; used: number; allowed: number }>
  approveDay(tx: Tx, v: FlowVisit, doctor: string, total: number, reason: string, now: number): Promise<void>
  deferred(tx: Tx, courseId: string, patientId: string): Promise<string | null>
  lastOrder(
    tx: Tx,
    v: { patientId: string; courseId: string; visitId: string | null; deferred?: string | null }
  ): Promise<{
    visitId: string
    orderId: string
    version: number
    diagnosisId: string
    employeeId: string
    signerId: string
    primaryGroupId?: string | null
  } | null>
  copyOrder(tx: Tx, v: FlowVisit, source: string, version: number, actor: string, now: number): Promise<void>
  endGuidance(tx: Tx, id: string): Promise<void>
  close(tx: Tx, v: FlowVisit, actor: FlowActor, recipient: string, decision: string): Promise<void>
  reviewWork(tx: Tx, code: string): Promise<ClosureWork[]>
  assignCheck(tx: Tx, v: FlowVisit, actor: string, recipient: string): Promise<string>
  resolveCheck(tx: Tx, v: FlowVisit, actor: string): Promise<void>
  closureWork(tx: Tx, code: string, mayClose: boolean, mayCorrect: boolean): Promise<ClosureWork[]>
  paperSigners(tx: Tx, id?: string): Promise<{ id: string; name: string }[]>
  writeClosure(
    tx: Tx,
    v: FlowVisit,
    actor: string,
    doc: ClosureDecision & {
      source: ClosureDocument['source']
      signedBy: string
      signedOn: string
      reason?: string | undefined
    }
  ): Promise<number>
  recordHistory(tx: Tx, v: FlowVisit, actor: string): Promise<RecordHistory>
  reviewExecution(tx: Tx, v: FlowVisit, actor: string, reviewId: string, closeIfLast: boolean): Promise<void>
  reviewClosure(tx: Tx, v: FlowVisit, actor: string, revision: number, reason?: string): Promise<void>
  clarify(
    tx: Tx,
    v: FlowVisit,
    actor: FlowActor,
    detail: { reason: string } | { queryId: string; reply: string }
  ): Promise<void>
  record(tx: Tx, v: FlowVisit, actor: FlowActor, action: RecordAction): Promise<void>
  earlierExchanges(tx: Tx, actor: FlowActor, visit: FlowVisit): Promise<RecordExchange[]>
  followUp(
    tx: Tx,
    actor: FlowActor
  ): Promise<{ visitId: string; patientCode: string; patientName: string; status: string; measured: boolean }[]>
}
export interface WebClinic {
  sealReview(value: string): string
  identities: PatientIdentities
  store: FlowStore
  availability(tx: Tx, key: string): Promise<Availability[]>
  records(tx: Tx, targetId?: string): Promise<{ id: string; name: string }[]>
  clinicians(tx: Tx, position: 'DOCTOR' | 'TECHNICIAN'): Promise<string[]>
}
