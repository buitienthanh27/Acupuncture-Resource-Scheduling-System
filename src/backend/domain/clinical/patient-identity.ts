import { requireFact, searchKey, type PatientData } from './intake.js'
import { dayNumber } from '../shared/clinic-date.js'

export type IdentityInput = {
  birthDate?: string | undefined
  birthYear?: number | undefined
  nationalId?: string | undefined
}
export type ComparedPatient = { id: string; version: number }
export type IdentityMatch = ComparedPatient & {
  displayName: string
  birthDate: string | null
  birthYear: number | null
  phone: string | null
  hasNumber: boolean
  sameNumber: boolean
}

// Calendar dates, never JS timestamps in the stored representation.
export function identityFields(input: IdentityInput, today: string): IdentityInput {
  const { birthDate, nationalId } = input
  const birthYear = birthDate ? Number(birthDate.slice(0, 4)) : input.birthYear
  if (birthYear !== undefined) {
    requireFact(
      Number.isInteger(birthYear) && birthYear >= 1900 && birthYear <= Number(today.slice(0, 4)),
      'INVALID_YEAR'
    )
  }
  if (birthDate !== undefined) {
    requireFact(
      /^\d{4}-\d{2}-\d{2}$/.test(birthDate) &&
        birthDate <= today &&
        (!input.birthYear || input.birthYear === birthYear),
      'INVALID_DATA'
    )
    dayNumber(birthDate)
  }
  requireFact(nationalId === undefined || /^\d{12}$/.test(nationalId), 'INVALID_DATA')
  return { birthDate, birthYear, nationalId }
}

export function checkSeparatePerson(
  input: PatientData & IdentityInput,
  matches: IdentityMatch[],
  compared: ComparedPatient[]
) {
  requireFact(!matches.some((m) => m.sameNumber), 'IDENTITY_CONFLICT')
  const versions = new Map(compared.map((p) => [p.id, p.version]))
  requireFact(
    matches.length === compared.length && matches.every((m) => versions.get(m.id) === m.version),
    'REVIEW_DUPLICATE'
  )
  for (const m of matches) {
    // An acknowledgement alone cannot distinguish otherwise identical records.
    const distinct =
      searchKey(input.displayName) !== searchKey(m.displayName) ||
      (input.birthYear && m.birthYear && input.birthYear !== m.birthYear) ||
      (input.birthDate && m.birthDate && input.birthDate !== m.birthDate) ||
      (input.phone && m.phone && input.phone !== m.phone) ||
      (input.nationalId && m.hasNumber)
    requireFact(distinct, 'REVIEW_DUPLICATE')
  }
}
