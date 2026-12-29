import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { recordCategoryDecision } from '../../../domain/clinical/category-review.js'
import type {
  ClinicalOption,
  DiagnosisCatalogPort,
  TemplateRef,
  TreatmentCatalogPort,
  TreatmentCatalog
} from '../../contracts/resources.js'
import type {
  ClinicalReview,
  DiagnosisFact,
  DiagnosisVisit,
  UsageHistory,
  evaluateOrder
} from '../../../domain/clinical/history.js'
import type { Visit } from '../../../domain/clinical/intake.js'
import type { DeskDependencies } from './desk.js'
import type { UsageHistoryPort } from './intake.js'

export interface Chart {
  diagnoses: (DiagnosisVisit & { catalogVersion: number | null; source: string | null; employeeId: string | null })[]
  current: DiagnosisFact | null
  history: UsageHistory
}
export type OrderProgram =
  | TreatmentCatalog['packages'][number]
  | {
      id: null
      version: 0
      sequence: 'FIXED'
      procedureIds: readonly string[]
      concurrentPairs?: never
    }
export interface SignedOrder {
  template?: TemplateRef
  secondaryDiagnoses?: readonly ClinicalOption[]
  orderScope?: { orderId: string; version: number; duration: 'VISIT' | 'COURSE' }
  resumeOrder?: { orderId: string; version: number }
  draftVersion?: number
  visit: Visit
  orderId: string
  total: number
  pkg: OrderProgram
  items: ApprovedItem[]
  primaryGroupId?: string
  overlapRuleId?: string
  categoryAssessment?: ReturnType<typeof recordCategoryDecision>
  runWithDirect?: Pair
  sequence: 'FIXED' | 'FLEXIBLE'
  policyVersion: number
  external: boolean
  diagnosis: DiagnosisFact
  code: ClinicalOption
  previousId: string | null
  review: ClinicalReview | null
}
export type DiagnosisRecord = Omit<DiagnosisFact, 'code'> & {
  version: number
  supersedesId: string | null
  historical: boolean
}
export interface ApprovedItem {
  procedureId: string
  procedureVersionId: string
  orderItemId: string
  requestedOrder: number
  method?: TreatmentCatalog['methods'][number]
  dependsOn?: string[]
}
export type Pair = [string, string]
export interface CurrentOrder {
  id: string
  version: number
  items: ApprovedItem[]
  started: string[]
  pairs: Pair[]
  pkg: SignedOrder['pkg']
  sequence: SignedOrder['sequence']
  evidence: {
    primaryGroupId?: string
    overlapRuleId?: string
    runWithDirect?: Pair
    historyChanged?: boolean
    policyVersion?: number
    trail?: unknown[]
  }
  code: ClinicalOption
  diagnosisId: string
  review: ClinicalReview | null
  ack: { courseId: string; visitId: string; courseVersion: number; completed: number; total: number } | null
}
export interface Amendment {
  version: number
  id: string
  visit: Visit
  items: ApprovedItem[]
  pairs: Pair[]
  actor: string
  at: number
  evidence: object
  code: ClinicalOption
  diagnosisId: string
  review: ClinicalReview | null
}
export interface OrderStore extends UsageHistoryPort {
  categoryOrigins(
    tx: Tx,
    patientId: string,
    courseId: string,
    now: number
  ): Promise<{ categoryId: string; confirmedAt: number | null; lastConfirmedAt: number | null }[]>
  recent(
    tx: Tx,
    patientId: string
  ): Promise<{ id: string; at: number; methods: string[]; staff: string[]; primary: string; outcome: string }[]>
  readOrder(tx: Tx, visitId: string, lock?: boolean): Promise<CurrentOrder | null>
  revise(tx: Tx, change: Amendment): Promise<void>
  diagnoses(tx: Tx, patientId: string): Promise<DiagnosisRecord[]>
  recordDiagnosis(tx: Tx, fact: DiagnosisFact, prior: string | null): Promise<void>
  progress(
    tx: Tx,
    patientId: string
  ): Promise<{ id: string; number: number; completed: number; total: number | null; version: number; status: string }[]>
  chart(tx: Tx, patientId: string): Promise<Chart>
  save(tx: Tx, order: SignedOrder): Promise<void>
}
export interface OrderEligibilityPort {
  (
    dependencies: OrderDependencies,
    tx: Tx,
    patientId: string,
    visitId: string,
    orderVersion: number,
    phase: 'COMMIT' | 'START',
    effectiveAt?: number
  ): Promise<ReturnType<typeof evaluateOrder>>
}
export interface OrderDependencies extends DeskDependencies {
  orders: OrderStore
  resources: DeskDependencies['resources'] & TreatmentCatalogPort<Tx> & DiagnosisCatalogPort<Tx>
  digest(data: string): string
}
