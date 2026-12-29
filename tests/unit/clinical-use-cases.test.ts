import { expect, it, vi } from 'vitest'
import type { VisitDependencies, VisitStore } from '../../src/backend/application/ports/clinical/intake.js'
import type { Course, Visit } from '../../src/backend/domain/clinical/intake.js'
import { CheckInPatientVisit, CancelWaitingVisit } from '../../src/backend/application/use-cases/patients/visits.js'
import {
  ToggleIntakeGate,
  ExtendIntake,
  RevokeIntake
} from '../../src/backend/application/use-cases/patients/windows.js'
import { csvHeader, ImportPatientsCsv } from '../../src/backend/application/use-cases/patients/import-patients.js'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'
import type { PatientDependencies, UsageDependencies } from '../../src/backend/application/ports/clinical/intake.js'
import type { Patient } from '../../src/backend/domain/clinical/intake.js'
import type { UsageHistory } from '../../src/backend/domain/clinical/history.js'
import {
  CreatePatient,
  ReadPatient,
  SearchPatient,
  UpdatePatient
} from '../../src/backend/application/use-cases/patients/patients.js'
import {
  GetMethodEligibility,
  lockedEligibility
} from '../../src/backend/application/use-cases/treatments/eligibility.js'

import type { DeskDependencies } from '../../src/backend/application/ports/clinical/desk.js'
import { ConfirmOrder, ReadOrderOptions } from '../../src/backend/application/use-cases/treatments/orders.js'
import {
  lockedOrderGuard,
  ReadOrderReview,
  ReviewOrder
} from '../../src/backend/application/use-cases/treatments/review-order.js'
import { ConfirmPatientDiagnosis } from '../../src/backend/application/use-cases/treatments/diagnoses.js'
import type { CurrentOrder, OrderDependencies } from '../../src/backend/application/ports/clinical/orders.js'
import { VisitWorkflow } from '../../src/backend/application/use-cases/patients/visit-workflow.js'
import {
  StartInitialExam,
  FinishExamPendingDetails
} from '../../src/backend/application/use-cases/examinations/initial-exams.js'

