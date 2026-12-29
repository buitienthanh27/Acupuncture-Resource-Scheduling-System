import type { IntakeNext, IntakeStep, RunIntakeStep } from '../../contracts/clinical-flow.js'
import { requireFact } from '../../../domain/clinical/intake.js'
import { DomainError } from '../../../domain/shared/domain-error.js'

// Run each step in a new authenticated transaction. Bind the continuation to
// the first receipt so a replay cannot change the patient, book or window.
export async function intakeSteps(first: IntakeStep, next: IntakeNext, write: boolean, run: RunIntakeStep) {
  requireFact(first.key !== next.key, 'INVALID_DATA')
  if (next.action === 'CHECK_IN') {
    requireFact(first.action === 'CREATE_PATIENT' && first.identityChecked && !first.internalCode, 'INVALID_DATA')
  } else {
    requireFact(first.action === 'CHECK_IN' && first.courseId && first.courseVersion, 'INVALID_DATA')
  }
  const bound = { ...first, next }
  const start = await run(bound, write, next.action)
  if (start.status === 'UNCONFIRMED') return { first: { status: start.status }, second: { status: 'UNCONFIRMED' } }
  const saved = { status: start.status, receipt: start.receipt }
  const stamp = {
    expectedRecoveryEpoch: first.expectedRecoveryEpoch,
    expectedConfigVersion: first.expectedConfigVersion
  }
  let input: IntakeStep
  if (next.action === 'CHECK_IN') {
    const patient = saved.receipt.value as { id: string; version: number }
    input = {
      ...stamp,
      ...next,
      patientId: patient.id,
      patientVersion: patient.version,
      courseId: null,
      courseVersion: null
    }
  } else {
    const visit = saved.receipt.value as { visitId: string; version: number; existing?: boolean; status: string }
    if (visit.existing || visit.status !== 'PENDING_ORDER_DETAILS')
      return {
        first: saved,
        second: { status: 'NOT_APPLIED', code: visit.existing ? 'ACTIVE_VISIT' : 'RECHECK_REQUIRED' }
      }
    input = { ...stamp, ...next, visitId: visit.visitId, visitVersion: visit.version }
  }
  try {
    // A duplicate first step must never restart an interrupted workflow.
    const result = await run(input, write && start.changed, first.action)
    return {
      first: saved,
      second:
        result.status === 'RECORDED' ? { status: result.status, receipt: result.receipt } : { status: result.status }
    }
  } catch (error) {
    if (
      !(error instanceof DomainError) ||
      ![
        'INTAKE_CLOSED',
        'STALE_REVISION',
        'RECHECK_REQUIRED',
        'PATIENT_UNAVAILABLE',
        'HISTORY_REVIEW',
        'ACTIVE_VISIT',
        'INVALID_DEFERRAL'
      ].includes(error.code)
    )
      throw error
    if (error.code === 'STALE_REVISION') {
      // Failure can also mean that recovery changed the epoch. Recheck before returning any saved data.
      const verified = await run(bound, false, next.action)
      if (verified.status !== 'RECORDED') throw error
    }
    return { first: saved, second: { status: 'NOT_APPLIED', code: error.code } }
  }
}
