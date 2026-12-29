import { randomUUID } from 'node:crypto'
import { expect, it } from 'vitest'
import express from 'express'
import request from 'supertest'
import { catalogRouter } from '../../src/backend/presentation/routers/catalog.js'
import { harness } from '../unit/catalog-harness.js'
import { createAppContainer } from '../../src/backend/bootstrap/container.js'
import { createApp } from '../../src/backend/bootstrap/app.js'
import { settings } from '../../src/backend/config/settings.js'

function setup() {
  const h = harness()
  const app = express()
  let signedIn = true
  app.use(
    '/api/v1',
    catalogRouter(h.api, async () => (signedIn ? h.actor : null))
  )
  const send = (method: 'patch' | 'post', url: string, data: unknown) =>
    request(app)
      [method]('/api/v1' + url)
      .set('Idempotency-Key', randomUUID())
      .send({
        data,
        reason: 'test',
        expectedRecoveryEpoch: h.epoch,
        expectedConfigVersion: 1
      })
  return {
    ...h,
    app,
    get: (url: string) => request(app).get('/api/v1' + url),
    send,
    logout() {
      signedIn = false
    }
  }
}

it('CAT-03-S8/S9 allows an optional note only when creating an employee', async () => {
  const h = setup()
  const data = { code: 'E2', name: 'Test', jobTitle: 'KTV', canTreat: true, canExamine: false }
  const create = (reason?: unknown) =>
    request(h.app)
      .post('/api/v1/resources/employees')
      .set('Idempotency-Key', randomUUID())
      .send({ expectedRecoveryEpoch: h.epoch, expectedConfigVersion: 1, data, reason })
  await create().expect(403)
  h.permissions.add('resources:manage')
  for (const reason of [undefined, '', '   ', '  Bổ sung nhân sự  ']) {
    await create(reason).expect(200)
    expect(h.record).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({
        actor: h.actor,
        at: h.state.now,
        event: 'EMPLOYEE_CHANGED',
        before: null,
        reason: reason?.trim() || 'Tạo hồ sơ nhân viên',
        after: expect.objectContaining({ duty: 'OFF_DUTY' })
      })
    )
  }
  for (const reason of [null, 123, 'x'.repeat(256)]) await create(reason).expect(422)
  h.permissions.add('employees:duty')
  for (const reason of [undefined, '', '   ']) {
    await request(h.app)
      .patch('/api/v1/resources/employees/' + h.employee.id + '/duty')
      .set('Idempotency-Key', randomUUID())
      .send({
        expectedRecoveryEpoch: h.epoch,
        expectedConfigVersion: 1,
        data: { targetStatus: 'OFF_DUTY', expectedVersion: 1 },
        reason
      })
      .expect(422)
  }
  expect(h.record).toHaveBeenCalledTimes(4)
})

it('CAT-01/02/03 authenticates from the session, rejects actor spoofing and scopes writes', async () => {
  const h = setup()
  const bed = { name: 'Test', code: 'G10', zone: 'A', sortOrder: 1, kind: 'TREATMENT_BED' }
  await h.send('post', '/resources/beds', bed).expect(403)
  h.permissions.add('resources:manage')
  await h.send('post', '/resources/beds', { ...bed, actor: 'owner' }).expect(422)
  await h.send('post', '/resources/beds', bed).expect(200)
  await h
    .send('post', '/resources/machines', { name: 'Test', code: 'M10', device: 'E', mobility: 'PORTABLE_POOL' })
    .expect(200)
  await h
    .send('post', '/resources/employees', {
      name: 'T',
      code: 'E1',
      jobTitle: 'Test',
      canTreat: true,
      canExamine: false
    })
    .expect(200)
  h.permissions.add('resources:read')
  await h.get('/resources/beds').expect(200)
  h.logout()
  await h.get('/resources/beds').set('x-user-id', h.actor).expect(401)
  await h.send('post', '/resources/beds', bed).expect(401)
})

