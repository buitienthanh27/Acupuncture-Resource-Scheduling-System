import { DomainError } from '../shared/domain-error.js'

export type BedState = 'READY' | 'RESERVED' | 'IN_TREATMENT' | 'CLEANING'
export type AdminState = 'ACTIVE' | 'MAINTENANCE' | 'RETIRED'
export type BedAdmin = AdminState | 'DRAINING'
export type Mobility = 'FIXED_TO_STATION' | 'PORTABLE_POOL'
export type Duty = 'ON_DUTY' | 'ON_BREAK' | 'OFF_DUTY'
export type Skill = 'DIRECT' | 'SETUP_DIRECT' | 'MACHINE_RUN' | 'CLOSEOUT'
export interface Interval {
  start: number
  end: number | null
}
export interface Qualification extends Interval {
  procedureId: string
  skills: readonly Skill[]
}
export interface Staff {
  employment: 'ACTIVE' | 'INACTIVE'
  duty: Duty
  pending: Exclude<Duty, 'ON_DUTY'> | null
  canTreat: boolean
  canExamine: boolean
  monitorLimit: number | null
}

export function check(condition: unknown, code: string): asserts condition {
  if (!condition) throw new DomainError(code)
}

export function validRange({ start, end }: Interval) {
  check(Number.isSafeInteger(start) && (end === null || (Number.isSafeInteger(end) && start < end)), 'INVALID_RANGE')
}

export function overlaps(a: Interval, b: Interval) {
  return a.start < (b.end ?? Infinity) && b.start < (a.end ?? Infinity)
}

export function changeBed(admin: BedAdmin, state: BedState, target: AdminState): BedAdmin {
  check(admin !== 'RETIRED', 'RETIRED')
  if (target === 'RETIRED' && state !== 'READY') return 'DRAINING'
  check(target !== 'MAINTENANCE' || state === 'READY', 'RESOURCE_CONFLICT')
  return target
}

export function canAssignBed(admin: BedAdmin, state: BedState) {
  return admin === 'ACTIVE' && state === 'READY'
}

export function mount(
  machine: { admin: AdminState; mobility: Mobility },
  bed: { admin: BedAdmin; kind: string },
  range: Interval,
  occupied: readonly Interval[]
) {
  validRange(range)
  check(
    machine.mobility === 'FIXED_TO_STATION' &&
      machine.admin === 'ACTIVE' &&
      bed.admin === 'ACTIVE' &&
      bed.kind === 'TREATMENT_BED',
    'INVALID_ASSIGNMENT'
  )
  check(!occupied.some((other) => overlaps(other, range)), 'RESOURCE_CONFLICT')
}

export function changeDuty(staff: Staff, target: Duty, actual: number): Pick<Staff, 'duty' | 'pending'> {
  check(staff.employment === 'ACTIVE' || target === 'OFF_DUTY', 'INACTIVE')
  if (target !== 'ON_DUTY' && actual > 0) return { duty: staff.duty, pending: target }
  return { duty: target, pending: null }
}

export function available(staff: Staff) {
  return staff.employment === 'ACTIVE' && staff.duty === 'ON_DUTY' && staff.pending === null
}

export function approveLimit(limit: number, actual: number) {
  check(Number.isSafeInteger(limit) && limit >= 0, 'INVALID_LIMIT')
  return { limit, overloaded: actual > limit, recheckPlanned: true }
}

export function validateQualification(next: Qualification, periods: readonly Qualification[]) {
  validRange(next)
  check(next.skills.length > 0 && new Set(next.skills).size === next.skills.length, 'INVALID_SKILLS')
  check(!periods.some((p) => p.procedureId === next.procedureId && overlaps(p, next)), 'RESOURCE_CONFLICT')
}

// A renewal at the exact boundary extends coverage only for skills present in both periods.
export function qualified(
  periods: readonly Qualification[],
  procedureId: string,
  skill: Skill,
  work: { start: number; end: number }
) {
  validRange(work)
  let through = work.start
  for (const p of periods.toSorted((a, b) => a.start - b.start)) {
    if (p.start > through) break
    if (p.procedureId !== procedureId || !p.skills.includes(skill)) continue
    through = Math.max(through, p.end ?? Infinity)
    if (through >= work.end) return true
  }
  return false
}

export function canReceive(
  staff: Staff,
  periods: readonly Qualification[],
  procedureId: string,
  skill: Skill,
  work: { start: number; end: number },
  freeIncludingBuffers: boolean,
  peakMonitors: number
) {
  if (!available(staff) || !staff.canTreat || !freeIncludingBuffers) return false
  if (skill === 'MACHINE_RUN' && peakMonitors >= (staff.monitorLimit ?? 0)) return false
  return qualified(periods, procedureId, skill, work)
}
