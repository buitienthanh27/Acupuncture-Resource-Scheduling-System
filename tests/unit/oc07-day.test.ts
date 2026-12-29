import { expect, it } from 'vitest'
import { assertDayApproval, assertReuse } from '../../src/backend/domain/clinical/web-flow.js'
import { requireFlowAction } from '../../src/backend/application/use-cases/patients/visit-workflow.js'
import type { FlowActor } from '../../src/backend/application/contracts/clinical-flow.js'

const actor: FlowActor = {
  position: 'DISPATCH',
  accountId: 'operator',
  stationId: 'station',
  employeeId: null,
  mayApproveResume: false,
  mayReviewCategory: false,
  mayCompleteRecord: false,
  mayRecordDischarge: false,
  mayCloseCourse: false,
  mayConfirmForOther: true
}
const stamp = { key: 'id', expectedRecoveryEpoch: 'epoch', expectedConfigVersion: 1, visitId: 'v' }
it('POS-13-S2 approval includes the first visit, applies today and only when daily slots are exhausted', () => {
  const fact = { day: '2026-12-22', used: 1, allowed: 1 }
  const input = { day: fact.day, total: 2, reason: 'clinical decision' }
  assertDayApproval(fact, input)
  for (const decision of [{ day: '2026-12-23' }, { total: 1 }, { total: 1.5 }, { reason: '  ' }]) {
    expect(() => assertDayApproval(fact, { ...input, ...decision })).toThrow()
  }
  expect(() => assertDayApproval({ ...fact, used: 0 }, input)).toThrow()
  expect(() => assertDayApproval({ ...fact, allowed: 2 }, input)).toThrow()
  expect(() => requireFlowAction(actor, { ...stamp, ...input, action: 'APPROVE_DAY', visitVersion: 1 })).toThrow()
})
it('POS-13-S3/4 proxy completion, stopping permanently and approving excess visits are independent', () => {
  const interrupt = {
    ...stamp,
    action: 'INTERRUPT' as const,
    sessionVersion: 2,
    decision: 'PRESERVE' as const,
    reason: 'stop'
  }
  const ack = {
    ...stamp,
    action: 'ACK_OVERRUN' as const,
    visitVersion: 2,
    courseVersion: 3,
    completed: 10,
    total: 10,
    reason: 'reviewed'
  }
  for (const command of [interrupt, ack]) {
    expect(() => requireFlowAction(actor, command)).toThrow()
    expect(() =>
      requireFlowAction({ ...actor, position: 'GUIDE', mayInterrupt: true, mayAckOverrun: true }, command)
    ).toThrow()
    expect(() =>
      requireFlowAction({ ...actor, mayInterrupt: true, mayAckOverrun: true }, { ...command, reason: ' ' })
    ).toThrow()
  }
  requireFlowAction({ ...actor, mayInterrupt: true }, interrupt)
  requireFlowAction({ ...actor, mayAckOverrun: true }, ack)
  expect(() => requireFlowAction({ ...actor, mayInterrupt: true }, ack)).toThrow()
  expect(() => requireFlowAction({ ...actor, mayAckOverrun: true }, interrupt)).toThrow()
})
it('POS-13-S5 overrun approval cannot replace book matching or order verification', () => {
  const v = { state: 'PENDING_ORDER_DETAILS', courseStatus: 'ACTIVE', examId: null, total: 10, completed: 10 }
  const order = { orderId: 'order', version: 1, signerId: 'signer', employeeId: 'doctor' }
  expect(() => assertReuse(v, true, order, 'order', 1)).toThrow()
  const reviewed = { ...v, overrunApproved: true }
  assertReuse(reviewed, true, order, 'order', 1)
  expect(() => assertReuse(reviewed, false, order, 'order', 1)).toThrow()
  expect(() => assertReuse(reviewed, true, order, 'order', 2)).toThrow()
})
