import { affectedDays, CorrectExecution } from '../../src/backend/application/use-cases/treatments/correct-execution.js'
import type { Context } from '../../src/backend/application/use-cases/treatments/execution.js'
import { expect, it } from 'vitest'
import {
  actual,
  alarm,
  completeStep,
  confirmCleanup,
  contact,
  effectiveTime,
  finish,
  mayRecheckOverrun,
  occupied,
  startCleanup,
  startStep,
  stop,
  vacate,
  type Treatment,
  type Step
} from '../../src/backend/domain/clinical/execution.js'

let serial = 0
const clock = (at: number) => ({ at, now: at + 10, actor: 'operator', uid: () => String(++serial) })
function sample(): Treatment {
  const step: Step = {
    id: 'direct',
    execution: 'execution',
    procedure: 'method',
    item: 'item',
    name: 'Test',
    kind: 'DIRECT',
    planned: 100,
    due: 200,
    employee: 'staff',
    machine: null,
    device: null,
    versionId: 'method-version',
    status: 'PLANNED',
    start: null,
    end: null,
    confirmer: null,
    cycleStart: null,
    allowHandoff: false,
    segments: []
  }
  return {
    id: 'session',
    version: 1,
    visit: 'visit',
    patient: 'patient',
    course: 'course',
    bed: 'A',
    primary: 'staff',
    order: 'order',
    orderVersion: 1,
    window: 'shift',
    review: false,
    status: 'RESERVED',
    outcome: null,
    start: null,
    end: null,
    counted: null,
    countedAt: null,
    notes: {},
    steps: [step],
    beds: [
      {
        id: 'reservation',
        bed: 'A',
        held: 100,
        contact: null,
        vacated: null,
        cleaning: null,
        cleaner: null,
        minimum: null,
        pausedMs: 0,
        pausedAt: null,
        confirmed: null
      }
    ]
  }
}
it('POS-04-S6 rechecks only the affected sequential procedure, without shortening its buffer', () => {
  const t = sample(),
    first = t.steps[0]!
  const next = { ...first, id: 'second', execution: 'second', planned: 300, due: 400, segments: [] }
  t.steps.push(next)
  startStep(t, first, clock(150), 0)
  t.review = true
  t.pendingReview = { reason: 'ACTUAL_OVERRUN', steps: [next.id] }
  expect(mayRecheckOverrun(t, next)).toBe(false)
  completeStep(t, first, clock(300))
  expect(mayRecheckOverrun(t, next)).toBe(true)
  expect(() => startStep(t, next, clock(60299), 1)).toThrow()
  expect(next.status).toBe('PLANNED')
  for (const pendingReview of [
    null,
    { reason: 'ACTUAL_OVERRUN', steps: ['other'] },
    { reason: 'OTHER', steps: [next.id] }
  ]) {
    expect(mayRecheckOverrun({ ...t, pendingReview }, next)).toBe(false)
  }
  expect(mayRecheckOverrun({ ...t, notes: { awaitingPlan: true } }, next)).toBe(false)
  expect(mayRecheckOverrun({ ...t, review: false }, next)).toBe(false)
  startStep(t, next, clock(60300), 1)
  expect(mayRecheckOverrun(t, next)).toBe(false)
})
it('POS-26-S2 keeps backwards corrections directional and uses the whole execution across local midnight', async () => {
  const midnight = Date.parse('2026-12-08T00:00:00+07:00')
  const t = sample(),
    step = t.steps[0]!,
    start = midnight - 120000
  t.status = 'COMPLETED'
  Object.assign(t.beds[0]!, { contact: start, vacated: midnight + 180000 })
  step.end = midnight + 60000
  step.status = 'COMPLETED'
  step.segments = [
    {
      id: 'segment',
      actorId: 'operator',
      kind: 'DIRECT',
      employeeId: 'staff',
      start,
      end: step.end,
      recordedAt: step.end,
      source: 'test'
    }
  ]
  const correct = (end: number) =>
    new CorrectExecution().execute({
      t: { ...t, ranges: [] },
      input: { stepId: step.id, segmentId: 'segment', employeeId: 'staff', start, end, evidence: 'test' },
      clock: clock(midnight + 180000),
      holds: [],
      roster: { employees: [{ id: 'staff' }] },
      d: {
        catalog: {
          scheduling: async () => ({
            qualifications: [{ employeeId: 'staff', procedureId: 'method', skills: ['DIRECT'], start, end: null }]
          })
        }
      }
    } as unknown as Context)
  expect(await correct(midnight - 1)).toMatchObject({
    period: { executionId: 'execution', from: '2026-12-08', to: '2026-12-07' },
    dates: ['2026-12-07', '2026-12-08']
  })
  expect(await correct(midnight)).toMatchObject({ period: { from: '2026-12-07', to: '2026-12-08' } })
  t.steps.push({ ...step, id: 'later', end: midnight + 120000, segments: [] })
  expect(await correct(midnight - 1)).toMatchObject({
    period: { from: '2026-12-08', to: '2026-12-08' },
    dates: ['2026-12-08']
  })
})

