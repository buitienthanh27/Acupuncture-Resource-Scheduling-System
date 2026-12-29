import { requireFact } from './intake.js'

export interface UsagePolicy {
  version: number
  uses: number
  returnDays: number
  reviewAfter: number
  clinicalLimitMode?: 'CATEGORY' | 'PROCEDURE' | 'BOTH' | null | undefined
}
export interface Execution {
  patientId: string
  procedureId: string
  executionId: string
  orderItemId: string
  completedAt: number | null
  status: 'COMPLETED' | 'IN_PROGRESS' | 'CANCELLED' | 'PLANNED'
}
export interface OrderItem {
  procedureId: string
  orderItemId: string
}
export interface UsageHistory {
  patientId: string
  reviewRequired: boolean
  // Immutable boundaries recorded at actual return, never inferred from today's limit.
  cycleStart: ReadonlyMap<string, number>
  executions: readonly Execution[]
}

function distinctExecutions(history: UsageHistory, now: number) {
  const unique = new Map<string, Execution>()
  for (const row of history.executions) {
    requireFact(
      row.patientId === history.patientId && row.executionId && row.orderItemId && row.procedureId,
      'HISTORY_MISMATCH'
    )
    if (row.status !== 'IN_PROGRESS' && row.status !== 'COMPLETED') continue
    if (row.status === 'COMPLETED')
      requireFact(
        row.completedAt !== null && Number.isFinite(row.completedAt) && row.completedAt <= now,
        'HISTORY_REVIEW'
      )
    const prior = unique.get(row.executionId)
    requireFact(
      !prior ||
        (prior.orderItemId === row.orderItemId &&
          prior.procedureId === row.procedureId &&
          prior.completedAt === row.completedAt &&
          prior.status === row.status),
      'HISTORY_REVIEW'
    )
    unique.set(row.executionId, row)
  }
  return Array.from(unique.values())
}

// Include every unstarted occurrence. Repeated phases or participants of one execution count once.
export function evaluateOrder(history: UsageHistory, order: readonly OrderItem[], policy: UsagePolicy, now: number) {
  requireFact(
    [policy.uses, policy.returnDays, policy.reviewAfter, policy.version].every(
      (n) => Number.isSafeInteger(n) && n > 0
    ) && Number.isFinite(now),
    'INVALID_POLICY'
  )
  requireFact(order.length, 'INCOMPLETE_ORDER')
  const actual = distinctExecutions(history, now)
  const byItem = new Map(actual.map((e) => [e.orderItemId, e.procedureId]))
  const requested = new Map<string, number>()
  for (const { orderItemId, procedureId } of order) {
    requireFact(
      orderItemId && procedureId && (!byItem.has(orderItemId) || byItem.get(orderItemId) === procedureId),
      'ORDER_ITEM_MISMATCH'
    )
    if (!byItem.has(orderItemId)) requested.set(procedureId, (requested.get(procedureId) ?? 0) + 1)
    byItem.set(orderItemId, procedureId)
  }
  return Array.from(requested, ([procedureId, proposed]) => {
    const start = history.cycleStart.get(procedureId) ?? -Infinity
    requireFact(start <= now, 'HISTORY_REVIEW')
    let methodCount = 0,
      inProgress = 0,
      last = -Infinity
    for (const e of actual) {
      if (e.procedureId !== procedureId) continue
      if (e.status === 'IN_PROGRESS') inProgress++
      else if (e.completedAt !== null && e.completedAt >= start) {
        methodCount++
        last = Math.max(last, e.completedAt)
      }
    }
    const reached = methodCount >= policy.uses
    let alternative = Infinity
    if (reached)
      for (const other of actual) {
        if (
          other.procedureId !== procedureId &&
          other.status === 'COMPLETED' &&
          other.completedAt !== null &&
          other.completedAt > last
        )
          alternative = Math.min(alternative, other.completedAt)
      }
    const returnEligibleAt = Number.isFinite(alternative) ? alternative + policy.returnDays * 86400000 : null
    const canReturn = returnEligibleAt !== null && now >= returnEligibleAt && !inProgress
    const reason = history.reviewRequired
      ? 'HISTORY_REVIEW'
      : reached && inProgress
        ? 'IN_PROGRESS'
        : reached && returnEligibleAt === null
          ? 'ALTERNATIVE_REQUIRED'
          : reached && !canReturn
            ? 'WAIT_AFTER_ALTERNATIVE'
            : (canReturn ? 0 : methodCount) + inProgress + proposed > policy.uses
              ? 'ORDER_EXCEEDS_LIMIT'
              : null
    const procedurePolicy = policy.clinicalLimitMode !== 'CATEGORY'
    const limitReason = procedurePolicy || history.reviewRequired ? reason : null
    return {
      procedureId,
      methodCount,
      inProgress,
      proposed,
      limit: policy.uses,
      policyVersion: policy.version,
      reason: limitReason,
      returnEligibleAt: procedurePolicy ? returnEligibleAt : null,
      allowed: limitReason === null,
      opensNextCycle: procedurePolicy && canReturn && reason === null
    }
  })
}

