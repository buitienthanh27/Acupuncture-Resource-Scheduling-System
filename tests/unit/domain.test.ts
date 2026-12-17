import { expect, it, expectTypeOf } from 'vitest'
import { TimeRange } from '../../src/backend/shared/domain/value-objects/time-range.js'
import { DomainError } from '../../src/backend/shared/domain/exceptions/domain-error.js'
import type { UnitOfWork } from '../../src/backend/shared/domain/unit-of-work.js'
import type { TransactionContext } from '../../src/backend/shared/domain/transaction-context.js'
import type { ReadSnapshotContext } from '../../src/backend/shared/domain/read-snapshot-runner.js'

it('uses half-open UTC intervals, accounting for buffers on either side', () => {
  const a = new TimeRange(0, 60_000)
  const b = new TimeRange(60_000, 120_000)
  expect(a.overlaps(b)).toBe(false)
  expect(a.withBuffers(0, 1).overlaps(b)).toBe(true)
  expect(a.overlaps(b.withBuffers(1, 0))).toBe(true)
  expect(a.end).toBe(60_000)
  for (const end of [-1, 0, 1.1, Infinity, NaN]) {
    expect(() => new TimeRange(0, end)).toThrow(DomainError)
  }
  expect(() => a.withBuffers(0, -1)).toThrow('INVALID_BUFFER')
  expect(() => a.withBuffers(0, Number.MAX_SAFE_INTEGER)).toThrow('INVALID_TIME_RANGE')
})

it('exposes no driver, mutable repositories or public keys on contexts', () => {
  expectTypeOf<Extract<keyof TransactionContext, string>>().toEqualTypeOf<never>()
  expectTypeOf<ReadSnapshotContext>().not.toExtend<TransactionContext>()
  expectTypeOf<keyof UnitOfWork>().toEqualTypeOf<'run'>()
})
