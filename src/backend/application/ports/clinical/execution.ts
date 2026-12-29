import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { Treatment } from '../../../domain/clinical/execution.js'
import type { Hold } from '../../../domain/scheduling/model.js'

export interface Range {
  id: string
  resource: string
  kind: 'MACHINE' | 'STAFF_DIRECT' | 'BED'
  phase: 'ACTUAL' | 'PLANNED'
  step: string | null
  move: string | null
  start: number
  end: number | null
  workEnd: number | null
  released: boolean
}
export interface RecordOfCare extends Treatment {
  ranges: Range[]
  plannedEnd?: number
  plannedRelease?: number
}
export type InvalidateDaily = (
  tx: Tx,
  actor: string,
  dates: string[],
  revision: string,
  sessionId: string,
  at: number
) => Promise<void>
export interface ClosedPart {
  id: string
  version: number
  visit: string
  bed: string
  code: string
  name: string
  stepId: string
  method: string
  kind: string
  segmentId: string
  start: number
  end: number
  employeeId: string
}
export type ExecutionFact = { employeeId: string; start: number; end: number; segmentId: string }
export type ExecutionAmendment = {
  visitId: string
  stepId: string
  sessionId: string
  actor: string
  reason: string
  at: number
  previous: ExecutionFact
  corrected: ExecutionFact
  evidence: string
  dates: string[]
}
export interface ExecutionStore {
  queueRecordReview(tx: Tx, change: ExecutionAmendment): Promise<void>
  closed(tx: Tx, term: string): Promise<ClosedPart[]>
  load(tx: Tx, id: string, lock: boolean): Promise<RecordOfCare>
  history(tx: Tx, exclude: string, from: number): Promise<Hold[]>
  save(tx: Tx, original: RecordOfCare, updated: RecordOfCare, actor: string, now: number, reason: string): Promise<void>
}
