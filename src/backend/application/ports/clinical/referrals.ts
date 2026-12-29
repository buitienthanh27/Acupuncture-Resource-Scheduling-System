import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { Assignment, Desk, Recipient, ReferralActor, ReferralInput } from '../../contracts/referrals.js'
import type { VisitReceipt } from '../../contracts/worklist.js'

export interface ReferralRepository {
  assignments(tx: Tx): Promise<Assignment[]>
  lock(tx: Tx, visitId: string, desk: Desk): Promise<{ visitVersion: number; assignment: Assignment | null } | null>
  close(tx: Tx, assignment: Assignment, status: 'CANCELLED' | 'IN_PROGRESS' | 'DONE'): Promise<void>
  assign(tx: Tx, visitId: string, desk: Desk, recipient: string, by: string): Promise<Assignment>
}
export interface ReferralDependencies {
  clinical: ReferralRepository
  candidates(tx: Tx, desk: Desk, target?: string): Promise<Recipient[]>
  state(
    tx: Tx,
    lock: boolean
  ): Promise<{ epoch: string; configVersion: number; recovery: boolean; now: number; dedicatedRecords?: boolean }>
  claim(tx: Tx, actor: ReferralActor, input: ReferralInput): Promise<VisitReceipt | null>
  finish(
    tx: Tx,
    actor: ReferralActor,
    input: ReferralInput,
    before: Assignment | null,
    after: Assignment,
    now: number
  ): Promise<VisitReceipt>
}