const tx = {} as TransactionContext
const sample = { internalCode: 'P', displayName: 'Test', phone: '0123456789' }
const user = { actor: 'a', key: 'test', reason: 'Test', epoch: 'epoch', expectedConfigVersion: 1 }
function harness() {
  const calls: string[] = []
  let row: Patient | null = null
  const history: UsageHistory = { patientId: 'p', executions: [], cycleStart: new Map(), reviewRequired: false }
  const d: PatientDependencies & UsageDependencies = {
    uid: () => 'p',
    notifyFailure: vi.fn(),
    publish: vi.fn(() => {
      calls.push('publish')
    }),
    uow: {
      async run(fn) {
        const r = await fn(tx)
        calls.push('commit')
        return r
      }
    },
    revisions: {
      async advance() {
        return { revision: '2', configVersion: 1 }
      }
    },
    security: {
      require: vi.fn(async () => {}),
      claim: vi.fn(async () => null),
      remember: vi.fn(async () => {}),
      record: vi.fn(async () => {})
    },
    patients: {
      forTransaction(context) {
        expect(context).toBe(tx)
        return {
          async get(id, lock) {
            calls.push(lock ? 'lock' : 'read')
            return row?.id === id ? row : null
          },
          async candidates() {
            return row ? [row] : []
          },
          async save(p) {
            row = p
            calls.push('save')
          },
          async search(key) {
            return key === '6789' && row
              ? [
                  {
                    patient: row,
                    course: {
                      id: 'c',
                      patientId: 'p',
                      status: 'ACTIVE',
                      version: 1,
                      completed: 3,
                      total: 10,
                      packageId: 'pkg'
                    }
                  }
                ]
              : []
          }
        }
      }
    },
    windows: {
      async datasetId() {
        return 'local'
      },
      async current(context, lock) {
        expect(context).toBe(tx)
        calls.push(lock ? 'window' : 'inspect')
        return {
          calendarVersion: 1,
          configVersion: 1,
          epoch: 'epoch',
          accepting: false,
          autoResumeRequired: false,
          recovery: false,
          now: 120,
          windowKey: null
        }
      }
    },
    usage: {
      async history(context, patientId) {
        expect(context).toBe(tx)
        expect(patientId).toBe('p')
        calls.push('history')
        return history
      }
    },
    configuration: {
      async configuration() {
        return {
          version: 1,
          preferences: {
            tieBreakMode: 'CONTINUITY',
            waitAlertBypasses: 2,
            waitAlertMinutes: 30,
            overdueReminderMinutes: 1
          },
          policy: {
            id: 'v',
            version: 2,
            uses: 1,
            returnDays: 1,
            reviewAfter: 3,
            exam: 5,
            between: 1,
            cleanup: 2,
            transition: 1,
            move: 1,
            candidates: 4,
            horizon: 10,
            budgetMs: 100,
            concurrentPairs: []
          }
        }
      }
    }
  }
  return { d, calls, history }
}
it('INT-01 writes patient, revision and audit before publishing, reads minimal search and checks stale identity', async () => {
  const { d, calls } = harness()
  const create = new CreatePatient(d)
  await create.execute(user, sample)
  expect(calls).toEqual(['inspect', 'window', 'save', 'commit', 'publish'])
  expect(d.security.record).toHaveBeenCalledWith(
    tx,
    expect.objectContaining({ entity: 'p', after: { id: 'p', version: 1 } })
  )
  expect(d.security.remember).toHaveBeenCalledTimes(1)
  await expect(create.execute({ ...user, key: '2' }, { ...sample, internalCode: 'Q' })).rejects.toThrow(
    'REVIEW_DUPLICATE'
  )
  const [profile] = await new SearchPatient(d).execute('a', '6789')
  expect(profile).toMatchObject({ phoneTail: '6789', course: { progress: { next: 4, total: 10 } } })
  expect(profile).not.toHaveProperty('phone')
  const target = { id: 'p', expectedVersion: 1 }
  await new UpdatePatient(d).execute({ ...user, key: '3' }, target, { ...sample, displayName: 'Revised' })
  await expect(new UpdatePatient(d).execute({ ...user, key: '4' }, target, sample)).rejects.toThrow('STALE_REVISION')
  expect(await new ReadPatient(d).execute('a', 'p')).toMatchObject({ displayName: 'Revised', version: 2 })
  expect(d.publish).toHaveBeenCalledTimes(2)
})
it('INT-01 replay and access denial never save twice or disclose records', async () => {
  const { d, calls } = harness()
  const result = { value: { id: 'p', version: 1 }, revision: '2', configVersion: 1, pending: false }
  vi.mocked(d.security.claim).mockResolvedValueOnce(result)
  expect(await new CreatePatient(d).execute(user, sample)).toEqual(result)
  vi.mocked(d.security.require).mockRejectedValue(new Error('FORBIDDEN'))
  await expect(new ReadPatient(d).execute('a', 'p')).rejects.toThrow('FORBIDDEN')
  expect(calls).toEqual(['inspect', 'commit'])
  expect(d.publish).not.toHaveBeenCalled()
})
it('INT-01 preview checks both sides of a CSV duplicate, missing codes and quoted fields, rollback on failure', async () => {
  const { d, calls } = harness()
  const importer = new ImportPatientsCsv(d, (s) => s)
  const csv = csvHeader + '\r\nP1,Test,0123,,,,\r\nP2,Test,0123,,,,\r\n,Other,,,,,'
  expect(await importer.execute(user, { csv })).toEqual({
    rows: 3,
    previewId: null,
    problems: [
      { line: 2, code: 'REVIEW_DUPLICATE' },
      { line: 3, code: 'REVIEW_DUPLICATE' },
      { line: 4, code: 'INVALID_PATIENT' }
    ]
  })
  expect(calls).not.toContain('save')
  await expect(importer.execute(user, { csv: csvHeader + '\nP,"unterminated' })).rejects.toThrow('INVALID_CSV')
  const file = '\uFEFF' + csvHeader + '\nP1,"Test, A",0123,1999,001,OTHER,"A ""1"""\nP2,Other,,,,,'
  const preview = await importer.execute(user, { csv: file })
  if (!preview || !('previewId' in preview) || !preview.previewId) throw Error('Preview failed')
  const previewId = preview.previewId
  await expect(importer.execute(user, { csv: file + 'x', previewId })).rejects.toThrow('STALE_PREVIEW')
  calls.length = 0
  vi.mocked(d.security.record).mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('rollback'))
  await expect(importer.execute(user, { csv: file, previewId })).rejects.toThrow('rollback')
  expect(calls.filter((c) => c === 'save')).toHaveLength(2)
  expect(calls).not.toContain('commit')
  expect(d.publish).not.toHaveBeenCalled()
  expect(d.security.remember).not.toHaveBeenCalled()
})
async function frontDesk() {
  const { d } = harness()
  await new CreatePatient(d).execute(user, sample)
  let visit: Visit | null = null,
    course: Course | null = null
  const store: VisitStore = {
    openCourse: async () => course,
    addCourse: async (c) => {
      course = c
    },
    active: async () => visit,
    deferred: async () => null,
    needsExam: async () => true,
    addVisit: async (v) => {
      visit = v
    },
    leave: vi.fn(async () => {
      visit = null
    })
  }
  const original = {
    key: '2026-12-17/AM',
    start: 0,
    cutoff: 100,
    end: 150,
    calendarVersion: 1,
    openedAt: 0,
    openedBy: 'a'
  }
  let snapshot: typeof original & {
    extension?: { until: number; approvedBy: string; approvedAt: number; reason: string }
  } = original
  let gate: 'OPEN' | 'PAUSED' = 'PAUSED'
  const deps: VisitDependencies = {
    ...d,
    visits: { forTransaction: () => store },
    windows: {
      ...d.windows,
      async current(context, lock) {
        const base = await d.windows.current(context, lock)
        return { ...base, now: 95, accepting: gate === 'OPEN', windowKey: snapshot.key, snapshot }
      },
      async lockedWindow() {
        return { snapshot, gate, now: 95, opened: true, epoch: 'epoch', configVersion: 1, recovery: false }
      },
      async saveWindow(_tx, next, status) {
        snapshot = next
        gate = status
      }
    }
  }
  const checkIn = {
    patientId: 'p',
    patientVersion: 1,
    present: true as const,
    courseId: null,
    courseVersion: null,
    windowKey: original.key,
    external: false
  }
  return { deps, checkIn, store, current: () => ({ gate, snapshot, course, visit }) }
}
it('INT-04/07/08 gate, extension and revocation require fresh authority and preserve shift end', async () => {
  const {
    deps,
    current,
    checkIn: { windowKey }
  } = await frontDesk()
  const gate = new ToggleIntakeGate(deps),
    extend = new ExtendIntake(deps)
  await expect(extend.execute(user, { windowKey, until: 130 })).rejects.toThrow('INTAKE_CLOSED')
  await gate.execute(user, { windowKey, gate: 'OPEN' })
  await expect(extend.execute(user, { windowKey, until: 151 })).rejects.toThrow('INVALID_EXTENSION')
  await expect(extend.execute({ ...user, reason: '' }, { windowKey, until: 130 })).rejects.toThrow('INVALID_COMMAND')
  vi.mocked(deps.security.require).mockRejectedValueOnce(new Error('FORBIDDEN'))
  await expect(extend.execute(user, { windowKey, until: 130 })).rejects.toThrow('FORBIDDEN')
  expect(current().snapshot.extension).toBeUndefined()
  await extend.execute(user, { windowKey, until: 130 })
  expect(deps.security.require).toHaveBeenLastCalledWith(tx, 'a', 'intake:extend')
  expect(current().snapshot).toMatchObject({ end: 150, extension: { until: 130, approvedBy: 'a', reason: 'Test' } })
  await gate.execute(user, { windowKey, gate: 'PAUSED' })
  await new RevokeIntake(deps).execute(user, { windowKey })
  expect(current().gate).toBe('PAUSED')
  expect(current().snapshot.extension).toBeUndefined()
})
it('INT-02/04 check-in uses the current window, does not allocate, and cancellation preserves a pending course', async () => {
  const { deps, checkIn, store, current } = await frontDesk()
  const api = new CheckInPatientVisit(deps)
  await expect(api.execute(user, checkIn)).rejects.toThrow('INTAKE_CLOSED')
  await new ToggleIntakeGate(deps).execute(user, { windowKey: checkIn.windowKey, gate: 'OPEN' })
  await api.execute(user, checkIn)
  expect(current().course).toMatchObject({ total: null, status: 'PENDING_INITIAL_EXAM', completed: 0 })
  const v = current().visit!
  expect(v.state).toBe('WAITING_INITIAL_EXAM')
  await new ToggleIntakeGate(deps).execute(user, { windowKey: checkIn.windowKey, gate: 'PAUSED' })
  expect(current().visit).toEqual(v)
  await new CancelWaitingVisit(deps).execute(user, {
    action: 'CANCEL',
    confirmed: true,
    patientId: 'p',
    visitId: v.id,
    version: 1
  })
  expect(store.leave).toHaveBeenCalledWith(expect.objectContaining({ state: 'LEFT_WAITING' }), true)
  expect(current().course?.completed).toBe(0)
})
it('INT-03 leaves external orders unverified and rejects check-in while temporarily absent', async () => {
  const { deps, checkIn, store } = await frontDesk()
  await new ToggleIntakeGate(deps).execute(user, { windowKey: checkIn.windowKey, gate: 'OPEN' })
  const api = new CheckInPatientVisit(deps)
  const pending = await api.execute(user, { ...checkIn, external: true })
  expect(pending.value).toMatchObject({ status: 'PENDING_EXTERNAL' })
  const current = await store.active('p')
  store.active = async () => ({ ...current!, state: 'TEMPORARILY_ABSENT' })
  await expect(api.execute(user, checkIn)).rejects.toThrow('ACTIVE_VISIT')
})
it('INT-05 reads the patient under lock and applies current policy per logical procedure', async () => {
  const { d, calls, history } = harness()
  await new CreatePatient(d).execute(user, sample)
  calls.length = 0
  history.executions = [
    { patientId: 'p', procedureId: 'E', executionId: 'x', orderItemId: 'i', completedAt: 50, status: 'COMPLETED' },
    { patientId: 'p', procedureId: 'M', executionId: 'y', orderItemId: 'j', completedAt: 60, status: 'COMPLETED' }
  ]
  const use = new GetMethodEligibility(d)
  const result = await use.execute('a', 'p', ['E', 'E', 'N'])
  expect(result).toHaveLength(2)
  expect(result[0]).toMatchObject({
    reason: 'WAIT_AFTER_ALTERNATIVE',
    limit: 1,
    policyVersion: 2,
    methodCount: 1,
    blockedUntil: 86400060
  })
  expect(result[1]).toMatchObject({ blockedUntil: null, allowed: true })
  expect(calls).toEqual(['lock', 'window', 'history', 'commit'])
  expect(d.security.require).toHaveBeenCalledWith(tx, 'a', 'patients:read')
  await expect(use.execute('a', 'q', ['E'])).rejects.toThrow('PATIENT_UNAVAILABLE')
  history.patientId = 'other'
  await expect(lockedEligibility(d, tx, 'p', [{ procedureId: 'M', orderItemId: 'new' }])).rejects.toThrow(
    'HISTORY_MISMATCH'
  )
})

