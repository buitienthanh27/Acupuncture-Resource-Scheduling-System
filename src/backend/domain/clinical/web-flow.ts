import { requireFact } from './intake.js'

export function closurePaperPending(
  closure: { revision: number; requestReason: string | null; reviewedAt: number | null } | null | undefined
) {
  return !!closure && (!!closure.requestReason || (closure.revision > 1 && closure.reviewedAt === null))
}

export interface Clinician {
  id: string
  canExamine: boolean
  employment: string
  duty: string
  pending: string | null
}
interface Window {
  start: number | null
  end: number | null
}
export function covers(period: Window, start: number, end: number) {
  return (period.start === null || period.start <= start) && (period.end === null || end <= period.end)
}

export function examPair(input: {
  staff: readonly Clinician[]
  desks: readonly { id: string; kind: string; admin: string; state: string }[]
  hours: readonly (Window & { id: string; exam: boolean })[]
  linked: readonly string[]
  busy: readonly { employee: string; desk: string }[]
  holds: readonly { id: string; kind: string; start: number; end: number | null; plannedExamId?: string | null }[]
  start: number
  staffEnd: number
  deskEnd: number
  shiftEnd: number
  examId: string
  examinerId?: string | undefined
  deskId?: string | undefined
}) {
  const x = input
  if (Math.max(x.deskEnd, x.staffEnd) > x.shiftEnd) return null
  const free = (id: string, end: number) =>
    !x.holds.some(
      (h) => h.id === id && h.plannedExamId !== x.examId && h.start < end && (h.end === null || h.end > x.start)
    )
  const employee = x.staff.find(
    (p) =>
      (!x.examinerId || p.id === x.examinerId) &&
      p.canExamine &&
      p.employment === 'ACTIVE' &&
      p.duty === 'ON_DUTY' &&
      !p.pending &&
      x.linked.includes(p.id) &&
      !x.busy.some((r) => r.employee === p.id) &&
      free(p.id, x.staffEnd) &&
      x.hours.some((r) => r.id === p.id && r.exam && covers(r, x.start, x.staffEnd))
  )
  const desk = x.desks.find(
    (b) =>
      (!x.deskId || b.id === x.deskId) &&
      b.kind === 'EXAM_DESK' &&
      b.admin === 'ACTIVE' &&
      b.state === 'READY' &&
      !x.busy.some((r) => r.desk === b.id) &&
      free(b.id, x.deskEnd)
  )
  return employee && desk ? { examinerId: employee.id, deskId: desk.id } : null
}

export function assertExam(
  v: { examinerId: string | null; examVersion: number | null; state: string },
  employee: string | null,
  version: number,
  action: 'START_EXAM' | 'FINISH_PENDING' | 'SIGN_ORDER'
) {
  requireFact(employee && v.examinerId === employee, 'WORK_NOT_FOUND')
  requireFact(v.examVersion === version, 'STALE_REVISION')
  requireFact(
    action === 'START_EXAM'
      ? v.state === 'WAITING_INITIAL_EXAM'
      : v.state === 'IN_INITIAL_EXAM' || (action === 'SIGN_ORDER' && v.state === 'PENDING_ORDER_DETAILS'),
    'INVALID_EXAM_TRANSITION'
  )
}

export function assertDayApproval(
  current: { day: string; used: number; allowed: number },
  input: { day: string; total: number; reason: string }
) {
  requireFact(
    input.day === current.day &&
      current.used >= current.allowed &&
      Number.isSafeInteger(input.total) &&
      input.total > current.used &&
      input.reason.trim(),
    'RECHECK_REQUIRED'
  )
}

export function assertReuse(
  visit: {
    state: string
    courseStatus: string
    total: number | null
    completed: number
    examId: string | null
    overrunApproved?: boolean
  },
  matchedBook: boolean,
  source: { orderId: string; version: number; signerId: string; employeeId: string } | null,
  orderId: string,
  version: number
) {
  requireFact(
    visit.state === 'PENDING_ORDER_DETAILS' &&
      visit.courseStatus === 'ACTIVE' &&
      visit.total &&
      (visit.total > visit.completed || visit.overrunApproved === true) &&
      matchedBook &&
      !visit.examId,
    'RECHECK_REQUIRED'
  )
  requireFact(
    source && source.orderId === orderId && source.version === version && source.signerId && source.employeeId,
    'RECHECK_REQUIRED'
  )
}

