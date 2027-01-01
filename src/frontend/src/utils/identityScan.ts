import type { ScanFields } from '../types/patientIdentity.type'

// Keyboard readers used in the local rehearsal emit seven pipe-separated fields.
// Only the three fields used in the current patient form can leave this function.
export function identityScan(raw: string, today: string): ScanFields | null {
  if (raw.length > 1024) return null
  const parts = raw.trim().split('|')
  if (parts.length !== 7) return null
  const [nationalId, oldId, name, birth] = parts
  if (
    !nationalId ||
    !/^\d{12}$/.test(nationalId) ||
    !/^([0-9]{9}|[0-9]{12})?$/.test(oldId ?? '') ||
    !birth ||
    !/^\d{8}$/.test(birth)
  )
    return null
  const displayName = name?.normalize('NFC').trim().replace(/ +/g, ' ')
  if (!displayName || displayName.length > 120 || !/^\p{L}[\p{L}\p{M} .’'-]*$/u.test(displayName)) return null
  const birthDate = birth.slice(4) + '-' + birth.slice(2, 4) + '-' + birth.slice(0, 2)
  const value = Date.parse(birthDate + 'T00:00:00Z')
  if (
    birthDate < '1900-01-01' ||
    birthDate > today ||
    !Number.isFinite(value) ||
    new Date(value).toISOString().slice(0, 10) !== birthDate
  )
    return null
  return { nationalId, displayName, birthDate }
}
