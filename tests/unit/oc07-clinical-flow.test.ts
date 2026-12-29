import { selectableActions, templateActions } from '../../src/backend/domain/identity/templates.js'
import { expect, it } from 'vitest'
import { UpdateActiveStep } from '../../src/backend/application/use-cases/treatments/execution.js'
import {
  assertCheckResolution,
  assertApprover,
  assertClarification,
  assertExam,
  assertPhase,
  assertRecord,
  assertPaperReview,
  executionReviewMayEndWork,
  assertReuse,
  examPair
} from '../../src/backend/domain/clinical/web-flow.js'
import { requireFlowAction } from '../../src/backend/application/use-cases/patients/visit-workflow.js'
import { proxyAfter } from '../../src/backend/application/use-cases/treatments/web-steps.js'
import type { Step } from '../../src/backend/domain/clinical/execution.js'
import type { FlowActor } from '../../src/backend/application/contracts/clinical-flow.js'

const physician = { id: 'd1', canExamine: true, employment: 'ACTIVE', duty: 'ON_DUTY', pending: null }
const clinic = {
  staff: [physician],
  desks: ['a', 'b'].map((id) => ({ id, kind: 'EXAM_DESK', admin: 'ACTIVE', state: 'READY' })),
  linked: ['d1'],
  hours: [{ id: 'd1', exam: true, start: 10, end: 31 }],
  busy: [],
  holds: [],
  start: 10,
  staffEnd: 31,
  deskEnd: 32,
  shiftEnd: 32,
  examId: 'current'
}

it('POS-07 examination and treatment are independent, full duration and both buffers must fit', () => {
  expect(examPair(clinic)).toEqual({ deskId: 'a', examinerId: 'd1' })
  expect(examPair({ ...clinic, linked: [] })).toBeNull()
  expect(examPair({ ...clinic, busy: [{ employee: 'd1', desk: 'a' }] })).toBeNull()
  expect(examPair({ ...clinic, staff: [{ ...physician, pending: 'OFF_DUTY' }] })).toBeNull()
  expect(examPair({ ...clinic, hours: [{ id: 'd1', exam: false, start: null, end: null }] })).toBeNull()
  expect(examPair({ ...clinic, hours: [{ id: 'd1', exam: true, start: 10, end: 30 }] })).toBeNull()
  expect(examPair({ ...clinic, shiftEnd: 31 })).toBeNull()
  const hold = { id: 'd1', kind: 'MONITOR', start: 1, end: null }
  expect(examPair({ ...clinic, holds: [hold] })).toBeNull()
  expect(examPair({ ...clinic, holds: [{ ...hold, end: 10 }] })).not.toBeNull()
  expect(examPair({ ...clinic, holds: [{ ...hold, id: 'a' }] })).toEqual({ deskId: 'b', examinerId: 'd1' })
})

it('POS-03 only the current examiner may start and supplement the existing visit', () => {
  const waiting = { examinerId: 'd2', examVersion: 4, state: 'WAITING_INITIAL_EXAM' }
  expect(() => assertExam(waiting, 'd1', 4, 'START_EXAM')).toThrow()
  expect(() => assertExam(waiting, 'd2', 3, 'START_EXAM')).toThrow()
  assertExam(waiting, 'd2', 4, 'START_EXAM')
  expect(() => assertExam(waiting, 'd2', 4, 'SIGN_ORDER')).toThrow()
  assertExam({ ...waiting, state: 'IN_INITIAL_EXAM' }, 'd2', 4, 'FINISH_PENDING')
  const pending = { ...waiting, state: 'PENDING_ORDER_DETAILS' }
  assertExam(pending, 'd2', 4, 'SIGN_ORDER')
  expect(() => assertExam(pending, 'd2', 4, 'START_EXAM')).toThrow()
})