export function mayApproveResume(
  actor: string,
  signer: string | null,
  employee: string,
  assigned: string | null,
  participants: readonly (string | null)[],
  permitted: boolean
) {
  return permitted && signer === actor && assigned !== employee && !participants.includes(employee)
}

export function assertApprover(...args: Parameters<typeof mayApproveResume>) {
  requireFact(mayApproveResume(...args), 'FORBIDDEN')
}

export function assertPhase(
  employee: string | null,
  current: string | null,
  version: number,
  expected: number,
  status: string,
  action: 'START_STEP' | 'COMPLETE_STEP' | 'PAUSE_STEP'
) {
  requireFact(employee && employee === current, 'WORK_NOT_FOUND')
  requireFact(version === expected, 'STALE_REVISION')
  requireFact(status === (action === 'START_STEP' ? 'PLANNED' : 'IN_PROGRESS'), 'INVALID_STEP')
}

// A check of a finished visit is independent of the course's final record.
export function assertCheckResolution(
  v: RecordAssignment & { courseStatus: string; state: string; query: { id: string; reply: string | null } | null },
  actor: RecordActor,
  cmd: { recordId: string; recordVersion: number; queryId?: string | undefined; confirmed: true }
) {
  requireFact(actor.mayCompleteRecord && v.recipient === actor.accountId, 'FORBIDDEN')
  requireFact(
    v.courseStatus === 'ACTIVE' &&
      ['COMPLETED', 'INTERRUPTED'].includes(v.state) &&
      !v.discharged &&
      !v.verified &&
      !v.pendingExecutionReview &&
      cmd.confirmed,
    'RECORD_NOT_READY'
  )
  requireFact(
    v.recordId === cmd.recordId && v.recordVersion === cmd.recordVersion && v.query?.id === cmd.queryId,
    'STALE_REVISION'
  )
  requireFact(v.query?.reply !== null, 'REPLY_PENDING')
}

export function assertClarification(
  v: {
    courseStatus: string
    state: string
    decision: string | null
    verified: boolean
    recordId: string | null
    recordVersion: number | null
    recipient: string | null
    signerId: string | null
    closure?: RecordAssignment['closure']
    pendingExecutionReview?: boolean
    query: { id: string; signerId: string; reply: string | null } | null
  },
  actor: { accountId: string; mayCloseCourse: boolean; mayCompleteRecord: boolean },
  command:
    | { action: 'REQUEST_DETAIL'; recordId: string; recordVersion: number; item?: string | undefined; reason?: string }
    | { action: 'SUBMIT_DETAIL'; queryId: string }
) {
  requireFact(
    ['COMPLETED', 'INTERRUPTED'].includes(v.state) &&
      (v.courseStatus === 'ACTIVE' || (v.courseStatus === 'COMPLETED' && v.decision?.trim())) &&
      !v.verified &&
      v.signerId &&
      v.recordId &&
      v.recipient,
    'RECORD_NOT_READY'
  )
  if (command.action === 'REQUEST_DETAIL') {
    if (v.courseStatus === 'ACTIVE')
      requireFact(
        command.item && command.reason?.trim() && command.item.length + 3 + command.reason.trim().length <= 500,
        'INVALID_DATA'
      )
    requireFact(actor.mayCompleteRecord && v.recipient === actor.accountId, 'FORBIDDEN')
    requireFact(v.recordId === command.recordId && v.recordVersion === command.recordVersion, 'STALE_REVISION')
    requireFact(!closurePaperPending(v.closure), 'CLOSURE_PAPER_PENDING')
    requireFact(!v.pendingExecutionReview, 'EXECUTION_REVIEW_PENDING')
    requireFact(v.query?.reply !== null, 'REPLY_PENDING')
  } else {
    requireFact(
      actor.mayCloseCourse && actor.accountId === v.signerId && actor.accountId === v.query?.signerId,
      'FORBIDDEN'
    )
    requireFact(v.query.id === command.queryId && v.query.reply === null, 'STALE_REVISION')
  }
}

