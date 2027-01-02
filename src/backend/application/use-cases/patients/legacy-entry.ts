import { requireFact as check } from '../../../domain/clinical/intake.js'
import { dayNumber } from '../../../domain/shared/clinic-date.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type {
  EntryReceipt,
  LegacyEntryDependencies,
  LegacyItem,
  LegacyTarget
} from '../../ports/clinical/legacy-entry.js'

export interface ConfirmLegacyEntry extends LegacyTarget, LegacyItem {
  key: string
  expectedRecoveryEpoch: string
  expectedConfigVersion: number
  compared: boolean
}

function sameTarget(a: LegacyTarget, b: LegacyTarget) {
  return a.patientId === b.patientId && a.courseId === b.courseId && a.visitId === b.visitId && a.day === b.day
}

function itemKey(item: LegacyItem) {
  return JSON.stringify([item.sourceId, item.field])
}

// W9 is a manual attestation. Neither reading a field nor using the clipboard is a write.
export class LegacyEntry<Session = string> {
  constructor(private readonly deps: LegacyEntryDependencies<Session>) {}

  private async snapshot(tx: Tx, session: Session, input: LegacyTarget, lock: boolean) {
    const { patientId, courseId, visitId, day } = input
    dayNumber(day)
    check(patientId && courseId && visitId, 'INVALID_DATA')
    const target = { patientId, courseId, visitId, day }
    const access = await this.deps.access(tx, session, target, lock)
    check(access && access.readable.length && (!lock || access.confirmable.length), 'FORBIDDEN')
    const source = await this.deps.source(tx, target, lock, access)
    check(source && sameTarget(source, target), 'WORK_NOT_FOUND')
    const receipts = new Map<string, EntryReceipt>()
    for (const row of await this.deps.latest(tx, target, access.epoch)) {
      check(sameTarget(row, target) && row.epoch === access.epoch && !receipts.has(itemKey(row)), 'STALE_REVISION')
      receipts.set(itemKey(row), row)
    }
    const withdrawn = new Map(source.withdrawn?.map((row) => [row.sourceId, row.revision]))
    const removed = [...receipts.values()].flatMap(({ sourceId, field }) => {
      const revision = withdrawn.get(sourceId)
      return revision ? [{ sourceId, field, revision, value: null }] : []
    })
    const seen = new Set<string>()
    // Handover context combines two independently versioned fields. It is not a field or a receipt.
    const intervals = new Map<string, { start: number; end: number; employee?: string }[]>()
    const items = [...source.items, ...removed]
      .filter((item) => access.readable.includes(item.field))
      .map((item) => {
        const key = itemKey(item)
        check(item.sourceId && item.revision && !seen.has(key), 'STALE_REVISION')
        seen.add(key)
        const last = receipts.get(key)
        const status: 'PENDING' | 'CONFIRMED' | 'RECHECK' = !last
          ? 'PENDING'
          : last.revision === item.revision
            ? 'CONFIRMED'
            : 'RECHECK'
        if (!lock && item.field === 'time' && 'intervals' in item && item.intervals) {
          intervals.set(
            item.sourceId,
            item.intervals.map(({ start, end, employee }) => ({
              start,
              end,
              ...(employee && access.readable.includes('employee') ? { employee } : {})
            }))
          )
        }
        return {
          sourceId: item.sourceId,
          field: item.field,
          revision: item.revision,
          value: item.value,
          canConfirm: access.confirmable.includes(item.field),
          status,
          last
        }
      })
    return { access, target, items, intervals }
  }

  list(session: Session, target: LegacyTarget) {
    return this.deps.read((tx) => this.listIn(tx, session, target))
  }

  async listIn(tx: Tx, session: Session, target: LegacyTarget) {
    const view = await this.snapshot(tx, session, target, false)
    return {
      ...view.target,
      epoch: view.access.epoch,
      configVersion: view.access.configVersion,
      items: view.items,
      ...(view.intervals.size ? { intervals: Object.fromEntries(view.intervals) } : {})
    }
  }

  async confirm(session: Session, input: ConfirmLegacyEntry) {
    const result = await this.deps.uow.run((tx) => this.confirmIn(tx, session, input))
    if (result.changed) this.deps.invalidate()
    return result.receipt
  }

  // For workstation requests the session owns the transaction and publishes only after commit.
  async confirmIn(tx: Tx, session: Session, input: ConfirmLegacyEntry) {
    check(input.compared === true && input.key.trim(), 'INVALID_DATA')
    const { target, access, items } = await this.snapshot(tx, session, input, true)
    const { actorId, position, epoch, configVersion, now } = access
    const current = items.find((item) => itemKey(item) === itemKey(input))
    check(current?.canConfirm, 'FORBIDDEN')
    check(
      input.expectedRecoveryEpoch === epoch &&
        input.expectedConfigVersion === configVersion &&
        input.revision === current.revision,
      'STALE_REVISION'
    )
    // Only bind server-resolved identity and source metadata to the idempotency key.
    const identity = {
      ...target,
      actorId,
      position,
      epoch,
      sourceId: current.sourceId,
      field: current.field,
      revision: current.revision
    }
    const request = { ...identity, key: input.key, configVersion }
    const previous = await this.deps.claim(tx, request)
    if (previous) {
      check(
        previous.epoch === epoch &&
          sameTarget(previous, target) &&
          itemKey(previous) === itemKey(current) &&
          previous.revision === current.revision,
        'IDEMPOTENCY_KEY_REUSED'
      )
      check(current.status === 'CONFIRMED', 'STALE_REVISION')
      return { receipt: previous, changed: false }
    }
    if (current.status === 'CONFIRMED' && current.last) {
      // A second desk receives the original receipt. Bind its key without changing the first operator.
      await this.deps.remember(tx, request, current.last)
      return { receipt: current.last, changed: false }
    }
    // Project trusted metadata only. Never persist field values, clipboard data or the request body.
    const receipt: EntryReceipt = { ...identity, recordedAt: now }
    await this.deps.append(tx, receipt)
    await this.deps.audit(tx, receipt)
    await this.deps.remember(tx, request, receipt)
    return { receipt, changed: true }
  }
}
