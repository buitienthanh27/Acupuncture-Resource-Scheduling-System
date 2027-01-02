import type { OrderBase, Assistance, BookDraft, DraftJob, Duration } from '../../types/order-draft.type'
import type { RecordData } from '../../types/medical-record.type'
import type { WorkMember } from '../../types/work-preferences.type'

export type { ClosureDocument, ClosureOutcome, ClosureSummary, RecordRecipient } from '../../types/medical-record.type'
export type Job = {
  pending?: 'TREATMENT' | 'RECORD' | 'DISCHARGE' | 'CORRECTION'
  id: string
  visitId: string
  visitVersion: number
  version: number
  status: string
  kind: string
  patientCode: string
  patientName: string
  services: string[]
  measured: boolean
  reminder: boolean
  next: string
}
export type Stamp = {
  windowKey?: string | null
  start?: number | null
  originalEnd?: number | null
  end?: number | null
  cutoff?: number | null
  personal?: { start: number; end: number } | null
  epoch: string
  configVersion: number
  now: number
  position: string
  canMeasure: boolean
  actions: string[] | null
}
export type Action = { action: string; visitId?: string; [key: string]: unknown }
export type Send = (source: Stamp, command: Action, message: string) => Promise<boolean>
export type ManualChoice = {
  visit: string
  bed: string
  employee: string | null
  machine: string | null
  monitor: string | null
  closer: string | null
  mover: string | null
}
export type ManualPreview = { proposal: string; plan: Placement }
export interface Control {
  busy: boolean
  send: Send
  refresh: () => void
}
export type Preview = (revision: string, choice: ManualChoice, signal: AbortSignal) => Promise<ManualPreview>
export type Named = { id: string; name: string; code: string }
export type Pair = {
  primaryGroupId: string
  overlapRuleId: string
  runWithDirect: [string, string]
  allowSameEmployee: boolean
}
export type Method = Named & {
  procedureId: string
  totalMinutes: number
  steps: { stepKind: string; durationMinutes: number }[]
}
export type Bundle = Named & {
  procedureIds: string[]
  available: boolean
  defaultSessions: number | null
  phaseOptions: Record<string, Pair[]>
  conditions: { allowed: boolean }[]
}
export type TreatmentTemplate = {
  id: string
  groupId: string
  version: number
  sessions: number | null
  available: boolean
  procedures: string[]
  diagnoses: string[]
  fields: string[]
}
export type Options = {
  previous?: { source: string; code: string } | null
  templates: TreatmentTemplate[]
  timeline: { primaryCode: string; completedAt: number }[]
  lastCode: string | null
  historyRevision: string
  reviewRequired: boolean
  primaryGroups: Named[]
  diagnoses: Named[]
  categoryNotices?: { categoryId: string; origin: string | null; day: number | null; status: 'UNKNOWN' | 'DUE' }[]
  currentCategoryId?: string | null
  maxOrderProcedures?: number | null
  clinicalLimitMode?: 'CATEGORY' | 'PROCEDURE' | 'BOTH'
  packages: Bundle[]
  methods: Method[]
  buffers: { between: number; transition: number; cleanup: number }
}
export type Issue = {
  id: string
  stepId: string
  category: 'REFUSED' | 'DEVICE' | 'HANDOFF' | 'STOP' | 'TIME'
  reason: string
  at: number
  employee: string
  ackAt?: number
  ackBy?: string
}
export const issueNames = {
  REFUSED: 'Từ chối thủ thuật',
  DEVICE: 'Sự cố thiết bị',
  HANDOFF: 'Cần bàn giao',
  STOP: 'Cần dừng điều trị',
  TIME: 'Thời gian khác dự kiến'
}
export type Phase = {
  plannedStart: number
  plannedEnd: number
  actualStart: number | null
  actualEnd: number | null
  id: string
  kind: string
  status: string
  method: string
  employee: string
  equipment: string | null
  start: number
  end: number
}
export type Step = Pick<Phase, 'kind' | 'method' | 'status'> & {
  id: string
  started: number | null
  finished: number | null
  early?: boolean
  deadline: number | null
  planned: number
  minutes: number
  pauseId: string | null
  resumeApproved: boolean
  canApproveResume?: boolean
  latest: number | null
  canStart: boolean
  recheck?: boolean
  canFinish: boolean
  earliest: number | null
}
export type ReviewDraft = {
  orderScope?: OrderBase & { duration: Duration }
  draftVersion?: number
  visitId: string
  visitVersion: number
  examVersion: number
  historyRevision: string
  result?: string
  packageId?: string | null
  templateId?: string
  diagnosisId: string
  secondaryDiagnosisIds?: string[]
  total: number
  source: string
  primaryGroupId?: string
  overlapRuleId?: string
  runWithDirect?: [string, string]
  procedures?: string[]
}
export type ReviewStatus = {
  id: string
  version: number
  status: 'OPEN' | 'READY' | 'RETURNED' | 'DECLINED'
  response: string | null
  note: string | null
  needsCategory: boolean
  needsDiagnosis: boolean
  draft: ReviewDraft
}
export type VerificationKind = 'FORGOT_BOOK' | 'OUTSIDE_ORDER'
export type VerificationRow = { id: string; kind: VerificationKind; patientName: string; patientCode: string }
export type VerificationDetail = Stamp & {
  orderBase?: OrderBase | null
  id: string
  version: number
  visitId: string
  visitVersion: number
  kind: VerificationKind
  source: string
  measured: boolean
  total: number | null
  prior: { orderId: string; version: number; methods: string[] } | null
  options: Options | null
  orderUnavailable: boolean
}
export type ReviewQueue = Stamp & {
  enabled: boolean
  verificationEnabled?: boolean
  verifications?: VerificationRow[]
  items: {
    id: string
    version: number
    patientName: string
    patientCode: string
    note: string | null
    source: string
    category?: { from: string | null; to: string | null }
    diagnosis?: { before: string | null; code: string; consecutive: number }
  }[]
}
export type Detail = Stamp &
  RecordData & {
    guiding?: boolean
    visitId: string
    visitVersion: number
    examVersion: number
    deskCode?: string
    deskId: string | null
    state: string
    categoryNotice?: { status: 'DUE' | 'UNKNOWN'; day: number | null } | null
    clinicalReview?: ReviewStatus
    orderBase?: OrderBase | null
    assistance?: Assistance
    bookDraft?: BookDraft | null
    draftRecipients?: { id: string; name: string }[]
    mayReviewCategory?: boolean
    mayReviewDiagnosis?: boolean
    screeningPending?: boolean
    pressure?: { systolic: number | null; diastolic: number | null; at: number | null }
    returning?: boolean
    total: number | null
    completed: number
    measured: boolean
    options?: Options
    sessionVersion: number
    sessionStatus: string
    steps?: Step[]
    dayLimit?: { day: string; used: number; allowed: number }
    assignedCleanup?: boolean
    canRecordContact?: boolean
    bedContact?: number | null
    priorCleanups?: { reservationId: string; bedCode?: string; cleanAfter: number }[]
    awaitingPlan?: boolean
    orderVersion?: number
    methods?: { id: string; name: string }[]
    awaitingMethods?: string[]
    availableSlots?: number
    remainder?: {
      holdMinutes?: number
      transfer?: { expiresAt: number; startedAt?: number; now: number; reason: string }
      status: string
      count?: number
      from?: string
      cleaner?: string | null
      plan?: Placement
      proposal?: string
    }
    issues?: Issue[]
    bedCode?: string
    cleanAfter: number | null
    cleanupReadyAt?: number | null
  }
