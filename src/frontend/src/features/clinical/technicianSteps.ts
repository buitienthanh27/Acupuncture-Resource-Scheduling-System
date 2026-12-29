import { can, type Detail, type Step } from './types'

export const active = (step: Step) => step.status === 'IN_PROGRESS'

export const eligibleSteps = (data: Detail) => data.steps?.filter((step) => active(step) && step.canFinish) ?? []

export function canExitWithStep(data: Detail) {
  return (
    data.position === 'TECHNICIAN' &&
    data.sessionStatus !== 'AWAITING_CLEANUP' &&
    can(data, 'COMPLETE_STEP') &&
    eligibleSteps(data).length > 0
  )
}