it.each([
  ['wrong-desk', 'RESOURCE_CONFLICT'],
  ['off', 'EXAMINER_UNAVAILABLE'],
  ['pending', 'EXAMINER_UNAVAILABLE'],
  ['actual', 'EXAMINER_UNAVAILABLE'],
  ['monitor', 'EXAMINER_UNAVAILABLE'],
  ['calendar', 'EXAMINER_UNAVAILABLE'],
  ['overrun', 'EXAM_TOO_LATE'],
  ['other-plan', 'RESOURCE_CONFLICT'],
  ['adjacent', ''],
  ['own-plan', '']
])('INT-03 locks desk and employee, checks actual and planned windows before start %s', async (kind, code) => {
  const { deps, checkIn, current } = await frontDesk()
  const gate = new ToggleIntakeGate(deps)
  await gate.execute(user, { windowKey: checkIn.windowKey, gate: 'OPEN' })
  await new CheckInPatientVisit(deps).execute(user, checkIn)
  const { course, visit, snapshot } = current()
  const now = 95,
    end = now + 12 * 60000
  snapshot.end = kind === 'overrun' ? end - 1 : end
  const start = vi.fn()
  const lockAndRead = vi.fn(async () => ({
    beds: [{ id: 'desk', kind: kind === 'wrong-desk' ? 'BED' : 'EXAM_DESK', state: 'READY', admin: 'ACTIVE' }],
    employees: [
      {
        id: 'doc',
        canExamine: true,
        employment: 'ACTIVE',
        duty: kind === 'off' ? 'OFF_DUTY' : 'ON_DUTY',
        pending: kind === 'pending'
      }
    ]
  }))
  const resources = {
    lockAndRead,
    async configuration() {
      return { version: 1, policy: { version: 4, exam: 10, cleanup: 2, transition: 1 } }
    },
    async readDuty() {
      return {
        load: {
          actual: Number(kind === 'actual'),
          monitors: Number(kind === 'monitor'),
          busy: kind === 'calendar' ? [{ start: now + 10 * 60000, end: null }] : []
        }
      }
    }
  }
  const repo = {
    start,
    async holds() {
      return [
        {
          id: 'desk',
          start: kind === 'adjacent' ? end : now,
          plannedExamId: kind === 'own-plan' ? 'exam' : 'other',
          end: null,
          kind: 'EXAM_DESK'
        }
      ]
    }
  }
  const d = { ...deps, resources, desk: { forTransaction: () => repo } } as unknown as DeskDependencies
  const result = new StartInitialExam(d).execute(user, {
    patientId: 'p',
    courseId: course!.id,
    courseVersion: course!.version,
    visitId: visit!.id,
    version: visit!.version,
    examId: 'exam',
    examinerId: 'doc',
    examDeskId: 'desk'
  })
  if (code) {
    await expect(result).rejects.toThrow(code)
    expect(start).not.toHaveBeenCalled()
  } else {
    await expect(result).resolves.toMatchObject({ value: { status: 'IN_INITIAL_EXAM', policyVersion: 4 } })
    expect(start).toHaveBeenCalledWith(
      expect.objectContaining({ state: 'IN_INITIAL_EXAM' }),
      expect.objectContaining({ due: now + 10 * 60000, deskBuffer: 2, staffBuffer: 1 }),
      'exam'
    )
  }
  expect(lockAndRead).toHaveBeenCalledWith(tx, { employees: ['doc'], beds: ['desk'], machines: [] })
})

