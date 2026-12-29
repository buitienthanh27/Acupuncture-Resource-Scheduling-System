import { expect, it, vi } from 'vitest'
import type { FlowActor, IntakeStep } from '../../src/backend/application/contracts/clinical-flow.js'
import { flowCommand, intakeResult } from '../../src/backend/application/use-cases/patients/intake-result.js'
import { intakeSteps } from '../../src/backend/application/use-cases/patients/intake-steps.js'
import { DomainError } from '../../src/backend/domain/shared/domain-error.js'

const desk: FlowActor = {
  accountId: 'desk',
  employeeId: null,
  stationId: 'a',
  position: 'RECEPTION',
  actions: ['CHECK_IN', 'CREATE_PATIENT'],
  mayCloseCourse: false,
  mayCompleteRecord: false,
  mayRecordDischarge: false,
  mayApproveResume: false,
  mayReviewCategory: false,
  mayConfirmForOther: false
}
const state = { epoch: 'current', recovery: false }
const stamp = { expectedRecoveryEpoch: state.epoch, expectedConfigVersion: 3 }
const create: IntakeStep = {
  ...stamp,
  key: 'create',
  action: 'CREATE_PATIENT',
  displayName: 'Mẫu',
  internalCode: 'SAMPLE'
}
const checkIn: IntakeStep = {
  ...stamp,
  key: 'visit',
  action: 'CHECK_IN',
  patientId: 'one',
  patientVersion: 1,
  courseId: null,
  courseVersion: null,
  windowKey: 'am',
  present: true
}
const newPatient = { ...create, internalCode: undefined, identityChecked: true, unknownYear: true } as const
const arrival = { action: 'CHECK_IN', key: 'visit', windowKey: 'am', present: true } as const
const book = {
  action: 'REUSE_ORDER',
  key: 'order',
  matchedBook: true,
  sourceOrderId: 'signed',
  sourceVersion: 5
} as const
const returning = { ...checkIn, courseId: 'open', courseVersion: 2 }
const recorded = (value: object, changed = true) => ({ status: 'RECORDED' as const, receipt: { value }, changed })

it('POS-02-S5/S6 keeps the saved person when admission closes before the second transaction', async () => {
  const patient = { id: 'one', version: 1, internalCode: 'BN-000200' }
  const run = vi.fn().mockResolvedValueOnce(recorded(patient)).mockRejectedValueOnce(new DomainError('INTAKE_CLOSED'))
  expect(await intakeSteps(newPatient, arrival, true, run)).toEqual({
    first: { status: 'RECORDED', receipt: { value: patient } },
    second: { status: 'NOT_APPLIED', code: 'INTAKE_CLOSED' }
  })
  expect(run).toHaveBeenNthCalledWith(2, checkIn, true, 'CREATE_PATIENT')
})

it('LAN-04-S8 replay or reconciliation only observes the follow-up and cannot create a visit', async () => {
  for (const write of [true, false]) {
    const run = vi
      .fn()
      .mockResolvedValueOnce(recorded({ id: 'one', version: 1 }, false))
      .mockResolvedValueOnce({ status: 'UNCONFIRMED' })
    expect((await intakeSteps(newPatient, arrival, write, run)).second).toEqual({ status: 'UNCONFIRMED' })
    expect(run).toHaveBeenNthCalledWith(2, checkIn, false, 'CREATE_PATIENT')
  }
})

it('POS-02-S3/S7 uses only the reviewed order and does not copy onto an existing visit', async () => {
  const v = { visitId: 'new', version: 3, status: 'PENDING_ORDER_DETAILS' }
  const run = vi.fn().mockResolvedValueOnce(recorded({ ...v, existing: true }))
  expect((await intakeSteps(returning, book, true, run)).second).toEqual({
    status: 'NOT_APPLIED',
    code: 'ACTIVE_VISIT'
  })
  expect(run).toHaveBeenCalledTimes(1)
  run.mockReset().mockResolvedValueOnce(recorded(v)).mockRejectedValueOnce(new DomainError('RECHECK_REQUIRED'))
  expect((await intakeSteps(returning, book, true, run)).second).toEqual({
    status: 'NOT_APPLIED',
    code: 'RECHECK_REQUIRED'
  })
  expect(run).toHaveBeenNthCalledWith(2, { ...stamp, ...book, visitId: 'new', visitVersion: 3 }, true, 'CHECK_IN')
})

it('LAN-04-S8 does not return the first receipt on access loss or ambiguous transport failure', async () => {
  for (const error of [new DomainError('FORBIDDEN'), new DomainError('UNAUTHENTICATED'), new Error('transport')]) {
    const run = vi
      .fn()
      .mockResolvedValueOnce(recorded({ id: 'one', version: 1 }))
      .mockRejectedValueOnce(error)
    await expect(intakeSteps(newPatient, arrival, true, run)).rejects.toBe(error)
  }
  const run = vi.fn()
  await expect(intakeSteps(newPatient, { ...arrival, key: newPatient.key }, true, run)).rejects.toThrow('INVALID_DATA')
  await expect(intakeSteps(newPatient, book, true, run)).rejects.toThrow('INVALID_DATA')
  expect(run).not.toHaveBeenCalled()
})

it('LAN-04-S8 checks each original command independently without claiming a missing key', async () => {
  const receipt = { revision: '10', configVersion: 3, pending: false, value: { id: 'one', version: 1 } }
  const findReceipt = vi.fn().mockResolvedValueOnce(receipt).mockResolvedValueOnce(null)
  expect(await intakeResult({ findReceipt }, state, desk, create)).toEqual({ status: 'RECORDED', receipt })
  expect(await intakeResult({ findReceipt }, state, desk, checkIn)).toEqual({ status: 'UNCONFIRMED' })
  expect(findReceipt.mock.calls).toEqual([[flowCommand(desk, create)], [flowCommand(desk, checkIn)]])
  expect(flowCommand(desk, checkIn)).toMatchObject({
    actor: 'desk',
    operation: 'flow.CHECK_IN',
    epoch: 'current',
    key: 'visit',
    payload: { ...checkIn, position: 'RECEPTION', employeeId: null }
  })
})

it('LAN-04-S2/S8 rejects a different body instead of using another receipt', async () => {
  const findReceipt = vi.fn().mockRejectedValue(new Error('IDEMPOTENCY_KEY_REUSED'))
  await expect(intakeResult({ findReceipt }, state, desk, { ...create, displayName: 'Khác' })).rejects.toThrow(
    'IDEMPOTENCY_KEY_REUSED'
  )
  expect(findReceipt).toHaveBeenCalledWith(
    expect.objectContaining({ payload: expect.objectContaining({ displayName: 'Khác' }) })
  )
})

it('LAN-04-S8 checks current position, action and recovery before reading a receipt', async () => {
  const findReceipt = vi.fn()
  await expect(intakeResult({ findReceipt }, state, { ...desk, position: 'DOCTOR' }, create)).rejects.toThrow(
    'FORBIDDEN'
  )
  await expect(intakeResult({ findReceipt }, state, { ...desk, actions: ['CHECK_IN'] }, create)).rejects.toThrow(
    'FORBIDDEN'
  )
  await expect(intakeResult({ findReceipt }, { ...state, epoch: 'restored' }, desk, checkIn)).rejects.toThrow(
    'STALE_REVISION'
  )
  await expect(intakeResult({ findReceipt }, { ...state, recovery: true }, desk, create)).rejects.toThrow(
    'STALE_REVISION'
  )
  expect(findReceipt).not.toHaveBeenCalled()
})
