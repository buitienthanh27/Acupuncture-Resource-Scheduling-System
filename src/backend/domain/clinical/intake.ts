import { DomainError } from '../shared/domain-error.js'

export function requireFact(value: unknown, code: string): asserts value {
  if (!value) throw new DomainError(code)
}
export interface PatientData {
  internalCode: string
  externalRefCode?: string | undefined
  displayName: string
  birthYear?: number | undefined
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | undefined
  phone?: string | undefined
  notesOperational?: string | undefined
}
export interface Patient extends PatientData {
  id: string
  version: number
  active: boolean
  historyReviewRequired: boolean
}

export const searchKey = (s: string) =>
  s.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')

export function patientContact(raw: Pick<PatientData, 'displayName' | 'phone'>) {
  const displayName = raw.displayName.trim().replace(/\s+/g, ' ')
  const phone = raw.phone?.trim().replace(/[ .()-]/g, '')
  requireFact(displayName && displayName.length <= 120, 'INVALID_PATIENT')
  requireFact(!phone || (/^\+?\d+$/.test(phone) && phone.length <= 20), 'INVALID_PHONE')
  return { displayName, phone: phone || undefined }
}

export function patientData(raw: PatientData): PatientData {
  const { displayName, phone } = patientContact(raw)
  const internalCode = raw.internalCode.trim().toUpperCase()
  const ref = raw.externalRefCode?.trim()
  const notes = raw.notesOperational?.trim()
  requireFact(internalCode && internalCode.length <= 32, 'INVALID_PATIENT')
  requireFact(
    raw.birthYear === undefined || (Number.isInteger(raw.birthYear) && raw.birthYear >= 1900 && raw.birthYear <= 2100),
    'INVALID_YEAR'
  )
  requireFact((ref?.length ?? 0) <= 64 && (notes?.length ?? 0) <= 500, 'INVALID_PATIENT')
  return {
    internalCode,
    displayName,
    ...(phone && { phone }),
    ...(ref && { externalRefCode: ref }),
    ...(notes && { notesOperational: notes }),
    ...(raw.birthYear && { birthYear: raw.birthYear }),
    ...(raw.gender && { gender: raw.gender })
  }
}

export function duplicate(a: PatientData, b: PatientData) {
  if (a.internalCode === b.internalCode || (a.externalRefCode && a.externalRefCode === b.externalRefCode))
    return 'IDENTITY_CONFLICT'
  if (a.phone && a.phone === b.phone && searchKey(a.displayName) === searchKey(b.displayName)) return 'REVIEW_DUPLICATE'
  return null
}

export interface Course {
  id: string
  patientId: string
  version: number
  status: 'PENDING_INITIAL_EXAM' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED'
  total: number | null
  completed: number
  packageId: string | null
}
export function checkCourse(c: Course) {
  requireFact(Number.isSafeInteger(c.completed) && c.completed >= 0, 'INVALID_COUNT')
  if (c.total !== null) requireFact(Number.isSafeInteger(c.total) && c.total > 0, 'INVALID_TOTAL')
  if (c.status === 'ACTIVE' || c.status === 'COMPLETED') requireFact(c.total !== null, 'MISSING_COURSE_DETAILS')
  if (c.status === 'PENDING_INITIAL_EXAM') requireFact(c.completed === 0, 'INVALID_COUNT')
}
export function openCourse(courses: readonly Course[], patientId: string) {
  const open = courses.filter(
    (c) => c.patientId === patientId && (c.status === 'ACTIVE' || c.status === 'PENDING_INITIAL_EXAM')
  )
  requireFact(open.length < 2, 'OPEN_COURSE_CONFLICT')
  if (open[0]) checkCourse(open[0])
  return open[0] ?? null
}
export function nextSession(c: Course) {
  checkCourse(c)
  requireFact(c.status === 'ACTIVE' && c.total !== null, 'INACTIVE_COURSE')
  const next = c.completed + 1
  return { completed: c.completed, total: c.total, next, over: Math.max(0, next - c.total) }
}
export interface Finalization {
  patientId: string
  courseId: string
  countedAt: number | null
  countedInCourse: boolean
  outcome: 'NORMAL' | 'INTERRUPTED_COUNTED' | 'INTERRUPTED_PRESERVED' | null
  finalCleanupConfirmedAt: number | null
}
// Caller serializes the visit and course, then persists both results in one transaction.
export function countSession(c: Course, v: Finalization) {
  requireFact(c.patientId === v.patientId && c.id === v.courseId, 'COURSE_MISMATCH')
  if (
    v.countedAt !== null ||
    !v.countedInCourse ||
    v.finalCleanupConfirmedAt === null ||
    (v.outcome !== 'NORMAL' && v.outcome !== 'INTERRUPTED_COUNTED')
  )
    return { course: c, visit: v }
  const { next } = nextSession(c)
  return {
    course: { ...c, completed: next, version: c.version + 1 },
    visit: { ...v, countedAt: v.finalCleanupConfirmedAt }
  }
}

