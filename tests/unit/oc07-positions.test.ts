import { expect, it } from 'vitest'
import {
  requireAssignedPosition,
  requireRecordRecipient,
  selectPosition,
  type PositionGrant
} from '../../src/backend/domain/identity/positions.js'
import { confirmMeasurement } from '../../src/backend/domain/clinical/screening.js'
import { recordCategoryDecision } from '../../src/backend/domain/clinical/category-review.js'

const employee = {
  accountId: 'account',
  employeeId: 'staff',
  active: true,
  canExamine: true,
  canTreat: true,
  medicalStaff: true
}
const grants: PositionGrant[] = [
  { position: 'DOCTOR', permissions: ['MEASURE', 'REVIEW_CATEGORY'] },
  { position: 'RECORDS', permissions: ['COMPLETE_RECORD'] },
  { position: 'GUIDE', permissions: [] },
  { position: 'TECHNICIAN', permissions: [] }
]

it('W9 uses only the intersection of personal and template grants at the active records desk', () => {
  const personal: PositionGrant = {
    position: 'RECORDS',
    permissions: ['ENTRY_TIME_CONFIRM', 'ENTRY_METHOD_READ', 'PERIOD_DOWNLOAD'],
    actions: ['READ_DETAIL', 'ENTRY_METHOD_READ', 'ENTRY_TIME_READ', 'PERIOD_ISSUE', 'PERIOD_DOWNLOAD']
  }
  expect(selectPosition('account', grants, 'RECORDS', employee).delivery).toBeUndefined()
  expect(selectPosition('account', [personal], 'RECORDS', employee)).toMatchObject({
    delivery: ['ENTRY_METHOD_READ', 'PERIOD_DOWNLOAD'],
    actions: ['READ_DETAIL', 'ENTRY_METHOD_READ', 'PERIOD_DOWNLOAD']
  })
  expect(
    selectPosition('account', [{ ...personal, position: 'DOCTOR' }, personal], 'DOCTOR', employee).delivery
  ).toBeUndefined()
})

it('POS-01-S1/S2 scopes overlapping positions to the chosen context and actual assignment', () => {
  const doctor = selectPosition('account', grants, 'DOCTOR', employee)
  const records = selectPosition('account', grants, 'RECORDS', employee)
  expect(doctor).toMatchObject({ mayReviewCategory: true, mayCompleteRecord: false, canMeasure: true })
  expect(records).toMatchObject({ mayReviewCategory: false, mayCompleteRecord: true, canMeasure: false })
  const visit = { id: 'v', patientId: 'p', arrivedAt: 1 }
  expect(confirmMeasurement(visit, doctor, 3, 4).employeeId).toBe('staff')
  expect(() => confirmMeasurement(visit, records, 3, 4)).toThrow('FORBIDDEN')
  const key = { patientId: 'p', courseId: 'course', categoryId: 'current' }
  const evidence = { reason: 'confirmed', source: 'signed' }
  expect(recordCategoryDecision(key, 'current', doctor, evidence, 4).decision).toBe('CONTINUE')
  expect(() => recordCategoryDecision(key, 'current', records, evidence, 4)).toThrow('FORBIDDEN')
  expect(() => selectPosition('account', grants, 'DISPATCH', employee)).toThrow('FORBIDDEN')
  const tech = selectPosition('account', grants, 'TECHNICIAN', employee)
  requireAssignedPosition(tech, 'TECHNICIAN', 'staff')
  expect(() => requireAssignedPosition(tech, 'TECHNICIAN', 'other')).toThrow('FORBIDDEN')
  expect(() => requireAssignedPosition(tech, 'DOCTOR', 'staff')).toThrow('FORBIDDEN')
})

it('POS-01-S3 rejects wrong, missing, inactive or unsuitable links without changing grants', () => {
  const before = structuredClone(grants)
  for (const position of ['DOCTOR', 'TECHNICIAN'] as const) {
    for (const link of [
      null,
      { ...employee, active: false },
      { ...employee, accountId: 'other' },
      { ...employee, canTreat: false, canExamine: false }
    ]) {
      expect(() => selectPosition('account', grants, position, link)).toThrow('INVALID_EMPLOYEE_LINK')
    }
  }
  expect(grants).toEqual(before)
})

it('POS-28-S1 distinguishes guidance from treatment, and proxy permission from ordinary guidance', () => {
  expect(() => selectPosition('account', grants, 'GUIDE', null)).toThrow('INVALID_EMPLOYEE_LINK')
  expect(() => selectPosition('account', grants, 'GUIDE', { ...employee, active: false })).toThrow(
    'INVALID_EMPLOYEE_LINK'
  )
  expect(selectPosition('account', grants, 'GUIDE', { ...employee, canTreat: false, canExamine: false })).toMatchObject(
    {
      employeeId: employee.employeeId,
      canMeasure: false,
      mayConfirmForOther: false
    }
  )
  const guide = selectPosition('account', grants, 'GUIDE', employee)
  requireAssignedPosition(guide, 'GUIDE', 'staff')
  expect(() => requireAssignedPosition(guide, 'TECHNICIAN', 'staff')).toThrow('FORBIDDEN')
  expect(guide.mayConfirmForOther).toBe(false)
  for (const position of ['GUIDE', 'DISPATCH', 'TECHNICIAN', 'RECORDS'] as const) {
    const active = selectPosition('account', [{ position, permissions: ['CONFIRM_FOR_OTHER'] }], position, employee)
    expect(active.mayConfirmForOther).toBe(position === 'GUIDE' || position === 'DISPATCH')
  }
})

it('POS-30-S1 cannot replace a records desk without an expressly authorized doctor', () => {
  const records = selectPosition('account', grants, 'RECORDS', null)
  const doctor = selectPosition('account', grants, 'DOCTOR', employee)
  expect(requireRecordRecipient(true, records)).toBe('account')
  for (const person of [null, records, doctor]) {
    expect(() => requireRecordRecipient(false, person)).toThrow('RECORD_RECIPIENT_REQUIRED')
  }
  const combined = selectPosition(
    'account',
    [{ position: 'DOCTOR', permissions: ['COMPLETE_RECORD'] }],
    'DOCTOR',
    employee
  )
  expect(requireRecordRecipient(false, combined)).toBe('account')
})
