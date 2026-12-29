import { check } from './resources.js'

export type PhaseRule = {
  id: string
  groupId: string
  machineVersionId: string
  directVersionId: string
  allowSameEmployee: boolean
  version: number
  approvedBy: string
  approvedAt: string
  endedAt: string | null
}

export type ConditionGroup = {
  id: string
  code: string
  name: string
  notes: string
  active: boolean
  version: number
}
export type TreatmentTemplate = {
  fields: string[]
  sessions: number | null
  notes: string
  procedures: string[]
  diagnoses: string[]
}
export type TemplateVersion = TreatmentTemplate & {
  id: string
  groupId: string
  version: number
  startedAt: string
  endedAt: string | null
}
export type ConditionDetail = ConditionGroup & { groupId: string }
export type ClinicRoom = Omit<ConditionGroup, 'active'> & { stations: number }
export type Removable = 'group' | 'detail' | 'room'

export type ConditionChange =
  | {
      kind: 'approvePair'
      groupId: string
      machineVersionId: string
      directVersionId: string
      allowSameEmployee: boolean
      previousId: string | null
    }
  | { kind: 'retirePair'; id: string }
  | { kind: 'detail'; groupId: string; name: string; notes: string; code: string }
  | { kind: 'editDetail'; groupId: string; id: string; version: number; name: string; notes: string; active: boolean }
  | { kind: 'room'; code: string; name: string; notes: string }
  | { kind: 'editRoom'; id: string; version: number; name: string; notes: string }
  | { kind: 'remove'; entity: Removable; id: string; version: number }
  | { kind: 'group'; code: string; name: string; notes: string }
  | { kind: 'update'; id: string; version: number; name: string; notes: string; active: boolean }
  | { kind: 'publish'; id: string; version: number; template: TreatmentTemplate }
  | { kind: 'withdraw'; id: string; version: number }

export function validateTemplate(t: TreatmentTemplate, maxOrderProcedures?: number | null) {
  check(t.sessions === null || (Number.isSafeInteger(t.sessions) && t.sessions > 0), 'INVALID_DATA')
  check(t.procedures.length > 0, 'MISSING_STEPS')
  check(maxOrderProcedures == null || t.procedures.length <= maxOrderProcedures, 'ORDER_PROCEDURE_LIMIT')
  for (const values of [t.fields, t.procedures, t.diagnoses]) {
    const normalized = values.map((x) => x.trim().normalize('NFC').toLowerCase())
    check(!normalized.includes('') && new Set(normalized).size === normalized.length, 'INVALID_DATA')
  }
}