it('POS-02 missing, changed or unverified evidence cannot be reused', () => {
  const v = { state: 'PENDING_ORDER_DETAILS', courseStatus: 'ACTIVE', total: 10, completed: 3, examId: null }
  const source = { orderId: 'source', version: 3, employeeId: 'doctor', signerId: 'user' }
  assertReuse(v, true, source, 'source', 3)
  expect(() => assertReuse(v, false, source, 'source', 3)).toThrow()
  expect(() => assertReuse(v, true, null, 'source', 3)).toThrow()
  expect(() => assertReuse(v, true, { ...source, employeeId: '' }, 'source', 3)).toThrow()
  expect(() => assertReuse(v, true, source, 'source', 2)).toThrow()
  expect(() => assertReuse({ ...v, completed: 10 }, true, source, 'source', 3)).toThrow()
  expect(() => assertReuse({ ...v, examId: 'exam' }, true, source, 'source', 3)).toThrow()
})

it('POS-04 stale handoff and self approval by real staff identity are rejected', () => {
  assertPhase('t2', 't2', 3, 3, 'IN_PROGRESS', 'COMPLETE_STEP')
  expect(() => assertPhase('t1', 't2', 3, 3, 'IN_PROGRESS', 'COMPLETE_STEP')).toThrow()
  expect(() => assertPhase('t2', 't2', 3, 2, 'IN_PROGRESS', 'COMPLETE_STEP')).toThrow()
  expect(() => assertPhase('t2', 't2', 3, 3, 'PAUSED', 'COMPLETE_STEP')).toThrow()
  expect(() => assertApprover('s', 's', 't2', 't2', [], true)).toThrow()
  expect(() => assertApprover('s', 's', 't1', 't2', ['t1'], true)).toThrow()
  expect(() => assertApprover('s', 's', 'd', 't2', [], false)).toThrow()
  assertApprover('s', 's', 'd', 't2', ['t1'], true)
})

const position: FlowActor = {
  accountId: 'rec',
  employeeId: null,
  position: 'RECORDS',
  stationId: '1',
  mayApproveResume: false,
  mayCompleteRecord: true,
  mayRecordDischarge: false,
  mayCloseCourse: false,
  mayReviewCategory: false,
  mayConfirmForOther: false
}
const signed = {
  courseStatus: 'COMPLETED',
  state: 'COMPLETED',
  decision: 'record',
  verified: false,
  discharged: false,
  signerId: 'signer',
  recordId: 'assigned',
  recordVersion: 5,
  recipient: 'rec',
  query: null
}
it('POS-05 the desk returns and the signing clinician supplies additional information', () => {
  const request = { action: 'REQUEST_DETAIL' as const, recordId: 'assigned', recordVersion: 5 }
  assertClarification(signed, position, request)
  expect(() => assertClarification(signed, { ...position, accountId: 'peer' }, request)).toThrow()
  const waiting = { ...signed, query: { id: 'issue', signerId: 'signer', reply: null } }
  const reply = { action: 'SUBMIT_DETAIL' as const, queryId: 'issue' }
  expect(() => assertClarification(waiting, position, reply)).toThrow()
  expect(() => assertClarification(waiting, { ...position, mayCloseCourse: true, accountId: 'other' }, reply)).toThrow()
  assertClarification(waiting, { ...position, mayCloseCourse: true, accountId: 'signer' }, reply)
  expect(() => assertRecord(waiting, position, 'assigned', 5, 'COMPLETE_RECORD')).toThrow()
  assertRecord({ ...signed, query: { reply: 'examined' } }, position, 'assigned', 5, 'COMPLETE_RECORD')
})
it('POS-15-S3 separates optional assignment and clinical clarification permissions by position', () => {
  expect(selectableActions('DISPATCH')).toContain('ASSIGN_RECORD_CHECK')
  expect(templateActions.DISPATCH).not.toContain('ASSIGN_RECORD_CHECK')
  expect(selectableActions('DOCTOR')).not.toContain('ASSIGN_RECORD_CHECK')
  expect(selectableActions('DOCTOR')).toContain('REQUEST_DETAIL')
  expect(templateActions.DOCTOR).not.toContain('REQUEST_DETAIL')
  expect(selectableActions('RECORDS')).not.toContain('ASSIGN_RECORD_CHECK')
})