function insertion() {
  const t = sample(),
    base = t.steps[0]!
  const min = 60000
  const method = { ...base, item: 'machine', execution: 'machine1', machine: 'device' }
  const setup: Step = { ...method, kind: 'SETUP_DIRECT', id: 'setup', segments: [], planned: min, due: 6 * min }
  const run: Step = { ...method, kind: 'MACHINE_RUN', id: 'run', segments: [], planned: 6 * min, due: 26 * min }
  const close: Step = { ...method, kind: 'CLOSEOUT', id: 'close', segments: [], planned: 26 * min, due: 28 * min }
  const direct: Step = { ...base, planned: 7 * min, due: 19 * min }
  t.steps = [setup, run, close, direct]
  startStep(t, setup, clock(min), 1)
  completeStep(t, setup, clock(6 * min))
  startStep(t, run, clock(6 * min), 1)
  const approval = { items: [run.item, direct.item] as const, allowSameEmployee: true }
  return { t, run, direct, approval, min }
}

it('FIND-007 requires the earlier procedure and counts the gap from actual closeout, not insertion', () => {
  const { t, run, direct, approval, min } = insertion()
  const close = t.steps[2]!
  const prior = { ...direct, id: 'prefix', execution: 'prefix', item: 'prefix', segments: [] }
  const next = {
    ...direct,
    id: 'tail',
    execution: 'tail',
    item: 'tail',
    segments: [],
    planned: 29 * min,
    due: 39 * min
  }
  t.steps.unshift(prior)
  t.steps.push(next)
  expect(() => startStep(t, direct, clock(8 * min), 1, approval, 1)).toThrow()
  prior.status = 'COMPLETED'
  prior.start = 1
  prior.end = min
  startStep(t, direct, clock(8 * min), 1, approval, 1)
  completeStep(t, direct, clock(20 * min))
  completeStep(t, run, clock(26 * min))
  startStep(t, close, clock(26 * min), 1)
  completeStep(t, close, clock(30 * min))
  expect(() => startStep(t, next, clock(31 * min - 1), 1)).toThrow()
  startStep(t, next, clock(31 * min), 1)
  expect(next.start).toBe(31 * min)
})

it('POS-29-S9/S11 waits through setup and checks actual time left including the entire buffer', () => {
  const { t, run, direct, approval, min } = insertion()
  const insert = (now: number) => startStep(t, direct, { ...clock(now), now }, 1, approval, 1)
  expect(() => insert(7 * min - 1)).toThrow()
  expect(() => insert(14 * min)).toThrow() // only 12 min left for a 12 min phase plus 1 min buffer
  expect(() => startStep(t, direct, { ...clock(7 * min), now: 14 * min }, 1, approval, 1)).toThrow()
  expect(() => startStep(t, direct, clock(8 * min), 1, { ...approval, allowSameEmployee: false })).toThrow()
  expect(() => startStep(t, direct, clock(8 * min), 1)).toThrow()
  insert(13 * min)
  expect(direct.segments[0]).toMatchObject({ kind: 'DIRECT', employeeId: 'staff', start: 13 * min })
  expect(run.segments.find((x) => x.kind === 'MONITOR')).toMatchObject({ end: null, employeeId: 'staff' })
})

it.each(['pause', 'resume', 'handoff', 'gap'] as const)('POS-29-S13 blocks stale insertion after %s', (event) => {
  const { t, run, direct, approval, min } = insertion()
  if (event === 'pause' || event === 'resume') {
    stop(run, 7 * min, 'MACHINE_RUN')
    actual(run, 'PAUSE', clock(7 * min))
    if (event === 'pause') run.status = 'PAUSED'
    else {
      stop(run, 8 * min, 'PAUSE')
      actual(run, 'MACHINE_RUN', clock(8 * min))
    }
  } else {
    stop(run, 7 * min, 'MONITOR')
    if (event === 'handoff') {
      run.employee = 'other'
      actual(run, 'MONITOR', clock(7 * min), 'other')
    } else actual(run, 'MONITOR_GAP', clock(7 * min))
  }
  const original = structuredClone(t)
  expect(() => startStep(t, direct, clock(9 * min), 1, approval, 1)).toThrow()
  expect(t).toEqual(original)
})

