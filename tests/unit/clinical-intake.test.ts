import { expect, it } from 'vitest'
import {
  checkCourse,
  countSession,
  duplicate,
  exam,
  extension,
  newVisit,
  nextSession,
  openCourse,
  patientData,
  queue,
  requireIntake,
  searchKey,
  waitingChange,
  type Course,
  type Finalization
} from '../../src/backend/domain/clinical/intake.js'
import { openSnapshot, accepting } from '../../src/backend/domain/resources/calendar.js'

const pending: Course = {
  id: 'c',
  patientId: 'p',
  status: 'PENDING_INITIAL_EXAM',
  total: null,
  completed: 0,
  packageId: null,
  version: 1
}
const active: Course = { ...pending, status: 'ACTIVE', total: 10, completed: 3, packageId: 'pkg' }
const am = '2026-12-17/AM',
  pm = '2026-12-17/PM'
const waiting = newVisit(pending, 'v', am, 100, 'WAITING_INITIAL_EXAM', null)
const running = exam(waiting, 'START_EXAM', 'c')
const order = { visitId: 'v', verified: true, externalVerified: false, reorderPermission: false, procedureIds: ['E'] }
const queued = queue(running, active, 110, order).visit
const allocated = { ...queued, state: 'ALLOCATED' as const, bypassCount: 2 }
const final: Finalization = {
  patientId: 'p',
  courseId: 'c',
  outcome: 'NORMAL',
  countedInCourse: true,
  countedAt: null,
  finalCleanupConfirmedAt: 240
}