it('POS-15-S3 keeps the exact assignment and question open until checked, independently of the session count', () => {
  const visit = { ...signed, courseStatus: 'ACTIVE', decision: null, completed: 6, total: 15 }
  const request = {
    action: 'REQUEST_DETAIL' as const,
    recordId: 'assigned',
    recordVersion: 5,
    item: 'Thời gian',
    reason: 'Kiểm phiếu'
  }
  const resolve = { recordId: 'assigned', recordVersion: 5, confirmed: true as const }
  assertClarification(visit, position, request)
  expect(() => assertClarification(visit, position, { ...request, item: '' })).toThrow()
  expect(() => assertClarification(visit, position, { ...request, reason: '  ' })).toThrow()
  const pending = { ...visit, query: { id: 'first', signerId: 'signer', reply: null } }
  const received = { ...visit, query: { ...pending.query, reply: 'Đã đối chiếu' } }
  const command = { ...resolve, queryId: 'first' }
  expect(() => assertCheckResolution(pending, position, command)).toThrow()
  expect(() => assertCheckResolution(received, position, resolve)).toThrow()
  expect(() => assertCheckResolution(received, position, { ...command, recordVersion: 4 })).toThrow()
  expect(() => assertCheckResolution(received, { ...position, accountId: 'other' }, command)).toThrow()
  expect(() => assertCheckResolution(received, { ...position, mayCompleteRecord: false }, command)).toThrow()
  expect(() => assertCheckResolution(signed, position, resolve)).toThrow()
  expect(() => assertRecord(received, position, 'assigned', 5, 'COMPLETE_RECORD')).toThrow()
  assertCheckResolution(received, position, command)
  expect(received).toMatchObject({ completed: 6, courseStatus: 'ACTIVE', verified: false, discharged: false })
})

it('POS-05 unrelated assignments, early closure and a repeated discharge are blocked', () => {
  const actor = { ...position, mayRecordDischarge: true }
  expect(() => assertRecord(signed, actor, 'assigned', 5, 'DISCHARGE')).toThrow()
  expect(() => assertRecord(signed, actor, 'old', 5, 'COMPLETE_RECORD')).toThrow()
  expect(() => assertRecord({ ...signed, courseStatus: 'ACTIVE' }, actor, 'assigned', 5, 'COMPLETE_RECORD')).toThrow()
  const ready = { ...signed, verified: true }
  expect(() => assertRecord(ready, position, 'assigned', 5, 'DISCHARGE')).toThrow()
  assertRecord(ready, actor, 'assigned', 5, 'DISCHARGE')
  expect(() => assertRecord({ ...ready, discharged: true }, actor, 'assigned', 5, 'DISCHARGE')).toThrow()
  const input = {
    action: 'DISCHARGE' as const,
    key: 'key',
    expectedRecoveryEpoch: 'epoch',
    expectedConfigVersion: 1,
    courseId: 'c',
    visitId: 'v',
    visitVersion: 1,
    recordVersion: 5,
    recordId: 'assigned',
    confirmed: true as const
  }
  expect(() => requireFlowAction(position, input)).toThrow()
  expect(() => requireFlowAction({ ...actor, position: 'TECHNICIAN' }, input)).toThrow()
  requireFlowAction(actor, input)
})

