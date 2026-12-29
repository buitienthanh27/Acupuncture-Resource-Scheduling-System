import { DomainError } from './domain-error.js'

// UTC milliseconds. [start, end) permits adjacent reservations.
export class TimeRange {
  constructor(
    readonly start: number,
    readonly end: number
  ) {
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= end) {
      throw new DomainError('INVALID_TIME_RANGE')
    }
    Object.freeze(this)
  }

  overlaps(other: TimeRange) {
    return this.start < other.end && other.start < this.end
  }

  withBuffers(beforeMs: number, afterMs: number) {
    if (![beforeMs, afterMs].every((n) => Number.isSafeInteger(n) && n >= 0)) {
      throw new DomainError('INVALID_BUFFER')
    }
    return new TimeRange(this.start - beforeMs, this.end + afterMs)
  }
}
