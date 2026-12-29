import { read, readWorkspace, writeIntent, type Version } from './api'
import { access, type Skill } from './administration'
import type { Session } from './resources'

export interface Step {
  stepOrder: number
  stepKind: Skill
  durationMinutes: number
  allowCloseoutHandoff: boolean
  requiresDoctor?: boolean
}
export interface Procedure {
  name: string
  requiredDeviceType: string | null
  steps: Step[]
  totalMinutes: number
}
interface Sequence {
  sequence: 'FIXED' | 'FLEXIBLE'
  concurrentPairs: [string, string][]
}
export interface Package extends Sequence {
  name: string
  procedureIds: string[]
  defaultSessions: number | null
}
export interface Policy extends Sequence {
  exam: number
  between: number
  cleanup: number
  transition: number
  move: number
  budgetMs: number
  horizon: number
  candidates: number
  uses: number
  returnDays: number
  reviewAfter: number
  maxOrderProcedures?: number | null | undefined
  categoryReviewDay?: number | null | undefined
  clinicalLimitMode?: 'CATEGORY' | 'PROCEDURE' | 'BOTH' | null | undefined
}
interface Content {
  procedures: Procedure
  packages: Package
  'diagnosis-codes': { name: string }
  policies: Policy
}
export type Kind = keyof Content
export type Revision<K extends Kind = Kind> = {
  [P in K]: {
    id: string
    code: string
    version: number
    rowVersion: number
    kind: P
    data: Content[P]
    procedureId: P extends 'procedures' ? string : null
    status: 'ACTIVE' | 'DRAFT' | 'SUPERSEDED' | 'RETIRED'
    approvedAt: number | null
    endedAt: number | null
  }
}[K]
export type Catalog = Version & { now: number } & { [K in Kind]: Revision<K>[] }

export function catalog(user: Session) {
  return readWorkspace<Catalog>(access(user).draft ? 'catalog?drafts=true' : 'catalog', user)
}

export function impact(row: Revision) {
  return read<string[]>('catalog/' + row.kind + '/' + encodeURIComponent(row.code) + '/impact')
}

export function saveDraft<K extends Kind>(
  source: Catalog,
  kind: K,
  code: string,
  data: Content[K],
  reason: string,
  previous?: Revision<K>
) {
  const path = 'catalog/' + kind
  if (!previous) return writeIntent(source, 'POST', path, { code, data }, reason)
  if (previous.status !== 'DRAFT' || previous.kind !== kind || previous.code !== code)
    throw new Error('IMMUTABLE_VERSION')
  return writeIntent(source, 'PATCH', path + '/' + previous.id, { code, data, rowVersion: previous.rowVersion }, reason)
}

export function retireVersion(source: Catalog, row: Revision, reason: string) {
  const { kind, id, code, rowVersion } = row
  const current = source[kind].find((r) => r.code === code && r.status === 'ACTIVE')
  if (row.status !== 'DRAFT' && current?.id !== id) throw new Error('IMMUTABLE_VERSION')
  return writeIntent(
    source,
    'POST',
    'catalog/' + kind + '/' + id + '/retire',
    { code, rowVersion, replaces: null },
    reason
  )
}
