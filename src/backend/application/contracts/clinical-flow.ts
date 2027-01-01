import type { WorkViewer } from './worklist.js'

export interface FlowActor extends WorkViewer {
  delivery?: readonly string[]
  canMeasure?: boolean
  actions?: readonly string[]
  stationId: string
  mayCompleteRecord: boolean
  mayRecordDischarge: boolean
  mayCloseCourse: boolean
  mayApproveResume: boolean
  mayChangeMode?: boolean
  mayResumeAuto?: boolean
  mayInterrupt?: boolean
  mayAckOverrun?: boolean
  mayReviewCategory: boolean
  mayConfirmForOther: boolean
}
export type Stamp = { key: string; expectedRecoveryEpoch: string; expectedConfigVersion: number }
export type PatientActivityQuery = {
  patientId: string
  from: string
  to: string
  offset: number
  limit: number
  visitId?: string | undefined
}
export type CourseTrackingQuery = {
  filter: 'ALL' | 'STARTED' | 'NOT_STARTED'
  from: string
  to: string
  limit: number
  after?: { day: string; courseId: string } | undefined
}
export type DirectoryPage = { offset: number; limit: number; afterCode?: string | undefined }
export type DuplicateReview = {
  qrVersion?: number | undefined
  displayName: string
  phone?: string | undefined
  birthYear?: number | undefined
  birthDate?: string | undefined
  nationalId?: string | undefined
  cursor?: string | undefined
}
export type TodayQuery = { filter: 'OPEN' | 'COMPLETED' | 'LEFT' | 'RETURNING' | 'ALL'; offset: number }
export type BookQuery = { patientId: string; patientVersion: number; courseId: string; courseVersion: number }
type Visit = { visitId: string; visitVersion: number }
type RecordVisit = Visit & { courseId: string }
export type ClosureOutcome = 'COMPLETE' | 'EARLY_STOP' | 'TRANSFER'
export type ClosureDecision = { decision: string; outcome: ClosureOutcome; destination?: string | undefined }
export type PaperDecision = ClosureDecision & { signedBy: string; signedOn: string; originalSeen: true }
type BookEntry = {
  packageId?: string | undefined
  diagnosisId?: string | undefined
  primaryGroupId?: string | undefined
  procedures: string[]
  total?: number | undefined
  source?: string | undefined
}
type OrderScope = { orderId: string; version: number; duration: 'VISIT' | 'COURSE' }
type Exam = Visit & { examVersion: number }
export type OrderDraft = Exam & {
  draftVersion?: number | undefined
  orderScope?: OrderScope | undefined
  result?: string | undefined
  historyRevision: string
  packageId?: string | null | undefined
  templateId?: string | undefined
  diagnosisId: string
  secondaryDiagnosisIds?: string[] | undefined
  total: number
  source: string
  primaryGroupId?: string | undefined
  overlapRuleId?: string | undefined
  runWithDirect?: [string, string] | undefined
  procedures?: string[] | undefined
}
export type AssessmentEvidence = { source: string; reason: string }
export type ReviewPart = 'CATEGORY' | 'DIAGNOSIS'
export type VerificationKind = 'FORGOT_BOOK' | 'OUTSIDE_ORDER'
export type VerificationOrder = Pick<
  OrderDraft,
  | 'orderScope'
  | 'historyRevision'
  | 'packageId'
  | 'diagnosisId'
  | 'secondaryDiagnosisIds'
  | 'total'
  | 'primaryGroupId'
  | 'procedures'
