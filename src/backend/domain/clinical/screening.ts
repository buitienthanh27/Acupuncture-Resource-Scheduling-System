import { requireFact, type Visit } from './intake.js'
import type { Demand } from '../scheduling/model.js'

interface Readings {
  systolic?: number
  diastolic?: number
}

export interface Measurement {
  visitId: string
  patientId: string
  measuredAt: number
  recordedAt: number
  actorId: string
  employeeId: string
  systolic: number | null
  diastolic: number | null
}

// This command is distinct from entering numbers. The server resolves the actor,
// employee link and measurement grant for the currently selected position.
export function confirmMeasurement(
  visit: Pick<Visit, 'id' | 'patientId' | 'arrivedAt'>,
  actor: { accountId: string; employeeId: string | null; canMeasure: boolean },
  measuredAt: number,
  now: number,
  readings: Readings = {}
): Measurement {
  requireFact(
    actor.canMeasure === true && actor.accountId.trim() && actor.employeeId && actor.employeeId.trim(),
    'FORBIDDEN'
  )
  requireFact(
    visit.id.trim() &&
      visit.patientId.trim() &&
      Number.isSafeInteger(measuredAt) &&
      Number.isSafeInteger(now) &&
      visit.arrivedAt <= measuredAt &&
      measuredAt <= now,
    'INVALID_MEASUREMENT'
  )
  for (const value of [readings.systolic, readings.diastolic]) {
    requireFact(value === undefined || (Number.isSafeInteger(value) && value > 0), 'INVALID_MEASUREMENT')
  }
  return {
    visitId: visit.id,
    patientId: visit.patientId,
    measuredAt,
    recordedAt: now,
    actorId: actor.accountId,
    employeeId: actor.employeeId,
    systolic: readings.systolic ?? null,
    diastolic: readings.diastolic ?? null
  }
}

// Compile a fresh OC-07 demand before all three scheduling paths. Keep the original
// queue key and any stricter hold from an order review. No vital signs reach the solver.
export function screenBedDemand(demand: Demand, confirmation: Measurement | null, awaitingDoctor: boolean): Demand {
  if (demand.guard !== 'ELIGIBLE') return demand
  if (
    awaitingDoctor !== false ||
    confirmation?.visitId !== demand.id ||
    confirmation.patientId !== demand.patient ||
    !confirmation.actorId ||
    !confirmation.employeeId ||
    !Number.isSafeInteger(confirmation.measuredAt) ||
    !Number.isSafeInteger(confirmation.recordedAt) ||
    confirmation.measuredAt > confirmation.recordedAt
  ) {
    return { ...demand, guard: 'CLINICAL_HOLD' }
  }
  return demand
}
