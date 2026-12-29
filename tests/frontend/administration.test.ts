import { afterEach, expect, it, vi } from 'vitest'
import { save } from '../../src/frontend/src/features/resources/api'
import {
  access,
  cutoffPreview,
  editCalendar,
  editEmployee,
  editPreferences,
  newEmployee,
  qualificationHistory,
  schedule,
  staffing,
  type Employee,
  type Schedule
} from '../../src/frontend/src/features/resources/administration'
import {
  catalog,
  impact,
  saveDraft,
  retireVersion,
  type Revision
} from '../../src/frontend/src/features/resources/catalog'

const actor = (roles: string[]) => ({
  id: 'actor',
  roles,
  requiresPasswordChange: false,
  csrfToken: 'local',
  idleUntil: Date.now() + 300000,
  expires: Date.now() + 500000
})
const base = { revision: '8', actorId: 'actor', configVersion: 2, recoveryEpoch: 'epoch', now: 1000 }
const employee: Employee = {
  id: 'employee',
  name: 'Hồ sơ mẫu',
  jobTitle: 'KTV',
  code: 'NV01',
  version: 3,
  employment: 'ACTIVE',
  canExamine: false,
  canTreat: true,
  duty: 'ON_DUTY',
  pending: null,
  monitorLimit: 3,
  actual: 2,
  monitors: 2,
  planned: 1
}
const source = { ...base, employees: [employee] }
const panel: Schedule = {
  ...base,
  version: 5,
  calendar: {
    timezone: 'Asia/Ho_Chi_Minh',
    cutoffBeforeEndMinutes: 20,
    windows: [
      { code: 'AM', start: '07:30', end: '11:30' },
      { code: 'PM', start: '13:30', end: '17:00' }
    ]
  },
  gate: 'PAUSED',
  accepting: false,
  snapshot: null,
  preferences: {
    tieBreakMode: 'CONTINUITY',
    waitAlertBypasses: 2,
    waitAlertMinutes: 30,
    overdueReminderMinutes: 2
  }
}

function mockApi(value: unknown) {
  const calls: { url: string; init: RequestInit }[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    return Response.json({ value, configVersion: 3, pending: url.endsWith('/duty'), revision: '9' })
  })
  return calls
}
afterEach(() => {
  vi.unstubAllGlobals()
})

it('CAT-03/06 grants configuration only to owners and administrators', () => {
  for (const role of ['OWNER', 'ADMIN'])
    expect(access(actor([role]))).toEqual({ manage: true, operate: true, draft: true, clinical: true })
  expect(access(actor(['TEAM_LEAD']))).toEqual({ manage: false, operate: true, draft: false, clinical: false })
  expect(Object.values(access(actor(['FRONT_DESK']))).some(Boolean)).toBe(false)
})

it('CAT-03/06 keeps attendance separate from profile changes and handles a pending leave acknowledgement', async () => {
  const calls = mockApi(source)
  const user = actor(['ADMIN'])
  const roster = await staffing(user)
  const create = newEmployee(roster, employee, 'Tạo hồ sơ')
  expect(JSON.parse(create.body).data).toEqual({
    code: 'NV01',
    name: employee.name,
    jobTitle: 'KTV',
    canTreat: true,
    canExamine: false
  })
  const edit = editEmployee(roster, employee, { type: 'profile', profile: employee, employment: 'ACTIVE' }, 'Sửa')
  expect(JSON.parse(edit.body).data.patch).not.toHaveProperty('monitorLimit')
  const leave = editEmployee(roster, employee, { type: 'duty', target: 'OFF_DUTY' }, ' Xin nghỉ ')
  expect(JSON.parse(leave.body)).toEqual({
    data: { expectedVersion: 3, targetStatus: 'OFF_DUTY' },
    expectedRecoveryEpoch: 'epoch',
    expectedConfigVersion: 2,
    reason: 'Xin nghỉ'
  })
  expect((await save(leave, user)).pending).toBe(true)
  expect(calls[1]).toMatchObject({
    url: '/api/v1/resources/employees/employee/duty',
    init: { method: 'PATCH', headers: { 'Idempotency-Key': leave.key, 'X-CSRF-Token': 'local' } }
  })
  expect(employee.duty).toBe('ON_DUTY')
})

