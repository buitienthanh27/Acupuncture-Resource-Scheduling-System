export type Person = {
  id: string
  internalCode: string
  displayName: string
  version: number
  active: boolean
  needsBirthYear: boolean
  birthYear?: number | null
  birthDate?: string
  phoneTail?: string
  days?: string[]
  numberMatched?: boolean
  hasNumber?: boolean
  currentVisit?: { id: string; status: string } | null
  course?: {
    id: string
    status: string
    version: number
    progress?: { completed: number; total: number | null }
  } | null
}
export type Review = { items: Person[]; cursor: string | null; proof: string | null }
export type ScanFields = { nationalId: string; displayName: string; birthDate: string }
export type ScanPreview = { fields: ScanFields; review: Review }
export type IdentityTarget = { patientId: string; patientVersion: number }
export type ImageState = {
  imageVersion: number
  view: boolean
  add: boolean
  replace: boolean
  remove: boolean
  history: boolean
  maxBytes: number
  validForMs: number | null
}
export type ImageEvent = {
  version: number
  action: 'ADD' | 'REPLACE' | 'DELETE'
  actor: string
  at: number
  reason: string | null
}
export type ImageCommand = { action: 'DELETE'; reason: string } | { action: 'ADD' | 'REPLACE'; bytes: string }
