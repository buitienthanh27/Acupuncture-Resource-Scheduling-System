import { expect, it, vi } from 'vitest'
import type { ImportDependencies } from '../../src/backend/application/ports/clinical/history-import.js'
import { RecordRetroactiveSession } from '../../src/backend/application/use-cases/patients/record-retroactive-session.js'

const input = {
  patientId: 'p',
  courseId: 'c',
  reference: 'P-123',
  sourceRef: 'A',
  diagnosis: 'D',
  originalConfirmer: 'Người ký',
  outcome: 'Hoàn tất',
  items: [
    {
      method: 'M',
      outcome: 'Hoàn tất',
      people: [
        { code: 'NV1', role: 'Trực tiếp' },
        { code: 'NV2', role: 'Giám sát' }
      ],
      start: '2025-11-17T08:00',
      end: '2025-11-17T08:30'
    }
  ]
}
function setup() {
  const tx = {}
  const patient = { id: 'p', internalCode: 'old-A', displayName: 'Mẫu', active: true }
  const course = { id: 'c', number: 7, total: 10, completed: 10, status: 'ACTIVE', packageId: 'pkg' }
  const get = vi.fn(async () => patient)
  const inspect = vi.fn(async () => ({
    person: { ...patient, name: patient.displayName },
    courses: [course],
    loaded: [],
    visits: [],
    methods: [{ id: 'method', count: 8, last: 0 }]
  }))
  const save = vi.fn()
  const staff = [
    { id: '1', code: 'NV1', employment: 'INACTIVE' },
    { id: '2', code: 'NV2', employment: 'ACTIVE', canExamine: true }
  ]
  const common = { name: 'Mẫu', status: 'RETIRED', version: 1, approvedAt: 1, endedAt: Date.parse('2026-01-01') }
  const checks = vi.fn()
  const deps = {
    uow: { run: (work: (t: object) => Promise<unknown>) => work(tx) },
    security: { require: checks },
    patients: { forTransaction: () => ({ get }) },
    history: { inspect, save },
    proof: async () => null,
    windows: {
      current: async () => ({ configVersion: 1, epoch: 'epoch', recovery: false, now: Date.parse('2026-01-01') })
    },
    resources: {
      configuration: async () => ({ version: 1, policy: { uses: 21, returnDays: 7, reviewAfter: 42 } }),
      roster: async () => ({ employees: staff }),
      historyOptions: async () => ({
        diagnoses: [{ ...common, id: 'dx', code: 'D' }],
        methods: [{ ...common, id: 'v', procedureId: 'method', code: 'M' }],
        packages: [{ ...common, id: 'pkg', code: 'PKG' }]
      })
    },
    digest: (s: string) => s
  } as unknown as ImportDependencies
  return { use: new RecordRetroactiveSession(deps), checks, save, tx, get }
}

it('OPS-01 preview uses historical evidence, keeps the real participants, and recomputes the count once', async () => {
  const { use, checks, save, tx } = setup()
  const out = await use.execute('operator', input)
  if (!('groups' in out)) throw Error('Missing preview')
  expect(checks).toHaveBeenCalledWith(tx, 'operator', 'backfill:write')
  expect(out.groups[0]).toMatchObject({
    existing: true,
    code: 'old-A',
    problems: [],
    pending: 1,
    methods: [{ code: 'M', before: 8, after: 9 }],
    courses: [{ linked: 'c', prior: 10, after: 11, over: 1 }],
    visits: [
      {
        primary: '',
        retired: true,
        people: [{ id: '1' }, { id: '2' }],
        items: [{ start: Date.parse('2025-11-17T01:00Z') }]
      }
    ]
  })
  expect(save).not.toHaveBeenCalled()
})
it('OPS-01 rejects missing authority and mismatched course before saving', async () => {
  const { use, checks, get, save } = setup()
  checks.mockRejectedValueOnce(Error('FORBIDDEN'))
  await expect(use.execute('operator', input)).rejects.toThrow('FORBIDDEN')
  expect(get).not.toHaveBeenCalled()
  await expect(use.execute('operator', { ...input, courseId: 'other' })).rejects.toThrow('COURSE_CONFLICT')
  expect(save).not.toHaveBeenCalled()
})
