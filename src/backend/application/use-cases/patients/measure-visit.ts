import { requireFact } from '../../../domain/clinical/intake.js'
import { confirmMeasurement } from '../../../domain/clinical/screening.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { MeasurementActor, MeasurementCommand } from '../../contracts/worklist.js'
import type { MeasurementDependencies } from '../../ports/clinical/measurement.js'

export class ConfirmVisitMeasurement {
  constructor(private readonly deps: MeasurementDependencies) {}
  async execute(tx: Tx, actor: MeasurementActor, input: MeasurementCommand) {
    const d = this.deps
    requireFact(actor.canMeasure && actor.employeeId, 'FORBIDDEN')
    const state = await d.state(tx)
    requireFact(!state.recovery && input.expectedRecoveryEpoch === state.epoch, 'STALE_REVISION')
    // Lock the actual assignment and the visit before returning even a prior receipt.
    const window = state.snapshot
    const current = window && window.start <= state.now && state.now < window.end ? window.key : null
    const visit = await d.clinical.lock(tx, actor, input.visitId, current)
    requireFact(visit && visit.id === input.visitId, 'WORK_NOT_FOUND')
    const prior = await d.claim(tx, actor, input)
    if (prior) return { receipt: prior, changed: false }
    requireFact(
      visit.version === input.version && state.configVersion === input.expectedConfigVersion,
      'STALE_REVISION'
    )
    requireFact(!visit.measured, 'ALREADY_MEASURED')
    const value = confirmMeasurement(visit, actor, input.measuredAt ?? state.now, state.now, input)
    await d.clinical.save(tx, value, visit.version, input.reviewRequired)
    const updated = await d.advance(tx, actor.accountId)
    const receipt = {
      ...updated,
      pending: false,
      value: { visitId: visit.id, version: visit.version + 1, measured: true }
    }
    await d.audit(tx, actor, visit.id, visit.version + 1, state.now, input.reviewRequired)
    await d.remember(tx, actor, input, receipt)
    return { receipt, changed: true }
  }
}
