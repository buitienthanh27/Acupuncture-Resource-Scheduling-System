import { it, expect } from 'vitest'
import {
  checkDraftReady,
  checkDraftVersion,
  nextBasis,
  procedureDiff,
  validateEntry
} from '../../src/backend/domain/clinical/order-draft.js'

const original = { orderId: 'A', version: 4 },
  signed = { orderId: 'B', version: 1 }
it('POS-08-S4 · A4 survives one visit, otherwise B1 is the new course basis', () => {
  expect(nextBasis(original, { ...original, duration: 'VISIT' }, signed)).toEqual(original)
  expect(nextBasis(original, { ...original, duration: 'COURSE' }, signed)).toEqual(signed)
  expect(nextBasis(null, undefined, signed)).toEqual(signed)
  expect(() => nextBasis(original, undefined, signed)).toThrow()
  expect(() => nextBasis(null, { ...original, duration: 'VISIT' }, signed)).toThrow()
  expect(() => nextBasis(original, { ...original, version: 3, duration: 'COURSE' }, signed)).toThrow()
  expect(() => nextBasis(original, { ...signed, duration: 'VISIT' }, signed)).toThrow()
})
it('POS-08-S2 · compare additions, removals and movement without modifying either list', () => {
  const before = Object.freeze(['a', 'b', 'c'])
  expect(procedureDiff(before, ['c', 'b', 'x'])).toEqual([
    { id: 'a', before: 1, after: null },
    { id: 'c', before: 3, after: 1 },
    { id: 'x', before: null, after: 3 }
  ])
  expect(() => procedureDiff(before, ['x', 'x'])).toThrow()
  expect(() => checkDraftVersion({ version: 2, status: 'SUBMITTED' }, 1)).toThrow()
})
it('POS-08-S2 · an outstanding request, illegible book or stale catalogue blocks signing', () => {
  const content = { configVersion: 3 }
  for (const status of ['UNCLEAR', 'REQUESTED'] as const)
    expect(() => checkDraftReady({ status, content }, 3)).toThrow()
  expect(() => checkDraftReady({ status: 'SUBMITTED', content }, 4)).toThrow()
  checkDraftReady({ status: 'SUBMITTED', content }, 3)
  checkDraftReady({ status: 'RECALLED', content }, 4)
})
it('POS-08-S3 · only the initial request may be incomplete, preserve the approved total', () => {
  const catalog = { methods: [{ procedureId: 'a' }], packages: [{ id: 'p' }], diagnoses: [{ id: 'd' }] }
  const valid = { procedures: ['a'], packageId: 'p', source: 'Sổ thử', diagnosisId: 'd', total: 7 }
  validateEntry({ procedures: [] }, false, null, catalog)
  validateEntry(valid, true, 7, catalog)
  for (const change of [{ source: ' ' }, { total: 8 }, { procedures: [] }, { procedures: ['x'] }, { diagnosisId: 'x' }])
    expect(() => validateEntry({ ...valid, ...change }, true, 7, catalog)).toThrow()
})