>
type Session = { visitId: string; sessionVersion: number }
export type ManualRequest = {
  revision: string
  choice: {
    visit: string
    bed: string
    employee: string | null
    machine: string | null
    monitor: string | null
    closer: string | null
    mover: string | null
  }
}
export type WorkflowChange = Stamp &
  (
    | {
        action: 'CREATE_PATIENT'
        internalCode?: string | undefined
        displayName: string
        birthYear?: number | undefined
        phone?: string | undefined
        birthDate?: string | undefined
        nationalId?: string | undefined
        identityChecked?: true | undefined
        unknownYear?: true | undefined
        distinctFrom?: { id: string; version: number }[] | undefined
        reviewProof?: string | undefined
        next?: IntakeNext
      }
    | {
        action: 'SUPPLEMENT_IDENTITY'
        patientId: string
        patientVersion: number
        identityChecked: true
        birthYear?: number | undefined
        birthDate?: string | undefined
        nationalId?: string | undefined
      }
    | {
        action: 'CORRECT_PATIENT_NUMBER'
        patientId: string
        patientVersion: number
        identityChecked: true
        nationalId: string
        reason: 'ENTRY_ERROR' | 'DOCUMENT_MISMATCH'
      }
    | (Visit & { action: 'CORRECT_OWN_RECEPTION'; reason: string })
    | (Visit & { action: 'RESOLVE_SCREENING' })
    | {
        action: 'CHECK_IN'
        patientId: string
        patientVersion: number
        courseId: string | null
        courseVersion: number | null
        windowKey: string
        present: true
        deferredFrom?: string | undefined
        next?: IntakeNext
      }
    | { action: 'INTAKE_GATE'; windowKey: string; gate: 'OPEN' | 'PAUSED' }
    | (Exam & { action: 'ASSIGN_EXAM'; examinerId?: string | undefined; deskId?: string | undefined })
    | (Exam & { action: 'START_EXAM' })
    | (Exam & { action: 'FINISH_PENDING'; result: string })
    | (Exam & { action: 'REQUEST_DRAFT'; draftVersion: number; recipientId: string; entry: BookEntry })
    | (Exam & { action: 'RECALL_DRAFT'; draftVersion: number })
    | (Exam & { action: 'SUBMIT_DRAFT'; draftVersion: number; originalSeen: true; entry: BookEntry })
    | (Exam & { action: 'CLARIFY_DRAFT'; draftVersion: number; reason: string })
    | (OrderDraft & {
        action: 'SIGN_ORDER'
        reviewId?: string | undefined
        reviewVersion?: number | undefined
        review?: { decision: 'CONTINUE' | 'ADJUST'; source: string; reason: string } | undefined
        categoryReview?: { expectedGroupId: string; source: string; reason: string } | undefined
      })
    | (OrderDraft & { action: 'OPEN_CLINICAL_REVIEW'; note?: string | undefined })
    | {
        action: 'DECIDE_CLINICAL_REVIEW'
        reviewId: string
        reviewVersion: number
        outcome: 'APPROVE' | 'RETURN' | 'DECLINE'
        category?: AssessmentEvidence | undefined
        diagnosis?: AssessmentEvidence | undefined
        part?: ReviewPart | undefined
        reason?: string | undefined
      }
    | (Visit & { action: 'REVIEW_DEPARTURE'; reviewId: string; reviewVersion: number; confirmed: true })
    | (Visit & { action: 'REQUEST_ORDER_VERIFICATION'; kind: VerificationKind; source: string })
    | (Visit & {
        action: 'RESOLVE_ORDER_VERIFICATION'
        verificationId: string
        verificationVersion: number
        decision: 'REUSE' | 'EXAM' | 'SIGN'
        reason: string
        sourceOrderId?: string | undefined
        sourceVersion?: number | undefined
        originalSeen?: true | undefined
        order?: VerificationOrder | undefined
      })
    | (Visit & { action: 'DEFER' })
    | (Visit & { action: 'REUSE_ORDER'; matchedBook: true; sourceOrderId: string; sourceVersion: number })
    | { action: 'DISPATCH_MODE'; revision: string; mode: 'AUTO_ASSIGN' | 'RECOMMEND_ONLY' }
    | { action: 'RESUME_AUTO'; revision: string }
    | (ManualRequest & { action: 'MANUAL'; proposal: string; reason: string })
    | { action: 'ALLOCATE'; revision: string; proposal: string; singleVisit?: string | undefined }
    | (Visit & { action: 'APPROVE_DAY'; day: string; total: number; reason: string })
    | (Visit & { action: 'ACK_OVERRUN'; courseVersion: number; completed: number; total: number; reason: string })
    | (Session & {
        action: 'REPORT_ISSUE'
        stepId: string
        category: 'REFUSED' | 'DEVICE' | 'HANDOFF' | 'STOP' | 'TIME'
        reason: string
      })
    | (Session & { action: 'ACK_ISSUE'; issueId: string })
    | (Session & { action: 'INTERRUPT'; decision: 'COUNT' | 'PRESERVE'; reason: string })
    | (Session & { action: 'HANDOFF'; stepId: string; recipientId: string; reason: string })
    | (Session & { action: 'SUPPLEMENT'; orderVersion: number; appendVersionIds: string[]; source: string })
    | (Session & {
        action: 'ASSIGN_REMAINDER'
        operation?: 'HOLD' | 'BEGIN' | 'CANCEL' | 'RECONCILE' | undefined
        proposal: string
        targetBedId: string
        transferred: boolean
        reason: string
      })
    | (Session & { action: 'CLEAN_OLD'; reservationId: string })
    | (Session & { action: 'COMPLETE_STEP'; stepId: string; earlyReason?: string | undefined })
    | (Session & { action: 'START_STEP'; stepId: string; recheck?: true | undefined })
    | (Session & { action: 'PAUSE_STEP'; stepId: string })
    | (Session & {
        action: 'PROXY_COMPLETE'
        stepId: string
        employeeId: string
        effectiveAt: number
        source: 'STAFF_REPORT' | 'DIRECT_OBSERVATION'
        reason: string
      })
    | (Session & { action: 'RESUME_STEP'; stepId: string; pauseId: string })
    | (Session & { action: 'APPROVE_RESUME'; stepId: string; pauseId: string; source: string })
    | (Session & { action: 'BED_CONTACT' | 'VACATE' | 'CLEAN' })
    | (RecordVisit & {
        action: 'CLOSE_COURSE'
        courseVersion: number
        recordRecipient: string
        decision: string
        outcome?: ClosureOutcome | undefined
        destination?: string | undefined
      })
    | (RecordVisit & PaperDecision & { action: 'CLOSE_WITH_PAPER'; courseVersion: number; recordRecipient: string })
    | (RecordVisit &
        PaperDecision & { action: 'CORRECT_CLOSURE_PAPER'; courseVersion: number; revision: number; reason: string })
    | (RecordVisit & {
        action: 'RETURN_CLOSURE_PAPER'
        recordId: string
        recordVersion: number
        revision: number
        reason: string
      })
    | (RecordVisit & {
        action: 'REVIEW_EXECUTION'
        recordId: string
        recordVersion: number
        reviewId: string
        confirmed: true
      })
    | (RecordVisit & {
        action: 'REVIEW_CLOSURE_PAPER'
        recordId: string
        recordVersion: number
        revision: number
        confirmed: true
      })
    | (RecordVisit & { action: 'ASSIGN_RECORD_CHECK'; courseVersion: number; recordRecipient: string })
    | (RecordVisit & {
        action: 'RESOLVE_RECORD_CHECK'
        recordId: string
        recordVersion: number
        queryId?: string | undefined
        confirmed: true
      })
    | (RecordVisit & {
        action: 'REQUEST_DETAIL'
        item?: string | undefined
        recordId: string
        recordVersion: number
        reason: string
      })
    | (RecordVisit & { action: 'SUBMIT_DETAIL'; queryId: string; reply: string })
    | (RecordVisit & {
        action: 'COMPLETE_RECORD'
        recordId: string
        recordVersion: number
        queryId?: string | undefined
        discharge?: true | undefined
        confirmed: true
      })
    | (RecordVisit & { action: 'DISCHARGE'; recordId: string; recordVersion: number; confirmed: true })
  )