it('CAT-03 sends an explicit zero limit and an exact qualification boundary without rounding to whole days', async () => {
  const limit = editEmployee(source, employee, { type: 'monitor-limit', limit: 0 }, 'Không giám sát')
  expect(JSON.parse(limit.body).data).toEqual({ expectedVersion: 3, limit: 0 })
  const start = Date.parse('2026-12-17T10:01:00+07:00')
  const term = editEmployee(
    source,
    employee,
    {
      type: 'qualifications',
      term: {
        start,
        end: null,
        procedureId: 'abc',
        skills: ['MACHINE_RUN', 'CLOSEOUT']
      }
    },
    'Gia hạn'
  )
  expect(JSON.parse(term.body).data).toEqual({
    expectedVersion: 3,
    procedureId: 'abc',
    start: '2026-12-17T03:01:00.000Z',
    end: null,
    skills: ['MACHINE_RUN', 'CLOSEOUT']
  })
  const calls = mockApi([])
  await qualificationHistory(employee, 'abc')
  expect(calls[0]?.url).toBe('/api/v1/resources/employees/employee/qualifications?procedureId=abc')
})

it('CAT-04/05/07/09 reads only approved entries for desk and builds edits, approvals and impact from the selected revision', async () => {
  const active: Revision<'diagnosis-codes'> = {
    id: 'v1',
    code: 'TEST/01',
    kind: 'diagnosis-codes',
    data: { name: 'Tên cũ' },
    version: 1,
    rowVersion: 2,
    approvedAt: 1,
    endedAt: null,
    procedureId: null,
    status: 'ACTIVE'
  }
  const draft: Revision<'diagnosis-codes'> = {
    ...active,
    id: 'v2',
    version: 2,
    rowVersion: 4,
    status: 'DRAFT',
    approvedAt: null,
    data: { name: 'Tên mới' }
  }
  const calls = mockApi({ ...base, procedures: [], packages: [], policies: [], 'diagnosis-codes': [active, draft] })
  await catalog(actor(['TEAM_LEAD']))
  const data = await catalog(actor(['ADMIN']))
  await impact(draft)
  expect(calls.map((c) => c.url)).toEqual([
    '/api/v1/catalog',
    '/api/v1/catalog?drafts=true',
    '/api/v1/catalog/diagnosis-codes/TEST%2F01/impact'
  ])
  const edit = saveDraft(data, draft.kind, draft.code, draft.data, 'Sửa tên', draft)
  expect(edit.method).toBe('PATCH')
  expect(JSON.parse(edit.body).data.rowVersion).toBe(4)
  expect(() => saveDraft(data, active.kind, active.code, active.data, 'Sửa tên', active)).toThrow('IMMUTABLE_VERSION')
  expect(retireVersion(data, active, 'Ngừng').path).toBe('catalog/diagnosis-codes/v1/retire')
  expect(() => retireVersion(data, { ...active, id: 'stale' }, 'Ngừng')).toThrow('IMMUTABLE_VERSION')
})

it('CAT-08 keeps live gate state separate from cutoff previews and preference changes', async () => {
  const calls = mockApi(panel)
  const data = await schedule(actor(['ADMIN']))
  expect(data.accepting).toBe(false)
  expect(data.calendar.windows.map((w) => cutoffPreview(w, 20))).toEqual(['11:10', '16:40'])
  const later = { code: 'PM', start: '13:30', end: '17:30' }
  expect(cutoffPreview(later, 20)).toBe('17:10')
  expect(cutoffPreview(later, 240)).toBeNull()
  expect(cutoffPreview({ ...later, end: '29:00' }, 20)).toBeNull()
  const edit = editCalendar(data, { ...data.calendar, windows: [later] }, 'Ca sau')
  expect(JSON.parse(edit.body)).toMatchObject({ expectedConfigVersion: 2, data: { expectedVersion: 5 } })
  const prefs = editPreferences(data, { ...data.preferences, tieBreakMode: 'BALANCE_LOAD' }, 'Chia việc')
  expect(JSON.parse(prefs.body).data).not.toHaveProperty('calendar')
  expect(calls).toHaveLength(1)
})

it('rejects response or intent belonging to another account before exposing or sending data', async () => {
  const calls = mockApi({ ...panel, actorId: 'different' })
  await expect(schedule(actor(['ADMIN']))).rejects.toMatchObject({ status: 401 })
  await expect(
    save(editPreferences(panel, panel.preferences, 'Lưu'), { ...actor(['ADMIN']), id: 'different' })
  ).rejects.toMatchObject({ status: 401 })
  expect(calls).toHaveLength(1)
})
