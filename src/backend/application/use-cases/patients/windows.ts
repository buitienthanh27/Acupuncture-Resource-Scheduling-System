import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { IntakeSnapshot } from '../../contracts/resources.js'
import { extension, requireFact } from '../../../domain/clinical/intake.js'
import type { Identity, IntakeDependencies } from '../../ports/clinical/intake.js'

interface GateRequest {
  windowKey: string
}
type Change = { action: 'OPEN' | 'PAUSED' | 'REVOKE' } | { action: 'EXTEND'; until: number }
function summary(s: IntakeSnapshot, gate: 'OPEN' | 'PAUSED') {
  return {
    windowKey: s.key,
    start: s.start,
    cutoff: s.cutoff,
    end: s.end,
    gate,
    until: s.extension?.until ?? null,
    approvedBy: s.extension?.approvedBy ?? null
  }
}

async function update(d: IntakeDependencies, user: Identity, windowKey: string, change: Change) {
  const permission = change.action === 'OPEN' || change.action === 'PAUSED' ? 'intake:gate' : 'intake:extend'
  const operation = 'INTAKE_' + change.action
  const action = { ...user, operation, payload: { windowKey, ...change } }
  requireFact(user.actor && user.reason.trim() && user.key, 'INVALID_COMMAND')
  const result = await d.uow.run(async (tx: Tx) => {
    await d.security.require(tx, user.actor, permission)
    const initial = await d.windows.current(tx, false)
    requireFact(!initial.recovery && initial.epoch === user.epoch, 'RECOVERY_REQUIRED')
    const replay = await d.security.claim(tx, action)
    if (replay) return { receipt: replay, changed: false }
    const w = await d.windows.lockedWindow(tx, user.actor)
    requireFact(!w.recovery && w.epoch === user.epoch, 'RECOVERY_REQUIRED')
    requireFact(w.snapshot.key === windowKey && w.configVersion === user.expectedConfigVersion, 'STALE_REVISION')
    requireFact(w.opened || change.action === 'OPEN', 'INTAKE_CLOSED')
    await d.security.require(tx, user.actor, permission)
    const snapshot = { ...w.snapshot }
    let gate = w.gate
    if (change.action === 'EXTEND') {
      snapshot.extension = extension(
        { ...snapshot, gate, recovery: w.recovery },
        w.now,
        change.until,
        user.actor,
        user.reason
      )
    } else if (change.action === 'REVOKE') {
      requireFact(snapshot.extension, 'NO_EXTENSION')
      delete snapshot.extension
    } else gate = change.action
    await d.windows.saveWindow(tx, snapshot, gate)
    const value = summary(snapshot, gate)
    const receipt = { value, pending: false, ...(await d.revisions.advance(tx, user.actor, true)) }
    await d.security.record(tx, {
      actor: user.actor,
      reason: user.reason,
      event: operation,
      at: w.now,
      entityType: 'intake',
      entity: windowKey,
      before: w.opened ? summary(w.snapshot, w.gate) : null,
      after: value
    })
    await d.security.remember(tx, action, receipt)
    return { receipt, changed: true }
  })
  if (result.changed) {
    try {
      d.publish({ operation, epoch: user.epoch, revision: result.receipt.revision })
    } catch {
      d.notifyFailure()
    }
  }
  return result.receipt
}

export class ToggleIntakeGate {
  constructor(private readonly d: IntakeDependencies) {}
  execute(user: Identity, input: GateRequest & { gate: 'OPEN' | 'PAUSED' }) {
    return update(this.d, user, input.windowKey, { action: input.gate })
  }
}
export class ExtendIntake {
  constructor(private readonly d: IntakeDependencies) {}
  execute(user: Identity, input: GateRequest & { until: number }) {
    return update(this.d, user, input.windowKey, { action: 'EXTEND', until: input.until })
  }
}
export class RevokeIntake {
  constructor(private readonly d: IntakeDependencies) {}
  execute(user: Identity, input: GateRequest) {
    return update(this.d, user, input.windowKey, { action: 'REVOKE' })
  }
}