it('EXE-02/03 contact stays early. No automatic release, exact cleaning threshold, one final count', () => {
  const t = sample(),
    s = t.steps[0]!,
    b = occupied(t)
  contact(t, b, 110)
  startStep(t, s, clock(130), 1)
  expect(b.contact).toBe(110)
  expect(s.segments[0]).toMatchObject({ actorId: 'operator', employeeId: 'staff', start: 130, recordedAt: 140 })
  expect(alarm(s, 229)).toBeNull()
  expect(alarm(s, 230)?.lateMs).toBe(0)
  expect(() => finish(t, clock(240))).toThrow()
  completeStep(t, s, clock(260))
  finish(t, clock(270))
  expect(t).toMatchObject({ outcome: 'NORMAL', status: 'AWAITING_CLEANUP', countedAt: null })
  expect(() => startCleanup(b, 'staff', 280, 2)).toThrow()
  vacate(t, b, 281)
  startCleanup(b, 'staff', 301, 2)
  b.pausedMs = 1000
  expect(() => confirmCleanup(t, b, 121300, true)).toThrow()
  expect(confirmCleanup(t, b, 121301, true)).toBe(true)
  expect(() => confirmCleanup(t, b, 121302, true)).toThrow()
})
it.each(['COUNT', 'PRESERVE'] as const)('EXE-04/09 real direct handoff, interrupt %s and clean once', (decision) => {
  const t = sample(),
    s = t.steps[0]!,
    b = occupied(t)
  startStep(t, s, clock(100), 1)
  stop(s, 150, 'DIRECT')
  actual(s, 'DIRECT', clock(150), 'second')
  s.employee = 'second'
  finish(t, clock(190), decision)
  expect(s.segments.map((r) => [r.employeeId, r.start, r.end])).toEqual([
    ['staff', 100, 150],
    ['second', 150, 190]
  ])
  expect(s.execution).toBe('execution')
  vacate(t, b, 200)
  startCleanup(b, 'second', 200, 1)
  expect(confirmCleanup(t, b, 60200, true)).toBe(decision === 'COUNT')
  expect(t.status).toBe('INTERRUPTED')
  expect(t.countedAt).toBe(decision === 'COUNT' ? 60200 : null)
})
it('POS-13-S4 bed contact without a first step never consumes progress or a daily slot', () => {
  const t = sample(),
    b = occupied(t)
  contact(t, b, 110)
  expect(() => finish(t, clock(115), 'COUNT')).toThrow('NO_TREATMENT')
  finish(t, clock(120), 'PRESERVE')
  expect(t.start).toBeNull()
  expect(t.steps[0]?.status).toBe('SKIPPED')
  expect(t.status).toBe('AWAITING_CLEANUP')
  vacate(t, b, 130)
  startCleanup(b, 'staff', 150, 1)
  expect(confirmCleanup(t, b, 60150, true)).toBe(false)
  expect(t.countedAt).toBeNull()
})
it('EXE-02/09 no late overlap, no closeout without matching setup and run', () => {
  const t = sample(),
    s = t.steps[0]!
  expect(() => effectiveTime(112, 111, 'late')).toThrow()
  expect(() => effectiveTime(100, 111, ' ')).toThrow()
  expect(() => startStep(t, s, clock(99), 1)).toThrow()
  expect(effectiveTime(100, 111, 'late')).toBe(100)
  s.kind = 'CLOSEOUT'
  expect(() => startStep(t, s, clock(101), 1)).toThrow()
})
it('EXE-03/07 cleaning the prior bed never counts and cannot close the active bed', () => {
  const t = sample(),
    old = occupied(t)
  contact(t, old, 110)
  t.notes.priorBeds = { [old.id]: { end: 140, employee: 'staff' } }
  t.bed = 'B'
  vacate(t, old, 150)
  startCleanup(old, 'staff', 160, 1)
  expect(() => confirmCleanup(t, old, 60160, true)).toThrow()
  expect(confirmCleanup(t, old, 60160, false)).toBe(false)
  expect(t.countedAt).toBeNull()
})

it('EXE-11 merges repeated affected dates and keeps both sides of local midnight', () => {
  const midnight = Date.parse('2026-12-18T00:00:00+07:00')
  expect(affectedDays(midnight - 1, midnight, midnight + 1)).toEqual(['2026-12-17', '2026-12-18'])
})
