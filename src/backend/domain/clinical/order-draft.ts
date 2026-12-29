import { requireFact as check } from './intake.js'

export type OrderBase = { orderId: string; version: number }
export type OrderScope = OrderBase & { duration: 'VISIT' | 'COURSE' }
export type BookEntry = {
  packageId?: string | undefined
  diagnosisId?: string | undefined
  primaryGroupId?: string | undefined
  procedures: string[]
  total?: number | undefined
  source?: string | undefined
}
export type DraftStatus = 'REQUESTED' | 'SUBMITTED' | 'UNCLEAR' | 'RECALLED'

export function checkOrderScope(active: OrderBase | null, scope: OrderScope | undefined) {
  check(
    active ? scope && scope.orderId === active.orderId && scope.version === active.version : !scope,
    'STALE_REVISION'
  )
}
export function nextBasis(active: OrderBase | null, scope: OrderScope | undefined, confirmed: OrderBase) {
  checkOrderScope(active, scope)
  return active && scope?.duration === 'VISIT' ? { orderId: active.orderId, version: active.version } : confirmed
}
export function checkDraftReady(
  row: { status: DraftStatus; content: { configVersion: number } },
  configVersion: number
) {
  check(row.status === 'RECALLED' || row.status === 'SUBMITTED', 'SOURCE_REQUIRED')
  check(row.status !== 'SUBMITTED' || row.content.configVersion === configVersion, 'STALE_REVISION')
}
export function checkDraftVersion(current: { version: number; status: DraftStatus } | null, version = 0) {
  check((current?.version ?? 0) === version, 'STALE_REVISION')
}
export function procedureDiff(before: readonly string[], after: readonly string[]) {
  check(new Set(after).size === after.length, 'INVALID_DATA')
  return [...new Set([...before, ...after])]
    .map((id) => ({
      id,
      before: before.indexOf(id) + 1 || null,
      after: after.indexOf(id) + 1 || null
    }))
    .filter((row) => row.before !== row.after)
}
export function validateEntry(
  entry: BookEntry,
  complete: boolean,
  total: number | null,
  catalog: {
    packages: readonly { id: string }[]
    diagnoses: readonly { id: string }[]
    methods: readonly { procedureId: string }[]
    primaryGroups?: readonly { id: string }[] | undefined
  }
) {
  if (complete)
    check(
      entry.source?.trim() && entry.packageId && entry.diagnosisId && entry.total && entry.procedures.length,
      'SOURCE_REQUIRED'
    )
  check(!total || entry.total === total, 'STALE_REVISION')
  check(
    (!entry.packageId || catalog.packages.some((p) => p.id === entry.packageId)) &&
      (!entry.diagnosisId || catalog.diagnoses.some((d) => d.id === entry.diagnosisId)) &&
      (!entry.primaryGroupId || catalog.primaryGroups?.some((g) => g.id === entry.primaryGroupId)) &&
      entry.procedures.every((id) => catalog.methods.some((m) => m.procedureId === id)),
    'STALE_REVISION'
  )
  check(new Set(entry.procedures).size === entry.procedures.length, 'INVALID_DATA')
}