export type BoardVisit = {
  reservedContact?: boolean
  transferState?: 'HELD' | 'MOVING' | null
  hasStarted?: boolean
  awaitingPlan?: boolean
  visitId: string
  state: string
  version: number
  since: number
  measured: boolean
  screeningPending: boolean
  guiding: boolean
  guidanceDone: boolean
  desk: string | null
  reviewStatus?: { id: string; version: number; status: string } | null
  overrun?: { courseVersion: number; completed: number; total: number; approved: boolean } | null
  doctor: string | null
  examVersion: number | null
  bed: string | null
  sessionStatus: string | null
  cleanupStage?: 'WAITING' | 'VACATED' | 'CLEANING' | null
  treatmentOutcome: 'NORMAL' | 'INTERRUPTED_PRESERVED' | 'INTERRUPTED_COUNTED' | null
  itemNames: Record<string, string>
  methods: string[]
  signedPair: boolean
  issues: Issue[]
  sessionVersion: number | null
  phases: Phase[]
}
export type Bed = {
  transferUntil?: number
  id: string
  code: string
  zone: string
  admin: string
  state: 'READY' | 'RESERVED' | 'IN_TREATMENT' | 'CLEANING'
}
export type Part = {
  kind: string
  item: string
  employee: string
  equipment: string | null
  start: number
  end: number
  busyUntil: number
}
export type Placement = {
  visit: string
  bed: string
  start: number
  treatmentEnd?: number
  release: number
  parts: Part[]
}
export type Slot = {
  start: number
  end: number
  employee: string
  bed: string
  machine: string | null
  packageId: string
  packageVersion: number
  requiredMinutes: number
}
export type Shortfall = {
  visit: string
  minimumMissingMinutes: number
  remainingMinutes: number
  treatmentMinutes: number
  bufferMinutes: number
  requiredMinutes: number
}
export type ManualOption = {
  visit: string
  doctor: boolean
  monitor: boolean
  closer: boolean
  machines: string[]
  machineRequired: boolean
}
export type Plan = {
  preference: 'CONTINUITY' | 'BALANCE_LOAD'
  assignments: { visit: string; whole: boolean; changes: number; nested: boolean; shared: boolean }[]
  mode: 'RECOMMEND_ONLY' | 'AUTO_ASSIGN'
  autoPaused: boolean
  options: ManualOption[]
  revision: string
  proposal: string
  asOf: number
  releaseForecast?: { visit: string; start: number }[]
  immediate: Placement[]
  future: Placement[]
  skipped: { visit: string; reason: string }[]
  shortfalls: Shortfall[]
  categoryNotices?: { visitId: string; status: 'DUE' | 'UNKNOWN'; day: number | null }[]
  gap: {
    slot: Slot | null
    durationMinutes: number
    targetMinutes: number
    targetReached: boolean
    intakeOpen: boolean
    slots: Slot[]
  } | null
  termination: string
}
export type Board = Stamp & {
  gate?: 'OPEN' | 'PAUSED'
  intakeUntil?: number | null
  intakeInHours?: boolean
  outstanding: { visitId: string; sessionVersion: number; bedCode: string; issues: Issue[] }[]
  start: number | null
  end: number | null
  cutoff: number | null
  accepting: boolean
  visits: BoardVisit[]
  tasks?: WorkMember[]
  plan: Plan | null
  mayChangeMode: boolean
  mayResumeAuto: boolean
  mayInterrupt: boolean
  mayAckOverrun?: boolean
  mayConfirmForOther?: boolean
  technicians: { id: string; name: string; code?: string }[]
  doctors: { id: string; name: string; code?: string; accepting?: boolean }[]
  desks: { id: string; code: string }[]
  beds: Bed[]
  staff: { id: string; name: string; code?: string }[]
  machines: (Named & { location: string | null; admin: string })[]
  programs: { id: string; name: string }[]
}
export type Follow = { visitId: string; measured: boolean; patientCode: string; patientName: string; status: string }
export type Timer = { visitId: string; stepId: string; method: string; bed: string; end: number; paused: boolean }
export type Station = Stamp & {
  assignedDrafts?: DraftJob[]
  canListEntryDays?: boolean
  timers?: Timer[]
  followUp?: Follow[]
  mayCloseCourse?: boolean
  workPreferences?: { exam: boolean; treat: boolean } | null
}
export const exactTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
}).format
export const time = (at: number | null) =>
  at
    ? new Date(at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' })
    : '—'
export const label: Record<string, string> = {
  SETUP_DIRECT: 'Thiết lập',
  MACHINE_RUN: 'Chạy máy',
  DIRECT: 'Trực tiếp',
  CLOSEOUT: 'Thu máy',
  MOVE: 'Di chuyển'
}
export const can = (s: Stamp, action: string) => !s.actions || s.actions.includes(action)
export const keyText = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim()
