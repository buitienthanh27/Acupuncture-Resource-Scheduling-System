import { expect, it, vi } from 'vitest'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'
import type { MetricsDependencies } from '../../src/backend/application/ports/reporting.js'
import { visitOverview, bedOverview } from '../../src/backend/domain/reporting/overview.js'
import { GetOperationalKpis } from '../../src/backend/application/use-cases/reporting/operational-kpis.js'

const m = 60000,
  range = { from: 0, to: 120 * m }
function fixture() {
  const tx = {} as TransactionContext
  const session = { id: 's', packageId: 'pkg', end: 30 * m, outcome: 'NORMAL' as const, complete: true }
  const agent = {
    id: 'e',
    at: 0,
    initial: true,
    version: 1,
    admin: null,
    duty: 'ON_DUTY',
    active: true,
    canTreat: true,
    canExamine: false
  }
  const run = {
    fingerprint: 'same',
    status: 'BEST_FOUND' as const,
    resources: ['1'],
    validated: true,
    completedWithinH: 7,
    waitingCost: 9
  }
  const d: MetricsDependencies = {
    read: vi.fn(async <T>(work: (ctx: TransactionContext) => Promise<T>) => work(tx)) as MetricsDependencies['read'],
    access: vi.fn(async () => ({ sessionId: 'private' })),
    state: vi.fn(async () => ({ now: 200 * m, epoch: 'origin', revision: '12' })),
    resources: { historyOptions: async () => ({ diagnoses: [], packages: [], methods: [] }) },
    guidanceAssignments: async () => [],
    metrics: {
      read: vi.fn(async () => ({
        attendance: [],
        actual: { sessions: [session], methods: [] },
        history: {
          sessions: [
            { ...session, id: 'h' },
            { ...session, id: 'i' }
          ],
          methods: []
        },
        steps: [{ session: 's', end: 30 * m, due: 27 * m }],
        bedWork: [{ id: 'b', start: 0, end: 30 * m }],
        direct: [{ id: 'e', start: 12 * m, end: 22 * m }],
        exams: [],
        cleaning: [],
        waitingForCleaner: [],
        visits: [
          { visit: 'v', queued: -5 * m, started: 10 * m, examined: true, left: false, deferred: false },
          { visit: 'old', queued: 0, started: null, examined: true, left: true, deferred: true }
        ]
      }))
    },
    capacity: {
      capacityHistory: vi.fn(async () => ({
        currentBeds: [],
        beds: ['b'],
        employees: ['e'],
        qualified: [{ id: 'e', start: 10 * m, end: 52 * m }]
      }))
    },
    timeline: {
      timeline: vi.fn(async () => ({
        beds: [{ ...agent, id: 'b', admin: 'ACTIVE' }],
        employees: [agent, { ...agent, duty: 'OFF_DUTY', initial: false, at: 50 * m, version: 2 }],
        visits: [
          { visit: 'v', at: -2 * m, action: 'WAITING_ABSENT', version: 1 },
          { visit: 'v', at: 4 * m, action: 'WAITING_RETURN', version: 2 },
          { visit: 'old', at: 5 * m, action: 'DEFER', version: 3 }
        ],
        conflicts: []
      }))
    },
    manifest: async () => ({
      assumptions: { bed: { kind: 'HOMOGENEOUS', minutes: 30 }, staff: { minutes: 10 }, toleranceMinutes: 1 },
      simulation: { base: run, extra: { ...run, resources: ['1', '2'], completedWithinH: 9 } }
    })
  }
  return {
    tx,
    d,
    get: (signal = new AbortController().signal) => new GetOperationalKpis(d).execute('user', range, signal)
  }
}

it('POS-23-S1 counts visits and patients by arrival, keeping completed sessions independent', async () => {
  const { d, get } = fixture()
  const facts = await d.metrics.read({} as TransactionContext, { ...range, asOf: 200 * m }, null)
  const arrivals = Array.from({ length: 55 }, (_, i) => ({
    visit: 'v' + i,
    patient: 'p' + (i % 50),
    arrived: i * m,
    state: 'COMPLETED',
    measured: true,
    queued: i * m
  }))
  facts.attendance = [
    ...arrivals,
    arrivals[0]!,
    { ...arrivals[1]!, visit: 'outside', patient: 'late', arrived: range.to }
  ]
  const sessions = Array.from({ length: 45 }, (_, i) => ({ ...facts.actual.sessions[0]!, id: 's' + i }))
  facts.actual.sessions = [
    ...sessions,
    sessions[0]!,
    { ...sessions[0]!, id: 'interrupted', outcome: 'INTERRUPTED_COUNTED' }
  ]
  d.metrics.read = async () => facts
  const result = await get()
  expect(result).toMatchObject({
    arrivals: 55,
    patients: 50,
    actual: { normal: 45, interruptedCounted: 1 },
    history: { normal: 2 }
  })
  expect(result.admission.counts.reduce((a, b) => a + b, 0)).toBe(55)
  expect(JSON.stringify(result)).not.toContain('"patient"')
})

