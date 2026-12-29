import { expect, it } from 'vitest'
import {
  identityFields,
  checkSeparatePerson,
  type IdentityMatch
} from '../../src/backend/domain/clinical/patient-identity.js'
import { checkActions } from '../../src/backend/domain/identity/templates.js'
import { requireFlowAction } from '../../src/backend/application/use-cases/patients/visit-workflow.js'
import type { FlowActor, WorkflowChange } from '../../src/backend/application/contracts/clinical-flow.js'

const existing: IdentityMatch = {
  id: 'p1',
  version: 2,
  displayName: 'Đỗ Mẫu',
  phone: '0900000456',
  birthYear: 2000,
  birthDate: '2000-02-29',
  hasNumber: true,
  sameNumber: false
}
const person = { internalCode: 'BN-000132', displayName: 'Do Mau', phone: existing.phone!, birthYear: 2000 }
const compared = [{ id: 'p1', version: 2 }]

it('requires all three explicit actions and only permits a reception correction template', () => {
  const grants = ['LOOKUP', 'READ_DETAIL', 'CORRECT_PATIENT_NUMBER']
  const command: WorkflowChange = {
    action: 'CORRECT_PATIENT_NUMBER',
    key: 'ref',
    expectedRecoveryEpoch: 'epoch',
    expectedConfigVersion: 1,
    patientId: 'p1',
    patientVersion: 2,
    identityChecked: true,
    nationalId: '000000004201',
    reason: 'DOCUMENT_MISMATCH'
  }
  const clerk: FlowActor = {
    position: 'RECEPTION',
    accountId: 'desk',
    employeeId: null,
    stationId: 'station',
    mayApproveResume: false,
    mayReviewCategory: false,
    mayConfirmForOther: false,
    mayCompleteRecord: false,
    mayRecordDischarge: false,
    mayCloseCourse: false
  }
  expect(() => checkActions('RECEPTION', grants)).not.toThrow()
  expect(() => checkActions('DOCTOR', ['CORRECT_PATIENT_NUMBER'])).toThrow('FORBIDDEN')
  expect(() => requireFlowAction(clerk, command)).toThrow('FORBIDDEN')
  for (const missing of grants)
    expect(() =>
      requireFlowAction({ ...clerk, actions: grants.filter((action) => action !== missing) }, command)
    ).toThrow('FORBIDDEN')
  expect(() => requireFlowAction({ ...clerk, actions: grants }, command)).not.toThrow()
})

it('distinguishes missing, year-only and full calendar dates without introducing January 1', () => {
  expect(identityFields({}, '2026-01-01').birthYear).toBeUndefined()
  expect(identityFields({ birthYear: 2000 }, '2026-01-01').birthDate).toBeUndefined()
  expect(identityFields({ birthDate: '2000-02-29' }, '2026-01-01')).toMatchObject({
    birthYear: 2000,
    birthDate: '2000-02-29'
  })
  for (const input of [
    { birthDate: '2001-02-29' },
    { birthDate: '2026-01-02' },
    { birthYear: 2027 },
    { birthDate: '1998-01-31', birthYear: 1997 },
    { nationalId: '123|info' },
    { nationalId: '123' }
  ])
    expect(() => identityFields(input, '2026-01-01')).toThrow()
})

it('requires independent distinguishing data and every current comparison, even after explicit confirmation', () => {
  const distinct = { ...person, birthDate: '2000-03-01' }
  expect(() => checkSeparatePerson(person, [existing], compared)).toThrow('REVIEW_DUPLICATE')
  expect(() => checkSeparatePerson(person, [{ ...existing, birthYear: null, birthDate: null }], compared)).toThrow(
    'REVIEW_DUPLICATE'
  )
  expect(() => checkSeparatePerson(distinct, [existing], [])).toThrow('REVIEW_DUPLICATE')
  expect(() => checkSeparatePerson(distinct, [existing], [{ id: 'p1', version: 1 }])).toThrow('REVIEW_DUPLICATE')
  expect(() => checkSeparatePerson(distinct, [existing, { ...existing, id: 'p2' }], compared)).toThrow(
    'REVIEW_DUPLICATE'
  )
  expect(() => checkSeparatePerson(distinct, [existing], compared)).not.toThrow()
  expect(() => checkSeparatePerson({ ...person, displayName: 'Người khác' }, [existing], compared)).not.toThrow()
  expect(() => checkSeparatePerson(distinct, [{ ...existing, sameNumber: true }], compared)).toThrow(
    'IDENTITY_CONFLICT'
  )
})