it('CAT-06 reports 202 pending, 200 applied, 409 stale and 403 without duty authority', async () => {
  const h = setup()
  const path = '/resources/employees/' + h.employee.id + '/duty'
  const body = { expectedVersion: 1, targetStatus: 'OFF_DUTY' }
  await h.send('patch', path, body).expect(403)
  h.permissions.add('employees:duty')
  h.load.actual = 1
  const waiting = await h.send('patch', path, body).expect(202)
  expect(waiting.body.value.status).toBe('HANDOFF_REQUIRED')
  await h.send('patch', path, { ...body, expectedVersion: 2 }).expect(409)
  h.load.actual = 0
  await h.send('patch', path, body).expect(200)
  await h.send('patch', path, { ...body, handoffs: [{ unverified: true }] }).expect(422)
})

it('CAT-03/04/07 restricts drafts, clinical approval, qualifications and history independently', async () => {
  const h = setup()
  h.permissions.add('catalog:read')
  const dx = '/catalog/diagnosis-codes'
  const input = { code: 'DX-TEST', data: { name: 'Test' } }
  await h.send('post', dx, input).expect(403)
  await h.get(dx + '?drafts=true').expect(403)
  h.permissions.add('clinical:draft')
  const result = await h.send('post', dx, input).expect(200)
  const id = result.body.value.id
  expect((await h.get(dx).expect(200)).body.value).toEqual([])
  const approval = {
    approver: 'Mẫu',
    affected: ['00000000-0000-4000-8000-000000000001'],
    code: input.code,
    rowVersion: 1,
    replaces: null
  }
  await h.send('post', dx + '/' + id + '/approve', approval).expect(403)
  h.permissions.add('clinical:approve')
  await h.send('post', dx + '/' + id + '/approve', { ...approval, rowVersion: 3 }).expect(409)
  await h.send('post', dx + '/' + id + '/approve', { ...approval, approver: '  ' }).expect(422)
  await h.send('post', dx + '/' + id + '/approve', { ...approval, affected: [] }).expect(409)
  await h.send('post', dx + '/' + id + '/approve', approval).expect(200)
  expect((await h.get(dx).expect(200)).body.value).toHaveLength(1)
  const history = '/history/diagnosis-codes?code=DX-TEST&at=2026-12-17T07:00:00Z'
  await h.get(history).expect(403)
  h.permissions.add('history:verify')
  expect((await h.get(history).expect(200)).body.value.id).toBe(id)
  const term = {
    expectedVersion: 1,
    procedureId: randomUUID(),
    start: '2026-01-01T00:00:00Z',
    end: null,
    skills: ['MACHINE_RUN']
  }
  const path = '/resources/employees/' + h.employee.id + '/qualifications'
  await h.send('post', path, term).expect(403)
  h.permissions.add('qualifications:approve')
  await h.send('post', path, term).expect(200)
  await h.send('post', path, { ...term, expectedVersion: 2 }).expect(409)
  await h.send('post', dx + '/' + id + '/retire', { code: input.code, rowVersion: 1, replaces: null }).expect(200)
  expect((await h.get(dx).expect(200)).body.value).toEqual([])
})

it('CAT-04/05/07 returns versioned catalog data for the current session, restricting drafts and impact', async () => {
  const h = setup()
  const path = '/catalog'
  await h.get(path).expect(403)
  h.permissions.add('catalog:read')
  expect((await h.get(path).expect(200)).body.value).toMatchObject({
    actorId: h.actor,
    configVersion: 1,
    recoveryEpoch: h.epoch,
    procedures: [],
    packages: [],
    policies: [],
    'diagnosis-codes': []
  })
  await h.get(path + '?drafts=true').expect(403)
  await h.get(path + '/diagnosis-codes/DEMO/impact').expect(403)
  h.permissions.add('clinical:draft')
  await h.send('post', path + '/diagnosis-codes', { code: 'DEMO', data: { name: 'Mã thử' } }).expect(200)
  expect((await h.get(path + '?drafts=true').expect(200)).body.value['diagnosis-codes'][0].status).toBe('DRAFT')
  expect((await h.get(path).expect(200)).body.value['diagnosis-codes']).toHaveLength(0)
  h.state.recovery = true
  await h.get(path).expect(503)
})

