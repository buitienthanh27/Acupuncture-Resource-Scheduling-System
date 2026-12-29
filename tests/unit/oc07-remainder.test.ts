import { describe, it, expect } from 'vitest'
import { finish, type Treatment } from '../../src/backend/domain/clinical/execution.js'
import { remainder } from '../../src/backend/domain/scheduling/remainder.js'
import { at, fixture, demand, busy, direct, electric, staff } from './scheduling-fixture.js'

function current() {
  const s = fixture([])
  s.beds = [
    { ...s.beds[0]!, state: 'IN_TREATMENT' },
    { ...s.beds[0]!, id: 'G2' }
  ]
  s.machines = [{ ...s.machines[0]!, location: 'G2' }]
  s.holds = [{ ...busy('G1', -20, null, 'BED'), stepId: 'actual' }]
  const t: Treatment = {
    id: 't',
    visit: 'P1',
    patient: 'patient-P1',
    course: 'c',
    version: 3,
    bed: 'G1',
    primary: 'A',
    order: 'o',
    orderVersion: 2,
    window: 'morning',
    review: false,
    status: 'IN_PROGRESS',
    outcome: null,
    start: at(-20),
    end: null,
    counted: null,
    countedAt: null,
    notes: { awaitingPlan: true },
    beds: [
      {
        id: 'actual',
        bed: 'G1',
        held: at(-21),
        contact: at(-20),
        vacated: null,
        cleaning: null,
        cleaner: null,
        minimum: null,
        pausedMs: 0,
        pausedAt: null,
        confirmed: null
      }
    ],
    steps: [
      {
        id: 'first',
        item: 'prior',
        execution: 'e',
        procedure: 'prior',
        versionId: 'version',
        name: 'A',
        kind: 'DIRECT',
        employee: 'A',
        machine: null,
        planned: at(-21),
        due: at(-2),
        device: null,
        status: 'COMPLETED',
        start: at(-20),
        end: at(0),
        segments: [],
        confirmer: 'actor',
        cycleStart: null,
        allowHandoff: false
      }
    ]
  }
  return { s, t, v: demand('P1', [electric]) }
}

describe('POS-29-S3 · phần còn lại của lượt đang điều trị', () => {
  it.each(['IN_PROGRESS', 'PAUSED', 'PLANNED'] as const)(
    'keeps the existing execution even past its estimate (%s)',
    (status) => {
      const { s, t, v } = current()
      t.steps[0] = { ...t.steps[0]!, status, end: null }
      const before = structuredClone(t)
      expect(remainder(s, t, v).status).toBe('WAIT_CURRENT')
      expect(t).toEqual(before)
    }
  )

  it('keeps the bed and respects the real end plus spacing, even when intake has closed', () => {
    const { s, t } = current()
    s.accepting = false
    s.effectiveCutoff = at(-1)
    s.policy.between = 3
    const choice = remainder(s, t, demand('P1', [direct('heat')]))
    expect(choice).toMatchObject({ status: 'READY', cleaner: null, plan: { bed: 'G1', start: at(3), release: at(20) } })
    expect(() => finish(t, { at: at(1), now: at(1), uid: () => 'x', actor: 'ktv' })).toThrow()
  })

  it('waits for an actual machine release and budgets one cleaner before the same worker can start', () => {
    const { s, t, v } = current()
    s.holds = [...s.holds, busy('M1', -10, null, 'MACHINE')]
    expect(remainder(s, t, v).status).toBe('WAIT_MACHINE')
    s.holds = s.holds.slice(0, 1)
    expect(remainder(s, t, v)).toMatchObject({
      status: 'READY',
      cleaner: 'A',
      plan: { bed: 'G2', start: at(2), treatmentEnd: at(29), release: at(31) }
    })
    expect(s.holds).toHaveLength(1)
    expect(t.bed).toBe('G1')
  })

  it('never takes a target held between physical transfer and the first planned procedure', () => {
    const { s, t, v } = current()
    s.holds = [...s.holds, busy('G2', 0, 1, 'BED')]
    expect(remainder(s, t, v).status).toBe('WAIT_RESOURCES')
  })

  it('rechecks hours, duty, equipment, end-of-shift buffer and the next shift', () => {
    const { s, t, v } = current()
    s.originalEnd = at(30)
    expect(remainder(s, t, v).status).toBe('WAIT_RESOURCES')
    s.employees = [{ ...staff('A'), hours: { start: at(-5), end: at(31) } }]
    expect(remainder(s, t, v).status).toBe('READY')
    s.employees = [{ ...staff('A'), duty: 'OFF_DUTY' }]
    expect(remainder(s, t, v).status).toBe('WAIT_CLEANER')
    s.employees = [staff('A')]
    s.machines = [{ ...s.machines[0]!, admin: 'MAINTENANCE' }]
    expect(remainder(s, t, v).status).toBe('WAIT_MACHINE')
    expect(remainder({ ...s, windowKey: 'afternoon' }, t, v).status).toBe('WAIT_WINDOW')
  })
})