it('INT-01 normalizes minimal identity and reports possible duplicates without merging', () => {
  expect(patientData({ internalCode: ' p01 ', displayName: '  Đỗ   An ' })).toEqual({
    internalCode: 'P01',
    displayName: 'Đỗ An'
  })
  const a = patientData({ internalCode: ' P01', displayName: ' Đỗ   An ', phone: '0123. 456', externalRefCode: '00' })
  expect(searchKey(a.displayName)).toBe('do an')
  expect(duplicate(a, { ...a, internalCode: 'P2' })).toBe('IDENTITY_CONFLICT')
  expect(duplicate(a, { internalCode: 'P2', displayName: 'do an', phone: '0123456' })).toBe('REVIEW_DUPLICATE')
  expect(duplicate(a, { internalCode: 'P2', displayName: 'An' })).toBeNull()
  expect(() => patientData({ ...a, internalCode: ' ' })).toThrow('INVALID_PATIENT')
  expect(() => patientData({ ...a, phone: '123xxx' })).toThrow('INVALID_PHONE')
})
it('INT-02/03 pending is nullable, active requires a total, not a package, with one open course only', () => {
  checkCourse(pending)
  expect(() => checkCourse({ ...pending, completed: 1 })).toThrow('INVALID_COUNT')
  expect(() => checkCourse({ ...active, total: null })).toThrow('MISSING_COURSE_DETAILS')
  expect(() => checkCourse({ ...active, total: 0 })).toThrow('INVALID_TOTAL')
  expect(() => checkCourse({ ...active, packageId: null })).not.toThrow()
  expect(() => openCourse([pending, active], 'p')).toThrow('OPEN_COURSE_CONFLICT')
  expect(openCourse([{ ...pending, status: 'CANCELLED' }, active], 'p')).toBe(active)
  expect(nextSession(active)).toEqual({ completed: 3, total: 10, next: 4, over: 0 })
  expect(nextSession({ ...active, completed: 10 })).toMatchObject({ next: 11, over: 1 })
})
it('INT-02 counts only once after final cleanup, keeps interrupt outcome and overrun', () => {
  for (const visit of [
    { ...final, finalCleanupConfirmedAt: null },
    { ...final, countedInCourse: false },
    { ...final, outcome: 'INTERRUPTED_PRESERVED' as const },
    { ...final, outcome: null }
  ])
    expect(countSession(active, visit).course).toBe(active)
  for (const outcome of ['NORMAL', 'INTERRUPTED_COUNTED'] as const) {
    const saved = countSession({ ...active, completed: 10 }, { ...final, outcome })
    expect(saved.course).toMatchObject({ completed: 11, total: 10, status: 'ACTIVE' })
    expect(saved.visit).toMatchObject({ countedAt: 240, outcome })
    expect(countSession(saved.course, saved.visit)).toEqual(saved)
  }
  expect(() => countSession(active, { ...final, patientId: 'other' })).toThrow('COURSE_MISMATCH')
})
it('INT-03 validates exam flow including missing data, verified external and explicit reordering', () => {
  const external = newVisit(pending, 'v', am, 100, 'PENDING_EXTERNAL', null)
  expect(() => queue(external, active, 110, order)).toThrow('INVALID_EXAM_TRANSITION')
  expect(queue(external, active, 110, { ...order, externalVerified: true }).sequence).toBe('FIXED')
  const requiresExam = exam(external, 'REQUIRE_EXAM', 'c')
  expect(() => exam(requiresExam, 'REQUIRE_EXAM', 'c')).toThrow('INVALID_EXAM_TRANSITION')
  expect(() => exam(waiting, 'START_EXAM', 'wrong')).toThrow('INVALID_EXAM_TRANSITION')
  const incomplete = exam(running, 'END_INCOMPLETE', 'c')
  expect(incomplete.state).toBe('PENDING_ORDER_DETAILS')
  expect(() => queue(incomplete, pending, 110, order)).toThrow('INCOMPLETE_ORDER')
  expect(queue(incomplete, active, 110, { ...order, reorderPermission: true }).sequence).toBe('FLEXIBLE')
  expect(() => queue(queued, active, 130, order)).toThrow('INVALID_EXAM_TRANSITION')
})
it('INT-09 verifies non-contact, preserves age, bypasses and visit, no duplicate while absent', () => {
  expect(() => waitingChange(allocated, 'ABSENT', am, 'Vắng', false)).toThrow('BED_USE_UNVERIFIED')
  const paused = waitingChange(allocated, 'ABSENT', am, 'Vắng', true)
  expect(paused.releaseUnused).toBe(true)
  expect(() => newVisit(active, 'new', pm, 140, 'PENDING_ORDER_DETAILS', paused.visit)).toThrow('ACTIVE_VISIT')
  expect(() => waitingChange(paused.visit, 'RETURN', pm, 'Đã về', true)).toThrow('INVALID_RETURN')
  const back = waitingChange(paused.visit, 'RETURN', am, 'Đã về', true)
  expect(back.visit).toMatchObject({ id: 'v', state: 'QUEUED_FOR_BED', queuedAt: 110, bypassCount: 2 })
  expect(back.releaseUnused).toBe(false)
})
it('INT-04/12 defers only an unused visit, cancels waiting exam, links a new shift once', () => {
  expect(waitingChange(waiting, 'CANCEL', am, 'Rời', false).cancelWaitingExam).toBe(true)
  expect(() => waitingChange(running, 'DEFER', am, 'Hẹn', false)).toThrow('NOT_WAITING')
  expect(() => waitingChange(allocated, 'DEFER', am, 'Hẹn', false)).toThrow('BED_USE_UNVERIFIED')
  const old = waitingChange(allocated, 'DEFER', am, 'Hẹn', true).visit
  expect(() => newVisit(active, 'new', am, 140, 'PENDING_ORDER_DETAILS', null, old)).toThrow('INVALID_DEFERRAL')
  const next = newVisit(active, 'new', pm, 140, 'PENDING_ORDER_DETAILS', null, old)
  expect(next).toMatchObject({ deferredFrom: 'v', courseId: 'c', bypassCount: 0, queuedAt: null })
  expect(old).toMatchObject({ state: 'LEFT_WAITING', bypassCount: 2, queuedAt: 110 })
})
it('INT-04/07/08 uses the locked server clock at cutoff, expiry and end, even after a request waited', () => {
  const time = (clock: string) => Date.parse('2026-12-17T' + clock + '+07:00')
  const snapshot = openSnapshot(
    {
      timezone: 'Asia/Ho_Chi_Minh',
      cutoffBeforeEndMinutes: 20,
      windows: [{ code: 'AM', start: '07:30', end: '11:30' }]
    },
    1,
    time('07:30'),
    'a'
  )
  function admit(now: number, gate: 'OPEN' | 'PAUSED' = 'OPEN', recovery = false) {
    return requireIntake({
      now,
      recovery,
      windowKey: snapshot.key,
      accepting: accepting(snapshot, gate, now, recovery)
    })
  }
  expect(admit(time('11:09:59')).windowKey).toBe(am)
  expect(() => admit(time('11:10'))).toThrow('INTAKE_CLOSED')
  expect(() => admit(time('11:10:01'))).toThrow('INTAKE_CLOSED')
  expect(() => admit(time('08:30'), 'OPEN', true)).toThrow('RECOVERY_REQUIRED')
  const w = { ...snapshot, gate: 'OPEN' as const, recovery: false }
  expect(() => extension(w, time('11:10'), time('11:31'), 'a', 'Thêm')).toThrow('INVALID_EXTENSION')
  expect(() => extension(w, time('11:10'), time('11:20'), 'a', ' ')).toThrow('INVALID_EXTENSION')
  snapshot.extension = extension(w, time('11:10'), time('11:20'), 'a', 'Thêm')
  expect(admit(time('11:19:59')).windowKey).toBe(am)
  expect(() => admit(time('11:15'), 'PAUSED')).toThrow('INTAKE_CLOSED')
  expect(() => admit(time('11:20'))).toThrow('INTAKE_CLOSED')
  expect(() => admit(time('11:30'))).toThrow('INTAKE_CLOSED')
})
