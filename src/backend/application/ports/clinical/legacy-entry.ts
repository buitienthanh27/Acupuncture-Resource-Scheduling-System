import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { UnitOfWork } from '../../../domain/shared/unit-of-work.js'
import type { WorkPosition } from '../../contracts/worklist.js'

export interface LegacyTarget {
  patientId: string
  courseId: string
  visitId: string
  day: string
}

// One occurrence of a field, even when the same procedure is repeated on the same day.
export interface LegacyItem {
  sourceId: string
  field: string
  revision: string
}

export interface EntryReceipt extends LegacyTarget, LegacyItem {
  epoch: string
  actorId: string
  position: WorkPosition
  recordedAt: number
}

export interface LegacySource extends LegacyTarget {
  // A correction may move an occurrence off this day. Only previously attested items require removal.
  withdrawn?: readonly { sourceId: string; revision: string }[]
  // Increment the affected field's revision on correction. Retain an explicit null for a cleared value.
  items: readonly (LegacyItem & {
    value: string | null
    intervals?: readonly { start: number; end: number; employee?: string }[]
  })[]
}

export type EntryRequest = Omit<EntryReceipt, 'recordedAt'> & { key: string; configVersion: number }

export interface LegacyAccess {
  actorId: string
  position: WorkPosition
  epoch: string
  configVersion: number
  now: number
  readable: readonly string[]
  confirmable: readonly string[]
}

export interface LegacyEntryDependencies<Session = string> {
  uow: UnitOfWork
  read<T>(work: (tx: Tx) => Promise<T>): Promise<T>
  // Resolve the current session, position, station and assignment. Deny revoked or restricted sessions.
  // For writes, lock access and the target before reading the source and latest receipts.
  access(tx: Tx, session: Session, target: LegacyTarget, lock: boolean): Promise<LegacyAccess | null>
  source(tx: Tx, target: LegacyTarget, lock: boolean, access: LegacyAccess): Promise<LegacySource | null>
  latest(tx: Tx, target: LegacyTarget, epoch: string): Promise<readonly EntryReceipt[]>
  // Serialize requests by actor/key, and confirmations by target/source/field/revision.
  claim(tx: Tx, request: EntryRequest): Promise<EntryReceipt | null>
  append(tx: Tx, receipt: EntryReceipt): Promise<void>
  audit(tx: Tx, receipt: EntryReceipt): Promise<void>
  remember(tx: Tx, request: EntryRequest, receipt: EntryReceipt): Promise<void>
  invalidate(): void
}
