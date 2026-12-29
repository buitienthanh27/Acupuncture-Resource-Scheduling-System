import { randomUUID } from 'node:crypto'
import { vi } from 'vitest'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'
import { DomainError } from '../../src/backend/domain/shared/domain-error.js'
import type { BedInfo, EmployeeInfo, MachineInfo, DutyLoad } from '../../src/backend/application/contracts/resources.js'
import type { Revision } from '../../src/backend/domain/resources/versions.js'
import type {
  CatalogStore,
  Dependencies,
  Operations,
  Permission,
  Result
} from '../../src/backend/application/ports/resources.js'
import { catalogUseCases } from '../../src/backend/bootstrap/resources.js'

export function harness() {
  const actor = randomUUID(),
    epoch = randomUUID(),
    datasetId = randomUUID()
  const who = () => ({ actor, key: randomUUID(), epoch, reason: 'test', expectedConfigVersion: 1 })
  const state: Operations = {
    datasetId,
    epoch,
    now: 1000,
    calendarVersion: 1,
    configVersion: 1,
    revision: '1',
    gate: 'PAUSED',
    snapshot: null,
    backupConfigVersion: 1,
    backupMinFreeGb: null,
    recovery: false,
    autoResumeRequired: false,
    preferences: { tieBreakMode: 'CONTINUITY', waitAlertBypasses: 2, waitAlertMinutes: 30, overdueReminderMinutes: 2 },
    calendar: {
      timezone: 'Asia/Ho_Chi_Minh',
      cutoffBeforeEndMinutes: 20,
      windows: [{ code: 'AM', start: '07:30', end: '11:30' }]
    }
  }
  const employee: EmployeeInfo = {
    id: randomUUID(),
    version: 1,
    code: 'E',
    name: 'Test',
    jobTitle: 'Therapist',
    employment: 'ACTIVE',
    duty: 'ON_DUTY',
    pending: null,
    monitorLimit: 1,
    canTreat: true,
    canExamine: false
  }
  const bed: BedInfo = {
    id: randomUUID(),
    version: 1,
    code: 'G05',
    name: 'G',
    kind: 'TREATMENT_BED',
    zone: 'A',
    sortOrder: 0,
    admin: 'ACTIVE',
    state: 'IN_TREATMENT'
  }
  const machine: MachineInfo = {
    id: randomUUID(),
    version: 1,
    code: 'M',
    name: 'T',
    device: 'NEW',
    admin: 'ACTIVE',
    mobility: 'FIXED_TO_STATION',
    location: null
  }
  const revisions: Revision[] = []
  const load: DutyLoad = {
    actual: 0,
    monitors: 0,
    plannedIds: ['unstarted'],
    busy: [{ start: 9, end: 12, kind: 'MOVE' }]
  }
  const events: string[] = []
  const permissions = new Set<Permission>()
  const executed = new Map<string, Result>()
  const repo = {
    operations: async (lock: boolean) => {
      events.push(lock ? 'singleton' : 'read')
      return state
    },
    list: async (key: 'employees' | 'beds' | 'machines') => {
      events.push(key)
      return { employees: [employee], machines: [machine], beds: [bed] }[key]
    },
    lock: async () => ({ employees: [], beds: [bed], machines: [machine] }),
    saveBed: vi.fn(async (b: BedInfo) => b),
    saveMachine: vi.fn(async (m: MachineInfo) => m),
    saveEmployee: vi.fn(async (e: EmployeeInfo) => e),
    qualifications: async () => [],
    qualify: vi.fn(async () => {}),
    closeQualification: vi.fn(async () => {}),
    assignments: async () => [],
    closeAssignment: vi.fn(),
    assign: vi.fn(),
    revisions: async (kind: string, code?: string) =>
      revisions.filter((r) => r.kind === kind && (!code || r.code === code)),
    saveRevision: vi.fn(async (v: Revision) => {
      const index = revisions.findIndex((r) => r.id === v.id)
      if (index === -1) revisions.push(v)
      else revisions[index] = v
      return v
    }),
    historicalEmployee: async () => employee,
    advance: async () => ({ revision: '2', configVersion: 2 }),
    calendar: vi.fn(),
    preferences: vi.fn()
  }
  const record = vi.fn(async () => {
    events.push('audit')
  })
  const deps: Dependencies = {
    datasetId,
    uid: randomUUID,
    publish() {
      events.push('publish')
    },
    notifyFailure: vi.fn(),
    uow: {
      async run(work) {
        const result = await work({} as TransactionContext)
        events.push('commit')
        return result
      }
    },
    catalog: { forTransaction: () => repo as unknown as CatalogStore },
    clinical: {
      async responsibilities() {
        events.push('clinical')
        return load
      },
      async affectedOrders() {
        return ['00000000-0000-4000-8000-000000000001']
      },
      async machineOccupied() {
        return false
      }
    },
    security: {
      async require(_tx, _actor, perm) {
        if (!permissions.has(perm)) throw new DomainError('FORBIDDEN')
      },
      async claim(_tx, action) {
        return executed.get(action.key) ?? null
      },
      async remember(_tx, action, result) {
        executed.set(action.key, result)
      },
      record
    }
  }
  return {
    deps,
    api: catalogUseCases(deps),
    who,
    actor,
    epoch,
    state,
    repo,
    employee,
    bed,
    machine,
    revisions,
    load,
    events,
    permissions,
    record
  }
}
