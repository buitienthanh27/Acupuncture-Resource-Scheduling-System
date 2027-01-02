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

export interface PatientSummary {
  version: number
  visitVersion: number
  position: string
  id: string
  visitId: string
  patientCode: string
  patientName: string
  summary: VisitSummary
}
