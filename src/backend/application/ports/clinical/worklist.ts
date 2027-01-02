import type { TransactionContext } from '../../../domain/shared/transaction-context.js'
import type { WorkFilter, WorkItem, WorkViewer } from '../../contracts/worklist.js'

// Never serialize the assignment key or raw persistence data to a workstation.
export interface Candidate extends Omit<WorkItem, 'next'> {
  assignee: string | null
  unconfirmed?: boolean
  closedCourse?: boolean
  recordReview?:
    'WAITING' | 'ANSWERED' | 'VERIFIED' | 'PAPER_WAITING' | 'PAPER_REVIEW' | 'EXECUTION_REVIEW' | 'DELIVERY' | null
}
export interface WorklistReader {
  read(tx: TransactionContext, viewer: WorkViewer, filter: WorkFilter): Promise<Candidate[]>
}