it('OC07 POS-02 reception finds the existing visit under the patient lock without repeating check-in', async () => {
  const { deps, current, checkIn } = await frontDesk()
  await new ToggleIntakeGate(deps).execute(user, { windowKey: checkIn.windowKey, gate: 'OPEN' })
  await new CheckInPatientVisit(deps).execute(user, checkIn)
  const args = [{ orders: deps }, {}, {}, {}] as unknown as ConstructorParameters<typeof VisitWorkflow>
  const workflow = new VisitWorkflow(...args)
  const actor = {
    accountId: 'a',
    employeeId: null,
    stationId: 'one',
    position: 'RECEPTION' as const,
    mayCompleteRecord: false,
    mayRecordDischarge: false,
    mayCloseCourse: false,
    mayApproveResume: false,
    mayReviewCategory: false,
    mayConfirmForOther: false
  }
  const command = {
    ...checkIn,
    action: 'CHECK_IN' as const,
    key: 'repeated',
    expectedConfigVersion: 1,
    expectedRecoveryEpoch: 'epoch'
  }
  const result = await workflow.execute(tx, actor, command, null, user)
  expect(result).toEqual({ existing: true, visitId: current().visit!.id, status: 'WAITING_INITIAL_EXAM', version: 1 })
  await expect(workflow.execute(tx, { ...actor, position: 'TECHNICIAN' }, command, null, user)).rejects.toThrow(
    'FORBIDDEN'
  )
})