it('POS-23-S2 five exclusive groups, a measurement transfers one and duplicate tasks never add a visit', () => {
  const rows = [
    'WAITING_INITIAL_EXAM',
    'WAITING_INITIAL_EXAM',
    'PENDING_EXTERNAL',
    'QUEUED_FOR_BED',
    'QUEUED_FOR_BED',
    ...Array<string>(4).fill('QUEUED_FOR_BED'),
    'ALLOCATED',
    'TEMPORARILY_ABSENT',
    'IN_INITIAL_EXAM',
    'IN_TREATMENT'
  ].map((state, i) => ({ state, patient: 'p' + i, visit: 'v' + i, arrived: 0, queued: 0, measured: i > 4 }))
  const read = () => visitOverview([...rows, rows[2]!], { ...range, asOf: 100 * m }).waiting
  expect(read()).toMatchObject({
    total: 10,
    absent: 1,
    groups: { exam: 2, verification: 1, measurement: 2, placement: 4, reserved: 1 }
  })
  rows[3]!.measured = true
  expect(read()).toMatchObject({ total: 10, absent: 1, groups: { measurement: 1, placement: 5 } })
  rows[10]!.state = 'QUEUED_FOR_BED'
  expect(read()).toMatchObject({ total: 11, absent: 0, groups: { placement: 6 } })
})

it('POS-23-S3 filters present bed waits before max and separates a historic period from the live snapshot', async () => {
  const { d, get } = fixture()
  const read = d.metrics.read
  d.metrics.read = async (tx, w, key) => {
    const original = await read(tx, w, key)
    const visits = Array.from({ length: 45 }, (_, i) => ({
      ...original.visits[0]!,
      visit: 'sample' + i,
      queued: 0,
      started: 15 * m
    }))
    const attendance = [
      'TEMPORARILY_ABSENT',
      'WAITING_INITIAL_EXAM',
      'IN_TREATMENT',
      'ALLOCATED',
      'QUEUED_FOR_BED'
    ].map((state, i) => ({
      state,
      visit: 'waiting' + i,
      patient: 'p' + i,
      arrived: 125 * m,
      measured: true,
      queued: (i < 3 ? 125 : 159 + i) * m
    }))
    return { ...original, visits, attendance }
  }
  const report = await get()
  expect(report).toMatchObject({
    arrivals: 0,
    generatedAt: 200 * m,
    wait: { mean: 15, sample: 45, sum: 675 },
    live: { asOf: 200 * m, waiting: { total: 3, absent: 1, longestMinutes: 38 } }
  })
  expect(visitOverview([], { ...range, asOf: 1 }).waiting.longestMinutes).toBeNull()
})

it('POS-31 counts only active guidance, without adding those visits to waiting or exposing identifiers', async () => {
  const { d, get } = fixture()
  d.guidanceAssignments = async () => [
    { visitId: 'visit-one', recipientId: 'guide-A', status: 'IN_PROGRESS' },
    { visitId: 'visit-two', recipientId: 'guide-A', status: 'IN_PROGRESS' },
    { visitId: 'visit-one', recipientId: 'guide-B', status: 'CANCELLED' },
    { visitId: 'visit-three', recipientId: 'guide-C', status: 'ASSIGNED' },
    { visitId: 'visit-four', recipientId: 'guide-B', status: 'DONE' }
  ]
  const { live } = await get()
  expect(live.guidance).toEqual({ visits: 2, guides: 1 })
  expect(live.waiting.total).toBe(0)
  expect(JSON.stringify(live)).not.toMatch(/visit-one|guide-A/)
})

