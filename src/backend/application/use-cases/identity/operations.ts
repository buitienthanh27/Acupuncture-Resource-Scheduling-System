import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { UnitOfWork } from '../../../domain/shared/unit-of-work.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import { operationalStatus, type Sample, type Channel } from '../../../domain/identity/operations.js'
import type { TransactionSecurity } from './security.js'

type Config = {
  configVersion: number
  datasetId: string
  now: number
  epoch: string
  backupMinFreeGb: number | null
  backupConfigVersion: number
  revision: string
}
export type OpsDependencies = {
  uow: UnitOfWork
  security: Pick<TransactionSecurity, 'require' | 'claim' | 'record' | 'remember'>
  state(tx: Tx, lock: boolean): Promise<Config>
  threshold(tx: Tx, gb: number, version: number): Promise<void>
  acknowledged(tx: Tx, epoch: string, channel: Channel, since: number): Promise<boolean>
  reader: { read(dataset: string, epoch: string, now: number): Promise<Sample | null> }
}
export class ReadOperationalStatus {
  constructor(private readonly d: OpsDependencies) {}
  async execute(actor: string) {
    const d = this.d
    const initial = await d.uow.run(async (tx) => {
      await d.security.require(tx, actor, 'ops:status:read')
      return d.state(tx, false)
    })
    const sample = await d.reader.read(initial.datasetId, initial.epoch, initial.now)
    return d.uow.run(async (tx) => {
      await d.security.require(tx, actor, 'ops:status:read')
      const state = await d.state(tx, false)
      if (initial.epoch !== state.epoch || initial.datasetId !== state.datasetId)
        throw new DomainError('STALE_REVISION')
      if (sample)
        for (const [key, i] of Object.entries(sample.incidents)) {
          if (i?.sent && !i.acknowledged)
            i.acknowledged = await d.acknowledged(tx, state.epoch, key as Channel, i.since)
        }
      return operationalStatus(state.now, state.epoch, state.backupMinFreeGb, state.backupConfigVersion, sample)
    })
  }
}
export class SetBackupThreshold {
  constructor(private readonly d: OpsDependencies) {}
  async execute(
    actor: string,
    key: string,
    input: { minimumFreeGB: number; expectedBackupConfigVersion: number; epoch: string; reason: string }
  ) {
    const d = this.d
    return d.uow.run(async (tx) => {
      await d.security.require(tx, actor, 'ops:backup-configure')
      const state = await d.state(tx, true)
      if (input.epoch !== state.epoch) throw new DomainError('STALE_REVISION')
      const version = input.expectedBackupConfigVersion,
        gb = input.minimumFreeGB
      const command = {
        key,
        epoch: input.epoch,
        actor,
        operation: 'BACKUP_THRESHOLD',
        reason: input.reason,
        payload: { gb },
        expectedConfigVersion: version
      }
      const existing = await d.security.claim(tx, command)
      if (existing) return existing.value
      if (version !== state.backupConfigVersion) throw new DomainError('STALE_REVISION')
      if (!Number.isSafeInteger(gb) || gb <= 0 || !input.reason.trim()) throw new DomainError('INVALID_DATA')
      await d.threshold(tx, gb, version)
      const value = { minimumFreeGB: gb, version: version + 1 }
      await d.security.record(tx, {
        actor,
        at: state.now,
        event: command.operation,
        reason: input.reason,
        before: { version, minimumFreeGB: state.backupMinFreeGb },
        after: value
      })
      await d.security.remember(tx, command, {
        value,
        configVersion: value.version,
        revision: state.revision,
        pending: false
      })
      return value
    })
  }
}

export class AcknowledgeIncident {
  constructor(private readonly d: OpsDependencies) {}
  async execute(actor: string, key: string, input: { epoch: string; channel: Channel; since: number }) {
    const d = this.d
    return d.uow.run(async (tx) => {
      await d.security.require(tx, actor, 'ops:backup-configure')
      const s = await d.state(tx, true)
      if (s.epoch !== input.epoch) throw new DomainError('STALE_REVISION')
      const command = {
        key,
        epoch: input.epoch,
        actor,
        operation: 'OPS_ACKNOWLEDGED',
        reason: 'Nhận xử lý sự cố',
        payload: input,
        expectedConfigVersion: 0
      }
      const existing = await d.security.claim(tx, command)
      if (existing) return existing.value
      const sample = await d.reader.read(s.datasetId, s.epoch, s.now)
      const incident = operationalStatus(s.now, s.epoch, s.backupMinFreeGb, s.backupConfigVersion, sample).incidents[
        input.channel
      ]
      if (
        !incident?.sent ||
        incident.since !== input.since ||
        incident.acknowledged ||
        (await d.acknowledged(tx, s.epoch, input.channel, input.since))
      )
        throw new DomainError('STALE_REVISION')
      await d.security.record(tx, {
        actor,
        at: s.now,
        event: command.operation,
        reason: command.reason,
        before: null,
        after: { epoch: s.epoch, code: input.channel, start: incident.since }
      })
      const value = { acknowledged: true }
      await d.security.remember(tx, command, {
        value,
        configVersion: s.configVersion,
        revision: s.revision,
        pending: false
      })
      return value
    })
  }
}
