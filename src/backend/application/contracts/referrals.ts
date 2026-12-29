import type { WorkViewer } from './worklist.js'

export type Desk = 'GUIDE' | 'RECORDS'
export type Recipient = { id: string; name: string }
export interface ReferralViewer extends WorkViewer {
  mayCompleteRecord: boolean
}
export type ReferralActor = ReferralViewer & { stationId: string }
export type Assignment = {
  id: string
  version: number
  recipientId: string
  visitId: string
  status: 'ASSIGNED' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED'
}
export type ReferralInput = {
  key: string
  visitId: string
  visitVersion: number
  expectedRecoveryEpoch: string
  expectedConfigVersion: number
} & (
  | { action: 'ASSIGN_GUIDE'; recipientId: string; current: { id: string; version: number } | null }
  | { action: 'TRANSFER_RECORD'; recipientId: string; current: { id: string; version: number } }
  | { action: 'START_GUIDE' | 'FINISH_GUIDE'; current: { id: string; version: number } }
)
export interface RecipientDirectory {
  candidates(desk: Desk | 'DOCTOR', targetId?: string): Promise<(Recipient & { employeeId: string | null })[]>
}

export interface RecordDeskJobs<Tx> {
  previewRecords(tx: Tx): Promise<{ visitId: string; id: string; version: number; code: string; recipientId: string }[]>
  openRecords(tx: Tx): Promise<Assignment[]>
  transferRecord(tx: Tx, previous: Assignment, recipient: string, by: string): Promise<Assignment>
}
