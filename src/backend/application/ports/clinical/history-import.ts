import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { HistoryCatalog, HistoricalOption, EmployeeInfo } from '../../contracts/resources.js'
import type { PastVisit } from '../../../domain/clinical/history-import.js'
import type { InvalidateDaily } from './execution.js'
import type { OrderDependencies } from './orders.js'
import type { Course } from '../../../domain/clinical/intake.js'

export interface SourceCourse extends Course {
  ref: string | null
  number: number
  source: string | null
}
export interface TargetHistory {
  externalConflict?: boolean
  person: { id: string; version: number; name: string; active: boolean; review: boolean } | null
  courses: SourceCourse[]
  loaded: { key: string; hash: string; primaryId: string; employeeId: string; packageId: string; courseId: string }[]
  visits: {
    id: string
    version: number
    state: string
    code: string | null
    start: number | null
    end: number | null
    paper: boolean
  }[]
  methods: { id: string; count: number; last: number }[]
}
export interface VerifiedMapping {
  employeeId: string
  data: { id: string; row: number; status: 'ACTIVE' | 'COMPLETED'; courseId: string | null }[]
  steps: { row: number; employeeId: string }[]
}
export interface Evidence {
  actor: string
  at: number
  after: VerifiedMapping
}
export interface HistoryContext extends HistoryCatalog {
  employees: EmployeeInfo[]
}
export interface MappedVisit extends PastVisit {
  key: string
  fingerprint: string
  code: HistoricalOption
  mapped: {
    procedureId: string
    versionId: string
    version: number
    name: string
    participants: { employeeId: string; role: string }[]
  }[]
  duplicate: boolean
  primaryId: string
}
export interface WriteHistory {
  patientId: string
  newPerson: boolean
  internalCode: string
  name: string
  source: string
  visits: MappedVisit[]
  courses: {
    ref: string
    id: string
    number: number
    status: 'ACTIVE' | 'COMPLETED'
    pkg: HistoricalOption
    prior: number
    existing: boolean
  }[]
  verified: Evidence
  actor: string
  now: number
  paper?: { originalConfirmer: string; sessionId: string }
}
export interface ImportHistoryPort {
  inspect(tx: Tx, code: string, lock: boolean, checkExternal?: boolean): Promise<TargetHistory>
  save(tx: Tx, input: WriteHistory): Promise<void>
}
export interface ImportDependencies extends Pick<
  OrderDependencies,
  | 'security'
  | 'uid'
  | 'uow'
  | 'windows'
  | 'patients'
  | 'resources'
  | 'digest'
  | 'revisions'
  | 'publish'
  | 'notifyFailure'
> {
  reviewerId?: string | null
  position?: string
  invalidateDaily: InvalidateDaily
  history: ImportHistoryPort
  proof(tx: Tx, key: string): Promise<{ actor: string; at: number; after: unknown } | null>
}
