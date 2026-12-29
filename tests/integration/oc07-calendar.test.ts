import { expect, it } from 'vitest'
import { api, auth, db, id, runtime, sessionFor } from './clinic-api.js'
import { addDays, clinicDate } from '../../src/backend/domain/shared/clinic-date.js'
import { currentShift } from '../../src/backend/domain/resources/calendar.js'

const path = '/api/v1/resources/operating-calendar'
const read = async () => (await auth(api.get(path)).expect(200)).body.value

it('POS-26-S5 saves weekly closures and overrides through the protected API, rejects stale data and preserves omitted rules', async () => {
  const lead = await sessionFor('test-lead', 'TEAM_LEAD')
  const base = await read()
  const today = clinicDate(base.now)
  const holiday = addDays(today, 8)
  const makeup = addDays(today, 15)
  const weekday = new Date(makeup + 'T00:00:00Z').getUTCDay() || 7
  const windows = [{ code: 'EXTRA', start: '08:00', end: '11:00' }]
  const weekly = [{ weekday, windows: [] }]
  const exceptions = [
    { date: holiday, windows: [] },
    { date: makeup, windows }
  ]
  const body = {
    reason: 'OC07 calendar',
    expectedRecoveryEpoch: db.epoch,
    expectedConfigVersion: base.configVersion,
    data: { expectedVersion: base.version, calendar: { ...base.calendar, weekly, exceptions } }
  }
  const key = id()
  const patch = (token: string) => api.patch(path).set('Idempotency-Key', token)
  await lead(patch(id()).set('Origin', 'https://127.0.0.1:4100')).send(body).expect(403)
  await auth(patch(key)).send(body).expect(200)
  await auth(patch(key)).send(body).expect(200)
  await auth(patch(id())).send(body).expect(409)
  const saved = await read()
  expect(saved).toMatchObject({ version: base.version + 1, calendar: { weekly, exceptions } })
  expect(
    (await runtime.query("SELECT id FROM audit_logs WHERE action_code='CALENDAR_CHANGED' AND reason='OC07 calendar'"))
      .rowCount
  ).toBe(1)

  const update = (calendar: unknown) =>
    auth(patch(id())).send({
      ...body,
      expectedConfigVersion: saved.configVersion,
      data: { expectedVersion: saved.version, calendar }
    })
  await update({ ...saved.calendar, exceptions: [...exceptions, exceptions[0]] }).expect(422)
  await update({ ...base.calendar, cutoffBeforeEndMinutes: 22 }).expect(200)
  const revised = await read()
  expect(revised).toMatchObject({
    version: saved.version + 1,
    calendar: { weekly, exceptions, cutoffBeforeEndMinutes: 22 }
  })
  const atNine = (date: string) =>
    currentShift(revised.calendar, revised.version, Date.parse(date + 'T09:00:00+07:00'), 'owner')
  expect(atNine(holiday)).toBeNull()
  expect(atNine(addDays(makeup, 7))).toBeNull()
  expect(atNine(makeup)?.key).toBe(makeup + '/EXTRA')
})