export type VisitState =
  | 'WAITING_INITIAL_EXAM'
  | 'IN_INITIAL_EXAM'
  | 'PENDING_EXTERNAL'
  | 'PENDING_ORDER_DETAILS'
  | 'QUEUED_FOR_BED'
  | 'TEMPORARILY_ABSENT'
  | 'ALLOCATED'
  | 'IN_TREATMENT'
  | 'LEFT_WAITING'
  | 'COMPLETED'
  | 'INTERRUPTED'
export interface Visit {
  id: string
  patientId: string
  courseId: string
  windowKey: string
  state: VisitState
  arrivedAt: number
  queuedAt: number | null
  bypassCount: number
  version: number
  deferredFrom: string | null
  exitReason: string | null
}
export function newVisit(
  course: Course,
  id: string,
  windowKey: string,
  now: number,
  initial: 'WAITING_INITIAL_EXAM' | 'PENDING_EXTERNAL' | 'PENDING_ORDER_DETAILS',
  existing: Visit | null,
  prior?: Visit
): Visit {
  checkCourse(course)
  requireFact(!existing, 'ACTIVE_VISIT')
  requireFact(course.status === 'ACTIVE' || course.status === 'PENDING_INITIAL_EXAM', 'INACTIVE_COURSE')
  requireFact(windowKey.trim() && Number.isFinite(now), 'INTAKE_CLOSED')
  if (prior)
    requireFact(
      prior.patientId === course.patientId &&
        prior.courseId === course.id &&
        prior.state === 'LEFT_WAITING' &&
        prior.exitReason === 'SHIFT_CAPACITY_DEFERRED' &&
        now > prior.arrivedAt &&
        prior.windowKey !== windowKey &&
        prior.id !== id,
      'INVALID_DEFERRAL'
    )
  return {
    patientId: course.patientId,
    courseId: course.id,
    id,
    state: initial,
    version: 1,
    windowKey,
    arrivedAt: now,
    queuedAt: null,
    bypassCount: 0,
    deferredFrom: prior?.id ?? null,
    exitReason: null
  }
}
type ExamEvent = 'REQUIRE_EXAM' | 'START_EXAM' | 'END_INCOMPLETE'
const examFlow: Record<ExamEvent, [VisitState, VisitState]> = {
  REQUIRE_EXAM: ['PENDING_EXTERNAL', 'WAITING_INITIAL_EXAM'],
  START_EXAM: ['WAITING_INITIAL_EXAM', 'IN_INITIAL_EXAM'],
  END_INCOMPLETE: ['IN_INITIAL_EXAM', 'PENDING_ORDER_DETAILS']
}
export function exam(v: Visit, event: ExamEvent, courseId: string): Visit {
  const [from, to] = examFlow[event]
  requireFact(v.courseId === courseId && v.state === from, 'INVALID_EXAM_TRANSITION')
  return { ...v, state: to, version: v.version + 1 }
}
export function queue(
  v: Visit,
  c: Course,
  at: number,
  order: {
    visitId: string
    verified: boolean
    externalVerified: boolean
    procedureIds: readonly string[]
    reorderPermission: boolean
  }
) {
  requireFact(c.patientId === v.patientId && v.courseId === c.id && order.visitId === v.id, 'COURSE_MISMATCH')
  checkCourse(c)
  requireFact(
    c.status === 'ACTIVE' && order.verified && order.procedureIds.length && at >= v.arrivedAt,
    'INCOMPLETE_ORDER'
  )
  requireFact(
    v.state === 'IN_INITIAL_EXAM' ||
      v.state === 'PENDING_ORDER_DETAILS' ||
      (v.state === 'PENDING_EXTERNAL' && order.externalVerified),
    'INVALID_EXAM_TRANSITION'
  )
  const visit: Visit = { ...v, state: 'QUEUED_FOR_BED', queuedAt: v.queuedAt ?? at, version: v.version + 1 }
  return { visit, sequence: order.reorderPermission ? ('FLEXIBLE' as const) : ('FIXED' as const) }
}