it('POS-23-S4 clips active intervals, unions overlap and counts a held bed separately from treatment', async () => {
  const { d } = fixture()
  const beds = Array.from({ length: 9 }, (_, i) => ({
    id: 'bed' + i,
    admin: 'ACTIVE' as const,
    state: i < 7 ? ('IN_TREATMENT' as const) : i === 7 ? ('CLEANING' as const) : ('READY' as const)
  }))
  expect(bedOverview(beds)).toEqual({ active: 9, treating: 7, ready: 1, reserved: 0, cleaning: 1 })
  d.capacity.capacityHistory = async () => ({
    beds: beds.map((b) => b.id),
    currentBeds: [
      ...beds.slice(0, 8),
      { ...beds[8]!, state: 'RESERVED' },
      { id: 'offline', admin: 'MAINTENANCE', state: 'READY' }
    ],
    employees: [],
    qualified: []
  })
  const original = d.metrics.read
  d.metrics.read = async (tx, w, key) => ({
    ...(await original(tx, w, key)),
    bedWork: [...beds.map((b) => ({ id: b.id, start: 0, end: 164 * m })), { id: 'bed1', start: 0, end: 40 * m }]
  })
  const event = {
    id: 'bed1',
    initial: true,
    version: 1,
    admin: 'ACTIVE',
    at: 0,
    active: true,
    duty: null,
    canExamine: false,
    canTreat: false
  }
  d.timeline.timeline = async () => ({
    beds: beds.map((b) => ({ ...event, id: b.id })),
    employees: [],
    visits: [],
    conflicts: null
  })
  const get = () => new GetOperationalKpis(d).execute('user', { from: 0, to: 300 * m }, new AbortController().signal)
  expect(await get()).toMatchObject({
    bedUse: { percent: 82, denominator: 1800, numerator: 1476 },
    live: { beds: { active: 9, treating: 7, ready: 0, reserved: 1, cleaning: 1 } }
  })
  d.timeline.timeline = async () => ({
    beds: [
      ...beds.map((b) => ({ ...event, id: b.id })),
      { ...event, at: 180 * m, version: 2, initial: false, admin: 'MAINTENANCE' }
    ],
    employees: [],
    visits: [],
    conflicts: null
  })
  expect((await get()).bedUse.denominator).toBe(1780)
})

it('RPT-01 merges only one read snapshot and separates history, actual, departures and paired solver results', async () => {
  const { d, get, tx } = fixture()
  const result = await get()
  expect(d.read).toHaveBeenCalledTimes(1)
  expect(d.access).toHaveBeenCalledWith(tx, 'user', 'reports:read', false)
  expect(d.metrics.read).toHaveBeenCalledWith(tx, { ...range, asOf: 200 * m }, null)
  expect(d.capacity.capacityHistory).toHaveBeenCalledWith(tx, 0, 120 * m)
  expect(d.timeline.timeline).toHaveBeenCalledWith(tx, { ...range, asOf: 200 * m }, ['v', 'old'])
  expect(result).toMatchObject({
    actual: { normal: 1 },
    history: { normal: 2 },
    simulation: { completedDelta: 2 },
    wait: { sample: 1, mean: 15, absentMinutes: 6 },
    departures: { 'AFTER_EXAM:SHIFT_CAPACITY_DEFERRED': 1 },
    directUse: { denominator: 40, percent: 25 },
    bounds: { bedBound: 4, staffBound: 4 },
    late: 1
  })
  expect(JSON.stringify(result)).not.toContain('private')
})

it('RPT-01 unknown timelines, conflicts and unverified assumptions are never treated as measured zeros', async () => {
  const { d, get } = fixture()
  delete d.manifest
  d.timeline.timeline = async () => ({ beds: [], employees: [], visits: [], conflicts: null })
  expect(await get()).toMatchObject({
    directUse: { percent: null },
    bedUse: { percent: null },
    late: null,
    conflicts: null,
    simulation: null,
    missing: { bedTimeline: true, staffTimeline: true, exits: 1 },
    bounds: { bedBound: null, staffBound: null }
  })
})

it('RPT-01 cancels or denies before reading clinical rows', async () => {
  const { d, get } = fixture()
  await expect(get(AbortSignal.abort())).rejects.toThrow()
  expect(d.access).not.toHaveBeenCalled()
  d.access = async () => {
    throw Error('denied')
  }
  await expect(get()).rejects.toThrow('denied')
  expect(d.metrics.read).not.toHaveBeenCalled()
})
