import { check, type Skill } from './resources.js'

export interface Step {
  stepOrder: number
  stepKind: Skill
  durationMinutes: number
  allowCloseoutHandoff: boolean
  requiresDoctor?: boolean | undefined
}
export interface Procedure {
  name: string
  requiredDeviceType: string | null
  steps: readonly Step[]
  totalMinutes: number
}
export interface Package {
  name: string
  procedureIds: readonly string[]
  defaultSessions: number | null
  sequence?: 'FIXED' | 'FLEXIBLE'
  concurrentPairs: readonly (readonly [string, string])[]
}
export interface Policy {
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
  sequence?: 'FIXED' | 'FLEXIBLE'
  concurrentPairs: readonly (readonly [string, string])[]
}
export interface Content {
  procedures: Procedure
  packages: Package
  policies: Policy
  'diagnosis-codes': { name: string }
}
export type Kind = keyof Content
export type Revision = {
  [K in Kind]: {
    id: string
    kind: K
    code: string
    procedureId: string | null
    version: number
    rowVersion: number
    status: 'DRAFT' | 'ACTIVE' | 'SUPERSEDED' | 'RETIRED'
    data: Content[K]
    approvedAt: number | null
    endedAt: number | null
  }
}[Kind]

const positive = (n: number) => Number.isSafeInteger(n) && n > 0

export function validateProcedure(p: Procedure) {
  let minutes = 0
  let machine = false
  check(p.steps.length > 0, 'MISSING_STEPS')
  for (const [i, step] of p.steps.entries()) {
    check(step.stepOrder === i + 1 && positive(step.durationMinutes), 'INVALID_STEP')
    check(!step.requiresDoctor || step.stepKind === 'DIRECT', 'INVALID_STEP')
    check(!step.allowCloseoutHandoff || step.stepKind === 'CLOSEOUT', 'INVALID_HANDOFF')
    const previous = p.steps[i - 1]?.stepKind
    const next = p.steps[i + 1]?.stepKind
    switch (step.stepKind) {
      case 'SETUP_DIRECT':
        check(next === 'MACHINE_RUN', 'MISSING_RUN')
        break
      case 'MACHINE_RUN':
        check(previous === 'SETUP_DIRECT' && next === 'CLOSEOUT', 'INCOMPLETE_MACHINE_STEPS')
        machine = true
        break
      case 'CLOSEOUT':
        check(previous === 'MACHINE_RUN', 'INVALID_CLOSEOUT')
        break
      case 'DIRECT':
        break
    }
    minutes += step.durationMinutes
  }
  check(machine ? !!p.requiredDeviceType?.trim() : p.requiredDeviceType === null, 'INVALID_DEVICE')
  check(minutes === p.totalMinutes && positive(minutes), 'INVALID_TOTAL')
}

export function validateContent(r: Revision) {
  check(r.code.trim() && (!('name' in r.data) || r.data.name.trim()), 'INVALID_NAME')
  if (r.kind === 'procedures') return validateProcedure(r.data)
  if (r.kind === 'diagnosis-codes') return
  if (r.kind === 'packages') {
    const { defaultSessions, procedureIds, concurrentPairs } = r.data
    check(defaultSessions === null || positive(defaultSessions), 'INVALID_SESSIONS')
    check(
      procedureIds.length && concurrentPairs.every((pair) => pair.every((id) => procedureIds.includes(id))),
      'INVALID_PACKAGE'
    )
  } else {
    const p = r.data
    check(
      [p.exam, p.between, p.cleanup, p.move, p.horizon, p.candidates, p.uses, p.returnDays, p.reviewAfter].every(
        positive
      ) &&
        Number.isSafeInteger(p.transition) &&
        p.transition >= 0 &&
        Number.isInteger(p.budgetMs) &&
        p.budgetMs >= 50 &&
        p.budgetMs <= 2000 &&
        (p.maxOrderProcedures == null || positive(p.maxOrderProcedures)) &&
        (p.categoryReviewDay == null || positive(p.categoryReviewDay)) &&
        (p.clinicalLimitMode == null || ['CATEGORY', 'PROCEDURE', 'BOTH'].includes(p.clinicalLimitMode)),
      'INVALID_POLICY'
    )
  }
  check(
    r.data.concurrentPairs.every(([a, b]) => a !== b),
    'INVALID_PAIR'
  )
}

export function publish(draft: Revision, active: Revision | null, replaces: string | null, at: number) {
  check(draft.status === 'DRAFT' && (active?.id ?? null) === replaces, 'STALE_REVISION')
  if (active) {
    check(
      active.status === 'ACTIVE' &&
        active.code === draft.code &&
        active.kind === draft.kind &&
        active.procedureId === draft.procedureId &&
        draft.version > active.version,
      'STALE_REVISION'
    )
  }
  validateContent(draft)
  return {
    previous: active && { ...active, status: 'SUPERSEDED' as const, endedAt: at },
    current: { ...draft, status: 'ACTIVE' as const, approvedAt: at }
  }
}

export function retire(current: Revision, at: number) {
  check(current.status === 'ACTIVE' || current.status === 'DRAFT', 'STALE_REVISION')
  return { ...current, status: 'RETIRED' as const, endedAt: at }
}

export function historical(rows: readonly Revision[], when: number | null) {
  if (when === null) return null
  const matches = rows.filter(
    (r) => r.approvedAt !== null && r.approvedAt <= when && (r.endedAt === null || r.endedAt > when)
  )
  return matches.length === 1 ? matches[0]! : null
}