it('CAT-04/09 discards the entire catalog when a concurrent edit happens between reads', async () => {
  const h = setup()
  h.permissions.add('catalog:read')
  let revision = 1
  h.repo.operations = async () => ({ ...h.state, revision: String(revision) })
  h.repo.revisions = async (kind) => {
    if (kind === 'packages') revision++
    return []
  }
  const response = await h.get('/catalog').expect(409)
  expect(response.body.error.code).toBe('STALE_REVISION')
  expect(response.body).not.toHaveProperty('value')
})

it('CAT-08 distinguishes a paused gate, an open window and an elapsed cutoff using the server clock', async () => {
  const h = setup()
  h.permissions.add('resources:read')
  const read = async () => (await h.get('/resources/operating-calendar').expect(200)).body.value
  h.state.snapshot = {
    key: '2026-12-17/AM',
    start: 0,
    end: 3000,
    openedAt: 1,
    cutoff: 2400,
    openedBy: h.actor,
    calendarVersion: 1
  }
  h.state.gate = 'PAUSED'
  h.state.now = 2100
  expect(await read()).toMatchObject({ actorId: h.actor, now: 2100, gate: 'PAUSED', accepting: false })
  h.state.gate = 'OPEN'
  expect(await read()).toMatchObject({ gate: 'OPEN', accepting: true })
  h.state.now = 2400
  expect(await read()).toMatchObject({ now: 2400, gate: 'OPEN', accepting: false })
  h.state.recovery = true
  await h.get('/resources/operating-calendar').expect(503)
})

it('POS-26-S5 keeps holiday and makeup windows together, rejecting unauthorized or stale edits', async () => {
  const h = setup()
  const path = '/resources/operating-calendar'
  const calendar = {
    ...h.state.calendar,
    weekly: [{ weekday: 7, windows: [] }],
    exceptions: [
      { date: '2026-12-25', windows: [] },
      { date: '2026-12-27', windows: [{ code: 'EXTRA', start: '13:00', end: '17:00' }] }
    ]
  }
  const change = { calendar, expectedVersion: 1 }
  await h.get(path).expect(403)
  h.permissions.add('resources:read')
  await h.send('patch', path, change).expect(403)
  h.permissions.add('operating-calendar:manage')
  await h.send('patch', path, change).expect(200)
  expect(h.repo.calendar).toHaveBeenCalledWith(calendar)
  h.state.calendar = calendar
  h.state.calendarVersion = 2
  const current = (await h.get(path).expect(200)).body.value
  expect(current).toMatchObject({ version: 2, calendar, accepting: false })
  const stale = await h.send('patch', path, { ...change, calendar: { ...calendar, exceptions: [] } }).expect(409)
  expect(stale.body.error.code).toBe('STALE_REVISION')
  expect(h.repo.calendar).toHaveBeenCalledTimes(1)
  expect((await h.get(path).expect(200)).body.value.calendar).toEqual(calendar)
})

it('CAT-08/09 protects the active shift, preferences, calendar and clinical thresholds separately', async () => {
  const h = setup()
  const path = '/resources/operating-calendar'
  const input = { expectedVersion: 1, calendar: h.state.calendar }
  h.permissions.add('resources:read')
  await h.get(path).expect(200)
  await h.send('patch', path, input).expect(403)
  h.permissions.add('operating-calendar:manage')
  await h.send('patch', path, input).expect(200)
  await h.send('patch', path, { ...input, expectedVersion: 2 }).expect(409)
  h.state.snapshot = {
    key: '2026-12-17/AM',
    start: 0,
    end: 3000,
    openedAt: 1,
    cutoff: 2400,
    openedBy: h.actor,
    calendarVersion: 1
  }
  await h
    .send('patch', path, {
      expectedVersion: 1,
      calendar: { ...input.calendar, windows: [{ code: 'AM', start: '07:30', end: '12:00' }] }
    })
    .expect(409)
  await h.send('patch', '/dispatch/preferences', h.state.preferences).expect(403)
  h.permissions.add('dispatch:preferences')
  await h.send('patch', '/dispatch/preferences', h.state.preferences).expect(200)
  const policy = {
    code: 'DEFAULT',
    data: {
      exam: 5,
      cleanup: 2,
      between: 1,
      transition: 1,
      move: 1,
      budgetMs: 250,
      horizon: 120,
      candidates: 500,
      uses: 18,
      returnDays: 9,
      reviewAfter: 35
    }
  }
  await h.send('post', '/catalog/policies', policy).expect(403)
  h.permissions.add('clinical:draft')
  await h.send('post', '/catalog/policies', { ...policy, data: { ...policy.data, cleanup: 0 } }).expect(422)
  const draft = await h.send('post', '/catalog/policies', policy).expect(200)
  await h
    .send('post', '/catalog/policies/' + draft.body.value.id + '/approve', {
      approver: 'Mẫu',
      affected: [],
      code: 'DEFAULT',
      rowVersion: 1,
      replaces: null
    })
    .expect(403)
})

