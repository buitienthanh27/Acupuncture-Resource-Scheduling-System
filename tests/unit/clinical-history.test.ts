import { expect, it } from 'vitest'
import {
  confirmDiagnosis,
  diagnosisReview,
  evaluateOrder,
  reviewScope,
  type Execution,
  type DiagnosisVisit,
  type UsageHistory
} from '../../src/backend/domain/clinical/history.js'

const policy = { uses: 21, returnDays: 7, reviewAfter: 42, version: 4 }
const day = 86400000
const t = Date.parse('2026-12-01T09:00:00+07:00')
const unlock = Date.parse('2026-12-08T10:00:00+07:00')
const item = { procedureId: 'E', orderItemId: 'next' }
const uses: Execution[] = Array.from({ length: 21 }, (_, i) => ({
  patientId: 'p',
  procedureId: 'E',
  executionId: 'x' + i,
  orderItemId: 'i' + i,
  completedAt: t - (20 - i) * day,
  status: 'COMPLETED'
}))
const other: Execution = {
  ...uses[0]!,
  executionId: 'm1',
  orderItemId: 'm',
  procedureId: 'M',
  completedAt: t + 3600000
}
const history = (executions: Execution[]): UsageHistory => ({
  patientId: 'p',
  reviewRequired: false,
  cycleStart: new Map(),
  executions
})
it('INT-05 counts completed executions once across participants, courses and versions', () => {
  const rows = uses.flatMap((e) => ['a', 'b'].map((employee, i) => ({ ...e, employee, course: i, version: i + 1 })))
  const planned = { ...other, status: 'PLANNED' as const }
  expect(evaluateOrder(history([...rows, planned]), [item], policy, unlock + 200 * day)[0]).toMatchObject({
    methodCount: 21,
    limit: 21,
    proposed: 1,
    allowed: false,
    returnEligibleAt: null,
    reason: 'ALTERNATIVE_REQUIRED'
  })
  expect(() => evaluateOrder(history([...uses, { ...other, patientId: 'other' }]), [item], policy, unlock)).toThrow(
    'HISTORY_MISMATCH'
  )
  expect(() => evaluateOrder(history([...uses, { ...uses[0]!, completedAt: t }]), [item], policy, unlock)).toThrow(
    'HISTORY_REVIEW'
  )
})
it('FIX-METHOD-01 needs a different completion strictly after last use, then seven full days', () => {
  const events = history([...uses, other, { ...other, executionId: 'm2', orderItemId: 'm2', completedAt: t + day }])
  expect(evaluateOrder(events, [item], policy, unlock - 1000)[0]).toMatchObject({
    allowed: false,
    reason: 'WAIT_AFTER_ALTERNATIVE',
    returnEligibleAt: unlock
  })
  expect(evaluateOrder(events, [item], policy, unlock)[0]).toMatchObject({
    allowed: true,
    opensNextCycle: true,
    methodCount: 21
  })
  expect(events.cycleStart.size).toBe(0)
  expect(evaluateOrder(history([...uses, { ...other, completedAt: t }]), [item], policy, unlock)[0]?.allowed).toBe(
    false
  )
  expect(evaluateOrder(events, [item], { ...policy, returnDays: 8 }, unlock)[0]?.allowed).toBe(false)
  expect(evaluateOrder(events, [item], { ...policy, uses: 25 }, unlock)[0]).toMatchObject({
    allowed: true,
    opensNextCycle: false
  })
  const late = { ...uses[0]!, executionId: 'late', orderItemId: 'late', completedAt: t + 2 * day }
  expect(evaluateOrder(history([...events.executions, late]), [item], policy, unlock)[0]?.returnEligibleAt).toBeNull()
  const returned = { ...late, completedAt: unlock }
  const actual = { ...history([...events.executions, returned]), cycleStart: new Map([['E', unlock]]) }
  expect(evaluateOrder(actual, [item], { ...policy, uses: 15 }, unlock + day)[0]?.methodCount).toBe(1)
})
it('INT-05 rejects 20+2, includes in-progress, omits already executed and repeated items, flags uncertain history', () => {
  const twenty = uses.slice(0, 20),
    next = { ...item, orderItemId: 'n2' }
  expect(evaluateOrder(history(twenty), [item, item, uses[0]!, next], policy, t)[0]).toMatchObject({
    allowed: false,
    proposed: 2,
    methodCount: 20,
    reason: 'ORDER_EXCEEDS_LIMIT'
  })
  const running = { ...uses[20]!, completedAt: null, status: 'IN_PROGRESS' as const }
  expect(evaluateOrder(history([...twenty, running]), [item, running], policy, t)[0]).toMatchObject({
    inProgress: 1,
    proposed: 1,
    allowed: false
  })
  expect(evaluateOrder({ ...history([]), reviewRequired: true }, [item], policy, t)[0]?.reason).toBe('HISTORY_REVIEW')
})
const d = {
  id: 'd',
  patientId: 'p',
  code: 'D',
  catalogId: 'v1',
  effectiveFrom: 1,
  effectiveTo: null,
  actor: 'u',
  employeeId: 's',
  reason: 'Đối chiếu',
  source: 'test'
}
it('INT-06 supersedes a diagnosis by effective interval without changing the earlier snapshot', () => {
  const next = { ...d, id: 'b', effectiveFrom: 2, code: 'D2', catalogId: 'v2' }
  const result = confirmDiagnosis(d, next, 3)
  expect(result.previous?.effectiveTo).toBe(2)
  expect(result.confirmed.supersedesId).toBe('d')
  expect(d.effectiveTo).toBeNull()
  expect(() => confirmDiagnosis(d, { ...next, source: ' ' }, 3)).toThrow('INVALID_DIAGNOSIS')
  expect(() => confirmDiagnosis(d, { ...next, effectiveFrom: 1 }, 3)).toThrow('INVALID_SUPERSESSION')
  expect(() => confirmDiagnosis(d, { ...next, patientId: 'q' }, 3)).toThrow('INVALID_SUPERSESSION')
})
it('INT-06 requires a separate review on 43 and 44, matching current evidence and logical code across versions', () => {
  const visits: DiagnosisVisit[] = Array.from({ length: 42 }, (_, i) => ({
    patientId: 'p',
    visitId: 'v' + (i + 1),
    catalogId: i < 41 ? 'old' : 'new',
    primaryCode: 'D',
    status: 'COMPLETED',
    completedAt: i + 1
  }))
  const target = { patientId: 'p', primaryCode: 'D', catalogId: 'new', visitId: 'v43', historyRevision: 'a' }
  const decision = {
    ...target,
    actor: 'u',
    source: 'Test',
    reason: 'Theo thực tế',
    decision: 'CONTINUE' as const,
    reviewedAt: 50
  }
  const extra = { ...visits[0]!, visitId: 'skip', primaryCode: 'B', status: 'INTERRUPTED' as const }
  expect(diagnosisReview([...visits, extra, visits[0]!], target, null, 42, 50)).toEqual({
    consecutive: 42,
    required: true,
    allowed: false
  })
  expect(diagnosisReview(visits.slice(1), target, null, 42, 50).allowed).toBe(true)
  expect(diagnosisReview(visits, target, decision, 42, 50).allowed).toBe(true)
  expect(diagnosisReview(visits, { ...target, historyRevision: 'b' }, decision, 42, 50).allowed).toBe(false)
  expect(diagnosisReview(visits, target, { ...decision, source: '' }, 42, 50).allowed).toBe(false)
  const more = [...visits, { ...visits[41]!, visitId: 'v43', completedAt: 52 }]
  expect(diagnosisReview(more, { ...target, visitId: 'v44' }, decision, 42, 60)).toEqual({
    consecutive: 43,
    required: true,
    allowed: false
  })
  expect(
    diagnosisReview([...visits, { ...extra, status: 'COMPLETED', completedAt: 49 }], target, null, 42, 50).consecutive
  ).toBe(1)
})
it('INT-11 invalidates local dependents and concurrent pairs, preserves actual work when scope is unclear', () => {
  const items = [
    { id: 'A', status: 'PENDING', dependsOn: [] },
    { id: 'B', status: 'PENDING', dependsOn: [] },
    { id: 'C', status: 'PENDING', dependsOn: ['B'] },
    { id: 'D', status: 'RUNNING', dependsOn: [] },
    { id: 'E', status: 'DONE', dependsOn: [] }
  ] as const
  expect(reviewScope(items, ['A'], []).hold).toEqual(['A'])
  expect(reviewScope(items, ['A'], [['A', 'B']])).toEqual({
    wholeOrder: false,
    hold: ['A', 'B', 'C'],
    invalidPairs: [['A', 'B']]
  })
  expect(reviewScope(items, null, [])).toEqual({ wholeOrder: true, hold: ['A', 'B', 'C'], invalidPairs: [] })
  expect(reviewScope(items, ['missing'], []).wholeOrder).toBe(true)
})
