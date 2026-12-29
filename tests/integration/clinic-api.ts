import { readMigration } from '../migrations.js'
import { randomUUID } from 'node:crypto'
import { Pool } from 'pg'
import express from 'express'
import request from 'supertest'
import { protectedApi } from '../../src/backend/bootstrap/container.js'
import { PgUnitOfWork } from '../../src/backend/infrastructure/database/pg-unit-of-work.js'
import { afterAll, beforeAll } from 'vitest'
import { testDatabase } from './provider.js'
import { fixture } from './catalog-fixture.js'

export const testLaunchKey = randomUUID()
const db = fixture()
const role = 'runtime_' + db.schema
const runtime = new Pool({
  ...testDatabase(process.env),
  options: '-c search_path=' + db.schema + ',public -c role=' + role,
  connectionTimeoutMillis: 3000,
  statement_timeout: 5000
})
let operator: string
const origin = 'https://127.0.0.1:4100'
let setup = true
const { router, auto, loop, startup, events, beginRecovery } = protectedApi(
  new PgUnitOfWork(runtime),
  {
    async inspect() {
      return { binding: setup ? 'handover' : 'established', recovery: false, autoResumeRequired: false }
    },
    async requireAutoConfirmation() {},
    enableAutoEvaluation() {}
  },
  {
    datasetId: db.dataset,
    origin,
    attemptsPerMinute: 80,
    failureLimit: 4,
    cooldownMs: 60000,
    async handover() {
      return setup ? db.dataset : null
    },
    publish() {},
    notifyFailure() {},
    revokeStreams() {}
  },
  testLaunchKey
)
const testError: express.ErrorRequestHandler = (error, _req, res, next) => {
  if (error.constraint !== 'test_rollback') return next(error)
  res.status(500).json({ code: 'INTERNAL_ERROR' })
}
const api = request(express().use('/api/v1', router).use(testError))
const post = (path: string) => api.post('/api/v1' + path).set('Origin', origin)
let cookie: string, csrf: string
const auth = (r: request.Test) => r.set('Cookie', cookie).set('X-CSRF-Token', csrf).set('Origin', origin)
const id = () => randomUUID()
beforeAll(async () => {
  await db.create()
  await db.tx.run(async (tx) => {
    const client = db.tx.resolve(tx)
    await client.query('CREATE ROLE ' + role + ' NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE')
    await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)", [role])
    for (const name of [
      '020_identity_audit',
      '030_intake_diagnoses',
      '031_exam_reservations',
      '040_treatment_execution'
    ] as const)
      await client.query(await readMigration(name))
  })
  const login = { username: 'operator', password: id() }
  await post('/auth/owner/initialize')
    .send({ ...login, displayName: 'Test' })
    .expect(200)
  setup = false
  const response = await post('/auth/login').send(login).expect(200)
  cookie = response.get('Set-Cookie')![0]!.split(';')[0]!
  csrf = response.body.csrfToken
  operator = (await runtime.query('SELECT id FROM users WHERE username=$1', [login.username])).rows[0].id
}, 15000)
afterAll(async () => {
  await runtime.end()
  await db.close()
  const admin = new Pool(testDatabase(process.env))
  try {
    await admin.query('DROP ROLE IF EXISTS ' + role)
  } finally {
    await admin.end()
  }
})

async function sessionFor(username: string, role: string, password = id()) {
  const created = await auth(post('/users'))
    .send({ username, displayName: 'Test', employeeId: null, roles: [role] })
    .expect(200)
  const current = created.body.temporaryPassword
  const login = async (pw: string) => {
    const response = await post('/auth/login').send({ username, password: pw }).expect(200)
    return (r: request.Test) =>
      r.set('Cookie', response.get('Set-Cookie')![0]!.split(';')[0]!).set('X-CSRF-Token', response.body.csrfToken)
  }
  const temp = await login(current)
  await temp(post('/auth/change-password')).send({ current, password }).expect(204)
  return login(password)
}

export {
  api,
  router,
  beginRecovery,
  auto,
  loop,
  startup,
  events,
  auth,
  cookie,
  db,
  id,
  operator,
  post,
  runtime,
  sessionFor
}