export type IntakeStep = Extract<WorkflowChange, { action: 'CREATE_PATIENT' | 'CHECK_IN' | 'REUSE_ORDER' }>
export type CompletionExit = Extract<WorkflowChange, { action: 'COMPLETE_STEP' }>
export type IntakeNext =
  | { action: 'CHECK_IN'; key: string; present: true; windowKey: string }
  | { action: 'REUSE_ORDER'; key: string; matchedBook: true; sourceOrderId: string; sourceVersion: number }
export type IntakeResult = { status: 'RECORDED'; receipt: { value: unknown } } | { status: 'UNCONFIRMED' }
export type RunIntakeStep = (
  step: IntakeStep,
  write: boolean,
  alsoRequire: IntakeStep['action']
) => Promise<(IntakeResult & { status: 'RECORDED'; changed: boolean }) | { status: 'UNCONFIRMED' }>
export interface FlowApi<Tx> {
  closureWork(tx: Tx, actor: FlowActor, code: string): Promise<unknown>
  prepareExit(tx: Tx, actor: FlowActor, input: CompletionExit): Promise<void>
  exitResult(tx: Tx, actor: FlowActor, key: string): Promise<'PENDING' | 'RECORDED' | 'CHANGED'>
  finishExit(tx: Tx, actor: FlowActor, key: string): Promise<{ changed: boolean }>
  intakeSteps(first: IntakeStep, next: IntakeNext, write: boolean, run: RunIntakeStep): Promise<unknown>
  intakeResult(tx: Tx, actor: FlowActor, input: IntakeStep): Promise<IntakeResult>
  read(tx: Tx, actor: FlowActor, visitId?: string): Promise<unknown>
  reviews(tx: Tx, actor: FlowActor): Promise<unknown>
  orderVerification(tx: Tx, actor: FlowActor, id: string): Promise<unknown>
  manual(tx: Tx, actor: FlowActor, input: ManualRequest): Promise<unknown>
  search(tx: Tx, actor: FlowActor, term: string, page?: DirectoryPage): Promise<unknown>
  duplicates(tx: Tx, actor: FlowActor, input: DuplicateReview): Promise<unknown>
  today(tx: Tx, actor: FlowActor, input: TodayQuery): Promise<unknown>
  activity(tx: Tx, actor: FlowActor, query: PatientActivityQuery): Promise<unknown>
  tracking(tx: Tx, actor: FlowActor, query: CourseTrackingQuery): Promise<unknown>
  book(tx: Tx, actor: FlowActor, query: BookQuery): Promise<unknown>
  change(tx: Tx, actor: FlowActor, input: WorkflowChange): Promise<{ receipt: { value: unknown }; changed: boolean }>
}