export interface DiagnosisFact {
  id: string
  patientId: string
  code: string
  catalogId: string
  effectiveFrom: number
  effectiveTo: number | null
  actor: string
  employeeId: string
  reason: string
  source: string
}
export function confirmDiagnosis(current: DiagnosisFact | null, next: DiagnosisFact, now: number) {
  requireFact(
    [next.id, next.patientId, next.catalogId, next.code, next.actor, next.employeeId, next.reason, next.source].every(
      (s) => s.trim()
    ) &&
      Number.isFinite(next.effectiveFrom) &&
      next.effectiveFrom <= now &&
      next.effectiveTo === null,
    'INVALID_DIAGNOSIS'
  )
  if (current)
    requireFact(
      current.patientId === next.patientId &&
        current.id !== next.id &&
        current.effectiveTo === null &&
        current.effectiveFrom < next.effectiveFrom,
      'INVALID_SUPERSESSION'
    )
  return {
    previous: current && { ...current, effectiveTo: next.effectiveFrom },
    confirmed: { ...next, supersedesId: current?.id ?? null }
  }
}

export interface DiagnosisVisit {
  patientId: string
  visitId: string
  primaryCode: string
  catalogId: string
  completedAt: number | null
  status: 'COMPLETED' | 'INTERRUPTED' | 'LEFT_WAITING'
}
export interface ReviewTarget {
  patientId: string
  visitId: string
  primaryCode: string
  catalogId: string
  historyRevision: string
}
export interface ClinicalReview extends ReviewTarget {
  actor: string
  decision: 'CONTINUE' | 'ADJUST'
  reason: string
  source: string
  reviewedAt: number
}
export function diagnosisReview(
  history: readonly DiagnosisVisit[],
  target: ReviewTarget,
  review: ClinicalReview | null,
  limit: number,
  now: number
) {
  requireFact(Number.isSafeInteger(limit) && limit > 0, 'INVALID_POLICY')
  const visits = new Map<string, DiagnosisVisit>()
  for (const row of history) {
    requireFact(row.patientId === target.patientId && row.visitId !== target.visitId, 'HISTORY_MISMATCH')
    if (row.status !== 'COMPLETED') continue
    const prior = visits.get(row.visitId)
    requireFact(
      row.primaryCode &&
        row.completedAt !== null &&
        Number.isFinite(row.completedAt) &&
        row.completedAt <= now &&
        (!prior ||
          (prior.completedAt === row.completedAt &&
            prior.primaryCode === row.primaryCode &&
            prior.catalogId === row.catalogId)),
      'HISTORY_REVIEW'
    )
    visits.set(row.visitId, row)
  }
  const ordered = Array.from(visits.values()).sort((a, b) => b.completedAt! - a.completedAt!)
  let consecutive = 0
  for (const row of ordered) {
    if (row.primaryCode !== ordered[0]?.primaryCode) break
    consecutive++
  }
  const required = consecutive >= limit
  const valid =
    !!review &&
    review.patientId === target.patientId &&
    review.visitId === target.visitId &&
    review.primaryCode === target.primaryCode &&
    review.catalogId === target.catalogId &&
    review.historyRevision === target.historyRevision &&
    !!review.actor.trim() &&
    !!review.source.trim() &&
    !!review.reason.trim() &&
    (review.decision === 'CONTINUE' || review.decision === 'ADJUST') &&
    review.reviewedAt <= now &&
    review.reviewedAt >= (ordered[0]?.completedAt ?? 0)
  return { consecutive, required, allowed: !required || valid }
}

export interface ReviewItem {
  id: string
  status: 'PENDING' | 'RUNNING' | 'DONE'
  dependsOn: readonly string[]
}
export function reviewScope(
  items: readonly ReviewItem[],
  changed: readonly string[] | null,
  pairs: readonly (readonly [string, string])[]
) {
  const known = new Set(items.map((i) => i.id))
  const wholeOrder =
    !changed ||
    !changed.length ||
    changed.some((id) => !known.has(id)) ||
    items.some((i) => i.dependsOn.some((id) => !known.has(id))) ||
    pairs.some((pair) => pair.some((id) => !known.has(id)))
  const affected = new Set(wholeOrder ? known : changed)
  let previous
  do {
    previous = affected.size
    for (const item of items) if (item.dependsOn.some((id) => affected.has(id))) affected.add(item.id)
    for (const [a, b] of pairs)
      if (affected.has(a) || affected.has(b)) {
        affected.add(a)
        affected.add(b)
      }
  } while (previous !== affected.size)
  return {
    wholeOrder,
    hold: items.filter((i) => i.status === 'PENDING' && affected.has(i.id)).map((i) => i.id),
    invalidPairs: pairs.filter((pair) => wholeOrder || pair.some((id) => affected.has(id)))
  }
}
