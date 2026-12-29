import type { TransactionContext as Tx } from '../../domain/shared/transaction-context.js'
import type { UnitOfWork } from '../../domain/shared/unit-of-work.js'
export interface RestoreMarker {
  epoch: string
  datasetId: string
  startedAt: number
  point: number
}
export interface RecoveryEvidence {
  startedAt?: number
  point?: number
  key?: string
  digest?: string
  match?: boolean
  epoch?: string
  datasetId?: string
}
export interface RestoredAccount {
  id: string
  name: string
  roles: string[]
  access?: {
    username: string
    employeeId: string | null
    employee: string | null
    inactive: boolean
    positions: {
      position: string
      employeeId: string | null
      medical: boolean
      grants: string[]
      template: string | null
      templateId: string | null
      version: number | null
      active: boolean | null
      actions: string[]
    }[]
  }
}
export interface RecoveryDependencies {
  uow: UnitOfWork
  digest(value: string): string
  state(
    tx: Tx,
    lock: boolean
  ): Promise<{ datasetId: string; epoch: string; now: number; revision: string; recovery: boolean }>
  verify(tx: Tx): Promise<{ id: string; owner: boolean }>
  resources: {
    stations(tx: Tx): Promise<{ id: string; kind: string; code: string; state: string }[]>
    pause(tx: Tx, epoch: string, point: number): Promise<void>
    release(tx: Tx, actor: string): Promise<void>
  }
  clinical: {
    inspect(tx: Tx): Promise<{
      pending: { id: string; code: string }[]
      holds: { id: string; kind: string; phase: string }[]
      sessions: number
      steps: number
    }>
  }
  ledger: {
    begin(tx: Tx, m: RestoreMarker, previousEpoch: string): Promise<void>
    revoke(tx: Tx): Promise<void>
    read(
      tx: Tx,
      epoch: string
    ): Promise<{
      entries: { event: string; data: RecoveryEvidence }[]
      users: RestoredAccount[]
      reports: { day: string }[]
    }>
    record(tx: Tx, actor: string, epoch: string, event: string, reason: string, item: object): Promise<void>
  }
}
