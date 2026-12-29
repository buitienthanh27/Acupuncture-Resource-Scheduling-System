import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { evaluateOrder, type OrderItem } from '../../../domain/clinical/history.js'
import { requireFact } from '../../../domain/clinical/intake.js'
import type { UsageDependencies } from '../../ports/clinical/intake.js'

// Load history only after serializing with writes on this patient. Callers of the
// commit/start check keep this same transaction until their own outcome is saved.
export async function lockedEligibility(d: UsageDependencies, tx: Tx, patientId: string, items: readonly OrderItem[]) {
  const patient = await d.patients.forTransaction(tx).get(patientId, true)
  requireFact(patient?.active && patient.id === patientId, 'PATIENT_UNAVAILABLE')
  const state = await d.windows.current(tx, true)
  requireFact(!state.recovery, 'RECOVERY_REQUIRED')
  const { policy, version } = await d.configuration.configuration(tx)
  requireFact(policy && version === state.configVersion, 'POLICY_UNAVAILABLE')
  const history = await d.usage.history(tx, patientId)
  requireFact(history.patientId === patientId, 'HISTORY_MISMATCH')
  return evaluateOrder(
    { ...history, reviewRequired: history.reviewRequired || patient.historyReviewRequired },
    items,
    policy,
    state.now
  )
}

export class GetMethodEligibility {
  constructor(private readonly d: UsageDependencies) {}
  execute(actor: string, patientId: string, procedureIds: readonly string[]) {
    return this.d.uow.run(async (tx) => {
      await this.d.security.require(tx, actor, 'patients:read')
      const items = Array.from(new Set(procedureIds), (procedureId) => ({
        procedureId,
        orderItemId: 'preview/' + procedureId
      }))
      const results = await lockedEligibility(this.d, tx, patientId, items)
      requireFact(results.length === items.length, 'HISTORY_MISMATCH')
      return results.map((result) => ({ ...result, blockedUntil: result.allowed ? null : result.returnEligibleAt }))
    })
  }
}