it('4.11 POS-05-S2 keeps the clinical decision, order and count independent of desk grants', () => {
  const closure = { revision: 1, decision: signed.decision, requestReason: null, reviewedAt: null }
  const course = Object.freeze({ ...signed, closure, completed: 1, total: 3, order: 'signed-order' })
  const both = { ...position, mayRecordDischarge: true }
  const release = { ...both, mayCompleteRecord: false }
  assertRecord(course, both, 'assigned', 5, 'COMPLETE_AND_DISCHARGE')
  for (const actor of [position, release])
    expect(() => assertRecord(course, actor, 'assigned', 5, 'COMPLETE_AND_DISCHARGE')).toThrow('FORBIDDEN')
  assertRecord({ ...course, verified: true }, release, 'assigned', 5, 'DISCHARGE')
  for (const change of [
    { courseStatus: 'ACTIVE' },
    { decision: ' ' },
    { state: 'IN_PROGRESS' },
    { query: { reply: '   ' } }
  ])
    expect(() => assertRecord({ ...course, ...change }, both, 'assigned', 5, 'COMPLETE_AND_DISCHARGE')).toThrow(
      'RECORD_NOT_READY'
    )
  expect(() =>
    assertRecord({ ...course, closure: { ...closure, decision: 'other' } }, position, 'assigned', 5, 'COMPLETE_RECORD')
  ).toThrow('STALE_REVISION')
  expect(() =>
    assertRecord({ ...course, verified: true, pendingExecutionReview: true }, release, 'assigned', 5, 'DISCHARGE')
  ).toThrow('EXECUTION_REVIEW_PENDING')
  expect(() =>
    assertRecord({ ...course, closure: { ...closure, revision: 2 } }, both, 'assigned', 5, 'COMPLETE_AND_DISCHARGE')
  ).toThrow('CLOSURE_PAPER_PENDING')
  expect(course).toMatchObject({ ...signed, completed: 1, total: 3, order: 'signed-order' })
})

it('4.11 POS-05-S4 only allows closing the review assignment after discharge with no pending paper', () => {
  const input = { courseId: 'course', recordId: 'assigned', recordVersion: 5, confirmed: true }
  const record = Object.freeze({
    ...signed,
    courseId: 'course',
    pendingExecutionReview: true,
    verified: true,
    completed: 2
  })
  expect(executionReviewMayEndWork(record, position, input)).toBe(false)
  const discharged = { ...record, discharged: true }
  expect(executionReviewMayEndWork(discharged, position, input)).toBe(true)
  const closure = { revision: 2, decision: 'signed', requestReason: null, reviewedAt: null }
  expect(executionReviewMayEndWork({ ...discharged, closure }, position, input)).toBe(false)
  for (const change of [{ recordVersion: 4 }, { courseId: 'another' }, { recordId: 'stale' }, { recipient: 'other' }])
    expect(() => executionReviewMayEndWork({ ...record, ...change }, position, input)).toThrow('STALE_REVISION')
  for (const change of [{ verified: false }, { pendingExecutionReview: false }])
    expect(() => executionReviewMayEndWork({ ...record, ...change }, position, input)).toThrow('RECORD_NOT_READY')
  expect(() => executionReviewMayEndWork(record, position, { ...input, confirmed: false })).toThrow('RECORD_NOT_READY')
  expect(record).toMatchObject({ completed: 2, verified: true, discharged: false })
})

it('POS-05-S4 uses record confirmation, not discharge or clinical privileges, for a recheck', () => {
  const command = {
    action: 'REVIEW_EXECUTION' as const,
    key: 'key',
    expectedRecoveryEpoch: 'epoch',
    expectedConfigVersion: 1,
    courseId: 'c',
    visitId: 'v',
    visitVersion: 1,
    recordVersion: 5,
    recordId: 'assigned',
    reviewId: 'change',
    confirmed: true as const
  }
  const checker = { ...position, actions: ['READ_DETAIL', 'COMPLETE_RECORD'] }
  requireFlowAction(checker, command)
  for (const denial of [
    { position: 'TECHNICIAN' as const },
    { position: 'DOCTOR' as const, mayCloseCourse: true },
    { mayCompleteRecord: false, mayRecordDischarge: true },
    { actions: ['COMPLETE_RECORD'] },
    { actions: ['READ_DETAIL', 'DISCHARGE'] }
  ])
    expect(() => requireFlowAction({ ...checker, ...denial }, command)).toThrow()
})

