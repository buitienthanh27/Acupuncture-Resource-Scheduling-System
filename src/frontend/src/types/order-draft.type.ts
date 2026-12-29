export type OrderBase = { orderId: string; version: number }
export type Duration = 'VISIT' | 'COURSE'
export type BookEntry = {
  packageId?: string
  diagnosisId?: string
  primaryGroupId?: string
  total?: number
  procedures: string[]
  source?: string
}
type Named = { id: string; name: string; code: string }
export type BookCatalog = {
  diagnoses: Named[]
  primaryGroups: Named[]
  packages: (Named & { procedureIds: string[]; defaultSessions: number | null })[]
  methods: { procedureId: string; name: string; totalMinutes: number }[]
}
export type Assistance = {
  entry: BookEntry
  version: number
  configVersion: number
  doctor: string
  catalog: BookCatalog
}
export type BookDraft = {
  before: BookEntry
  entry: BookEntry
  status: 'REQUESTED' | 'SUBMITTED' | 'RECALLED' | 'UNCLEAR'
  version: number
  configVersion: number
  recipient: string
  at: number
  reason?: string
}
export type DraftJob = {
  visitId: string
  version: number
  patientCode: string
  patientName: string
  visitVersion: number
}
