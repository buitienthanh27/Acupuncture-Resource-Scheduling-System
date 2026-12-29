import { DomainError } from '../../../domain/shared/domain-error.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { requireRecordRecipient } from '../../../domain/identity/positions.js'
import type { RecordDeskJobs } from '../../contracts/referrals.js'
import type { RecordResponsibility, SettingsStore } from '../../contracts/resources.js'
import type { WebDependencies } from '../../ports/workstations.js'
import { authenticated } from './accounts.js'
import { activePosition } from './web-sessions.js'

interface Handover {
  expectedRecoveryEpoch: string
  expectedConfigVersion: number
  confirmed: readonly { visitId: string; id: string; version: number; recipientId: string }[]
}

type Target = 'DOCTOR' | 'RECORDS'
type Candidates = (tx: Tx, position: Target) => Promise<{ id: string; name: string }[]>

// The operating state is always locked before the assignment set. Draft transcription is independent.
export class RecordDeskHandover {
  constructor(
    private readonly d: WebDependencies,
    private readonly settings: SettingsStore<Tx> & RecordResponsibility<Tx>,
    private readonly jobs: RecordDeskJobs<Tx>,
    private readonly candidates: Candidates
  ) {}
  preview(hash: string) {
    return this.d.uow.run(async (tx) => {
      await authenticated(this.d, this.d.scope.forTransaction(tx), hash, { permission: 'users:manage' })
      const state = await this.settings.read(tx, false)
      const dedicated = state.dedicated
      const jobs = await this.jobs.previewRecords(tx)
      const targets = await this.candidates(tx, dedicated ? 'DOCTOR' : 'RECORDS')
      const current = jobs.length ? await this.candidates(tx, dedicated ? 'RECORDS' : 'DOCTOR') : []
      const valid = new Set(current.map((t) => t.id))
      const pending = jobs.map(({ id, visitId, version, code, recipientId }) => ({
        id,
        visitId,
        version,
        code,
        missing: !valid.has(recipientId)
      }))
      return { version: state.version, epoch: state.epoch, dedicated, pending, targets, current }
    })
  }
  change(hash: string, key: string, input: Handover & { dedicated: boolean }) {
    return this.d.uow.run(async (tx) => {
      const state = await this.settings.read(tx, true)
      const store = this.d.scope.forTransaction(tx)
      const actor = await authenticated(this.d, store, hash, { permission: 'users:manage' })
      if (input.expectedRecoveryEpoch !== state.epoch) throw new DomainError('STALE_REVISION')
      const command = {
        actor: actor.id,
        epoch: state.epoch,
        key,
        operation: 'settings.record-desk',
        expectedConfigVersion: input.expectedConfigVersion,
        payload: input,
        reason: 'RECORD_DESK_CHANGED'
      }
      const prior = await store.claim(command)
      if (prior) return { changed: false, receipt: prior }
      const before = state.dedicated
      if (state.version !== input.expectedConfigVersion) throw new DomainError('STALE_REVISION')
      const count = await this.stage(tx, hash, input, input.dedicated, before === input.dedicated)
      const revision = await this.settings.setDedicated(tx, input.dedicated, actor.id)
      const value = { dedicated: input.dedicated, count }
      await store.audit(
        {
          actor: actor.id,
          event: 'WORKFLOW_SETTINGS_CHANGED',
          at: 0,
          reason: command.reason,
          before: { dedicated: before, version: state.version },
          after: { ...value, version: revision.configVersion }
        },
        actor.roles
      )
      const receipt = { ...revision, value, pending: false }
      await store.remember(command, receipt)
      return { changed: true, receipt }
    })
  }
  async stage(tx: Tx, hash: string, input: Handover, dedicated = false, repair = false) {
    const position = dedicated ? 'RECORDS' : 'DOCTOR'
    const store = this.d.scope.forTransaction(tx)
    const state = await this.settings.read(tx, true)
    const actor = await authenticated(this.d, store, hash, { permission: 'users:manage' })
    if (state.epoch !== input.expectedRecoveryEpoch || state.version !== input.expectedConfigVersion)
      throw new DomainError('STALE_REVISION')
    let pending = await this.jobs.openRecords(tx)
    // Later corrections can reopen a discharged chart whose original recipient no longer works at this desk.
    // Same-desk recovery is limited to those without a valid recipient. Never take over an eligible colleague's job.
    if (repair) {
      for (const id of [...new Set(pending.map((job) => job.recipientId))].sort()) await store.account('id', id)
      const valid = new Set((await this.candidates(tx, position)).map((person) => person.id))
      pending = pending.filter((job) => !valid.has(job.recipientId))
      if (!pending.length) throw new DomainError('STALE_REVISION')
    }
    const byVisit = new Map(input.confirmed.map((item) => [item.visitId, item]))
    if (byVisit.size !== pending.length || byVisit.size !== input.confirmed.length)
      throw new DomainError('RECORD_RECIPIENT_REQUIRED')
    for (const job of pending) {
      const item = byVisit.get(job.visitId)
      if (!item || job.id !== item.id || job.version !== item.version) throw new DomainError('STALE_REVISION')
    }
    // A grant at RECORDS is not a grant at DOCTOR, even for the same account.
    const devices = this.d.stations.forTransaction(tx)
    for (const id of [...new Set(input.confirmed.map((item) => item.recipientId))].sort()) {
      if (!id) throw new DomainError('RECORD_RECIPIENT_REQUIRED')
      const user = await store.account('id', id)
      if (!user?.active || user.limited || user.locked) throw new DomainError('RECORD_RECIPIENT_REQUIRED')
      const recipient = await activePosition(this.d, tx, { devices }, user, position)
      requireRecordRecipient(dedicated, recipient)
      if (recipient.actions && !recipient.actions.includes('READ_DETAIL'))
        throw new DomainError('RECORD_RECIPIENT_REQUIRED')
    }
    for (const before of pending) {
      const { recipientId } = byVisit.get(before.visitId)!
      const after = await this.jobs.transferRecord(tx, before, recipientId, actor.id)
      await store.audit(
        {
          actor: actor.id,
          event: 'TRANSFER_RECORD',
          entityType: 'visit',
          entity: before.visitId,
          reason: repair ? 'RECORD_RECIPIENT_REPLACED' : dedicated ? 'RECORD_DESK_ENABLED' : 'RECORD_DESK_DISABLED',
          at: 0,
          before,
          after: { ...after, position }
        },
        actor.roles
      )
    }
    return pending.length
  }
}