it('POS-04/14 pausing preserves actual holds and each resume requires its own authorization', async () => {
  const holds = [
    { resource: 'bed', phase: 'ACTUAL', end: null },
    { resource: 'device', phase: 'ACTUAL', end: null }
  ]
  const original = structuredClone(holds)
  const step = {
    id: 'step',
    employee: 'real',
    kind: 'MACHINE_RUN',
    machine: 'device',
    start: 10,
    due: 70,
    planned: 10,
    status: 'IN_PROGRESS',
    segments: [{ kind: 'MACHINE_RUN', id: 'active', start: 10, end: null }]
  }
  const notes = {}
  const update = new UpdateActiveStep()
  const perform = (kind: string, id: string, pauseId?: string) =>
    update.execute({
      t: { steps: [step], notes, ranges: holds },
      roster: { employees: [{ id: 'doctor', canExamine: true }] },
      input: { stepId: step.id, employeeId: id, kind, pauseId, source: 'clinical confirmation' },
      clock: { actor: 'operator', now: 24, at: 22, uid: () => 'current-pause' }
    } as unknown as Parameters<UpdateActiveStep['execute']>[0])
  await perform('PAUSE', 'real')
  expect(step.status).toBe('PAUSED')
  await expect(perform('RESUME', 'real', 'current-pause')).rejects.toThrow('RECHECK_REQUIRED')
  await perform('APPROVE_RESUME', 'doctor', 'current-pause')
  expect(step.status).toBe('PAUSED')
  expect(notes).toMatchObject({ resume: { id: 'current-pause', employee: 'doctor' } })
  // A subsequent distinct pause has no authorization, even if the prior note were retained.
  step.segments[1]!.id = 'next-pause'
  await expect(perform('RESUME', 'real', 'current-pause')).rejects.toThrow('INVALID_STEP')
  await expect(perform('RESUME', 'real', 'next-pause')).rejects.toThrow('RECHECK_REQUIRED')
  expect(holds).toEqual(original)
})

it('POS-14 proxy privilege is explicit and personal actions never accept it as a substitute', () => {
  const command = {
    action: 'PROXY_COMPLETE' as const,
    key: 'k',
    expectedRecoveryEpoch: 'e',
    expectedConfigVersion: 2,
    visitId: 'visit',
    sessionVersion: 4,
    stepId: 'step',
    employeeId: 'technician',
    effectiveAt: 12,
    source: 'DIRECT_OBSERVATION' as const,
    reason: 'checked'
  }
  for (const scope of ['DISPATCH', 'GUIDE'] as const) {
    const actor = { ...position, position: scope }
    expect(() => requireFlowAction(actor, command)).toThrow('FORBIDDEN')
    requireFlowAction({ ...actor, mayConfirmForOther: true }, command)
    const granted = { ...actor, mayConfirmForOther: true }
    requireFlowAction(granted, { ...command, source: 'STAFF_REPORT' })
    expect(() => requireFlowAction(granted, { ...command, reason: '  ' })).toThrow('INVALID_DATA')
    expect(() => requireFlowAction(granted, { ...command, source: 'UNKNOWN' as typeof command.source })).toThrow(
      'INVALID_PROXY'
    )
    expect(() => requireFlowAction(granted, { ...command, effectiveAt: 0 })).toThrow('INVALID_PROXY')
    expect(() => requireFlowAction({ ...granted, employeeId: command.employeeId }, command)).toThrow('INVALID_PROXY')
  }
  expect(() => requireFlowAction({ ...position, position: 'TECHNICIAN', mayConfirmForOther: true }, command)).toThrow(
    'FORBIDDEN'
  )
})

it('POS-14-S5 applies the current performer interval and parallel work constraints to both positions', () => {
  const step = {
    status: 'IN_PROGRESS',
    employee: 'next',
    kind: 'DIRECT',
    start: 10,
    segments: [
      { start: 10, end: 14 },
      { start: 14, end: null }
    ]
  } as Step
  const machine = { ...step, kind: 'MACHINE_RUN' } as Step
  for (const scope of ['DISPATCH', 'GUIDE'] as const) {
    const actor = { ...position, position: scope, mayConfirmForOther: true }
    expect(proxyAfter(actor, step, [step])).toBe(14)
    expect(proxyAfter({ ...actor, employeeId: 'next' }, step, [step])).toBeNull()
    expect(proxyAfter({ ...actor, mayConfirmForOther: false }, step, [step])).toBeNull()
    expect(proxyAfter(actor, { ...step, status: 'PAUSED' }, [step])).toBeNull()
    expect(proxyAfter(actor, machine, [machine, step])).toBeNull()
    expect(proxyAfter(actor, machine, [machine, { ...step, status: 'COMPLETED' }])).toBe(14)
  }
})

