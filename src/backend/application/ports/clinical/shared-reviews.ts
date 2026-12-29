import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { recordCategoryDecision } from '../../../domain/clinical/category-review.js'
import type { ClinicalReview } from '../../../domain/clinical/history.js'
import type { OrderDraft } from '../../contracts/clinical-flow.js'

export type SharedDecisions = {
  category: ReturnType<typeof recordCategoryDecision> | null
  diagnosis: ClinicalReview | null
}
export interface SharedReview extends SharedDecisions {
  id: string
  visitId: string
  submittedBy: string
  at: number
  version: number
  digest: string
  draft: OrderDraft
  context: {
    examinerId: string
    categoryFrom: string | null
    categoryTo: string | null
    lastCode: string | null
    code: string
    consecutive: number
  }
  note: string | null
  response: string | null
  needsCategory: boolean
  needsDiagnosis: boolean
  status: 'OPEN' | 'RETURNED' | 'DECLINED' | 'USED' | 'SUPERSEDED' | 'DEPARTED'
}
export interface SharedReviewStore {
  current(tx: Tx, visitId: string): Promise<SharedReview | null>
  get(tx: Tx, id: string): Promise<SharedReview | null>
  pending(
    tx: Tx,
    category: boolean,
    diagnosis: boolean
  ): Promise<(SharedReview & { patientName: string; patientCode: string })[]>
  insert(tx: Tx, row: SharedReview): Promise<void>
  update(tx: Tx, row: SharedReview): Promise<void>
}