it('OC07 POS-03 missing details keep the original exam and both buffers, failed audit does not publish', async () => {
  const { deps, current, checkIn } = await frontDesk()
  await new ToggleIntakeGate(deps).execute(user, { windowKey: checkIn.windowKey, gate: 'OPEN' })
  await new CheckInPatientVisit(deps).execute(user, checkIn)
  const { course, visit } = current()
  visit!.state = 'IN_INITIAL_EXAM'
  const held = { id: 'exam', started: 50, examinerId: 'doc', examDeskId: 'desk', staffBuffer: 1, deskBuffer: 2 }
  const finish = vi.fn()
  const scoped = vi.fn(() => ({ running: async () => held, finish }))
  const d = {
    ...deps,
    desk: { forTransaction: scoped },
    resources: { lockAndRead: vi.fn() },
    publish: vi.fn()
  } as unknown as DeskDependencies
  const input = {
    patientId: 'p',
    visitId: visit!.id,
    version: visit!.version,
    courseId: course!.id,
    courseVersion: course!.version,
    examId: held.id,
    result: 'Exam result'
  }
  const action = new FinishExamPendingDetails(d)
  vi.mocked(d.security.record).mockRejectedValueOnce(new Error('audit failed'))
  await expect(action.execute(user, input)).rejects.toThrow('audit failed')
  expect(d.publish).not.toHaveBeenCalled()
  const receipt = await action.execute(user, input)
  expect(receipt.value).toMatchObject({ visitId: visit!.id, status: 'PENDING_ORDER_DETAILS' })
  expect(finish).toHaveBeenCalledWith(
    expect.objectContaining({ state: 'PENDING_ORDER_DETAILS' }),
    held,
    95,
    user.actor,
    input.result
  )
  expect(scoped).toHaveBeenCalledWith(tx)
  expect(d.security.remember).toHaveBeenCalledWith(
    tx,
    expect.objectContaining({ operation: 'EXAM_FINISHED_PENDING_ORDER' }),
    receipt
  )
  expect(d.publish).toHaveBeenCalledTimes(1)
})

