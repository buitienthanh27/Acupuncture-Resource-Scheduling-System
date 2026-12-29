import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { BookEntry, DraftStatus } from '../../../domain/clinical/order-draft.js'

type Content = { before: BookEntry; entry: BookEntry; reason?: string; configVersion: number }
export type DraftRevision = {
  visitId: string
  examId: string
  version: number
  doctorId: string
  recipientId: string
  actorId: string
  status: DraftStatus
  content: Content
}
export interface DraftStore {
  current(tx: Tx, id: string): Promise<(DraftRevision & { doctor: string; recipient: string; at: number }) | null>
  append(tx: Tx, row: DraftRevision): Promise<void>
  pending(
    tx: Tx,
    recipient: string
  ): Promise<{ visitId: string; patientName: string; patientCode: string; version: number; visitVersion: number }[]>
}
