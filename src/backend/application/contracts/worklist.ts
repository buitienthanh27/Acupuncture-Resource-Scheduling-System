// Public boundary to clinical-operations. The authenticated session supplies the viewer.
export type WorkPosition = 'RECEPTION' | 'DISPATCH' | 'DOCTOR' | 'GUIDE' | 'TECHNICIAN' | 'RECORDS'
export interface WorkViewer {
  accountId: string
  position: WorkPosition
  employeeId: string | null
  mayCompleteRecord?:boolean
  actions?:readonly string[]
}
export interface WorkFilter {
  id?: string
  reminders?: boolean
}
export interface WorkItem {
  id: string
  kind: 'VISIT' | 'EXAM' | 'GUIDANCE' | 'PHASE' | 'RECORD'
  visitId: string
  visitVersion: number
  measured: boolean
  patientCode: string
  patientName: string
  status: string
  version: number
  next: string
  services: string[]
  phase: string | null
  reminder: boolean
  pending?:'TREATMENT'|'RECORD'|'DISCHARGE'|'CORRECTION'
}
export type WorkResult = { position: WorkPosition; items: WorkItem[] }

export interface MeasurementCommand {
  visitId: string
  version: number
  key: string
  expectedRecoveryEpoch: string
  expectedConfigVersion: number
  measuredAt?: number
  systolic?: number
  diastolic?: number
  reviewRequired?: true
}
export interface MeasurementActor extends WorkViewer {
  canMeasure: boolean
  stationId: string
}
export interface VisitReceipt {
  value: unknown
  configVersion: number
  revision: string
  pending: boolean
}