async function orderScenario() {
  const { deps, checkIn, store, current } = await frontDesk()
  await new ToggleIntakeGate(deps).execute(user, { windowKey: checkIn.windowKey, gate: 'OPEN' })
  await new CheckInPatientVisit(deps).execute(user, { ...checkIn, external: true })
  const active = current().visit!
  const course = current().course!
  let visit = { ...active }
  store.active = async () => visit
  const source = {
    code: 'D',
    catalogId: 'old',
    id: 'old-record',
    patientId: 'p',
    actor: 'other-user',
    employeeId: 'old-employee',
    effectiveFrom: 1,
    effectiveTo: null,
    source: 'old-source',
    reason: 'old-reason'
  }
  const history: UsageHistory = { patientId: 'p', reviewRequired: false, executions: [], cycleStart: new Map() }
  const diagnoses = Array.from({ length: 42 }, (_, i) => ({
    visitId: 'old-' + i,
    patientId: 'p',
    status: 'COMPLETED',
    catalogId: i < 10 ? 'new' : 'old',
    primaryCode: 'D',
    completedAt: 72 - i
  }))
  const chart = { history, diagnoses, current: source }
  const pkg = {
    id: 'pkg',
    code: 'pkg',
    name: 'Package',
    version: 4,
    sequence: 'FIXED',
    defaultSessions: 10,
    procedureIds: ['E']
  }
  const catalog = {
    packages: [pkg],
    diagnoses: [{ id: 'new', name: 'Current', code: 'D', version: 2 }],
    methods: [{ id: 'v1', procedureId: 'E', name: 'Example', version: 1, totalMinutes: 10, steps: [] }]
  }
  const save = vi.fn(),
    pair = vi.fn(async () => true)
  const resources = {
    lockAndRead: async () => ({ employees: [{ id: 'employee', canExamine: true, employment: 'ACTIVE' }] }),
    configuration: async () => ({ version: 1, policy: { version: 1, uses: 21, returnDays: 7, reviewAfter: 42 } }),
    treatmentOptions: async () => catalog,
    procedurePair: pair,
    activeDiagnosis: async () => true
  }
  const d = {
    ...deps,
    digest: (s: string) => s,
    orders: { chart: async () => chart, save },
    resources,
    desk: { forTransaction: () => ({}) }
  } as unknown as OrderDependencies
  const options = () => new ReadOrderOptions(d).execute(user.actor, 'p', visit.id)
  const command = new ConfirmOrder(d)
  const input = {
    patientId: 'p',
    courseId: course.id,
    courseVersion: course.version,
    visitId: visit.id,
    version: visit.version,
    historyRevision: (await options()).historyRevision,
    packageId: 'pkg',
    total: 9,
    employeeId: 'employee',
    diagnosisId: 'new',
    source: 'test',
    clinicalReason: 'test',
    allowReorder: false,
    externalVerified: true,
    review: null
  }
  return {
    d,
    options,
    save,
    command,
    input,
    source,
    history,
    pair,
    pkg,
    chart,
    catalog,
    store,
    course,
    active,
    next: () => {
      visit = { ...visit, id: 'following' }
    }
  }
}
it('INT-03/06 a verified external order requires explicit permission, a current package and a real total', async () => {
  const { d, command, input, save, pkg, pair, chart, options } = await orderScenario()
  chart.diagnoses.length = 0
  const valid = { ...input, historyRevision: (await options()).historyRevision }
  vi.mocked(d.security.require).mockRejectedValueOnce(new Error('FORBIDDEN'))
  await expect(command.execute(user, valid)).rejects.toThrow('FORBIDDEN')
  await expect(command.execute(user, { ...valid, externalVerified: false })).rejects.toThrow('SOURCE_REQUIRED')
  await expect(command.execute(user, { ...valid, total: 0 })).rejects.toThrow('INVALID_TOTAL')
  await expect(command.execute(user, { ...valid, packageId: 'old' })).rejects.toThrow('STALE_REVISION')
  await expect(command.execute(user, { ...valid, diagnosisId: 'old' })).rejects.toThrow('STALE_REVISION')
  await expect(command.execute(user, { ...valid, allowReorder: true })).rejects.toThrow('REORDER_FORBIDDEN')
  pair.mockResolvedValueOnce(false)
  await expect(command.execute(user, valid)).rejects.toThrow('STALE_REVISION')
  expect(save).not.toHaveBeenCalled()
  pkg.sequence = 'FLEXIBLE'
  await command.execute(user, valid)
  expect(save).toHaveBeenCalledWith(
    tx,
    expect.objectContaining({
      sequence: 'FIXED',
      total: 9,
      external: true,
      items: [expect.objectContaining({ procedureId: 'E', procedureVersionId: 'v1' })]
    })
  )
})
it('INT-06 visit 43 and 44 have independent reviews, preserve the prior code version and never carry forward stale evidence', async () => {
  const { options, command, input, source, save, next, chart } = await orderScenario()
  const before = { ...source }
  const review = { decision: 'CONTINUE' as const, reason: 'reason', source: 'source' }
  expect(await options()).toMatchObject({ consecutive: 42, reviewRequired: true })
  await expect(command.execute(user, input)).rejects.toThrow('DIAGNOSIS_REVIEW')
  await expect(command.execute(user, { ...input, review: { ...review, source: ' ' } })).rejects.toThrow(
    'DIAGNOSIS_REVIEW'
  )
  await expect(command.execute(user, { ...input, review: { ...review, reason: '' } })).rejects.toThrow(
    'DIAGNOSIS_REVIEW'
  )
  await expect(command.execute(user, { ...input, clinicalReason: '', review })).rejects.toThrow('INVALID_DIAGNOSIS')
  await command.execute(user, { ...input, review })
  expect(source).toEqual(before)
  expect(save).toHaveBeenCalledWith(
    tx,
    expect.objectContaining({
      previousId: 'old-record',
      diagnosis: expect.objectContaining({
        catalogId: 'new',
        code: 'D',
        employeeId: 'employee',
        actor: 'a',
        source: 'test'
      }),
      code: expect.objectContaining({ version: 2 }),
      review: expect.objectContaining({ visitId: input.visitId, source: 'source' })
    })
  )
  next()
  chart.diagnoses.unshift({ ...chart.diagnoses[0]!, visitId: input.visitId, completedAt: 87 })
  const subsequent = { ...input, visitId: 'following' }
  await expect(command.execute(user, { ...subsequent, review })).rejects.toThrow('STALE_REVISION')
  const fresh = await options()
  expect(fresh.consecutive).toBe(43)
  await expect(command.execute(user, { ...subsequent, historyRevision: fresh.historyRevision })).rejects.toThrow(
    'DIAGNOSIS_REVIEW'
  )
  expect(save).toHaveBeenCalledTimes(1)
})
it('POS-11-S2 POS-12-S1 checks each grant and commits category and diagnosis assessments with the signed order', async () => {
  const { d, options, input, command, save, catalog } = await orderScenario()
  const base = await d.resources.configuration(tx)
  vi.spyOn(d.resources, 'configuration').mockResolvedValue({
    ...base,
    policy: { ...base.policy!, categoryReviewDay: 21 }
  })
  const origins = [{ categoryId: 'neck', confirmedAt: 5, lastConfirmedAt: 5 }]
  d.orders.categoryOrigins = vi.fn(async () => origins)
  Object.assign(catalog, {
    primaryGroups: [
      { id: 'neck', name: 'Cổ', code: 'CO' },
      { id: 'back', name: 'Lưng', code: 'LUNG' }
    ]
  })
  const categoryReview = { expectedGroupId: 'neck', source: 'Sổ khám', reason: 'Đã khám lại và xác nhận nhóm Lưng' }
  const review = { decision: 'CONTINUE' as const, source: 'Hồ sơ điều trị', reason: 'Đã rà và giữ mã' }
  const proposed = { ...input, primaryGroupId: 'back', historyRevision: (await options()).historyRevision }
  await expect(command.execute(user, { ...proposed, review })).rejects.toThrow('CATEGORY_REVIEW_REQUIRED')
  const both = { ...proposed, categoryReview, review }
  for (const denied of ['category:review', 'diagnosis:review']) {
    vi.mocked(d.security.require).mockImplementation(async (_tx, _actor, permission) => {
      if (permission === denied) throw new Error('FORBIDDEN')
    })
    await expect(command.execute(user, both)).rejects.toThrow('FORBIDDEN')
    expect(save).not.toHaveBeenCalled()
  }
  vi.mocked(d.security.require).mockResolvedValue(undefined)
  origins[0]!.confirmedAt = 6
  await expect(command.execute(user, both)).rejects.toThrow('STALE_REVISION')
  expect(save).not.toHaveBeenCalled()
  const latest = (await options()).historyRevision
  await expect(
    command.execute(user, {
      ...both,
      historyRevision: latest,
      categoryReview: { ...categoryReview, expectedGroupId: 'other' }
    })
  ).rejects.toThrow('STALE_REVISION')
  await command.execute(user, { ...both, historyRevision: latest })
  expect(save).toHaveBeenCalledTimes(1)
  expect(save).toHaveBeenCalledWith(
    tx,
    expect.objectContaining({
      primaryGroupId: 'back',
      categoryAssessment: expect.objectContaining({
        categoryId: 'neck',
        decision: 'CHANGE',
        reason: categoryReview.reason
      }),
      review: expect.objectContaining({ decision: 'CONTINUE', reason: review.reason })
    })
  )
})

