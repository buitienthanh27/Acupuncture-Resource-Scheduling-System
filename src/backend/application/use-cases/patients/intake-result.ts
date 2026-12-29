import type { FlowActor, IntakeStep, WorkflowChange } from '../../contracts/clinical-flow.js'
import type { Action, Receipt } from '../../ports/clinical/intake.js'
import { requireFact } from '../../../domain/clinical/intake.js'

// Match the original command even after the clinic configuration has changed.
export function flowCommand(actor: FlowActor, input: WorkflowChange): Action {
  return {
    key: input.key,
    actor: actor.accountId,
    epoch: input.expectedRecoveryEpoch,
    operation: 'flow.' + input.action,
    expectedConfigVersion: input.expectedConfigVersion,
    reason: input.action,
    payload: { ...input, position: actor.position, employeeId: actor.employeeId }
  }
}

export async function intakeResult(
  store: { findReceipt(command: Action): Promise<Receipt | null> },
  state: { recovery: boolean; epoch: string },
  actor: FlowActor,
  input: IntakeStep
) {
  requireFact(actor.position === 'RECEPTION' && (!actor.actions || actor.actions.includes(input.action)), 'FORBIDDEN')
  requireFact(!state.recovery && state.epoch === input.expectedRecoveryEpoch, 'STALE_REVISION')
  const receipt = await store.findReceipt(flowCommand(actor, input))
  // Absence is not proof of failure. A request can still be in flight.
  return receipt ? { status: 'RECORDED' as const, receipt } : { status: 'UNCONFIRMED' as const }
}
