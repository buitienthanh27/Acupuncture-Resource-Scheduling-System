import { addDays, clinicDate } from '../shared/clinic-date.js'
import { DomainError } from '../shared/domain-error.js'

export type ValuedService = { kind: 'EXAM' } | { kind: 'PROCEDURE'; procedureId: string }
export type PriceWindow = ValuedService & {
  readonly id: string
  readonly version: number
  readonly from: number
  readonly until: number | null
  readonly amountVnd: string
}
export type SharingPolicy = { mode: 'A' | 'C'; version: number; changedAt: number }
export interface WorkInterval {
  readonly employeeId: string
  readonly phaseId: string
  readonly role: 'DIRECT' | 'SUPERVISION'
  readonly start: number
  readonly end: number
}
export interface WorkGap {
  readonly phaseId: string
  readonly start: number
  readonly end: number
}
export interface Participants {
  readonly work: readonly WorkInterval[]
  readonly gaps: readonly WorkGap[]
  readonly primary: { phaseId: string; finishedBy: string | null } | null
}

function check(ok: unknown): asserts ok {
  if (!ok) throw new DomainError('INVALID_REPORT_SOURCE')
}
export function vnd(value: string): bigint {
  check(typeof value === 'string' && /^(0|[1-9][0-9]{0,18})$/.test(value) && BigInt(value) <= 9223372036854775807n)
  return BigInt(value)
}
function instant(time: number) {
  check(Number.isSafeInteger(time) && Number.isFinite(new Date(time).getTime()))
}

export function priceAt(service: ValuedService, start: number, versions: readonly PriceWindow[]) {
  instant(start)
  let price: PriceWindow | null = null
  for (const row of versions) {
    if (
      row.kind !== service.kind ||
      (row.kind === 'PROCEDURE' && (service.kind !== 'PROCEDURE' || row.procedureId !== service.procedureId))
    )
      continue
    instant(row.from)
    if (row.until !== null) {
      instant(row.until)
      check(row.until > row.from)
    }
    if (start < row.from || (row.until !== null && start >= row.until)) continue
    check(!price && row.id.trim() && Number.isSafeInteger(row.version) && row.version > 0)
    vnd(row.amountVnd)
    price = row
  }
  return price
}

export function effectiveMidnight(changedAt: number) {
  return Date.parse(addDays(clinicDate(changedAt), 1) + 'T00:00:00+07:00')
}

// Changes made the same day supersede earlier versions only at the next midnight.
export function policyAt(start: number, versions: readonly SharingPolicy[]) {
  instant(start)
  let result: { mode: 'A' | 'C'; version: number; from: number | null } = { mode: 'A', version: 0, from: null }
  const ids = new Set<number>()
  for (const p of versions) {
    check((p.mode === 'A' || p.mode === 'C') && Number.isSafeInteger(p.version) && p.version > 0 && !ids.has(p.version))
    ids.add(p.version)
    const from = effectiveMidnight(p.changedAt)
    if (
      from <= start &&
      (result.from === null || from > result.from || (from === result.from && p.version > result.version))
    )
      result = { mode: p.mode, version: p.version, from }
  }
  return result
}

type Span = { start: number; end: number }
function union(parts: Span[]) {
  const merged: Span[] = []
  for (const p of parts.sort((a, b) => a.start - b.start)) {
    const last = merged.at(-1)
    if (!last || last.end < p.start) merged.push({ ...p })
    else last.end = Math.max(last.end, p.end)
  }
  return merged
}

export function participants(input: Participants, start: number, end: number) {
  instant(start)
  instant(end)
  check(end >= start)
  const gaps = new Map<string, Span[]>()
  for (const part of [...input.gaps, ...input.work]) {
    instant(part.start)
    instant(part.end)
    check(part.phaseId.trim() && part.start >= start && part.end <= end && part.end >= part.start)
  }
  for (const gap of input.gaps) {
    const list = gaps.get(gap.phaseId) ?? []
    list.push({ start: gap.start, end: gap.end })
    gaps.set(gap.phaseId, list)
  }
  for (const [id, parts] of gaps) gaps.set(id, union(parts))
  const worked = new Map<string, { first: number; primary: Span[] }>()
  for (const work of input.work) {
    check(work.employeeId.trim() && ['DIRECT', 'SUPERVISION'].includes(work.role))
    let cursor = work.start
    function credit(until: number) {
      if (until <= cursor) return
      const person = worked.get(work.employeeId) ?? { first: cursor, primary: [] }
      person.first = Math.min(person.first, cursor)
      if (work.phaseId === input.primary?.phaseId) person.primary.push({ start: cursor, end: until })
      worked.set(work.employeeId, person)
    }
    for (const gap of gaps.get(work.phaseId) ?? []) {
      if (gap.start >= work.end) break
      credit(gap.start)
      cursor = Math.max(cursor, gap.end)
    }
    credit(work.end)
  }
  return [...worked]
    .map(([employeeId, data]) => ({
      employeeId,
      first: data.first,
      primaryMs: union(data.primary).reduce((sum, s) => sum + (s.end - s.start), 0)
    }))
    .sort((a, b) => a.first - b.first || (a.employeeId < b.employeeId ? -1 : 1))
}

export function recipients(input: Participants, start: number, end: number, mode: 'A' | 'C') {
  const people = participants(input, start, end)
  if (mode === 'A') return people.map((p) => p.employeeId)
  check(mode === 'C')
  const peak = people.reduce((max, p) => Math.max(max, p.primaryMs), 0)
  if (!peak) return []
  const leaders = people.filter((p) => p.primaryMs === peak)
  const winner = leaders.length === 1 ? leaders[0] : leaders.find((p) => p.employeeId === input.primary?.finishedBy)
  return winner ? [winner.employeeId] : []
}

// Store the ordered recipients independently of the price, even while disclosure is disabled.
export function distribute(amountVnd: string | null, orderedIds: readonly string[]) {
  check(new Set(orderedIds).size === orderedIds.length && orderedIds.every((id) => id.trim()))
  if (amountVnd === null) return { shares: [], unassignedVnd: null }
  const total = vnd(amountVnd)
  const count = BigInt(orderedIds.length)
  return {
    shares: orderedIds.map((employeeId, i) => ({
      employeeId,
      amountVnd: (total / count + (BigInt(i) < total % count ? 1n : 0n)).toString()
    })),
    unassignedVnd: count ? '0' : amountVnd
  }
}