it('INT-05 verifies every independent occurrence on the server after patient history changes', async () => {
  const { d, options, input, pkg, command, history, save } = await orderScenario()
  pkg.procedureIds = ['E', 'E']
  let counter = 0
  d.uid = () => String(++counter)
  history.executions = Array.from({ length: 20 }, (_, i) => ({
    patientId: 'p',
    executionId: 'exec' + i,
    orderItemId: 'original' + i,
    procedureId: 'E',
    status: 'COMPLETED',
    completedAt: 10 + i
  }))
  await expect(command.execute(user, input)).rejects.toThrow('STALE_REVISION')
  const fresh = await options()
  expect(fresh.packages[0]!.conditions[0]).toMatchObject({ methodCount: 20, proposed: 2, allowed: false })
  await expect(command.execute(user, { ...input, historyRevision: fresh.historyRevision })).rejects.toThrow(
    'PROCEDURE_LIMIT'
  )
  expect(save).not.toHaveBeenCalled()
})

it('INT-06 requires a valid source, version and a currently eligible confirmer for patient diagnoses', async () => {
  const { d } = await orderScenario()
  const write = vi.fn()
  d.orders.recordDiagnosis = write
  d.orders.diagnoses = async () => []
  const confirm = new ConfirmPatientDiagnosis(d)
  const data = {
    patientId: 'p',
    patientVersion: 1,
    diagnosisId: 'new',
    employeeId: 'employee',
    source: 'file',
    clinicalReason: 'assessment',
    prior: null
  }
  await expect(confirm.execute(user, { ...data, source: ' ' })).rejects.toThrow('INVALID_DIAGNOSIS')
  await expect(confirm.execute(user, { ...data, prior: { id: 'old', version: 1 } })).rejects.toThrow('STALE_REVISION')
  await expect(confirm.execute(user, { ...data, employeeId: 'absent' })).rejects.toThrow('EXAMINER_UNAVAILABLE')
  expect(write).not.toHaveBeenCalled()
  await confirm.execute(user, data)
  expect(write).toHaveBeenCalledWith(
    tx,
    expect.objectContaining({ code: 'D', source: 'file', actor: user.actor }),
    null
  )
})

it('INT-03 atomic exam completion checks all fields and permissions before ending the real exam', async () => {
  const { d, command, options, input, chart, active, store, save } = await orderScenario()
  chart.diagnoses.length = 0
  store.active = async () => ({ ...active, state: 'IN_INITIAL_EXAM' })
  const finish = vi.fn()
  Object.assign(d.desk, {
    forTransaction: () => ({
      running: async () => ({ id: 'exam', examinerId: 'employee', examDeskId: 'desk', started: 90 }),
      finish
    })
  })
  const data = {
    ...input,
    externalVerified: false,
    exam: { examId: 'exam', result: 'done' },
    historyRevision: (await options()).historyRevision
  }
  await expect(command.execute(user, { ...data, allowReorder: true })).rejects.toThrow('REORDER_FORBIDDEN')
  await expect(command.execute(user, { ...data, total: 0 })).rejects.toThrow('INVALID_TOTAL')
  expect(finish).not.toHaveBeenCalled()
  await command.execute(user, data)
  expect(finish).toHaveBeenCalledOnce()
  expect(save).toHaveBeenCalledWith(
    tx,
    expect.objectContaining({
      sequence: 'FIXED',
      total: 9,
      visit: expect.objectContaining({ state: 'QUEUED_FOR_BED' })
    })
  )
  expect(d.security.require).toHaveBeenCalledWith(tx, user.actor, 'exam:complete')
})

