import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'

export type ImageChange = 'ADD' | 'REPLACE' | 'DELETE'
export type ImageAction = ImageChange | 'VIEW' | 'THUMBNAIL' | 'HISTORY'
export type ImageGrant = ImageChange | 'VIEW' | 'FULL_NUMBER' | 'HISTORY'
export interface ImageHistory {
  patientId: string
  version: number
  action: ImageChange
  actor: string
  at: number
  reason: string | null
}
export interface ImageAccess {
  accountId: string
  patientId: string
  patientVersion: number
  stationId: string
  position: string
  grants: readonly ImageGrant[]
  now: number
  // Null until retention and processing for this patient are authorized.
  policy: { maxBytes: number; retainUntil: number } | null
}

export interface PatientImages {
  // Resolve a live session, station, patient scope and policy inside the current transaction.
  authorize(tx: Tx, session: string, patientId: string): Promise<ImageAccess | null>
  // A tombstone keeps the last version after deletion. No blob is read here.
  lock(tx: Tx, patientId: string): Promise<{ version: number; expiresAt: number | null }>
  load(
    tx: Tx,
    patientId: string,
    version: number,
    size: 'VIEW' | 'THUMBNAIL'
  ): Promise<{
    patientId: string
    version: number
    size: 'VIEW' | 'THUMBNAIL'
    bytes: Uint8Array
  } | null>
  // Decode, verify allowed type and limits, strip metadata and prepare both renditions.
  sanitize(input: Uint8Array, maxBytes: number): Promise<{ original: Uint8Array; thumbnail: Uint8Array } | null>
  // Compare and advance the version. Replacement or deletion removes both old renditions.
  write(
    tx: Tx,
    patientId: string,
    previous: number,
    value: {
      original: Uint8Array
      thumbnail: Uint8Array
      expiresAt: number
    } | null
  ): Promise<boolean>
  history(tx: Tx, patientId: string): Promise<readonly ImageHistory[]>
  log(tx: Tx, entry: Omit<ImageHistory, 'action'> & { action: ImageAction; stationId: string }): Promise<void>
}
