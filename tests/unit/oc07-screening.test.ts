import { expect, it } from 'vitest'
import { confirmMeasurement, screenBedDemand } from '../../src/backend/domain/clinical/screening.js'
import { solve } from '../../src/backend/domain/scheduling/solve.js'
import { previewManual } from '../../src/backend/domain/scheduling/manual.js'
import { invalidPlacement } from '../../src/backend/domain/scheduling/validate.js'
import { at, demand, fixture, now } from './scheduling-fixture.js'

const first = demand('first')
const visit = { id: first.id, patientId: first.patient, arrivedAt: at(-10) }
const actor = { accountId: 'account-A', employeeId: 'employee-A', canMeasure: true }
const confirmed = confirmMeasurement(visit, actor, at(-2), now)
const choice = { visit: first.id, bed: 'G1', employee: 'A', machine: null, monitor: null, mover: null, closer: null }

it('POS-09-S1 rejects prior visits, wrong patients and numbers alone in manual, Auto and Recommend', () => {
  const valid = solve(fixture([first])).schedule[0]!
  for (const evidence of [
    null,
    { ...confirmed, visitId: 'old', systolic: 120, diastolic: 80 },
    { ...confirmed, patientId: 'someone-else' }
  ]) {
    const held = screenBedDemand(first, evidence, false)
    const s = fixture([held, demand('second', undefined, at(-1))])
    expect(() => previewManual(s, choice)).toThrow('NOT_ELIGIBLE')
    expect(invalidPlacement(s, held, valid, [])).toBe('NOT_ELIGIBLE')
    for (const mode of ['RECOMMEND_ONLY', 'AUTO_ASSIGN'] as const) {
      expect(solve({ ...s, mode }).schedule.map((p) => p.visit)).toEqual(['second'])
    }
    expect(s.holds).toEqual([])
  }
})

it('POS-09-S2 accepts explicit confirmation without numbers, restores original rank and keeps facts out of plans', () => {
  expect(confirmed).toEqual({
    visitId: first.id,
    patientId: first.patient,
    actorId: 'account-A',
    employeeId: 'employee-A',
    measuredAt: at(-2),
    recordedAt: now,
    systolic: null,
    diastolic: null
  })
  const ready = screenBedDemand(first, confirmed, false)
  expect(ready).toEqual(first)
  const s = fixture([demand('second', undefined, at(-1)), ready])
  expect(solve(s).schedule[0]?.visit).toBe('first')
  expect(previewManual(s, choice).result.schedule[0]?.visit).toBe('first')
  expect(confirmMeasurement(visit, actor, now, now, { systolic: 120, diastolic: 80 })).toMatchObject({
    systolic: 120,
    diastolic: 80
  })
})

it('POS-09-S3 no proxy, no inferred clearance, no timeout and no override of other holds', () => {
  for (const change of [{ canMeasure: false }, { employeeId: null }, { accountId: ' ' }]) {
    expect(() => confirmMeasurement(visit, { ...actor, ...change }, now, now)).toThrow('FORBIDDEN')
  }
  for (const time of [at(-11), at(1)]) {
    expect(() => confirmMeasurement(visit, actor, time, now)).toThrow('INVALID_MEASUREMENT')
  }
  expect(() => confirmMeasurement(visit, actor, now, now, { systolic: 0 })).toThrow('INVALID_MEASUREMENT')
  expect(screenBedDemand({ ...first, queued: at(-120) }, confirmed, true).guard).toBe('CLINICAL_HOLD')
  expect(screenBedDemand({ ...first, guard: 'OVER_LIMIT' }, confirmed, false).guard).toBe('OVER_LIMIT')
  expect(screenBedDemand({ ...first, needsExam: true }, null, false).guard).toBe('CLINICAL_HOLD')
  expect(screenBedDemand(first, { ...confirmed, recordedAt: at(-4) }, false).guard).toBe('CLINICAL_HOLD')
})
