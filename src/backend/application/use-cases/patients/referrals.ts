import { requireFact } from '../../../domain/clinical/intake.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { Desk, ReferralActor, ReferralInput, ReferralViewer, Assignment } from '../../contracts/referrals.js'
import type { ReferralDependencies } from '../../ports/clinical/referrals.js'

export class ReadReferralTargets {
  constructor(private readonly deps: ReferralDependencies) {}
  async execute(tx: Tx, actor: ReferralViewer) {
    const desk = actor.position === 'DISPATCH' ? 'GUIDE' : 'RECORDS'
    requireFact(desk === 'GUIDE' || (actor.position === 'RECORDS' && actor.mayCompleteRecord), 'FORBIDDEN')
    const { epoch, configVersion, dedicatedRecords } = await this.deps.state(tx, false)
    requireFact(desk !== 'RECORDS' || dedicatedRecords !== false, 'FORBIDDEN')
    const recipients = await this.deps.candidates(tx, desk)
    const assignments = desk === 'GUIDE' ? await this.deps.clinical.assignments(tx) : []
    const targets = recipients
      .filter((r) => desk === 'GUIDE' || r.id !== actor.accountId)
      .map((person) => ({
        ...person,
        ...(desk === 'GUIDE'
          ? { inProgress: assignments.filter((a) => a.recipientId === person.id && a.status === 'IN_PROGRESS').length }
          : {})
      }))
    return { desk, epoch, configVersion, targets, assignments }
  }
}

export class ChangeReferral {
  constructor(private readonly deps: ReferralDependencies) {}
  async execute(tx: Tx, actor: ReferralActor, input: ReferralInput) {
    const d = this.deps
    const desk: Desk = input.action === 'TRANSFER_RECORD' ? 'RECORDS' : 'GUIDE'
    const dispatch = input.action === 'ASSIGN_GUIDE'
    requireFact(
      desk === 'RECORDS'
        ? actor.position === 'RECORDS' && actor.mayCompleteRecord
        : actor.position === (dispatch ? 'DISPATCH' : 'GUIDE'),
      'FORBIDDEN'
    )
    const state = await d.state(tx, true)
    requireFact(desk !== 'RECORDS' || state.dedicatedRecords !== false, 'FORBIDDEN')
    requireFact(!state.recovery && state.epoch === input.expectedRecoveryEpoch, 'STALE_REVISION')
    const row = await d.clinical.lock(tx, input.visitId, desk)
    requireFact(row, 'WORK_NOT_FOUND')
    const previous = row.assignment
    if (!dispatch)
      requireFact(
        previous && previous.recipientId === actor.accountId && previous.id === input.current?.id,
        'WORK_NOT_FOUND'
      )
    const prior = await d.claim(tx, actor, input)
    if (prior) return { changed: false, receipt: prior }
    requireFact(
      state.configVersion === input.expectedConfigVersion &&
        row.visitVersion === input.visitVersion &&
        (previous === null
          ? input.current === null
          : previous.id === input.current?.id &&
            previous.version === input.current.version &&
            previous.status !== 'DONE' &&
            previous.status !== 'CANCELLED'),
      'STALE_REVISION'
    )
    let after: Assignment
    if (input.action === 'ASSIGN_GUIDE' || input.action === 'TRANSFER_RECORD') {
      requireFact(previous?.recipientId !== input.recipientId, 'STALE_REVISION')
      const targets = await d.candidates(tx, desk, input.recipientId)
      requireFact(
        targets.some((t) => t.id === input.recipientId),
        'RECIPIENT_UNAVAILABLE'
      )
      if (previous) await d.clinical.close(tx, previous, 'CANCELLED')
      after = await d.clinical.assign(tx, input.visitId, desk, input.recipientId, actor.accountId)
    } else {
      const start = input.action === 'START_GUIDE'
      requireFact(previous && previous.status === (start ? 'ASSIGNED' : 'IN_PROGRESS'), 'STALE_REVISION')
      if (start)
        requireFact(
          (await d.candidates(tx, desk, actor.accountId)).some((t) => t.id === actor.accountId),
          'RECIPIENT_UNAVAILABLE'
        )
      after = { ...previous, status: start ? 'IN_PROGRESS' : 'DONE', version: previous.version + 1 }
      await d.clinical.close(tx, previous, start ? 'IN_PROGRESS' : 'DONE')
    }
    return { changed: true, receipt: await d.finish(tx, actor, input, previous, after, state.now) }
  }
}
