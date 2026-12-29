import { DomainError } from './domain-error.js'

const dayMs = 86_400_000
const offsetMs = 7 * 3_600_000 // Asia/Ho_Chi_Minh, independent of server timezone

export function clinicDate(instant: number): string {
  const local = new Date(instant + offsetMs)
  if (!Number.isSafeInteger(instant) || !Number.isFinite(local.getTime())) throw new DomainError('INVALID_DATE')
  return local.toISOString().slice(0, 10)
}

// Date-only keys are ordered by local calendar day. Reject normalization such as February 30.
export function dayNumber(date: string): number {
  const ms = Date.parse(date + 'T00:00:00Z')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== date)
    throw new DomainError('INVALID_DATE')
  return ms / dayMs
}

export function addDays(date: string, count: number): string {
  const result = new Date((dayNumber(date) + count) * dayMs)
  if (
    !Number.isSafeInteger(count) ||
    !Number.isFinite(result.getTime()) ||
    result.getUTCFullYear() < 0 ||
    result.getUTCFullYear() > 9999
  )
    throw new DomainError('INVALID_DATE')
  return result.toISOString().slice(0, 10)
}
