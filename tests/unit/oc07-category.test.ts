import { expect, it } from 'vitest'
import {
  assessClinicalLimits,
  categoryReview,
  recordCategoryDecision,
  type CategoryFact,
  type CategoryPolicy
} from '../../src/backend/domain/clinical/category-review.js'
import { evaluateOrder, diagnosisReview } from '../../src/backend/domain/clinical/history.js'

const at = (day: number, clock = '00:00') =>
  Date.parse('2026-12-' + String(day).padStart(2, '0') + 'T' + clock + ':00+07:00')
const key = { patientId: 'p1', courseId: 'course1', categoryId: 'shoulder' }
const start = { ...key, primary: true, confirmedAt: at(1, '23:59') }
const policy: CategoryPolicy = { version: 3, reviewDay: 21, mode: 'CATEGORY' }
const doctor = { accountId: 'account', employeeId: 'doctor', mayReviewCategory: true }
const evidence = { source: 'signed-document', reason: 'reviewed' }

it('POS-11-S1 counts the confirmation day and all absences at Vietnam midnight', () => {
  for (const day of [1, 7, 14, 20]) {
    expect(categoryReview(key, [start], policy, at(day, '23:59'))).toMatchObject({ day, status: 'CURRENT' })
  }
  expect(categoryReview(key, [start], policy, at(21))).toMatchObject({ day: 21, origin: '2026-12-01', status: 'DUE' })
  expect(categoryReview(key, [start], { ...policy, reviewDay: 5 }, at(6)).status).toBe('DUE')
  expect(() => categoryReview(key, [start], { ...policy, reviewDay: 0 }, at(6))).toThrow('INVALID_POLICY')
})

it('POS-11-S2/S4 keeps origins per person, course and primary category after signed clinical changes', () => {
  const keep = recordCategoryDecision(key, key.categoryId, doctor, evidence, at(21))
  expect(keep).toMatchObject({
    actorId: 'account',
    employeeId: 'doctor',
    reviewedAt: at(21),
    ...evidence,
    decision: 'CONTINUE',
    confirmation: null
  })
  const change = recordCategoryDecision(key, 'back', doctor, evidence, at(21))
  const back = { ...key, categoryId: 'back' }
  const returned = recordCategoryDecision(back, key.categoryId, doctor, evidence, at(22))
  const history = [returned.confirmation!, change.confirmation!, start]
  expect(categoryReview(back, history, policy, at(22)).day).toBe(2)
  expect(categoryReview(key, history, policy, at(22)).day).toBe(22)
  const other: CategoryFact[] = [
    { ...start, primary: false },
    { ...start, patientId: 'p2' },
    { ...start, courseId: 'other' },
    { ...start, confirmedAt: at(20) }
  ]
  expect(categoryReview(key, other, policy, at(22)).day).toBe(3)
  expect(() => recordCategoryDecision(key, 'back', { ...doctor, mayReviewCategory: false }, evidence, at(21))).toThrow(
    'FORBIDDEN'
  )
  expect(() => recordCategoryDecision(key, 'back', doctor, { ...evidence, source: ' ' }, at(21))).toThrow(
    'INVALID_CATEGORY_DECISION'
  )
})

it('POS-11-S3 combines all causes without turning an alert into a prohibition or bypassing INT-06', () => {
  const limits = evaluateOrder(
    {
      patientId: 'p1',
      reviewRequired: false,
      cycleStart: new Map(),
      executions: [
        {
          patientId: 'p1',
          procedureId: 'A',
          executionId: 'old',
          orderItemId: 'old',
          completedAt: at(20),
          status: 'COMPLETED'
        }
      ]
    },
    [{ orderItemId: 'new', procedureId: 'A' }],
    { version: 1, uses: 1, reviewAfter: 42, returnDays: 7 },
    at(21)
  )
  const target = { patientId: 'p1', visitId: 'current', primaryCode: 'code', catalogId: 'cat', historyRevision: '1' }
  const passed = diagnosisReview([], target, null, 1, at(21))
  const pending = diagnosisReview(
    [{ ...target, visitId: 'prior', completedAt: at(20), status: 'COMPLETED' }],
    target,
    null,
    1,
    at(21)
  )
  for (const mode of ['CATEGORY', 'PROCEDURE', 'BOTH'] as const) {
    const config = { ...policy, mode }
    const review = categoryReview(key, [start], config, at(21))
    const result = assessClinicalLimits(config, review, limits, passed)
    expect(result.categoryNotice?.status).toBe(mode === 'PROCEDURE' ? undefined : 'DUE')
    expect(result.blockedProcedures.map((p) => p.reason)).toEqual(mode === 'CATEGORY' ? [] : ['ALTERNATIVE_REQUIRED'])
    expect(result.allowed).toBe(mode === 'CATEGORY')
    expect(assessClinicalLimits(config, review, limits, pending)).toMatchObject({
      allowed: false,
      diagnosisReviewRequired: true,
      blockedProcedures: result.blockedProcedures
    })
  }
})

it('POS-11-S5 never substitutes a later confirmation, import day or future date for missing history', () => {
  for (const history of [[], [{ ...start, confirmedAt: null }, start], [{ ...start, confirmedAt: at(23) }]]) {
    expect(categoryReview(key, history, policy, at(21))).toMatchObject({ day: null, origin: null, status: 'UNKNOWN' })
  }
})
