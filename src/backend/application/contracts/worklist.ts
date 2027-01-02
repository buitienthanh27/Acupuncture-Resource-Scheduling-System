// Public boundary to clinical-operations. The authenticated session supplies the viewer.
export type WorkPosition = 'RECEPTION' | 'DISPATCH' | 'DOCTOR' | 'GUIDE' | 'TECHNICIAN' | 'RECORDS'
export interface WorkViewer {
  accountId: string
  position: WorkPosition
  employeeId: string | null
  mayCompleteRecord?: boolean
  delivery?: readonly string[]
  actions?: readonly string[]
}
export interface WorkFilter {
  id?: string
  reminders?: boolean
  summary?: boolean
}
/** Actual visit events only. Absent fields are outside this viewer's scope. */
export interface VisitSummary {
  state: string
  arrivedAt: string
  measuredAt: string | null
  screeningPending: boolean
  examination: null | { startedAt: string | null; finishedAt: string | null }
  guidance: null | { status: string; finishedAt: string | null }
  allocation: null | {
    allocatedAt: string
    startedAt: string | null
    finishedAt: string | null
    bed: string | null
    status: string
  }
  record: null | { status: string; completedAt: string | null; dischargedAt: string | null }
  identity?: { birthDate: string | null; birthYear: number | null; gender: 'MALE' | 'FEMALE' | 'OTHER' | null }
  course?: { completed: number; total: number | null }
  desk?: string | null
  examiner?: string | null
}
export interface WorkItem {
  summary?: VisitSummary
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
  pending?: 'TREATMENT' | 'RECORD' | 'DISCHARGE' | 'CORRECTION'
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