export function waitingChange(
  v: Visit,
  action: 'ABSENT' | 'RETURN' | 'DEFER' | 'CANCEL',
  key: string,
  reason: string,
  verifiedUnused: boolean
) {
  requireFact(reason.trim(), 'MISSING_REASON')
  const release = v.state === 'ALLOCATED'
  if (release) requireFact(verifiedUnused, 'BED_USE_UNVERIFIED')
  if (action === 'RETURN') requireFact(v.state === 'TEMPORARILY_ABSENT' && key === v.windowKey, 'INVALID_RETURN')
  else if (action === 'ABSENT')
    requireFact((release || v.state === 'QUEUED_FOR_BED') && key === v.windowKey, 'INVALID_ABSENCE')
  else
    requireFact(
      release ||
        [
          'WAITING_INITIAL_EXAM',
          'PENDING_EXTERNAL',
          'PENDING_ORDER_DETAILS',
          'QUEUED_FOR_BED',
          'TEMPORARILY_ABSENT'
        ].includes(v.state),
      'NOT_WAITING'
    )
  const state: VisitState =
    action === 'ABSENT' ? 'TEMPORARILY_ABSENT' : action === 'RETURN' ? 'QUEUED_FOR_BED' : 'LEFT_WAITING'
  return {
    visit: {
      ...v,
      state,
      version: v.version + 1,
      exitReason: state === 'LEFT_WAITING' ? (action === 'DEFER' ? 'SHIFT_CAPACITY_DEFERRED' : reason) : null
    },
    releaseUnused: release,
    cancelWaitingExam: v.state === 'WAITING_INITIAL_EXAM' && state === 'LEFT_WAITING'
  }
}
export interface WindowState {
  windowKey: string | null
  accepting: boolean
  now: number
  recovery: boolean
}
export function requireIntake(state: WindowState) {
  requireFact(!state.recovery, 'RECOVERY_REQUIRED')
  requireFact(state.windowKey && state.accepting && Number.isFinite(state.now), 'INTAKE_CLOSED')
  return { windowKey: state.windowKey, now: state.now }
}
export function extension(
  window: { start: number; end: number; cutoff: number; gate: 'OPEN' | 'PAUSED'; recovery: boolean },
  now: number,
  until: number,
  actor: string,
  reason: string
) {
  requireFact(!window.recovery && window.gate === 'OPEN' && now >= window.start && now < window.end, 'INTAKE_CLOSED')
  requireFact(
    actor.trim() && reason.trim() && until > Math.max(now, window.cutoff) && until <= window.end,
    'INVALID_EXTENSION'
  )
  return { until, approvedAt: now, approvedBy: actor, reason: reason.trim() }
}
