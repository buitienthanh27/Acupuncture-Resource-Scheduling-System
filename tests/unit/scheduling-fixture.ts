import {
  minute,
  type Demand,
  type Employee,
  type Hold,
  type OrderItem,
  type Skill,
  type Snapshot
} from '../../src/backend/domain/scheduling/model.js'

export const now = Date.UTC(2026, 11, 18, 1)
export const at = (minutes: number) => now + minutes * minute
export function direct(id: string, durationMinutes = 15): OrderItem {
  return {
    id,
    procedureId: id,
    versionId: id + '@1',
    device: null,
    dependsOn: [],
    steps: [{ stepKind: 'DIRECT', durationMinutes, allowCloseoutHandoff: false }]
  }
}
export const electric: OrderItem = {
  ...direct('electric'),
  device: 'unit',
  steps: [
    { stepKind: 'SETUP_DIRECT', durationMinutes: 5, allowCloseoutHandoff: false },
    { stepKind: 'MACHINE_RUN', durationMinutes: 20, allowCloseoutHandoff: false },
    { stepKind: 'CLOSEOUT', durationMinutes: 2, allowCloseoutHandoff: true }
  ]
}
export function demand(id = 'P1', items: OrderItem[] = [direct('heat')], queued = at(-5)): Demand {
  return {
    id,
    patient: 'patient-' + id,
    windowKey: 'morning',
    queued,
    version: 1,
    courseVersion: 1,
    orderId: 'order-' + id,
    orderVersion: 1,
    diagnosisVersion: 1,
    guard: 'ELIGIBLE',
    prior: [],
    previousPrimary: null,
    waitUntil: null,
    bypasses: 0,
    needsExam: false,
    packageId: 'pkg',
    packageVersion: 1,
    orderFlexible: false,
    packageFlexible: true,
    items
  }
}
export function staff(
  id: string,
  methods = ['heat', 'electric'],
  skills: Skill[] = ['DIRECT', 'SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT']
): Employee {
  return {
    id,
    version: 1,
    employment: 'ACTIVE',
    duty: 'ON_DUTY',
    pending: null,
    monitorLimit: 3,
    canTreat: true,
    canExamine: true,
    qualifications: methods.map((procedureId) => ({ procedureId, skills, start: at(-240), end: null }))
  }
}
export function busy(id: string, start: number, end: number | null, kind: Hold['kind'] = 'STAFF_DIRECT'): Hold {
  return {
    id,
    stepId: id + '/' + start,
    phase: end === null ? 'ACTUAL' : 'PLANNED',
    kind,
    start: at(start),
    end: end === null ? null : at(end)
  }
}
export function fixture(queue: Demand[] = [demand()], minutes = 60): Snapshot {
  return {
    asOf: now,
    shiftEnd: at(minutes),
    effectiveCutoff: at(minutes - 20),
    accepting: minutes > 20,
    recovery: false,
    mode: 'RECOMMEND_ONLY',
    autoResumeRequired: false,
    epoch: 'epoch',
    revision: '9007199254740993',
    configVersion: 1,
    windowKey: 'morning',
    policy: {
      id: 'policy',
      version: 1,
      exam: 10,
      between: 1,
      cleanup: 2,
      transition: 1,
      move: 1,
      candidates: 10000,
      horizon: 120,
      budgetMs: 250,
      sequence: 'FLEXIBLE',
      tieBreakMode: 'CONTINUITY',
      waitAlertBypasses: 2,
      waitAlertMinutes: 30
    },
    beds: [{ id: 'G1', kind: 'TREATMENT_BED', version: 1, admin: 'ACTIVE', state: 'READY' }],
    employees: [staff('A')],
    machines: [{ id: 'M1', device: 'unit', mobility: 'FIXED_TO_STATION', admin: 'ACTIVE', location: 'G1', version: 1 }],
    holds: [],
    queue
  }
}
