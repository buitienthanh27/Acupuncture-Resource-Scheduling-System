import { expect, it } from 'vitest'
import { assertCourseCanClose, closureDecision } from '../../src/backend/domain/clinical/course-closure.js'
import { requireFlowAction } from '../../src/backend/application/use-cases/patients/visit-workflow.js'
import type { FlowActor } from '../../src/backend/application/contracts/clinical-flow.js'

const now = Date.parse('2026-12-25T17:01:00Z')
const progress = Object.freeze({ completed: 6, total: 15, signerId: 'clinician' })
const doctor: FlowActor = {
  accountId: 'clinician',
  position: 'DOCTOR',
  stationId: 'desk',
  employeeId: 'medical',
  mayCloseCourse: true,
  mayCompleteRecord: false,
  mayRecordDischarge: false,
  mayApproveResume: false,
  mayConfirmForOther: false,
  mayReviewCategory: false
}
const dispatch: FlowActor = {
  ...doctor,
  position: 'DISPATCH',
  accountId: 'writer',
  employeeId: null,
  mayCloseCourse: false,
  actions: ['CLOSE_WITH_PAPER', 'READ_DETAIL']
}
const records: FlowActor = { ...dispatch, position: 'RECORDS', mayCompleteRecord: true, mayRecordDischarge: true }
const ref = {
  key: 'once',
  expectedRecoveryEpoch: 'epoch',
  expectedConfigVersion: 1,
  courseVersion: 1,
  visitVersion: 1,
  courseId: 'course',
  visitId: 'visit',
  recordRecipient: 'desk'
}
const direct = { ...ref, action: 'CLOSE_COURSE', outcome: 'EARLY_STOP', decision: 'Đề nghị dừng' } as const
const paper = {
  ...ref,
  action: 'CLOSE_WITH_PAPER',
  outcome: 'TRANSFER',
  decision: 'Chuyển theo giấy',
  originalSeen: true,
  signedBy: 'clinician',
  signedOn: '2026-12-24'
} as const

it('4.23 POS-15-S1 separates signer and recorder and uses the clinic day for direct decisions', () => {
  requireFlowAction(doctor, direct)
  requireFlowAction(dispatch, paper)
  const byDoctor = closureDecision(progress, doctor, direct, now)
  expect(byDoctor).toMatchObject({
    source: 'DOCTOR',
    signedBy: doctor.accountId,
    signedOn: '2026-12-26',
    outcome: 'EARLY_STOP'
  })
  expect(closureDecision(progress, dispatch, paper, now)).toEqual({
    source: 'SIGNED_PAPER',
    signedBy: 'clinician',
    signedOn: '2026-12-24',
    outcome: 'TRANSFER',
    decision: paper.decision,
    destination: undefined
  })
  expect(
    closureDecision(progress, doctor, { ...direct, outcome: 'TRANSFER', destination: 'Cơ sở thử' }, now)
  ).toMatchObject({ source: 'DOCTOR', destination: 'Cơ sở thử', outcome: 'TRANSFER' })
  expect(progress).toEqual({ completed: 6, total: 15, signerId: 'clinician' })
})
it('4.23 POS-15-S1 keeps old direct requests compatible without changing progress', () => {
  const legacy = { ...direct, outcome: undefined }
  expect(closureDecision(progress, doctor, legacy, now).outcome).toBe('EARLY_STOP')
  expect(closureDecision({ ...progress, completed: 15 }, doctor, legacy, now).outcome).toBe('COMPLETE')
  expect(closureDecision({ ...progress, completed: 16 }, doctor, { ...direct, outcome: 'TRANSFER' }, now).outcome).toBe(
    'TRANSFER'
  )
})
it('4.23 POS-15-S1 rejects invalid decisions, unrelated doctors and mixed sources', () => {
  for (const change of [{ decision: '   ' }, { outcome: 'COMPLETE' as const }, { destination: 'Cơ sở khác' }])
    expect(() => closureDecision(progress, doctor, { ...direct, ...change }, now)).toThrow('INVALID_CLOSURE')
  for (const change of [{ signedOn: '2026-12-27' }, { originalSeen: false }, { signedBy: '' }])
    expect(() => closureDecision(progress, dispatch, { ...paper, ...change }, now)).toThrow('INVALID_CLOSURE')
  expect(() => closureDecision(progress, dispatch, { ...paper, signedOn: '2026-02-30' }, now)).toThrow('INVALID_DATE')
  expect(() => closureDecision(progress, { ...doctor, employeeId: null }, direct, now)).toThrow('FORBIDDEN')
  expect(() => closureDecision(progress, { ...doctor, accountId: 'other' }, direct, now)).toThrow('WORK_NOT_FOUND')
  for (const actor of [records, dispatch, { ...doctor, mayCloseCourse: false }])
    expect(() => requireFlowAction(actor, direct)).toThrow('FORBIDDEN')
  for (const actor of [
    records,
    doctor,
    { ...dispatch, actions: ['CLOSE_WITH_PAPER'] },
    { ...dispatch, actions: ['READ_DETAIL', 'CORRECT_CLOSURE_PAPER'] }
  ])
    expect(() => requireFlowAction(actor, paper)).toThrow('FORBIDDEN')
})
it.each(['VISIT', 'TREATMENT', 'CLEANUP', 'SESSION_COUNT', 'RESOURCE'] as const)(
  '4.23 POS-15-S2 blocks %s even at 15/15',
  (reason) => {
    const full = Object.freeze({ ...progress, completed: 15, status: 'ACTIVE' })
    expect(() => assertCourseCanClose(full.status, reason)).toThrow('COURSE_WORK_OPEN')
    expect(full.completed).toBe(15)
  }
)
it('4.23 POS-15-S2 only a cleared active course may proceed', () => {
  assertCourseCanClose('ACTIVE', null)
  expect(() => assertCourseCanClose('COMPLETED', null)).toThrow('INACTIVE_COURSE')
})
