import { clinicDate, dayNumber } from '../shared/clinic-date.js'
import { requireFact } from './intake.js'
import type { diagnosisReview, evaluateOrder } from './history.js'

interface CategoryKey {
  patientId: string
  courseId: string
  categoryId: string
}

export interface CategoryFact extends CategoryKey {
  primary: boolean
  confirmedAt: number | null
}

export interface CategoryPolicy {
  version: number
  mode: 'CATEGORY' | 'PROCEDURE' | 'BOTH'
  reviewDay: number
}

// A new primary category does not erase the previous one. Returning in the same
// course must find the original confirmation, even after a code/version change.
export function categoryReview(
  key: CategoryKey,
  history: readonly CategoryFact[],
  policy: CategoryPolicy,
  now: number
) {
  requireFact(key.patientId.trim() && key.courseId.trim() && key.categoryId.trim(), 'INVALID_CATEGORY')
  requireFact(
    Number.isSafeInteger(policy.version) &&
      policy.version > 0 &&
      Number.isSafeInteger(policy.reviewDay) &&
      policy.reviewDay > 0,
    'INVALID_POLICY'
  )
  const today = clinicDate(now)
  let first: number | null = null
  let incomplete = false
  for (const row of history) {
    if (
      !row.primary ||
      row.patientId !== key.patientId ||
      row.courseId !== key.courseId ||
      row.categoryId !== key.categoryId
    )
      continue
    if (row.confirmedAt === null || !Number.isSafeInteger(row.confirmedAt) || row.confirmedAt > now) {
      incomplete = true
    } else if (first === null || row.confirmedAt < first) first = row.confirmedAt
  }
  const origin = first === null || incomplete ? null : clinicDate(first)
  const day = origin === null ? null : dayNumber(today) - dayNumber(origin) + 1
  return {
    ...key,
    policyVersion: policy.version,
    origin,
    day,
    status: day === null ? ('UNKNOWN' as const) : day >= policy.reviewDay ? ('DUE' as const) : ('CURRENT' as const)
  }
}

export function categoryNoticeFor(
  key: CategoryKey,
  confirmedAt: number | null,
  policy: {
    categoryReviewDay?: number | null | undefined
    clinicalLimitMode?: CategoryPolicy['mode'] | null | undefined
    version: number
  },
  now: number
) {
  if (!policy.categoryReviewDay || policy.clinicalLimitMode === 'PROCEDURE') return null
  const review = categoryReview(
    key,
    [{ ...key, primary: true, confirmedAt }],
    { version: policy.version, mode: policy.clinicalLimitMode ?? 'BOTH', reviewDay: policy.categoryReviewDay },
    now
  )
  return review.status === 'CURRENT' ? null : { ...review, status: review.status }
}

export function recordCategoryDecision(
  current: CategoryKey,
  nextCategoryId: string,
  doctor: { accountId: string; employeeId: string | null; mayReviewCategory: boolean },
  evidence: { source: string; reason: string },
  now: number
) {
  requireFact(
    doctor.mayReviewCategory === true && doctor.accountId.trim() && doctor.employeeId && doctor.employeeId.trim(),
    'FORBIDDEN'
  )
  requireFact(
    current.patientId.trim() &&
      current.courseId.trim() &&
      current.categoryId.trim() &&
      nextCategoryId.trim() &&
      evidence.source.trim() &&
      evidence.reason.trim() &&
      Number.isSafeInteger(now),
    'INVALID_CATEGORY_DECISION'
  )
  const changed = current.categoryId !== nextCategoryId
  const confirmation: CategoryFact | null = changed
    ? { ...current, categoryId: nextCategoryId, primary: true, confirmedAt: now }
    : null
  return {
    ...current,
    actorId: doctor.accountId,
    employeeId: doctor.employeeId,
    reviewedAt: now,
    source: evidence.source,
    reason: evidence.reason,
    decision: changed ? 'CHANGE' : 'CONTINUE',
    confirmation
  }
}

// INT-06 applies in every mode. A category reminder is not a procedure prohibition.
export function assessClinicalLimits(
  policy: CategoryPolicy,
  category: ReturnType<typeof categoryReview>,
  procedures: ReturnType<typeof evaluateOrder>,
  diagnosis: ReturnType<typeof diagnosisReview>
) {
  requireFact(
    ['CATEGORY', 'PROCEDURE', 'BOTH'].includes(policy.mode) && category.policyVersion === policy.version,
    'INVALID_POLICY'
  )
  const categoryNotice = policy.mode === 'PROCEDURE' || category.status === 'CURRENT' ? null : category
  const blockedProcedures = policy.mode === 'CATEGORY' ? [] : procedures.filter((p) => !p.allowed)
  return {
    categoryNotice,
    blockedProcedures,
    diagnosisReviewRequired: !diagnosis.allowed,
    allowed: diagnosis.allowed && blockedProcedures.length === 0
  }
}