it('4.24 POS-15-S3 only the current recipient may return a second discrepancy to the source', () => {
  const answer = { id: 'first', signerId: 'signer', reply: 'Đã bổ sung' }
  const returned = Object.freeze({
    ...signed,
    query: answer,
    recipient: 'second',
    recordId: 'new-assignment',
    recordVersion: 1,
    completed: 6
  })
  const request = { action: 'REQUEST_DETAIL' as const, recordId: 'new-assignment', recordVersion: 1 }
  const next = { ...position, accountId: 'second' }
  assertClarification(returned, next, request)
  expect(() => assertClarification(returned, position, request)).toThrow('FORBIDDEN')
  expect(() => assertClarification(returned, next, { ...request, recordId: 'assigned' })).toThrow('STALE_REVISION')
  expect(() => assertClarification({ ...returned, query: { ...answer, reply: null } }, next, request)).toThrow(
    'REPLY_PENDING'
  )
  expect(() => assertClarification({ ...returned, pendingExecutionReview: true }, next, request)).toThrow(
    'EXECUTION_REVIEW_PENDING'
  )
  expect(() =>
    assertClarification(
      { ...returned, closure: { revision: 2, decision: 'Nội dung', reviewedAt: null, requestReason: null } },
      next,
      request
    )
  ).toThrow('CLOSURE_PAPER_PENDING')
  expect(() => assertRecord(returned, position, 'assigned', 5, 'COMPLETE_RECORD')).toThrow('WORK_NOT_FOUND')
  expect(returned.completed).toBe(6)
})

it('4.24 POS-15-S4/S5 paper review is scoped to its recipient and revision, including after discharge', () => {
  const decision = {
    source: 'SIGNED_PAPER',
    decision: signed.decision,
    revision: 2,
    reviewedAt: null,
    requestReason: null
  }
  const original = Object.freeze({
    ...signed,
    closure: decision,
    verified: true,
    discharged: true,
    dischargedAt: 3456,
    completed: 6
  })
  const review = { action: 'REVIEW_CLOSURE_PAPER' as const, recordId: 'assigned', recordVersion: 5, revision: 2 }
  const sendBack = { ...review, action: 'RETURN_CLOSURE_PAPER' as const }
  assertPaperReview(original, position, review)
  assertPaperReview(original, position, sendBack)
  for (const input of [review, sendBack]) {
    expect(() => assertPaperReview(original, { ...position, accountId: 'peer' }, input)).toThrow('WORK_NOT_FOUND')
    expect(() =>
      assertPaperReview(original, { ...position, mayCompleteRecord: false, mayRecordDischarge: true }, input)
    ).toThrow('FORBIDDEN')
    for (const stale of [{ recordId: 'previous' }, { recordVersion: 4 }, { revision: 1 }])
      expect(() => assertPaperReview(original, position, { ...input, ...stale })).toThrow('STALE_REVISION')
    expect(() =>
      assertPaperReview({ ...original, closure: { ...decision, source: 'DOCTOR' } }, position, input)
    ).toThrow('STALE_REVISION')
    for (const patch of [{ requestReason: 'Còn thiếu' }, { reviewedAt: 4567 }]) {
      expect(() => assertPaperReview({ ...original, closure: { ...decision, ...patch } }, position, input)).toThrow(
        'RECORD_NOT_READY'
      )
    }
  }
  expect(() => assertRecord(original, { ...position, mayRecordDischarge: true }, 'assigned', 5, 'DISCHARGE')).toThrow(
    'STALE_REVISION'
  )
  expect(original).toMatchObject({ completed: 6, dischargedAt: 3456, verified: true, discharged: true })
})
