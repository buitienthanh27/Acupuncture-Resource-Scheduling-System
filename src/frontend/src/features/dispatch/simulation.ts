import type { Plan } from './dispatch'

export const start = Date.UTC(2026, 11, 18, 1)
export const additions = {
  staff: 'Thêm 1 nhân viên',
  beds: 'Thêm 1 giường',
  machines: 'Thêm 1 máy di động',
  balance: 'Ưu tiên cân bằng tải'
}
export const defaults = {
  beds: 2,
  staff: 1,
  visits: 2,
  duration: 15,
  cleanup: 2,
  window: 17,
  machines: 1,
  monitor: 2,
  exam: 10,
  examCount: 0,
  machineCount: 0,
  budget: 2000
}
export type Setup = typeof defaults
export type Addition = keyof typeof additions
export function pair(config: Setup, extra: Addition) {
  const time = (delta: number) => start + delta * 60000
  const series = <T>(n: number, build: (i: number) => T) => Array.from({ length: n }, (_, i) => build(i + 1))
  const step = (stepKind: string, durationMinutes: number) => ({
    stepKind,
    durationMinutes,
    allowCloseoutHandoff: false
  })
  const skills = ['SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT']
  const queue = series(config.visits, (i) => {
    const id = 'S' + i,
      machine = i <= config.machineCount
    const steps = machine
      ? [step('SETUP_DIRECT', 1), step('MACHINE_RUN', config.duration), step('CLOSEOUT', 1)]
      : [step('DIRECT', config.duration)]
    return {
      id,
      patient: id,
      orderId: id,
      version: 1,
      courseVersion: 1,
      orderVersion: 1,
      diagnosisVersion: 1,
      windowKey: 'AM',
      queued: time(-Math.max(config.visits, 5) + i - 1),
      guard: 'ELIGIBLE',
      bypasses: 0,
      waitUntil: null,
      needsExam: i <= config.examCount,
      prior: ['NV1'],
      previousPrimary: 'NV1',
      packageId: machine ? 'PK2' : 'PK1',
      packageVersion: 1,
      orderFlexible: false,
      packageFlexible: false,
      items: [
        {
          id: 'I',
          versionId: machine ? 'V2' : 'V1',
          procedureId: machine ? 'P2' : 'P1',
          device: machine ? 'DEV' : null,
          dependsOn: [],
          steps
        }
      ]
    }
  })
  const policy = {
    id: 'POL',
    version: 1,
    exam: config.exam,
    between: 1,
    cleanup: config.cleanup,
    transition: 1,
    move: 1,
    candidates: 10000,
    horizon: config.window,
    budgetMs: config.budget,
    sequence: 'FIXED',
    tieBreakMode: 'CONTINUITY',
    waitAlertBypasses: 2,
    waitAlertMinutes: 30
  }
  function scenario(added?: Addition) {
    const size = (key: Exclude<Addition, 'balance'>) => config[key] + Number(added === key)
    const beds = series(size('beds'), (i) => ({
      id: 'G' + i,
      kind: 'TREATMENT_BED',
      version: 1,
      admin: 'ACTIVE',
      state: 'READY'
    }))
    if (config.examCount) beds.push({ id: 'K1', kind: 'EXAM_DESK', version: 1, admin: 'ACTIVE', state: 'READY' })
    const employees = series(size('staff'), (i) => ({
      id: 'NV' + i,
      version: 1,
      employment: 'ACTIVE',
      duty: 'ON_DUTY',
      pending: null,
      canTreat: true,
      canExamine: true,
      monitorLimit: config.monitor,
      qualifications: [
        { procedureId: 'P1', skills: ['DIRECT'], start: time(-60), end: null },
        { procedureId: 'P2', skills, start: time(-60), end: null }
      ]
    }))
    const machines = series(size('machines'), (i) => ({
      id: 'M' + i,
      device: 'DEV',
      admin: 'ACTIVE',
      version: 1,
      mobility: 'PORTABLE_POOL',
      location: null
    }))
    const horizon = time(config.window)
    return {
      dataset: 'SYNTHETIC',
      seed: 'deskV1',
      horizon,
      snapshot: {
        asOf: start,
        shiftEnd: horizon,
        effectiveCutoff: start,
        accepting: false,
        recovery: false,
        mode: 'RECOMMEND_ONLY',
        autoResumeRequired: false,
        epoch: 'test',
        revision: '1',
        configVersion: added === 'balance' ? 2 : 1,
        windowKey: 'AM',
        policy: added === 'balance' ? { ...policy, tieBreakMode: 'BALANCE_LOAD' } : policy,
        employees,
        machines,
        beds,
        holds: [],
        queue
      }
    }
  }
  return { before: scenario(), after: scenario(extra) }
}

export interface Run {
  manifest: ReturnType<typeof pair>['before'] & {
    inputHash: string
    solverVersion: string
    termination: string
    exploredCount: number
    budget: { candidates: number; budgetMs: number }
  }
  metrics: {
    completedWithinH: number
    drainEnd: number | null
    bedUtilization: number | null
    waitingCost: number
    pendingWait: number
    meanServedWait: number | null
    cleanupMinutes: number
    packages: Record<string, number>
    methods: Record<string, number>
  }
  schedule: Plan[]
  skipped: { reason: string; visit: string }[]
}
export interface Comparison {
  before: Run
  after: Run
  comparison: { completedDelta: number; waitingDelta: number; stops: string[] }
}
export const bedBound = (run: Run) => {
  const { snapshot: b, horizon } = run.manifest
  const fastest = Math.min(...b.queue.map((v) => v.items[0]!.steps.reduce((n, s) => n + s.durationMinutes, 0)))
  return (
    b.beds.filter((x) => x.kind === 'TREATMENT_BED').length *
    Math.floor((horizon - b.asOf) / 60000 / (fastest + b.policy.cleanup))
  )
}
