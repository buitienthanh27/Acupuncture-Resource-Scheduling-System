import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { Measurement } from '../../../domain/clinical/screening.js'
import type { MeasurementActor, MeasurementCommand, VisitReceipt } from '../../contracts/worklist.js'

export interface MeasurementVisit {
  id: string
  patientId: string
  arrivedAt: number
  version: number
  measured: boolean
}

export interface MeasurementPort {
  lock(tx: Tx, actor: MeasurementActor, visitId: string, windowKey: string | null): Promise<MeasurementVisit | null>
  save(tx: Tx, value: Measurement, version: number, reviewRequired?: true): Promise<void>
}
export interface MeasurementDependencies {
  clinical: MeasurementPort
  state(tx: Tx): Promise<{
    epoch: string
    configVersion: number
    recovery: boolean
    now: number
    snapshot: { key: string; start: number; end: number } | null
  }>
  claim(tx: Tx, actor: MeasurementActor, command: MeasurementCommand): Promise<VisitReceipt | null>
  advance(tx: Tx, actorId: string): Promise<{ revision: string; configVersion: number }>
  audit(
    tx: Tx,
    actor: MeasurementActor,
    visit: string,
    version: number,
    now: number,
    reviewRequired?: true
  ): Promise<void>
  remember(tx: Tx, actor: MeasurementActor, command: MeasurementCommand, receipt: VisitReceipt): Promise<void>
}
