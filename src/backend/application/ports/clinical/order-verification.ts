import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { VerificationKind } from '../../contracts/clinical-flow.js'
import type { FlowVisit } from './flow.js'

export interface PendingVerification {
  id: string
  visitId: string
  kind: VerificationKind
  source: string
  version: number
  requestedBy: string
  requestedAt: number
}
export interface OrderVerificationStore {
  current(tx: Tx, visitId: string): Promise<PendingVerification | null>
  get(tx: Tx, id: string): Promise<PendingVerification | null>
  pending(tx: Tx): Promise<(PendingVerification & { patientName: string; patientCode: string })[]>
  open(tx: Tx, v: FlowVisit, input: PendingVerification): Promise<void>
  requireExam(tx: Tx, v: FlowVisit, examId: string): Promise<void>
  releaseUnusedExam(tx: Tx, v: FlowVisit): Promise<void>
  finish(
    tx: Tx,
    r: PendingVerification,
    actor: string,
    outcome: 'REUSE' | 'SIGN' | 'EXAM' | 'CANCELLED',
    reason: string,
    at: number
  ): Promise<void>
}