interface RecordAssignment {
  recordId: string | null
  recordVersion: number | null
  recipient: string | null
  verified: boolean
  discharged: boolean
  pendingExecutionReview?: boolean
  closure?: {
    source?: string
    revision: number
    decision: string
    requestReason: string | null
    reviewedAt: number | null
  } | null
}
interface RecordActor {
  accountId: string
  mayCompleteRecord: boolean
  mayRecordDischarge: boolean
}
export type RecordAction = 'COMPLETE_RECORD' | 'DISCHARGE' | 'COMPLETE_AND_DISCHARGE'

export function assertRecord(
  v: RecordAssignment & {
    courseStatus: string
    state: string
    decision: string | null
    query: { reply: string | null } | null
  },
  actor: RecordActor,
  recordId: string,
  version: number,
  action: RecordAction
) {
  requireFact(v.recipient === actor.accountId, 'WORK_NOT_FOUND')
  if (action !== 'DISCHARGE') requireFact(actor.mayCompleteRecord, 'FORBIDDEN')
  if (action !== 'COMPLETE_RECORD') requireFact(actor.mayRecordDischarge, 'FORBIDDEN')
  requireFact(v.recordId === recordId && v.recordVersion === version && !v.discharged, 'STALE_REVISION')
  requireFact(!v.pendingExecutionReview, 'EXECUTION_REVIEW_PENDING')
  requireFact(!closurePaperPending(v.closure), 'CLOSURE_PAPER_PENDING')
  requireFact(
    v.courseStatus === 'COMPLETED' &&
      ['COMPLETED', 'INTERRUPTED'].includes(v.state) &&
      v.decision?.trim() &&
      (!v.query || v.query.reply?.trim()) &&
      v.verified === (action === 'DISCHARGE'),
    'RECORD_NOT_READY'
  )
  // Legacy courses only have closure_decision. A versioned decision must agree with it.
  requireFact(!v.closure || v.closure.decision === v.decision, 'STALE_REVISION')
}

// A correction is separate from the administrative completion and discharge.
export function assertPaperReview(
  v: RecordAssignment,
  actor: RecordActor,
  input: {
    action: 'RETURN_CLOSURE_PAPER' | 'REVIEW_CLOSURE_PAPER'
    revision: number
    recordId: string
    recordVersion: number
  }
) {
  requireFact(actor.mayCompleteRecord, 'FORBIDDEN')
  requireFact(v.recipient === actor.accountId, 'WORK_NOT_FOUND')
  requireFact(
    v.recordId === input.recordId &&
      v.recordVersion === input.recordVersion &&
      v.closure?.source === 'SIGNED_PAPER' &&
      v.closure.revision === input.revision,
    'STALE_REVISION'
  )
  const pending = closurePaperPending(v.closure)
  requireFact(
    !v.closure.requestReason && (pending || (input.action === 'RETURN_CLOSURE_PAPER' && !v.discharged)),
    'RECORD_NOT_READY'
  )
}

// Only the last review may end the assignment. It never records another discharge.
export function executionReviewMayEndWork(
  v: RecordAssignment & { courseId: string },
  actor: RecordActor,
  input: { courseId: string; recordId: string; recordVersion: number; confirmed: boolean }
) {
  requireFact(actor.mayCompleteRecord, 'FORBIDDEN')
  requireFact(
    v.courseId === input.courseId &&
      v.recipient === actor.accountId &&
      v.recordId === input.recordId &&
      v.recordVersion === input.recordVersion,
    'STALE_REVISION'
  )
  requireFact(v.verified && v.pendingExecutionReview && input.confirmed, 'RECORD_NOT_READY')
  return v.discharged && !closurePaperPending(v.closure)
}