it('CAT-08/bootstrap does not expose unbound routes or trust an unverified installation', async () => {
  const config = settings({
    NODE_ENV: 'test',
    CLINICFLOW_DB_NAME: 'clinicflow_test',
    CLINICFLOW_DB_USER: 'clinicflow_dev',
    CLINICFLOW_DB_PASSWORD: 'unused-test-only'
  })
  const isolated = createAppContainer(config)
  const h = harness()
  const container = createAppContainer(
    config,
    undefined,
    {
      async inspect() {
        return { binding: 'invalid', recovery: false, autoResumeRequired: true }
      },
      async requireAutoConfirmation() {},
      enableAutoEvaluation() {}
    },
    {
      ...h.deps,
      origin: 'https://127.0.0.1:4100',
      handover: async () => null,
      attemptsPerMinute: 10,
      failureLimit: 5,
      cooldownMs: 60000,
      revokeStreams() {}
    }
  )
  const app = (c: typeof isolated) =>
    request(
      createApp(c.health, {
        catalog: c.catalog,
        spaOrigin: config.spaOrigin,
        onError() {}
      })
    )
  try {
    await app(isolated).get('/api/v1/resources/beds').expect(404)
    await app(container).get('/api/v1/resources/beds').expect(503)
    expect(h.events).toHaveLength(0)
  } finally {
    await Promise.all([isolated.close(), container.close()])
  }
})

it('CAT-04 permits versioned package and procedure edits but never deletes or alters a published version', async () => {
  const h = setup()
  const path = '/catalog/procedures'
  h.permissions.add('clinical:draft')
  const input = {
    code: 'TEST_NEW',
    data: {
      name: 'Test',
      totalMinutes: 15,
      requiredDeviceType: null,
      steps: [{ stepOrder: 1, stepKind: 'DIRECT', durationMinutes: 15, allowCloseoutHandoff: false }]
    }
  }
  const draft = await h.send('post', path, input).expect(200)
  const { id, procedureId } = draft.body.value
  const approval = {
    approver: 'Mẫu',
    affected: ['00000000-0000-4000-8000-000000000001'],
    code: input.code,
    rowVersion: 1,
    replaces: null
  }
  await h.send('patch', path + '/' + id, { ...input, rowVersion: 1 }).expect(200)
  await h.send('post', path + '/' + id + '/approve', approval).expect(403)
  h.permissions.add('clinical:approve')
  await h.send('post', path + '/' + id + '/approve', approval).expect(200)
  await h.send('patch', path + '/' + id, { ...input, rowVersion: 1 }).expect(409)
  const pack = await h
    .send('post', '/catalog/packages', {
      code: 'PKG_TEST',
      data: { name: 'Test', procedureIds: [procedureId], defaultSessions: 10 }
    })
    .expect(200)
  await h
    .send('post', '/catalog/packages/' + pack.body.value.id + '/approve', { ...approval, code: 'PKG_TEST' })
    .expect(200)
  await h.send('post', path + '/' + id + '/retire', { code: input.code, rowVersion: 1, replaces: null }).expect(200)
  const app = express().use(catalogRouter(h.api, async () => h.actor))
  await request(app)
    .delete(path + '/' + id)
    .expect(404)
})