async function reviewing() {
  const { d, store, course, active, chart, catalog, pkg } = await orderScenario()
  course.status = 'ACTIVE'
  course.total = 10
  course.packageId = pkg.id
  chart.diagnoses.length = 0
  const current = { ...active, state: 'QUEUED_FOR_BED' as Visit['state'] }
  store.active = async () => current
  const approved = {
    id: 'o',
    version: 2,
    sequence: 'FIXED',
    pkg: { ...pkg, concurrentPairs: [['E', 'B']] },
    code: { id: 'old', code: 'D' },
    items: [
      { orderItemId: 'a', procedureId: 'E', procedureVersionId: 'v1', requestedOrder: 1, dependsOn: [] },
      { orderItemId: 'b', procedureId: 'B', procedureVersionId: 'v2', requestedOrder: 2, dependsOn: [] }
    ],
    evidence: { historyChanged: false },
    started: [] as string[],
    pairs: [] as string[][],
    diagnosisId: 'old-record',
    ack: null as CurrentOrder['ack']
  }
  const policy = { version: 2, reviewAfter: 42, uses: 21, returnDays: 7, concurrentPairs: [['E', 'B']] }
  catalog.methods.push({ ...catalog.methods[0]!, procedureId: 'B', id: 'v2' })
  const revise = vi.fn()
  Object.assign(d.orders, { readOrder: async () => approved, revise })
  Object.assign(d.resources, {
    configuration: async () => ({ version: 1, policy }),
    historyOptions: async () => ({ diagnoses: [{ code: 'D', id: 'old' }], methods: catalog.methods })
  })
  const guard = (phase: 'COMMIT' | 'START') => lockedOrderGuard(d, tx, 'p', active.id, 2, phase)
  const read = () => new ReadOrderReview(d).execute(user.actor, 'p', active.id)
  return { d, course, active, chart, catalog, approved, policy, current, guard, read, revise }
}
it('INT-05/11/14/15 guards check patient, unstarted work, changed policy, overrun and evidence in the caller transaction', async () => {
  const { guard, policy, chart, current, approved, course } = await reviewing()
  expect(await guard('COMMIT')).toHaveLength(2)
  course.completed = 10
  await expect(guard('COMMIT')).rejects.toThrow('COURSE_OVERRUN')
  course.completed = 9
  current.state = 'ALLOCATED'
  await expect(guard('COMMIT')).rejects.toThrow('STALE_REVISION')
  expect(await guard('START')).toHaveLength(2)
  approved.evidence.historyChanged = true
  await expect(guard('START')).rejects.toThrow('HISTORY_REVIEW')
  approved.evidence.historyChanged = false
  chart.history.executions = [
    { patientId: 'p', procedureId: 'E', orderItemId: 'prior', executionId: 'x', status: 'COMPLETED', completedAt: 90 }
  ]
  policy.uses = 1
  await expect(guard('START')).rejects.toThrow('HISTORY_REVIEW')
  current.state = 'IN_TREATMENT'
  approved.started.push('a')
  expect(await guard('START')).toMatchObject([{ procedureId: 'B', allowed: true }])
  policy.reviewAfter = 1
  chart.diagnoses.push({
    patientId: 'p',
    visitId: 'prior',
    status: 'COMPLETED',
    primaryCode: 'D',
    catalogId: 'old',
    completedAt: 90
  })
  await expect(guard('START')).rejects.toThrow('HISTORY_REVIEW')
})

it('POS-13-S5 commits and starts only with the acknowledgement of this visit, course and current progress', async () => {
  const { guard, current, approved, course } = await reviewing()
  course.completed = 10
  const valid = { visitId: current.id, courseId: course.id, courseVersion: course.version, completed: 10, total: 10 }
  for (const ack of [
    { ...valid, visitId: 'another-visit' },
    { ...valid, courseId: 'another-course' },
    { ...valid, courseVersion: course.version + 1 },
    { ...valid, completed: 9 },
    { ...valid, total: 11 }
  ]) {
    approved.ack = ack
    current.state = 'QUEUED_FOR_BED'
    await expect(guard('COMMIT')).rejects.toThrow('COURSE_OVERRUN')
    current.state = 'ALLOCATED'
    await expect(guard('START')).rejects.toThrow('COURSE_OVERRUN')
  }
  approved.ack = valid
  expect(await guard('START')).toHaveLength(2)
  current.state = 'QUEUED_FOR_BED'
  expect(await guard('COMMIT')).toHaveLength(2)
  course.version++
  await expect(guard('COMMIT')).rejects.toThrow('COURSE_OVERRUN')
})
it('INT-11 validates Scenario B against the package and policy, invalidates dependent approvals and preserves independent items', async () => {
  const { read, d, active, course, approved, policy, revise } = await reviewing()
  const r = await read()
  const cmd = new ReviewOrder(d)
  const data = {
    visitId: active.id,
    patientId: 'p',
    courseId: course.id,
    version: active.version,
    courseVersion: course.version,
    orderVersion: 2,
    historyRevision: r.historyRevision,
    scope: ['a', 'b'],
    replacements: [],
    approve: [['a', 'b'] as [string, string]],
    decision: null,
    clinicalReason: 'Test',
    source: 'Test'
  }
  policy.concurrentPairs = []
  await expect(cmd.execute(user, data)).rejects.toThrow('INVALID_DATA')
  policy.concurrentPairs = [['E', 'B']]
  await cmd.execute(user, data)
  expect(d.security.require).toHaveBeenCalledWith(tx, user.actor, 'scenario-b:approve')
  expect(revise).toHaveBeenCalledWith(tx, expect.objectContaining({ pairs: [['a', 'b']] }))
  approved.pairs = [['a', 'b']]
  const change = { ...data, approve: [], scope: ['a'], replacements: [{ itemId: 'a', versionId: 'v2' }] }
  await expect(cmd.execute(user, change)).rejects.toThrow('STALE_REVISION')
  await cmd.execute(user, { ...change, scope: ['a', 'b'] })
  expect(revise).toHaveBeenLastCalledWith(tx, expect.objectContaining({ pairs: [] }))
  approved.pairs = []
  await cmd.execute(user, change)
  expect(revise).toHaveBeenLastCalledWith(
    tx,
    expect.objectContaining({ items: [expect.objectContaining({ procedureId: 'B' }), approved.items[1]] })
  )
})
