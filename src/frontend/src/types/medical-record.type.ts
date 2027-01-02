export type RecordRecipient = { id: string; name: string }
export type ClosureOutcome = 'COMPLETE' | 'EARLY_STOP' | 'TRANSFER'
export type ClosureBlock = 'VISIT' | 'TREATMENT' | 'CLEANUP' | 'SESSION_COUNT' | 'RESOURCE' | 'RECORD_CHECK'
export type ClosureSummary = {
  outcome: ClosureOutcome
  decision: string
  destination: string | null
  signer: string
  signedOn: string
}
export type ClosureDocument = ClosureSummary & {
  source: 'DOCTOR' | 'SIGNED_PAPER'
  revision: number
  signedBy: string
  recorder: string
  recordedAt: number
  correctionReason: string | null
  requestReason: string | null
  reviewedAt: number | null
  previous?: ClosureSummary | null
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
export type RecordData = {
  deliveryOnly?: boolean
  midCourse?: boolean
  checkDetails?: { signer: string | null; start: number | null; end: number | null }
  checkDay?: string
  canAssignRecordCheck?: boolean
  periodTarget?: PeriodTarget
  closureBlock?: ClosureBlock | null
  legacyTargets?: LegacyTarget[]
  recordHistory?: RecordHistory
  workOpen?: boolean
  courseId?: string
  courseVersion?: number
  recipients?: RecordRecipient[]
  recordId?: string
  recordVersion?: number
  decision?: string | null
  verified?: boolean
  discharged?: boolean
  closure?: ClosureDocument | null
  mayCloseWithPaper?: boolean
  mayCorrectClosurePaper?: boolean
  signers?: RecordRecipient[]
  mayCompleteRecord?: boolean
  mayRecordDischarge?: boolean
  mayCloseCourse?: boolean
  query?: { id: string; reason: string; reply: string | null } | null
  earlier?: { id: string; reason: string; reply: string; requestedAt: number; repliedAt: number }[]
}
export type LegacyTarget = { patientId: string; courseId: string; visitId: string; day: string }
export type EntryDay = LegacyTarget & { recordId: string }
export type PeriodTarget = Pick<LegacyTarget, 'patientId' | 'courseId'>
export type RecordPeriod = PeriodTarget & {
  contentId: string
  canIssue?: boolean
  file?: { id: string; current: boolean; previousId?: string }
  epoch: string
  start: string
  end: string
  status: 'DUE' | 'FINAL'
  policy: { basis: 'CALENDAR' | 'TREATMENT'; days: number; version: number }
  delivery: 'READY' | 'REISSUE' | 'SAVED' | 'AWAITING_CONFIRMATION'
  presentDays: string[]
  missing: { day: string; code: string }[]
  services: (PeriodTarget & { id: string; kind: 'TREATMENT' | 'EXAM'; completedAt: number; version: number })[]
}
export type EntryField = 'method' | 'employee' | 'time'
export type EntryItemKey = { sourceId: string; field: EntryField; revision: string }
export type EntryReceipt = LegacyTarget &
  EntryItemKey & { epoch: string; actorId: string; position: string; recordedAt: number }
export type EntryItem = EntryItemKey & {
  value: string | null
  status: 'PENDING' | 'CONFIRMED' | 'RECHECK'
  canConfirm: boolean
  last?: EntryReceipt
}
export type EntryInterval = { start: number; end: number; employee?: string }
export type EntryView = LegacyTarget & {
  epoch: string
  configVersion: number
  items: EntryItem[]
  intervals?: Record<string, EntryInterval[]>
}
export type EntryViewer = { viewer: string; csrfToken: string }
export type ClosureWorkRow = {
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
