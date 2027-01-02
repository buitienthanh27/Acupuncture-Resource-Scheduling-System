import { unzipSync } from 'fflate'
import { request as httpsRequest } from 'node:https'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rmdir, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Pool } from 'pg'
import { PgRecordPeriods } from '../../src/backend/infrastructure/repositories/identity/record-periods.js'
import { afterAll, beforeAll, beforeEach, afterEach, expect, it, onTestFinished, vi } from 'vitest'
import { PgExportLog } from '../../src/backend/infrastructure/repositories/identity/export-log.js'
import { historyLine, workbook } from '../history-fixture.js'
import * as files from '../../src/backend/infrastructure/excel/history-workbook.js'
import { PreviewTreatmentHistory } from '../../src/backend/application/use-cases/patients/history-import.js'
import { readMigration } from '../migrations.js'
import { call, certificates, hostConfig } from '../web-certificates.js'
import { composeWebAccess } from '../../src/backend/bootstrap/web-access.js'
import { PgConditions } from '../../src/backend/infrastructure/repositories/resources/pg-conditions.js'
import { PgMachinePrices } from '../../src/backend/infrastructure/repositories/resources/machine-prices.js'
import { PgServiceRates } from '../../src/backend/infrastructure/repositories/resources/service-rates.js'
import { priceAt } from '../../src/backend/domain/reporting/valuation.js'
import { serviceCompletion } from '../../src/backend/application/use-cases/reporting/service-completion.js'
import { PgSettings } from '../../src/backend/infrastructure/repositories/resources/web-settings.js'
import { PgCatalogScope } from '../../src/backend/infrastructure/repositories/resources/pg-catalog.js'
import { ClinicalRecordPeriods } from '../../src/backend/application/use-cases/treatments/record-periods.js'
import { currentShift } from '../../src/backend/domain/resources/calendar.js'
import { addDays, clinicDate } from '../../src/backend/domain/shared/clinic-date.js'
import { PgFlow } from '../../src/backend/infrastructure/repositories/clinical/flow.js'
import { PgOrders } from '../../src/backend/infrastructure/repositories/clinical/orders.js'
import { PgClinicalReader } from '../../src/backend/infrastructure/repositories/clinical/scheduling.js'
import { PgRecipients } from '../../src/backend/infrastructure/repositories/identity/recipients.js'
import { startWebHost } from '../../src/backend/bootstrap/web-host.js'
import { PgDispatchLease } from '../../src/backend/infrastructure/database/pg-dispatch-lease.js'
import { PgUnitOfWork } from '../../src/backend/infrastructure/database/pg-unit-of-work.js'
import { secrets } from '../../src/backend/infrastructure/security/argon.js'
import { fixture } from './catalog-fixture.js'
import { checkClinicalRelations } from './clinical-relations.js'
import { testDatabase } from './provider.js'
import { checkLegacyReceipts, checkTreatmentDays, legacyTarget, checkPeriodRace } from './period-reconciliation.js'

const db = fixture()
const role = 'runtime_' + db.schema
const runtime = new Pool({
  ...testDatabase(process.env),
  application_name: role,
  options: '-c search_path=' + db.schema + ',public -c role=' + role,
  connectionTimeoutMillis: 3000,
  statement_timeout: 6000
})
const uow = new PgUnitOfWork(runtime)
const owner = randomUUID(),
  legacy = randomUUID(),
  worker = randomUUID()
const adminDigest = secrets.digest(randomUUID()),
  password = randomUUID()
const config = { ...hostConfig, datasetId: db.dataset }
const base = { 'X-ClinicFlow-Dataset': db.dataset, 'X-ClinicFlow-Protocol': '1' }
const path = '/api/v1/auth/'
let tls: Awaited<ReturnType<typeof certificates>>
let host: Awaited<ReturnType<typeof startWebHost>>
let web: ReturnType<typeof composeWebAccess>
let employee: string
let priorRoles: unknown[]

beforeAll(async () => {
  await db.create()
  const hash = await secrets.hash(password)
  await db.tx.run(async (tx) => {
    const client = db.tx.resolve(tx)
    await client.query('CREATE ROLE ' + role + ' NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE')
    await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)", [role])
    for (const migration of [
      '020_identity_audit',
      '030_intake_diagnoses',
      '031_exam_reservations',
      '040_treatment_execution'
    ] as const) {
      await client.query(await readMigration(migration))
    }
    await client.query(
      `INSERT INTO users (id,username,display_name,password_hash,must_change_password)
      VALUES ($1,'owner','Owner',$3,false),($2,'former','Operator',$3,false)`,
      [owner, legacy, hash]
    )
    await client.query("INSERT INTO user_roles (user_id,role_code) VALUES ($1,'OWNER'),($2,'TEAM_LEAD')", [
      owner,
      legacy
    ])
    priorRoles = (await client.query('SELECT * FROM user_roles ORDER BY user_id')).rows
    await client.query(
      `INSERT INTO user_sessions (id,recovery_epoch,user_id,token_sha256,expires_at)
      VALUES(uuidv4(),$1,$2,$3,clock_timestamp()+interval '1 hour')`,
      [db.epoch, legacy, secrets.digest(randomUUID())]
    )
    await client.query(await readMigration('060_workstations'))
    await client.query(await readMigration('061_web_configuration'))
    await client.query(await readMigration('062_visit_assignments'))
    await client.query(await readMigration('063_browser_access'))
    await client.query(await readMigration('064_system_admin'))
    const pair = `(SELECT jsonb_build_array(jsonb_build_array(a.id,b.id)) FROM procedures a CROSS JOIN procedures b
      WHERE a.code='ELECTRO_ACUPUNCTURE' AND b.code='MOXIBUSTION')`
    await client.query(`UPDATE service_packages SET concurrent_pairs=${pair} WHERE code='PKG_EC'`)
    await client.query(`UPDATE scheduling_policies SET concurrent_pairs=${pair}`)

    await client.query(await readFile('tests/integration/fixtures/oc07-worklist.sql', 'utf8'))
    for (const name of [
      '065_condition_catalog',
      '066_details_rooms',
      '067_condition_phase_rules',
      '068_dispatch_permissions',
      '069_reservation_identity'
    ] as const)
      await client.query(await readMigration(name))
    await client.query(`INSERT INTO patients(id,internal_code,display_name,created_at)
      VALUES(uuidv4(),'BN-000123','Mã thử cũ',now()-interval '1 year')`)
    await client.query(await readMigration('070_patient_number'))
    await client.query(await readMigration('071_patient_identity'))
    await client.query(await readMigration('072_patient_lookup_indexes'))
    await client.query(await readMigration('073_patient_today'))
    await client.query(await readMigration('074_screening_review'))
    await client.query(await readMigration('075_patient_number_correction'))
    await client.query(await readMigration('076_category_review_day'))
    await client.query(await readMigration('077_clinical_reviews'))
    await client.query(await readMigration('078_order_verification'))
    await client.query(await readMigration('079_completion_exit'))
    await client.query(await readMigration('080_course_closure_documents'))
    await client.query(await readMigration('081_record_execution_reviews'))
    await client.query(await readMigration('082_workbook_permissions'))
    await client.query(await readMigration('083_order_drafts'))
    const signedOrders = 'SELECT * FROM treatment_orders ORDER BY id'
    const legacyOrders = (await client.query(signedOrders)).rows
    expect(legacyOrders.length).toBeGreaterThan(0)
    await client.query(await readMigration('084_order_revisions'))
    expect((await client.query(signedOrders)).rows).toEqual(legacyOrders)
    expect((await client.query('SELECT * FROM treatment_order_revisions')).rowCount).toBe(0)
    const stepSnapshot = "SELECT to_jsonb(s)-'order_version' AS data FROM treatment_session_steps s ORDER BY id"
    const previousSteps = (await client.query(stepSnapshot)).rows
    expect(previousSteps.length).toBeGreaterThan(0)
    await client.query(await readMigration('085_signed_order_items'))
    await client.query(await readMigration('086_order_technique_limit'))
    // Older installs may already have changed the rule without retaining its activation time.
    await client.query('SAVEPOINT legacy_policy')
    await client.query(
      "UPDATE clinic_operational_state SET record_period_version=4,record_period_days=5,record_period_basis='TREATMENT'"
    )
    await client.query(await readMigration('087_calendar_period_versions'))
    const settings = new PgSettings(db.tx.resolve)
    expect(await settings.periodPolicies(tx, 0, 1)).toEqual([])
    expect((await client.query('SELECT version,days,basis FROM record_period_policy_versions')).rows).toEqual([
      { version: 4, days: 5, basis: 'TREATMENT' }
    ])
    await client.query('ROLLBACK TO legacy_policy')
    await client.query(await readMigration('087_calendar_period_versions'))
    await client.query(await readMigration('088_guide_proxy_scope'))
    await client.query(await readMigration('089_legacy_entry'))
    await client.query(await readMigration('090_record_responsibility'))
    await client.query(await readMigration('091_draft_switches'))
    await client.query(await readMigration('092_record_period_files'))
    await client.query(await readMigration('093_paper_permissions'))
    await client.query(await readMigration('094_record_delivery'))
    await client.query(await readMigration('095_report_windows'))
    await client.query(await readMigration('096_service_values'))
    await client.query(await readMigration('097_patient_identity_images'))
    await client.query(await readMigration('098_management_sessions'))
    expect((await client.query(stepSnapshot)).rows).toEqual(previousSteps)
    expect((await client.query('SELECT 1 FROM treatment_session_steps WHERE order_version IS NOT NULL')).rowCount).toBe(
      0
    )
    await client.query(`INSERT INTO condition_groups(id,code,name,notes) VALUES
      (uuidv4(),'PAIR-A','Nhóm mẫu A',''),(uuidv4(),'PAIR-B','Nhóm mẫu B','');
      INSERT INTO condition_phase_rules(id,group_id,machine_version_id,direct_version_id,allow_same_employee,version,approved_by)
        SELECT uuidv4(),g.id,ma.id,di.id,g.code='PAIR-A',1,u.id
        FROM condition_groups g CROSS JOIN users u
        JOIN procedures a ON a.code='ELECTRO_ACUPUNCTURE' JOIN procedures b ON b.code='MOXIBUSTION'
        JOIN procedure_versions ma ON ma.procedure_id=a.id AND ma.status='ACTIVE'
        JOIN procedure_versions di ON di.procedure_id=b.id AND di.status='ACTIVE'
        WHERE g.code IN ('PAIR-A','PAIR-B') AND u.username='owner'`)
    // New local administrative session established after the upgrade.
    await client.query(
      `INSERT INTO user_sessions (id,recovery_epoch,user_id,token_sha256,expires_at)
      VALUES(uuidv4(),$1,$2,$3,clock_timestamp()+interval '1 hour')`,
      [db.epoch, owner, adminDigest]
    )
    employee = (await client.query("SELECT id FROM employees WHERE code='TEST-1'")).rows[0].id
    await client.query(
      `INSERT INTO users (id,username,display_name,password_hash,must_change_password,employee_id)
      VALUES ($1,'staff','Staff',$2,false,$3)`,
      [worker, hash, employee]
    )
  })
}, 20000)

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

beforeEach(async ({ task }) => {
  await db.pool.query('DELETE FROM user_positions WHERE user_id=$1', [worker])
  await db.pool.query(
    `INSERT INTO user_positions(user_id,position,employee_id,medical_staff,permissions,granted_by)
    VALUES ($1,'DOCTOR',$2,true,ARRAY['MEASURE','REVIEW_CATEGORY'],$3),
           ($1,'RECORDS',$2,false,ARRAY['COMPLETE_RECORD'],$3)`,
    [worker, employee, owner]
  )
  tls = await certificates()
  // The long six-position scenario switches operators over 50 times on one test station.
  const attemptsPerMinute = task.name.startsWith('OC07 six positions') ? 60 : 50
  web = composeWebAccess(uow, config, { failureLimit: 5, cooldownMs: 60_000, attemptsPerMinute })
  host = await startWebHost(config, tls.server, web.app)
  await web.administration.register.execute(adminDigest, tls.a.fingerprint, Date.now() + 3600000)
}, 15000)

afterEach(async () => {
  web?.events.close()
  await host?.close()
})

type Peer = typeof tls.a
const api = (peer: Peer, action: string, headers = {}, body?: object) =>
  call(host.port, peer, path + action, { ...base, ...headers }, body)
const credentials = { username: 'staff', password, position: 'DOCTOR' }
function cookies(res: Awaited<ReturnType<typeof call>>) {
  expect(res.status, res.text).toBe(200)
  const value = res.headers['set-cookie']![0]!
  expect(value).toContain('Secure')
  expect(value).toContain('HttpOnly')
  return { Cookie: value.split(';')[0]!, 'X-CSRF-Token': JSON.parse(res.text).csrfToken as string }
}
const login = async (peer: Peer) => cookies(await api(peer, 'login', {}, credentials))
const digest = (headers: { Cookie: string }) =>
  JSON.parse(Buffer.from(headers.Cookie.split('.')[1]!, 'base64url').toString()).sid as string
const approveB = () => web.administration.register.execute(adminDigest, tls.b.fingerprint, Date.now() + 3600000)

it('POS-26-S4/S5 keeps the active policy and actual treatments across changes to opening days and switches', async () => {
  const settings = new PgSettings(uow.resolve)
  const catalog = new PgCatalogScope(uow.resolve)
  await uow.run(async (tx) => {
    const client = uow.resolve(tx)
    await client.query('SAVEPOINT before_changes')
    const repo = catalog.forTransaction(tx)
    const state = await repo.operations(true)
    const initial = await settings.read(tx, true)
    const day = clinicDate(state.now)
    const date = (offset: number) => addDays(day, offset)
    const at = (offset: number) => Date.parse(date(offset) + 'T09:00:00+07:00')
    const opening = at(-2)
    const policy = await settings.save(tx, { ...initial, days: 2, basis: 'TREATMENT' })
    expect(policy.periodVersion).toBe(initial.periodVersion + 1)
    const toggled = await settings.save(tx, { ...policy, simulation: !policy.simulation })
    expect(toggled.periodVersion).toBe(policy.periodVersion)
    const last = await settings.save(tx, { ...toggled, days: 3 })
    const future = at(13)
    const versions = await settings.periodPolicies(tx, opening, future)
    expect(versions.map((p) => p.version)).toEqual([initial.periodVersion, policy.periodVersion, last.periodVersion])
    expect(await settings.periodPolicies(tx, opening, opening)).toHaveLength(1)
    expect(await settings.periodPolicies(tx, at(1), future)).toMatchObject([{ version: last.periodVersion }])
    const closed = date(6),
      makeup = date(13)
    const weekday = new Date(closed + 'T00:00:00Z').getUTCDay() || 7
    const calendar = {
      ...state.calendar,
      weekly: [{ weekday, windows: [] }],
      exceptions: [
        { date: closed, windows: [] },
        { date: makeup, windows: [{ code: 'EXTRA', start: '08:00', end: '10:00' }] }
      ]
    }
    await repo.calendar(calendar)
    const next = await repo.operations(false)
    expect(next.snapshot).toEqual(state.snapshot)
    expect(currentShift(next.calendar, next.calendarVersion, at(6), owner)).toBeNull()
    expect(currentShift(next.calendar, next.calendarVersion, at(13), owner)?.key).toBe(makeup + '/EXTRA')
    expect(
      (await client.query('SELECT version,calendar FROM operating_calendar_versions ORDER BY version DESC LIMIT 2'))
        .rows
    ).toEqual([
      { version: state.calendarVersion + 1, calendar },
      { version: state.calendarVersion, calendar: state.calendar }
    ])
    const key = { courseId: randomUUID(), patientId: randomUUID() }
    const days = [-2, -1, -1, 1, 2, 3, 4, 5, 6, 7]
    const services = days.map((offset) => ({
      ...key,
      id: randomUUID(),
      version: 1,
      completedAt: at(offset),
      kind: 'TREATMENT' as const
    }))
    const reader = new ClinicalRecordPeriods(
      {
        course: async () => ({
          ...key,
          startedAt: opening,
          closedOn: null,
          services,
          presentDays: days.map(date),
          missing: [],
          corrections: []
        })
      },
      settings
    )
    const { periods } = await reader.periods(tx, key, future, [])
    expect(periods.map((p) => [p.start, p.end, p.policy.version, p.services.length])).toEqual([
      [date(-2), date(4), initial.periodVersion, 7],
      [date(5), date(7), last.periodVersion, 3]
    ])
    expect(periods[1]!.services.some((s) => clinicDate(s.completedAt) === closed)).toBe(true)
    await client.query('ROLLBACK TO before_changes')
    expect(await settings.read(tx, false)).toEqual(initial)
    expect(await settings.periodPolicies(tx, opening, future)).toHaveLength(1)
    expect(
      (await client.query('SELECT version FROM operating_calendar_versions WHERE version>$1', [state.calendarVersion]))
        .rows
    ).toEqual([])
  })
  for (const sql of [
    'DELETE FROM operating_calendar_versions',
    'UPDATE record_period_policy_versions SET days=2',
    "INSERT INTO record_period_policy_versions(version,days,basis) VALUES (99,1,'CALENDAR')"
  ]) {
    await expect(runtime.query(sql)).rejects.toMatchObject({ code: '42501' })
  }
})

it('LAN-05-S1 migration leaves legacy accounts and Owner unchanged, clears sessions and grants no jobs', async () => {
  expect((await db.pool.query('SELECT * FROM user_roles ORDER BY user_id')).rows).toEqual(priorRoles)
  expect(
    (await db.pool.query('SELECT * FROM user_positions WHERE user_id=ANY($1::uuid[])', [[owner, legacy]])).rowCount
  ).toBe(0)
  expect(
    (await db.pool.query('SELECT revoked_at FROM user_sessions WHERE user_id=$1', [legacy])).rows[0].revoked_at
  ).toBeInstanceOf(Date)
  await expect(
    db.pool.query("INSERT INTO user_roles (user_id,role_code) VALUES ($1,'OWNER')", [legacy])
  ).rejects.toMatchObject({ code: '23505' })
  await expect(runtime.query('DELETE FROM user_positions')).rejects.toMatchObject({ code: '42501' })
  await expect(runtime.query('DELETE FROM workstations')).rejects.toMatchObject({ code: '42501' })
  expect((await api(tls.a, 'login', {}, { ...credentials, username: 'former' })).status).toBe(403)
})

it('LAN-03-S2/S3/S7 confines HTTPS management to an approved station and the four management modules', async () => {
  const input = { username: 'owner', password }
  expect((await api(tls.b, 'login', {}, input)).status).toBe(403)
  expect((await api(tls.a, 'login', {}, { ...input, position: 'DOCTOR' })).status).toBe(403)
  expect((await api(tls.a, 'login', {}, { ...credentials, position: 'MANAGEMENT' })).status).toBe(422)
  expect((await api(tls.a, 'login', {}, { ...input, username: 'former' })).status).toBe(403)
  const staff = await login(tls.a)
  const response = await api(tls.a, 'login', {}, input)
  const manager = cookies(response)
  expect(JSON.parse(response.text)).toMatchObject({ management: true })
  expect((await api(tls.a, 'me', staff)).status).toBe(401)
  const me = JSON.parse((await api(tls.a, 'me', manager)).text)
  expect(me).toMatchObject({ id: owner, roles: ['OWNER'], management: true })
  expect(me.position).toBeUndefined()
  const read = (route: string) => call(host.port, tls.a, '/api/v1/' + route, { ...base, ...manager })
  for (const route of [
    'system/accounts',
    'system/settings',
    'system/sessions',
    'system/features',
    'role-templates',
    'resources/staffing',
    'resources/stations',
    'catalog',
    'catalog/conditions',
    'reports/kpis?date=2026-12-22',
    'reports/daily-executions?date=2026-12-22'
  ]) {
    const result = await read(route)
    expect(result.status, route + ' ' + result.text.slice(0, 120)).toBe(200)
  }
  for (const route of ['worklist', 'flow', 'clinical-reviews', 'ops/recovery', 'patient-images/access']) {
    expect((await read(route)).status, route).toBe(403)
  }
  for (const route of ['owner/recover', 'owner/initialize', 'workstations/approve', 'active-role']) {
    expect((await api(tls.a, route, manager, { position: 'DOCTOR' })).status, route).toBe(403)
  }
  await expect(
    web.administration.register.execute(digest(manager), tls.b.fingerprint, Date.now() + 3600000)
  ).rejects.toThrow('UNAUTHENTICATED')
  expect((await api(tls.a, 'logout', { Cookie: manager.Cookie }, {})).status).toBe(403)
  await approveB()
  expect((await api(tls.b, 'me', manager)).status).toBe(401)
  await login(tls.a)
  expect((await read('system/accounts')).status).toBe(401)
  const again = cookies(await api(tls.a, 'login', {}, input))
  await web.administration.revoke.execute(adminDigest, tls.a.fingerprint)
  expect((await api(tls.a, 'me', again)).status).toBe(401)
}, 30000)

it('LAN-03-S2/S3 keeps ADMIN separate from Owner and removes access when the role is withdrawn', async () => {
  const id = randomUUID()
  await db.pool.query(
    "INSERT INTO users (id,username,display_name,password_hash,must_change_password) SELECT $1,'cfmanager','Manager',password_hash,false FROM users WHERE id=$2",
    [id, owner]
  )
  await db.pool.query("INSERT INTO user_roles (user_id,role_code) VALUES ($1,'ADMIN')", [id])
  const actor = pair(await api(tls.a, 'login', {}, { username: 'cfmanager', password }))
  const read = (route: string) => call(host.port, tls.a, '/api/v1/' + route, { ...base, ...actor })
  expect((await read('system/accounts')).status).toBe(200)
  expect((await read('system/sessions')).status).toBe(403)
  const request = { ...base, ...actor }
  const profile = {
    username: 'cf-reception-test',
    displayName: 'Tiếp nhận thử',
    employeeId: null,
    roles: [],
    grants: [{ position: 'RECEPTION', templateId: null, templateVersion: null, medicalStaff: false, permissions: [] }]
  }
  const create = await call(host.port, tls.a, '/api/v1/system/accounts', request, profile)
  expect(create.status).toBe(201)
  const created = JSON.parse(create.text)
  expect((await read('system/accounts')).text).toContain(profile.username)
  const reset = await call(host.port, tls.a, '/api/v1/users/' + created.id + '/reset-password', request, {
    expectedVersion: (await db.pool.query('SELECT token_version FROM users WHERE id=$1', [created.id])).rows[0]
      .token_version
  })
  expect(reset.status).toBe(200)
  expect(
    (await call(host.port, tls.a, '/api/v1/users/' + owner + '/reset-password', request, { expectedVersion: 1 })).status
  ).toBe(403)
  const rotated = pair(await api(tls.a, 'refresh', actor, {}))
  expect(JSON.parse((await api(tls.a, 'me', rotated)).text)).toMatchObject({ roles: ['ADMIN'], management: true })
  await db.pool.query("DELETE FROM user_roles WHERE user_id=$1 AND role_code='ADMIN'", [id])
  expect((await read('system/accounts')).status).toBe(401)
  expect((await api(tls.a, 'refresh', rotated, {})).status).toBe(401)
})

it('6.19 LAN-03-S5/S6 serves only the approved web entry points and invalidates old worklist links', async () => {
  const root = await mkdtemp(join(tmpdir(), 'cf-web-'))
  const index = join(root, 'index.html'),
    assets = join(root, 'assets'),
    bundle = join(assets, 'web.js')
  await mkdir(assets)
  await writeFile(index, '<!doctype html><html><head></head><body><script src="/assets/web.js"></script></body></html>')
  await writeFile(bundle, 'export {}')
  try {
    await web.serveClient(root)
    const get = (route: string) => call(host.port, tls.a, route, {})
    for (const route of [
      '/',
      '/login',
      '/worklist',
      '/change-password',
      '/users',
      '/catalog',
      '/resources',
      '/reports/kpis'
    ]) {
      const page = await get(route)
      expect(page.status).toBe(200)
      expect(page.text).toContain('name="clinicflow-dataset" content="' + db.dataset + '"')
      expect(page.text).toContain('name="clinicflow-origin" content="' + config.origin + '"')
      expect(page.headers['cache-control']).toBe('no-store')
      expect(page.headers['content-security-policy']).toContain("frame-ancestors 'none'")
    }
    expect((await get('/assets/web.js')).text).toBe('export {}')
    for (const route of ['/', '/assets/web.js']) expect((await call(host.port, tls.b, route, {})).status).toBe(403)
    for (const route of ['/exports/archive.xlsx', '/assets/missing.js', '/system', '/.env'])
      expect((await get(route)).status).toBe(404)
    const session = cookies(await api(tls.a, 'login', {}, { username: credentials.username, password }))
    const me = await api(tls.a, 'me', session)
    expect(JSON.parse(me.text).roles).toHaveLength(1)
    expect(me.headers['cache-control']).toBe('no-store')
    expect((await api(tls.a, 'logout', { Cookie: session.Cookie }, {})).status).toBe(403)
    expect((await api(tls.a, 'logout', { ...session, Origin: 'https://other.test' }, {})).status).toBe(403)
    const read = () => call(host.port, tls.a, '/api/v1/worklist', { ...base, ...session })
    expect((await read()).status).toBe(200)
    const stream = { Cookie: session.Cookie, Accept: 'text/event-stream' }
    const eventPath = path + 'events?dataset=' + db.dataset + '&protocol=1'
    expect((await call(host.port, tls.a, eventPath.replace(db.dataset, randomUUID()), stream)).status).toBe(403)
    expect((await call(host.port, tls.a, eventPath, { ...stream, ...base })).status).toBe(422)
    expect((await api(tls.a, 'logout', session, {})).status).toBe(204)
    expect((await read()).status).toBe(401)
    expect((await api(tls.a, 'activity', session, {})).status).toBe(401)
    expect((await call(host.port, tls.a, eventPath, stream)).status).toBe(401)
    await web.administration.revoke.execute(adminDigest, tls.a.fingerprint)
    expect((await get('/worklist')).status).toBe(403)
  } finally {
    await unlink(bundle)
    await unlink(index)
    await rmdir(assets)
    await rmdir(root)
  }
})

it('LAN-02-S1/S3 concurrent approvals and repeated revocation audit the same station once per transition', async () => {
  const entry = () => call(host.port, tls.b, '/api/v1/system/client', base)
  expect((await entry()).status).toBe(403)
  const approvals = await Promise.allSettled([approveB(), approveB()])
  const accepted = approvals.find((result) => result.status === 'fulfilled')
  if (!accepted) throw new Error('Expected one successful station approval')
  expect(approvals).toContainEqual({
    status: 'rejected',
    reason: expect.objectContaining({ message: 'STATION_ALREADY_REGISTERED' })
  })
  expect((await entry()).status).toBe(200)
  const session = await login(tls.b)
  await web.administration.revoke.execute(adminDigest, tls.b.fingerprint)
  await web.administration.revoke.execute(adminDigest, tls.b.fingerprint)
  expect((await api(tls.b, 'me', session)).status).toBe(403)
  expect((await entry()).status).toBe(403)

  const { rows } = await db.pool.query(
    `SELECT w.id,w.approved_by,w.approved_at,w.expires_at,w.revoked_by,w.revoked_at
     FROM workstations w WHERE w.fingerprint=$1`,
    [tls.b.fingerprint]
  )
  expect(rows).toHaveLength(1)
  const station = rows[0]
  expect(station).toMatchObject({ id: accepted.value, approved_by: owner, revoked_by: owner })
  const audit = await db.pool.query(
    `SELECT actor_user_id,action_code,occurred_at,before_state,after_state FROM audit_logs
     WHERE entity_id=$1 AND action_code IN ('STATION_APPROVED','STATION_REVOKED') ORDER BY action_code`,
    [station.id]
  )
  expect(audit.rows).toEqual([
    {
      actor_user_id: owner,
      action_code: 'STATION_APPROVED',
      occurred_at: station.approved_at,
      before_state: null,
      after_state: { id: station.id, approvedBy: owner, until: station.expires_at.getTime() }
    },
    {
      actor_user_id: owner,
      action_code: 'STATION_REVOKED',
      occurred_at: station.revoked_at,
      before_state: { active: true },
      after_state: { active: false }
    }
  ])
})

it('LAN-02-S2 LAN-03-S3 origin, TLS identity and protocol are checked independently. No admin routes', async () => {
  const client = '/api/v1/system/client'
  const ready = await call(host.port, tls.a, client, base)
  expect(ready.status).toBe(200)
  expect(JSON.parse(ready.text)).toEqual({
    origin: config.origin,
    datasetId: db.dataset,
    protocol: 1,
    access: 'STATION'
  })
  expect((await call(host.port, tls.b, client, base)).status).toBe(403)
  expect((await call(host.port, tls.a, client, { ...base, 'X-ClinicFlow-Protocol': '0' })).status).toBe(409)
  expect((await call(host.port, tls.a, client, { ...base, 'X-ClinicFlow-Dataset': randomUUID() })).status).toBe(403)
  const startup = '/api/v1/system/startup'
  expect((await call(host.port, tls.a, startup, base)).status).toBe(200)
  expect((await call(host.port, tls.b, startup, { ...base, 'X-Fingerprint': tls.a.fingerprint })).status).toBe(403)
  expect((await call(host.port, tls.a, startup, { ...base, 'X-ClinicFlow-Protocol': '2' })).status).toBe(409)
  expect((await call(host.port, tls.a, startup, { ...base, 'X-ClinicFlow-Dataset': randomUUID() })).status).toBe(403)
  expect((await api(tls.a, 'login', { Origin: 'https://other.test' }, credentials)).status).toBe(403)
  expect((await api(tls.b, 'login', {}, credentials)).status).toBe(403)
  const logged = await login(tls.a)
  for (const action of ['owner/initialize', 'owner/recover', 'workstations/approve']) {
    expect((await api(tls.a, action, logged, {})).status).toBe(404)
  }
  await expect(
    web.administration.register.execute(digest(logged), tls.b.fingerprint, Date.now() + 3600000)
  ).rejects.toThrow('UNAUTHENTICATED')
})

it('LAN-02-S1/S2 refuses a host presenting the wrong name or an expired certificate', async () => {
  for (const [name, expired, code] of [
    ['other.test', false, 'ERR_TLS_CERT_ALTNAME_INVALID'],
    ['clinic.test', true, 'CERT_HAS_EXPIRED']
  ] as const) {
    const endpoint = await startWebHost(config, await tls.issue(name, expired), web.app)
    try {
      await expect(call(endpoint.port, tls.a, '/api/v1/system/client', base)).rejects.toMatchObject({ code })
    } finally {
      await endpoint.close()
    }
  }
})

it('LAN-02-S3 LAN-03-S2 rotating workstation A closes its SSE stream and leaves B signed in', async () => {
  await approveB()
  const first = await login(tls.a),
    other = await login(tls.b)
  const replacement = await tls.issue('a.test')
  const client = '/api/v1/system/client'
  expect((await call(host.port, replacement, client, base)).status).toBe(403)
  const stream = httpsRequest({
    hostname: '127.0.0.1',
    port: host.port,
    path: path + 'events?dataset=' + db.dataset + '&protocol=1',
    agent: false,
    servername: 'clinic.test',
    cert: tls.a.cert,
    key: tls.a.key,
    ca: tls.a.ca,
    headers: { Cookie: first.Cookie, Host: 'clinic.test', Origin: hostConfig.origin, Accept: 'text/event-stream' }
  })
  try {
    const ready = once(stream, 'response')
    stream.end()
    const [response] = await ready
    expect(response.statusCode).toBe(200)
    const ended = once(response, 'end', { signal: AbortSignal.timeout(3000) })
    const [chunk] = await once(response, 'data')
    expect(String(chunk)).toContain('"type":"ready"')
    await web.administration.revoke.execute(adminDigest, tls.a.fingerprint)
    await ended
    expect((await api(tls.a, 'me', first)).status).toBe(403)
    await web.administration.register.execute(adminDigest, replacement.fingerprint, Date.now() + 3600000)
    expect((await call(host.port, replacement, client, base)).status).toBe(200)
    expect((await api(replacement, 'me', first)).status).toBe(401)
    expect((await api(replacement, 'me', await login(replacement))).status).toBe(200)
    expect((await api(tls.b, 'me', other)).status).toBe(200)
    expect((await call(host.port, tls.a, client, base)).status).toBe(403)
  } finally {
    stream.destroy()
  }
})

it('LAN-03-S1/S2 POS-01-S1 rotates cookies, separates positions, expires at idle and invalidates two devices', async () => {
  await approveB()
  const one = await login(tls.a),
    two = await login(tls.b)
  expect((await api(tls.b, 'me', one)).status).toBe(401)
  const old = await api(tls.a, 'me', one)
  expect(JSON.parse(old.text)).toMatchObject({ position: 'DOCTOR', mayCompleteRecord: false, canMeasure: true })
  expect((await api(tls.a, 'active-role', { Cookie: one.Cookie }, { position: 'RECORDS' })).status).toBe(403)
  const rotated = cookies(await api(tls.a, 'active-role', one, { position: 'RECORDS' }))
  expect(rotated.Cookie).not.toEqual(one.Cookie)
  expect((await api(tls.a, 'me', one)).status).toBe(401)
  expect(JSON.parse((await api(tls.a, 'me', rotated)).text)).toMatchObject({
    position: 'RECORDS',
    mayCompleteRecord: true,
    canMeasure: false,
    mayReviewCategory: false
  })
  await db.pool.query("UPDATE user_sessions SET last_seen_at=now()-interval '30 min' WHERE token_sha256=$1", [
    digest(rotated)
  ])
  expect((await api(tls.a, 'me', rotated)).status).toBe(401)
  const again = await login(tls.a)
  expect((await api(tls.b, 'me', two)).status).toBe(200)
  await db.pool.query("DELETE FROM user_positions WHERE user_id=$1 AND position='DOCTOR'", [worker])
  for (const [peer, headers] of [
    [tls.a, again],
    [tls.b, two]
  ] as const) {
    expect((await api(peer, 'me', headers)).status).toBe(401)
  }
})

it('LAN-03-S1 changing operator on the same station closes the first session only', async () => {
  await approveB()
  const first = await login(tls.a),
    other = await login(tls.b)
  await db.pool.query("INSERT INTO user_positions(user_id,position,granted_by) VALUES ($1,'RECEPTION',$2)", [
    legacy,
    owner
  ])
  try {
    const second = cookies(await api(tls.a, 'login', {}, { ...credentials, username: 'former', position: 'RECEPTION' }))
    expect((await api(tls.a, 'me', first)).status).toBe(401)
    expect(JSON.parse((await api(tls.a, 'me', second)).text)).toMatchObject({ position: 'RECEPTION' })
    expect((await api(tls.b, 'me', other)).status).toBe(200)
    await web.administration.revoke.execute(adminDigest, tls.a.fingerprint)
    expect((await api(tls.a, 'me', second)).status).toBe(403)
    expect((await api(tls.b, 'me', other)).status).toBe(200)
  } finally {
    await db.pool.query('DELETE FROM user_positions WHERE user_id=$1', [legacy])
  }
})

it.each(['station', 'permission'])(
  'LAN-02-S3 LAN-03-S2 a write queued behind %s revocation never enters the use case',
  async (kind) => {
    const headers = await login(tls.a)
    const lock = await db.pool.connect()
    let entered = false
    try {
      await lock.query('BEGIN')
      if (kind === 'station') {
        await lock.query('UPDATE workstations SET revoked_at=clock_timestamp(),revoked_by=$1 WHERE fingerprint=$2', [
          owner,
          tls.a.fingerprint
        ])
      } else {
        await lock.query('DELETE FROM user_positions WHERE user_id=$1', [worker])
      }
      const delayed = web.sessions
        .execute({ fingerprint: tls.a.fingerprint, digest: digest(headers) }, true, async () => {
          entered = true
        })
        .then(
          () => 'accepted',
          (error: Error) => error.message
        )
      await vi.waitFor(
        async () => {
          const waiting = await db.pool.query(
            "SELECT 1 FROM pg_stat_activity WHERE application_name=$1 AND wait_event_type='Lock'",
            [role]
          )
          expect(waiting.rowCount).toBeGreaterThan(0)
        },
        { timeout: 3000 }
      )
      await lock.query('COMMIT')
      expect(await delayed).toBe(kind === 'station' ? 'STATION_NOT_AUTHORIZED' : 'UNAUTHENTICATED')
      expect(entered).toBe(false)
    } finally {
      await lock.query('ROLLBACK')
      lock.release()
    }
  }
)

const list = (headers: object, suffix = '') =>
  call(host.port, tls.a, '/api/v1/worklist' + suffix, { ...base, ...headers })
async function asUser(username: string, position: string) {
  return cookies(await api(tls.a, 'login', {}, { username, password, position }))
}
it('POS-24-S5 rechecks access before delivery, preserves reminders and logs a single decision', async () => {
  const exports = new PgExportLog(db.tx.resolve)
  const pending = () => db.tx.run((tx) => exports.pending(tx))
  await db.pool.query(
    `INSERT INTO audit_logs(id,actor_user_id,action_code,entity_type,entity_id,after_state)
    VALUES(uuidv4(),$1,'DAILY_EXPORT_INVALIDATED','DAILY_EXPORT','2001-01-12','{"revision":"12"}')`,
    [owner]
  )
  const before = await pending()
  expect(before).toContainEqual(expect.objectContaining({ date: '2001-01-12', revision: '12' }))
  const scope = " WHERE user_id=$1 AND position='RECORDS'"
  await db.pool.query(
    "UPDATE user_positions SET permissions=permissions||ARRAY['HISTORY_TEMPLATE','HISTORY_UPLOAD','HISTORY_PREVIEW','HISTORY_ERRORS']" +
      scope,
    [worker]
  )
  let headers = { ...base, ...(await asUser('staff', 'RECORDS')) }
  const get = (op: string, body?: object) => call(host.port, tls.a, '/api/v1/intake/history/' + op, headers, body)
  const log = async () =>
    (
      await db.pool.query(
        `SELECT action_code,after_state->>'status' AS status
    FROM audit_logs WHERE actor_user_id=$1 AND action_code IN ('WEB_HISTORY_TEMPLATE','WEB_HISTORY_ERRORS') ORDER BY action_code`,
        [worker]
      )
    ).rows
  const refused = (reply: Awaited<ReturnType<typeof get>>, status = 403) => {
    expect(reply.status).toBe(status)
    expect(reply.headers['cache-control']).toMatch(/no-store/)
    expect(reply.headers['content-disposition']).toBeUndefined()
    expect(reply.headers['content-type']).toMatch(/application\/json/)
    expect(reply.text).not.toMatch(/groups|reviewers|packages|TEMPLATE_V1/)
  }
  const template = files.historyTemplate
  const generate = vi.spyOn(files, 'historyTemplate').mockImplementationOnce(async () => {
    const bytes = await template()
    await db.pool.query("UPDATE user_positions SET permissions=array_remove(permissions,'HISTORY_TEMPLATE')" + scope, [
      worker
    ])
    return bytes
  })
  try {
    refused(await get('template'), 401)
    expect((await list(headers)).status).toBe(401)
    expect(generate).toHaveBeenCalledOnce()
  } finally {
    generate.mockRestore()
  }
  headers = { ...base, ...(await asUser('staff', 'RECORDS')) }
  refused(await get('template'))
  const file = workbook([historyLine()]).toString('base64')
  const execute = PreviewTreatmentHistory.prototype.execute
  const produce = vi.spyOn(PreviewTreatmentHistory.prototype, 'execute').mockImplementationOnce(async function (
    this: PreviewTreatmentHistory,
    ...args
  ) {
    const report = await execute.apply(this, args)
    await db.pool.query('UPDATE clinic_operational_state SET history_import_enabled=false')
    return report
  })
  try {
    refused(await get('errors', { file }))
    expect(produce).toHaveBeenCalledOnce()
    expect(
      (await db.pool.query('SELECT history_import_enabled FROM clinic_operational_state')).rows[0]
        .history_import_enabled
    ).toBe(false)
    expect(await log()).toEqual([
      { action_code: 'WEB_HISTORY_ERRORS', status: 'DENIED' },
      { action_code: 'WEB_HISTORY_TEMPLATE', status: 'DENIED' }
    ])
    expect((await list(headers)).status).toBe(200)
  } finally {
    produce.mockRestore()
    await db.pool.query('UPDATE clinic_operational_state SET history_import_enabled=true')
  }
  expect((await get('errors', { file })).status).toBe(200)
  refused(await get('template'))
  expect(await pending()).toEqual(before)
}, 20000)

type Item = { id: string; patientCode: string; kind: string; services: string[]; reminder: boolean }
async function items(headers: object, suffix = ''): Promise<Item[]> {
  const response = await list(headers, suffix)
  expect(response.status, response.text).toBe(200)
  expect(response.headers['cache-control']).toBe('no-store')
  expect(response.text).not.toMatch(/assignee|diagnosis|employeeId|phone|price|csrfToken|permission|password/i)
  return JSON.parse(response.text).items
}

it('POS-01/S2 POS-06/S3 filters the six worklists and detail by assignment, including reminders', async () => {
  const reception = await asUser('reception', 'RECEPTION')
  expect((await items(reception)).map((r) => r.patientCode).sort()).toEqual(['CF7-01', 'CF7-02', 'CF7-03', 'CF7-04'])
  expect((await list(reception, '?reminders=true')).status).toBe(403)
  expect((await list(reception, '?position=DISPATCH')).status).toBe(422)
  const dispatch = await asUser('dispatch', 'DISPATCH')
  expect((await items(dispatch, '?reminders=true')).map((r) => r.patientCode)).toEqual(['CF7-04'])
  const guide = await asUser('guide', 'GUIDE')
  expect(await items(guide)).toMatchObject([{ kind: 'GUIDANCE', patientCode: 'CF7-03', services: ['Xoa bóp'] }])
  const records = await asUser('records', 'RECORDS')
  expect(await items(records)).toMatchObject([{ kind: 'RECORD', patientCode: 'CF7-05', services: [] }])
  const doctor = await asUser('doctor', 'DOCTOR')
  expect(await items(doctor)).toMatchObject([{ kind: 'EXAM', patientCode: 'CF7-01' }])
  const switched = cookies(await api(tls.a, 'active-role', doctor, { position: 'RECORDS' }))
  expect((await list(doctor)).status).toBe(401)
  expect(await items(switched)).toEqual([])
  const tech = await asUser('tech', 'TECHNICIAN')
  const tasks = await items(tech)
  expect(tasks).toMatchObject([{ kind: 'PHASE', patientCode: 'CF7-04', reminder: true }])
  expect(await items(tech, '?reminders=true')).toEqual(tasks)
  const detail = '/' + tasks[0]!.id
  expect(await items(tech, detail)).toEqual(tasks)
  const tech2 = await asUser('tech2', 'TECHNICIAN')
  expect(await items(tech2)).toEqual([])
  expect(await items(tech2, '?reminders=true')).toEqual([])
  const hidden = await list(tech2, detail),
    absent = await list(tech2, '/' + randomUUID())
  expect(hidden.status).toBe(404)
  expect(hidden.text).toBe(absent.text)
  for (const forbidden of [
    '/reports/daily-executions.xlsx',
    '/reports/kpis',
    '/reports/services/export',
    '/users',
    '/audit-logs'
  ]) {
    expect((await call(host.port, tls.a, '/api/v1' + forbidden, { ...base, ...tech2 })).status).toBe(404)
  }
}, 15000)

it('POS-03-S3 POS-04-S2 reassigning a doctor or a phase removes the previous list, detail and reminder', async () => {
  for (const [username, roleName, next] of [
    ['doctor', 'DOCTOR', 'doctor2'],
    ['tech', 'TECHNICIAN', 'tech2']
  ] as const) {
    const original = await asUser(username, roleName)
    const [entry] = await items(original)
    const table = username === 'doctor' ? 'initial_examinations' : 'treatment_session_steps'
    const field = username === 'doctor' ? 'examiner_employee_id' : 'assigned_employee_id'
    async function change(user: string) {
      await db.pool.query(
        `UPDATE ${table} SET ${field}=(SELECT employee_id FROM users WHERE username=$1) WHERE id=$2`,
        [user, entry!.id]
      )
    }
    try {
      await change(next)
      expect(await items(original)).toEqual([])
      expect((await list(original, '/' + entry!.id)).status).toBe(404)
      if (username === 'tech') expect(await items(original, '?reminders=true')).toEqual([])
      const replacement = await asUser(next, roleName)
      expect(await items(replacement, '/' + entry!.id)).toMatchObject([{ id: entry!.id }])
    } finally {
      await change(username)
    }
  }
})

it('POS-07-S3 POS-24-S1 preserves attendance, splits preferences, starts with six flags and no new job grants', async () => {
  const state = (await db.pool.query('SELECT * FROM clinic_operational_state')).rows[0]
  for (const name of ['qr', 'record_drafts', 'history_import', 'simulation', 'service_values', 'allocation'])
    expect(state[name + '_enabled']).toBe(true)
  const linked = (await db.pool.query("SELECT * FROM employees WHERE code='TEST-1'")).rows[0]
  expect(linked).toMatchObject({ accepts_exam: true, accepts_treatment: true, duty_status: 'OFF_DUTY' })
  const changed = await db.pool.query("UPDATE employees SET accepts_exam=false WHERE code='TEST-1' RETURNING *")
  expect(changed.rows[0]).toMatchObject({
    accepts_exam: false,
    accepts_treatment: true,
    can_examine: true,
    duty_status: 'OFF_DUTY'
  })
  const fresh = await db.pool.query(
    "INSERT INTO employees(id,code,full_name,job_title) VALUES(uuidv4(),'NEW-W','Demo','Demo') RETURNING *"
  )
  expect(fresh.rows[0]).toMatchObject({ accepts_exam: false, accepts_treatment: false, duty_status: 'OFF_DUTY' })
  expect(changed.rows[0].version).toBe(linked.version + 1)
  await expect(db.pool.query("UPDATE employees SET accepts_exam=true WHERE code='NEW-W'")).rejects.toMatchObject({
    code: '23514'
  })
  const flags = await db.pool.query('UPDATE clinic_operational_state SET qr_enabled=false RETURNING *')
  expect(flags.rows[0]).toMatchObject({
    config_version: state.config_version + 1,
    qr_enabled: false,
    allocation_enabled: true
  })
  const stable = await db.pool.query('UPDATE clinic_operational_state SET qr_enabled=false RETURNING *')
  expect(stable.rows[0].config_version).toBe(state.config_version + 1)
  await db.pool.query('UPDATE clinic_operational_state SET qr_enabled=true')
})

it('POS-20-S2/S3 adjacent prices allow zero, reject overlaps, negatives and mismatched targets', async () => {
  const insert = (amount: number, version: number, start: string, end: string, kind = 'EXAM') =>
    runtime.query(
      `INSERT INTO service_prices(id,kind,version,effective,amount_vnd,created_by)
     VALUES(uuidv4(),$1,$2,tstzrange($3,$4,'[)'),$5,$6)`,
      [kind, version, start, end, amount, owner]
    )
  const a = '2026-12-01Z',
    b = '2026-12-02Z',
    c = '2026-12-03Z'
  await insert(0, 1, a, b)
  await insert(80000, 2, b, c)
  await expect(insert(1, 3, a, c)).rejects.toMatchObject({ code: '23P01' })
  await expect(insert(-1, 4, c, '2026-12-04Z')).rejects.toMatchObject({ code: '23514' })
  await expect(insert(1, 5, a, c, 'PROCEDURE')).rejects.toMatchObject({ code: '23514' })
  await expect(runtime.query('UPDATE service_prices SET amount_vnd=1')).rejects.toMatchObject({ code: '42501' })
  expect(
    (await runtime.query('SELECT amount_vnd::int AS price FROM service_prices WHERE effective @> $1::timestamptz', [b]))
      .rows
  ).toEqual([{ price: 80000 }])
})

it('POS-20-S2 reads examination and logical procedure prices on the writer connection down to a sub-ms boundary', async () => {
  const rollback = new Error('rollback service price fixture')
  const instant = Date.parse('2030-01-02T00:00:00+07:00')
  const a = randomUUID(),
    b = randomUUID(),
    exam = randomUUID()
  await expect(
    uow.run(async (tx) => {
      const client = uow.resolve(tx)
      const procedureId: string = (await client.query('SELECT id FROM procedures ORDER BY id LIMIT 1')).rows[0].id
      const key = { kind: 'PROCEDURE', procedureId } as const
      await client.query(
        `INSERT INTO service_prices(id,kind,procedure_id,version,effective,amount_vnd,created_by)
      VALUES ($1,'PROCEDURE',$3,11,tstzrange($4,$5,'[)'),0,$6),
             ($2,'PROCEDURE',$3,12,tstzrange($5,NULL,'[)'),9007199254740993,$6),
             ($7,'EXAM',NULL,9,tstzrange($4,NULL,'[)'),70000,$6)`,
        [a, b, procedureId, new Date(instant - 10000), '2030-01-02T00:00:00.0005+07:00', owner, exam]
      )
      const adapter = new PgServiceRates(uow.resolve, async (t, start) => {
        expect(t).toBe(tx)
        return [{ changedAt: start - 86400000, mode: 'C', version: 1 }]
      })
      const at = await adapter.rates(tx, key, instant)
      const after = await adapter.rates(tx, key, instant + 1)
      expect(priceAt(key, instant, at.prices)).toMatchObject({ id: a, version: 11, amountVnd: '0', until: instant + 1 })
      expect(priceAt(key, instant + 1, after.prices)).toMatchObject({
        id: b,
        version: 12,
        amountVnd: '9007199254740993',
        from: instant + 1,
        until: null
      })
      expect(await adapter.rates(tx, { kind: 'EXAM' }, instant)).toMatchObject({
        prices: [{ id: exam, amountVnd: '70000' }],
        policies: []
      })
      expect((await adapter.rates(tx, { kind: 'PROCEDURE', procedureId: randomUUID() }, instant)).prices).toEqual([])
      const writer = serviceCompletion(adapter, {
        async insert(t, entry, allocation) {
          expect(uow.resolve(t)).toBe(client)
          expect(entry).toMatchObject({ price: { id: b, version: 12 }, policy: { mode: 'C', version: 1 } })
          expect(allocation).toEqual({
            shares: [{ employeeId: 'NV01', amountVnd: '9007199254740993' }],
            unassignedVnd: '0'
          })
          return 'CREATED'
        },
        async logCreation(t) {
          expect(uow.resolve(t)).toBe(client)
          throw rollback
        }
      })
      await writer.completed(tx, {
        ...key,
        id: randomUUID(),
        visitId: randomUUID(),
        status: 'COMPLETED',
        actualStart: instant + 1,
        completedAt: instant + 10001,
        gaps: [],
        primary: { phaseId: 'main', finishedBy: 'NV02' },
        work: [
          { role: 'DIRECT', employeeId: 'NV01', phaseId: 'main', start: instant + 1, end: instant + 8001 },
          { role: 'DIRECT', employeeId: 'NV02', phaseId: 'main', start: instant + 8001, end: instant + 10001 }
        ]
      })
    })
  ).rejects.toBe(rollback)
  expect((await runtime.query('SELECT id FROM service_prices WHERE id=ANY($1::uuid[])', [[a, b, exam]])).rowCount).toBe(
    0
  )
})

it('POS-31-S2 reads exact machine price pins at actual start in the caller transaction', async () => {
  const adapter = new PgMachinePrices(uow.resolve)
  const rollback = new Error('end of isolated price check')
  await expect(
    uow.run(async (tx) => {
      const client = uow.resolve(tx)
      const { rows } = await client.query('SELECT id FROM machines ORDER BY id LIMIT 2')
      const machineId = rows[0].id,
        other = rows[1].id
      const a = randomUUID(),
        b = randomUUID(),
        boundary = Date.parse('2026-12-02T00:00:00+07:00')
      await client.query(
        `INSERT INTO service_prices(id,kind,machine_id,version,effective,amount_vnd,created_by)
      VALUES ($1,'MACHINE',$3,1,tstzrange($4,$5,'[)'),0,$6),
             ($2,'MACHINE',$3,2,tstzrange($5,NULL,'[)'),9007199254740993,$6)`,
        [a, b, machineId, new Date(boundary - 10000), new Date(boundary), owner]
      )
      const before = { machineId, priceId: a, version: 1, useId: 'one', actualStart: boundary - 1 }
      const after = { machineId, priceId: b, version: 2, useId: 'two', actualStart: boundary }
      expect(
        await adapter.machinePrices(tx, [
          before,
          { ...before, actualStart: boundary },
          after,
          { ...after, version: 1 },
          { ...after, machineId: other },
          { ...after, actualStart: boundary - 1 },
          { ...before, priceId: b },
          { ...after, priceId: randomUUID() }
        ])
      ).toEqual([
        { ...before, amountVnd: '0' },
        { ...after, amountVnd: '9007199254740993' }
      ])
      throw rollback
    })
  ).rejects.toBe(rollback)
})

function measure(headers: object, visitId: string, body: object, key = randomUUID(), peer = tls.a) {
  return call(
    host.port,
    peer,
    '/api/v1/visits/' + visitId + '/measurement',
    { ...base, ...headers, 'Idempotency-Key': key },
    body
  )
}

it('POS-09-S2/S3 LAN-04-S2/S3 authenticates, scopes and deduplicates the confirmation across two stations', async () => {
  const reception = await asUser('reception', 'RECEPTION')
  const board = JSON.parse((await list(reception)).text)
  const visit = (n: number) => board.items.find((r: Item) => r.patientCode === 'CF7-0' + n).visitId as string
  const body = {
    confirmed: true,
    version: 1,
    expectedConfigVersion: board.configVersion,
    expectedRecoveryEpoch: board.epoch
  }
  const id = visit(1),
    key = randomUUID()
  expect((await measure(reception, id, body)).status).toBe(403)
  const doctor = await asUser('doctor', 'DOCTOR')
  expect((await measure(doctor, visit(2), body)).status).toBe(404)
  expect((await measure(doctor, id, { ...body, confirmed: false })).status).toBe(422)
  expect((await measure(doctor, id, { ...body, systolic: 0 })).status).toBe(422)
  expect((await measure(doctor, id, { ...body, actorId: worker })).status).toBe(422)
  expect((await measure(doctor, id, { ...body, visitId: visit(2) })).status).toBe(422)
  expect((await measure(doctor, id, { ...body, expectedRecoveryEpoch: randomUUID() })).status).toBe(409)
  expect((await measure(doctor, id, { ...body, version: 2 })).status).toBe(409)
  await web.administration.register.execute(adminDigest, tls.b.fingerprint, Date.now() + 3600000)
  const second = cookies(await api(tls.b, 'login', {}, { username: 'doctor', password, position: 'DOCTOR' }))
  const [first, again] = await Promise.all([measure(doctor, id, body, key), measure(second, id, body, key, tls.b)])
  expect(first.status, first.text).toBe(200)
  expect(again.status, again.text).toBe(200)
  expect(JSON.parse(again.text)).toEqual(JSON.parse(first.text))
  expect(JSON.parse(first.text).value).toEqual({ visitId: id, version: 2, measured: true })
  expect((await measure(doctor, id, { ...body, diastolic: 77 }, key)).status).toBe(409)
  expect((await measure(doctor, id, { ...body, version: 2 })).status).toBe(409)
  const change = (user: string) =>
    db.pool.query(
      'UPDATE initial_examinations SET examiner_employee_id=(SELECT employee_id FROM users WHERE username=$1) WHERE visit_id=$2',
      [user, id]
    )
  try {
    await change('doctor2')
    expect((await measure(doctor, id, body, key)).status).toBe(404)
  } finally {
    await change('doctor')
  }
  const guide = await asUser('guide', 'GUIDE')
  expect((await measure(guide, visit(2), body)).status).toBe(404)
  const queue = () => db.pool.query('SELECT queued_for_bed_at FROM visits WHERE id=$1', [visit(3)])
  const before = await queue()
  expect((await measure(guide, visit(3), { ...body, systolic: 118 })).status).toBe(200)
  expect((await queue()).rows).toEqual(before.rows)
  const nurse = await asUser('nurse', 'RECEPTION')
  expect((await measure(nurse, visit(4), body)).status).toBe(404)
  const windowKey = (key: string) =>
    db.pool.query("UPDATE visits SET intake_window_snapshot=jsonb_build_object('windowKey',$1::text) WHERE id=$2", [
      key,
      visit(2)
    ])
  try {
    await windowKey('OTHER')
    expect((await measure(nurse, visit(2), body)).status).toBe(404)
  } finally {
    await windowKey('DEMO')
  }
  expect((await measure(nurse, visit(2), body)).status).toBe(200)
  const audit = await db.pool.query(`SELECT u.username,v.bp_systolic,v.bp_diastolic,a.after_state
    FROM visits v JOIN audit_logs a ON a.entity_id=v.id::text AND a.actor_user_id=v.bp_actor_id
    JOIN users u ON u.id=v.bp_actor_id AND u.employee_id=v.bp_employee_id
    WHERE a.action_code='VISIT_MEASURED' ORDER BY u.username`)
  expect(audit.rows).toMatchObject([
    { username: 'doctor', bp_systolic: null, bp_diastolic: null },
    { username: 'guide', bp_systolic: 118, bp_diastolic: null },
    { username: 'nurse', bp_systolic: null, bp_diastolic: null }
  ])
  expect(JSON.stringify(audit.rows.map((r) => r.after_state))).not.toMatch(/systolic|diastolic/i)
  const dispatch = await asUser('dispatch', 'DISPATCH')
  const update = JSON.parse((await list(dispatch)).text)
  expect(update.items.filter((r: { measured: boolean }) => r.measured)).toHaveLength(3)
  expect(JSON.stringify(update)).not.toMatch(/systolic|diastolic/i)
}, 15000)

it('POS-05-S2/D07 completion does not imply discharge. Changing the grant invalidates active sessions', async () => {
  const existing = await asUser('records', 'RECORDS')
  expect(JSON.parse((await api(tls.a, 'me', existing)).text)).toMatchObject({
    mayCompleteRecord: true,
    mayRecordDischarge: false
  })
  const change = (grants: string[]) =>
    db.pool.query(
      `UPDATE user_positions SET permissions=$1
    WHERE position='RECORDS' AND user_id=(SELECT id FROM users WHERE username='records')`,
      [grants]
    )
  try {
    await change(['RECORD_DISCHARGE'])
    expect((await list(existing)).status).toBe(401)
    const next = await asUser('records', 'RECORDS')
    expect(JSON.parse((await api(tls.a, 'me', next)).text)).toMatchObject({
      mayCompleteRecord: false,
      mayRecordDischarge: true
    })
  } finally {
    await change(['COMPLETE_RECORD'])
  }
})

const referrals = (headers: object) => call(host.port, tls.a, '/api/v1/referrals', { ...base, ...headers })
const sendReferral = (headers: object, visitId: string, body: object, key = randomUUID(), peer = tls.a) =>
  call(
    host.port,
    peer,
    '/api/v1/visits/' + visitId + '/referrals',
    { ...base, ...headers, 'Idempotency-Key': key },
    body
  )
const current = ({ id, version }: { id: string; version: number }) => ({ id, version })

// A pair of Promise callbacks alone can run serially. Hold the real visit until both
// transactions are waiting, either on this row or behind the first writer.
async function raceVisit<T>(visitId: string, first: () => Promise<T>, second: () => Promise<T>) {
  const gate = await db.pool.connect()
  let requests: Promise<[T, T]> | undefined
  try {
    await gate.query('BEGIN')
    expect((await gate.query('SELECT id FROM visits WHERE id=$1 FOR UPDATE', [visitId])).rowCount).toBe(1)
    requests = Promise.all([first(), second()] as const)
    void requests.catch(() => {}) // Surface the original request error after releasing the lock.
    await expect
      .poll(
        async () =>
          Number(
            (
              await gate.query(`WITH RECURSIVE waiting(pid) AS (
        SELECT pg_backend_pid() UNION
        SELECT a.pid FROM pg_locks a JOIN waiting w ON w.pid=ANY(pg_blocking_pids(a.pid))
        WHERE NOT a.granted
      ) SELECT count(*) AS total FROM waiting WHERE pid<>pg_backend_pid()`)
            ).rows[0].total
          ),
        { timeout: 3000, interval: 25 }
      )
      .toBeGreaterThanOrEqual(2)
  } finally {
    try {
      await gate.query('ROLLBACK')
    } finally {
      gate.release()
    }
    await requests
  }
  return requests
}

it('POS-28-S1 named guidance transfer, two competing dispatchers, load, start and idempotent finish', async () => {
  const dispatch = await asUser('dispatch', 'DISPATCH')
  const directory = JSON.parse((await referrals(dispatch)).text)
  const assignment = directory.assignments[0]
  const { visitId } = assignment
  const row = JSON.parse((await list(dispatch, '/' + visitId)).text).items[0]
  const revision = {
    expectedRecoveryEpoch: directory.epoch,
    expectedConfigVersion: directory.configVersion,
    visitVersion: row.visitVersion
  }
  const target = directory.targets.find((t: { name: string }) => t.name === 'Hướng dẫn B')
  const transfer = { ...revision, action: 'ASSIGN_GUIDE', recipientId: target.id, current: current(assignment) }
  expect((await sendReferral(dispatch, visitId, { ...transfer, recipientId: owner })).status).toBe(409)
  await web.administration.register.execute(adminDigest, tls.b.fingerprint, Date.now() + 3600000)
  let other = cookies(await api(tls.b, 'login', {}, { username: 'proxy', password, position: 'DISPATCH' }))
  const results = await raceVisit(
    visitId,
    () => sendReferral(dispatch, visitId, transfer),
    () => sendReferral(other, visitId, transfer, randomUUID(), tls.b)
  )
  expect(results.map((r) => r.status).sort(), JSON.stringify(results.map((r) => r.text))).toEqual([200, 409])
  const assigned = JSON.parse(results.find((r) => r.status === 200)!.text).value
  const second = (
    await db.pool.query(`SELECT v.id,v.version FROM visits v JOIN patients p ON p.id=v.patient_id
    WHERE p.internal_code='CF7-04'`)
  ).rows[0]
  const secondRevision = { ...revision, visitVersion: second.version }
  const secondResult = await sendReferral(
    other,
    second.id,
    { ...transfer, ...secondRevision, current: null },
    randomUUID(),
    tls.b
  )
  expect(secondResult.status, secondResult.text).toBe(200)
  const secondStart = {
    ...secondRevision,
    action: 'START_GUIDE',
    current: current(JSON.parse(secondResult.text).value)
  }
  const start = { ...revision, action: 'START_GUIDE', current: current(assigned) }
  expect((await sendReferral(dispatch, visitId, start)).status).toBe(403)
  const former = await asUser('guide', 'GUIDE')
  expect(await items(former)).toEqual([])
  expect((await list(former, '/' + assignment.id)).status).toBe(404)
  expect((await sendReferral(former, visitId, start)).status).toBe(404)
  expect((await sendReferral(former, second.id, secondStart)).status).toBe(404)
  const guide = await asUser('guide2', 'GUIDE')
  expect((await referrals(guide)).status).toBe(403)
  expect((await sendReferral(guide, visitId, { ...start, action: 'FINISH_GUIDE' })).status).toBe(409)
  const started = await sendReferral(guide, visitId, start)
  expect(started.status, started.text).toBe(200)
  const load = async () =>
    JSON.parse((await call(host.port, tls.b, '/api/v1/referrals', { ...base, ...other })).text).targets.find(
      (t: { id: string }) => t.id === target.id
    ).inProgress
  expect(await load()).toBe(1)
  const next = await sendReferral(guide, second.id, secondStart)
  expect(next.status, next.text).toBe(200)
  expect(await load()).toBe(2)
  const finish = { ...revision, action: 'FINISH_GUIDE', current: current(JSON.parse(started.text).value) }
  const outsider = cookies(await api(tls.b, 'login', {}, { username: 'guide', password, position: 'GUIDE' }))
  expect((await sendReferral(outsider, visitId, finish, randomUUID(), tls.b)).status).toBe(404)
  other = cookies(await api(tls.b, 'login', {}, { username: 'proxy', password, position: 'DISPATCH' }))
  const key = randomUUID()
  const done = await sendReferral(guide, visitId, finish, key)
  expect(done.status, done.text).toBe(200)
  expect(JSON.parse((await sendReferral(guide, visitId, finish, key)).text)).toEqual(JSON.parse(done.text))
  expect(await load()).toBe(1)
  expect(await items(guide)).toMatchObject([{ kind: 'GUIDANCE', patientCode: 'CF7-04' }])
  const finalBoard = await call(host.port, tls.b, '/api/v1/flow', { ...base, ...other })
  expect(finalBoard.status, finalBoard.text).toBe(200)
  expect(JSON.parse(finalBoard.text).visits).toContainEqual(
    expect.objectContaining({
      visitId,
      guiding: false,
      guidanceDone: true,
      bed: null,
      state: 'QUEUED_FOR_BED'
    })
  )
  expect((await sendReferral(other, visitId, { ...transfer, current: null }, randomUUID(), tls.b)).status).toBe(409)
  expect(
    (
      await sendReferral(guide, second.id, {
        ...secondRevision,
        action: 'FINISH_GUIDE',
        current: current(JSON.parse(next.text).value)
      })
    ).status
  ).toBe(200)
  expect(await load()).toBe(0)
  expect(
    (
      await db.pool.query(
        `SELECT s.status FROM treatment_session_steps s JOIN treatment_sessions t ON s.session_id=t.id
    WHERE t.visit_id=ANY($1::uuid[])`,
        [[visitId, second.id]]
      )
    ).rows
  ).toEqual([{ status: 'IN_PROGRESS' }])
  expect(await items(guide)).toEqual([])
  expect((await db.pool.query('SELECT version,status FROM visits WHERE id=$1', [visitId])).rows).toEqual([
    { version: row.visitVersion, status: 'QUEUED_FOR_BED' }
  ])
  expect(
    (
      await db.pool.query(
        "SELECT action_code FROM audit_logs WHERE entity_id=$1 AND action_code LIKE '%GUIDE' ORDER BY action_code",
        [visitId]
      )
    ).rows
  ).toEqual([{ action_code: 'ASSIGN_GUIDE' }, { action_code: 'FINISH_GUIDE' }, { action_code: 'START_GUIDE' }])
}, 15000)

it('POS-15-S3 named record handover keeps history and revokes the prior recipient even on replay', async () => {
  const records = await asUser('records', 'RECORDS')
  const directory = JSON.parse((await referrals(records)).text)
  expect(directory.assignments).toEqual([])
  const row = JSON.parse((await list(records)).text).items[0]
  const doctor = directory.targets.find((t: { name: string }) => t.name === 'Bác sĩ mẫu A')
  const body = {
    action: 'TRANSFER_RECORD',
    recipientId: doctor.id,
    current: current(row),
    visitVersion: row.visitVersion,
    expectedRecoveryEpoch: directory.epoch,
    expectedConfigVersion: directory.configVersion
  }
  const key = randomUUID()
  expect((await sendReferral(records, row.visitId, { ...body, recipientId: owner })).status).toBe(409)
  const result = await sendReferral(records, row.visitId, body, key)
  expect(result.status, result.text).toBe(200)
  expect(await items(records)).toEqual([])
  expect((await sendReferral(records, row.visitId, body, key)).status).toBe(404)
  const receiving = await asUser('doctor', 'RECORDS')
  expect(await items(receiving)).toMatchObject([{ kind: 'RECORD', patientCode: 'CF7-05' }])
  expect(
    (
      await db.pool.query(
        "SELECT before_state,after_state FROM audit_logs WHERE action_code='TRANSFER_RECORD' AND entity_id=$1",
        [row.visitId]
      )
    ).rows
  ).toMatchObject([{ before_state: { id: row.id }, after_state: { recipientId: doctor.id } }])
})

it('POS-07-S1/S3 dispatch alone changes independent work preferences, not attendance or qualifications', async () => {
  const id = randomUUID()
  await db.pool.query(
    `INSERT INTO employees(id,code,full_name,job_title,can_examine,can_treat_on_bed)
    VALUES ($1,'PREF-728','Nhân viên thử','Y tế',true,true)`,
    [id]
  )
  const read = async (h: object) => JSON.parse((await call(host.port, tls.a, '/api/v1/flow', { ...base, ...h })).text)
  const change = (h: object, body: object, key = randomUUID()) =>
    call(host.port, tls.a, '/api/v1/shift/current', { ...base, ...h, 'Idempotency-Key': key }, body)
  const front = await asUser('reception', 'RECEPTION')
  const state = await read(front)
  expect(state.tasks).toBeUndefined()
  const request = {
    action: 'WORK_PREFERENCES',
    employeeId: id,
    employeeVersion: 1,
    exam: true,
    treat: false,
    windowKey: state.windowKey,
    expectedRecoveryEpoch: state.epoch,
    expectedConfigVersion: state.configVersion
  }
  expect((await change(front, request)).status).toBe(403)
  const desk = await asUser('dispatch', 'DISPATCH')
  const duties = async () => (await read(desk)).tasks as { id: string; code: string; version: number }[]
  const current = await duties()
  expect(current.find((e) => e.id === id)).toMatchObject({ exam: false, treat: false, version: 1, duty: 'OFF_DUTY' })
  const tech = current.find((e) => e.code === 'CF7-T1')!
  expect((await change(desk, { ...request, employeeId: tech.id, employeeVersion: tech.version })).status).toBe(409)
  expect((await change(desk, { ...request, windowKey: 'OLD' })).status).toBe(409)
  expect((await change(desk, { ...request, duty: 'ON_DUTY' })).status).toBe(422)
  const key = randomUUID()
  const one = await change(desk, request, key)
  expect(one.status, one.text).toBe(200)
  expect(JSON.parse((await change(desk, request, key)).text)).toEqual(JSON.parse(one.text))
  const wrongEmployee = await change(desk, { ...request, employeeId: tech.id }, key)
  expect(wrongEmployee.status).toBe(409)
  expect(wrongEmployee.text).toContain('IDEMPOTENCY_KEY_REUSED')
  expect((await duties()).find((e) => e.id === id)).toMatchObject({
    exam: true,
    treat: false,
    version: 2,
    duty: 'OFF_DUTY'
  })
  expect((await change(desk, { ...request, treat: true })).status).toBe(409)
  expect((await change(desk, { ...request, employeeVersion: 2, treat: true })).status).toBe(200)
  expect((await duties()).find((e) => e.id === id)).toMatchObject({
    exam: true,
    treat: true,
    version: 3,
    duty: 'OFF_DUTY'
  })
  const events = await db.pool.query(
    `SELECT before_state,after_state FROM audit_logs WHERE action_code='WORK_PREFERENCES'
    AND after_state->>'employeeId'=$1 ORDER BY occurred_at`,
    [id]
  )
  expect(events.rows).toMatchObject([
    { before_state: { exam: false, treat: false }, after_state: { exam: true, treat: false, position: 'DISPATCH' } },
    { before_state: { exam: true, treat: false }, after_state: { exam: true, treat: true, position: 'DISPATCH' } }
  ])
  const template = (
    await db.pool.query(`INSERT INTO position_templates(name,position,actions)
    VALUES('Xem ca thử 728','DISPATCH',ARRAY['READ_DETAIL','READ_SHIFT']) RETURNING id`)
  ).rows[0].id
  const bind = (v: string | null) =>
    db.pool.query(
      `UPDATE user_positions SET template_id=$1 WHERE position='DISPATCH'
    AND user_id=(SELECT id FROM users WHERE username='proxy')`,
      [v]
    )
  await bind(template)
  try {
    const limited = await asUser('proxy', 'DISPATCH')
    expect((await read(limited)).tasks).toBeUndefined()
    expect((await change(limited, { ...request, employeeVersion: 3 })).status).toBe(403)
  } finally {
    await bind(null)
  }
})

it('D01 POS-29-S4 self-only working hours are independent from attendance and restrict new guidance', async () => {
  const route = '/api/v1/shift/current'
  const guide = await asUser('guide', 'GUIDE')
  const read = () => call(host.port, tls.a, route, { ...base, ...guide })
  const key = randomUUID()
  const change = (body: object) => call(host.port, tls.a, route, { ...base, ...guide, 'Idempotency-Key': key }, body)
  const shift = JSON.parse((await read()).text)
  const request = {
    windowKey: shift.windowKey,
    expectedRecoveryEpoch: shift.epoch,
    expectedConfigVersion: shift.configVersion
  }
  expect((await change({ ...request, action: 'OVERTIME', end: shift.end + 600000 })).status).toBe(403)
  const hours = { ...request, action: 'MY_HOURS', start: shift.end - 600000, end: shift.end }
  expect((await change({ ...hours, employeeId: employee })).status).toBe(422)
  expect((await change({ ...hours, end: shift.end + 60000 })).status).toBe(422)
  const result = await change(hours)
  expect(result.status, result.text).toBe(200)
  expect(JSON.parse((await change(hours)).text)).toEqual(JSON.parse(result.text))
  expect(JSON.parse((await read()).text).mine).toEqual({ start: hours.start, end: hours.end })
  expect((await db.pool.query("SELECT duty_status FROM employees WHERE code='CF7-G'")).rows[0].duty_status).toBe(
    'ON_DUTY'
  )
  const dispatch = await asUser('dispatch', 'DISPATCH')
  expect(JSON.parse((await referrals(dispatch)).text).targets.map((t: { name: string }) => t.name)).toEqual([
    'Hướng dẫn B'
  ])
  const now = Date.now()
  const day = new Date(now + 7 * 3600000).toISOString().slice(0, 10)
  const end = Math.floor(now / 60000) * 60000 + 300000
  const window = {
    start: end - 3600000,
    openedAt: end - 3600000,
    key: day + '/A',
    end,
    cutoff: end - 1200000,
    openedBy: owner,
    calendarVersion: 1
  }
  const prior = (
    await db.pool.query(
      'SELECT active_window_key,active_window_snapshot,operating_calendar FROM clinic_operational_state'
    )
  ).rows[0]
  // Set a deterministic single shift for the command. A real next shift is covered by calendar unit tests.
  const set = (k: string, s: object, c: object) =>
    db.pool.query(
      'UPDATE clinic_operational_state SET active_window_key=$1,active_window_snapshot=$2,operating_calendar=$3 WHERE id=1',
      [k, s, c]
    )
  try {
    await set(window.key, window, {
      timezone: 'Asia/Ho_Chi_Minh',
      cutoffBeforeEndMinutes: 20,
      windows: [{ code: 'A', start: '00:00', end: '23:59' }]
    })
    const increased = await call(
      host.port,
      tls.a,
      route,
      { ...base, ...dispatch, 'Idempotency-Key': randomUUID() },
      {
        ...request,
        windowKey: window.key,
        expectedConfigVersion: JSON.parse(result.text).configVersion,
        action: 'OVERTIME',
        end: end + 600000
      }
    )
    const midnight = Date.parse(day + 'T00:00:00+07:00')
    if (window.start >= midnight && end + 600000 <= midnight + 86400000) {
      expect(increased.status, increased.text).toBe(200)
      expect(JSON.parse(increased.text).value).toEqual({ end: end + 600000, cutoff: end - 600000 })
    } else expect(increased.status).toBe(422)
  } finally {
    await set(prior.active_window_key, prior.active_window_snapshot, prior.operating_calendar)
  }
})

async function workflowClient() {
  const ok = (r: { status: number; text: string }, status = 200) => {
    expect(r.status, r.text).toBe(status)
    return JSON.parse(r.text)
  }
  const flow = (h: object, suffix = '', status = 200) =>
    call(host.port, tls.a, '/api/v1/flow' + suffix, { ...base, ...h }).then((r) => ok(r, status))
  const desk = await asUser('reception', 'RECEPTION')
  const state = await flow(desk)
  const stamp = { expectedRecoveryEpoch: state.epoch, expectedConfigVersion: state.configVersion }
  const send = async (
    h: object,
    command: { action: string; [key: string]: unknown },
    status = 200,
    key = randomUUID()
  ) => {
    const visit = '/visits/' + command.visitId
    const course = '/courses/' + command.courseId
    const issue = course + '/issues/' + command.queryId
    const drafts = visit + '/drafts'
    const paths: Record<string, string> = {
      ASSIGN_EXAM: visit + '/assign-examiner',
      REQUEST_DRAFT: drafts,
      RECALL_DRAFT: drafts,
      SUBMIT_DRAFT: drafts,
      CLARIFY_DRAFT: drafts,
      SIGN_ORDER: visit + '/confirm-order',
      REUSE_ORDER: visit + '/confirm-order',
      CLOSE_COURSE: course + '/close',
      REQUEST_DETAIL: course + '/issues',
      SUBMIT_DETAIL: issue + '/resubmit',
      DISCHARGE: course + '/discharge',
      COMPLETE_RECORD: command.queryId ? issue + '/verify' : course + '/complete-record'
    }
    return ok(
      await call(
        host.port,
        tls.a,
        '/api/v1' + (paths[command.action] ?? '/flow'),
        { ...base, ...h, 'Idempotency-Key': key },
        { ...stamp, command }
      ),
      status
    )
  }
  return { ok, flow, desk, state, stamp, send }
}

it('LAN-01-S2 LAN-05-S2 one dispatcher per dataset and no revival of an owner after connection loss', async () => {
  const dedicated = new Pool(testDatabase(process.env))
  const lost = vi.fn()
  const lease = new PgDispatchLease(dedicated, db.dataset, lost)
  const second = new PgDispatchLease(db.pool, db.dataset, vi.fn())
  const replacement = new PgDispatchLease(db.pool, db.dataset, vi.fn())
  const client = once(dedicated, 'connect')
  try {
    await lease.acquire()
    await lease.verify()
    await expect(second.acquire()).rejects.toThrow(/already running/)
    const [own] = await client
    await own.end()
    await vi.waitFor(() => expect(lost).toHaveBeenCalledTimes(1))
    await expect(lease.verify()).rejects.toThrow()
    await replacement.acquire()
    await replacement.verify()
    expect(() => lease.acquire()).toThrow()
  } finally {
    await Promise.all([lease.close(), second.close(), replacement.close()])
    await dedicated.end()
  }
})

it('POS-01-S4 LAN-04-S7 two stations, revoked dispatch grant, recovery, audit and replay', async () => {
  const permission = async (user: string, on: boolean) =>
    db.pool.query(
      `UPDATE user_positions
    SET permissions=CASE WHEN $2 THEN array_append(permissions,'DISPATCH_MODE') ELSE array_remove(permissions,'DISPATCH_MODE') END
    WHERE user_id=(SELECT id FROM users WHERE username=$1) AND position='DISPATCH'`,
      [user, on]
    )
  const { flow, desk, send } = await workflowClient()
  const before = (await db.pool.query('SELECT dispatch_mode,auto_resume_required FROM clinic_operational_state'))
    .rows[0]
  await expect(
    db.pool.query(`UPDATE user_positions SET permissions=ARRAY['DISPATCH_MODE'] WHERE position='GUIDE'`)
  ).rejects.toMatchObject({ code: '23514' })
  try {
    await db.pool.query("UPDATE clinic_operational_state SET dispatch_mode='RECOMMEND_ONLY',auto_resume_required=true")
    await send(desk, { action: 'DISPATCH_MODE', mode: 'AUTO_ASSIGN', revision: '1' }, 403)
    let a = await asUser('proxy', 'DISPATCH')
    expect((await flow(a)).mayChangeMode).toBe(false)
    await permission('proxy', true)
    await permission('dispatch', true)
    await approveB()
    const b = cookies(await api(tls.b, 'login', {}, { username: 'dispatch', password, position: 'DISPATCH' }))
    a = await asUser('proxy', 'DISPATCH')
    const first = await flow(a)
    expect(first.mayChangeMode).toBe(true)
    const change = { action: 'DISPATCH_MODE', mode: 'AUTO_ASSIGN', revision: first.plan.revision }
    await permission('proxy', false)
    await send(a, change, 401)
    a = await asUser('proxy', 'DISPATCH')
    await send(a, change, 403)
    const key = randomUUID()
    const commit = () =>
      call(
        host.port,
        tls.b,
        '/api/v1/flow',
        { ...base, ...b, 'Idempotency-Key': key },
        { expectedRecoveryEpoch: first.epoch, expectedConfigVersion: first.configVersion, command: change }
      )
    const done = await commit()
    expect(done.status, done.text).toBe(200)
    expect(JSON.parse((await commit()).text)).toEqual(JSON.parse(done.text))
    const latest = await flow(a)
    expect(latest.plan).toMatchObject({ mode: 'AUTO_ASSIGN', autoPaused: true })
    await permission('proxy', true)
    a = await asUser('proxy', 'DISPATCH')
    await send(a, { ...change, mode: 'RECOMMEND_ONLY' }, 409)
    await send(a, { action: 'RESUME_AUTO', revision: latest.plan.revision }, 403)
    const audit = await db.pool.query(
      `SELECT before_state,after_state FROM audit_logs WHERE action_code='WEB_DISPATCH_MODE'`
    )
    expect(audit.rows).toMatchObject([
      { before_state: { mode: 'RECOMMEND_ONLY' }, after_state: { mode: 'AUTO_ASSIGN', autoPaused: true } }
    ])
    await db.pool.query(`UPDATE user_positions SET permissions=array_append(permissions,'RESUME_AUTO')
      WHERE position='DISPATCH' AND user_id=(SELECT id FROM users WHERE username='proxy')`)
    a = await asUser('proxy', 'DISPATCH')
    await send(a, { action: 'RESUME_AUTO', revision: latest.plan.revision })
    expect((await flow(a)).plan.autoPaused).toBe(false)
  } finally {
    await permission('proxy', false)
    await permission('dispatch', false)
    await db.pool.query(
      "UPDATE user_positions SET permissions=array_remove(permissions,'RESUME_AUTO') WHERE position='DISPATCH'"
    )
    await db.pool.query('UPDATE clinic_operational_state SET dispatch_mode=$1,auto_resume_required=$2', [
      before.dispatch_mode,
      before.auto_resume_required
    ])
  }
})

it('POS-05 the record issue belongs to the same visit and course, discharge follows verification', async () => {
  const rows = (await db.pool.query('SELECT id,course_id FROM visits ORDER BY id LIMIT 2')).rows
  await expect(
    runtime.query(
      `INSERT INTO course_record_queries(id,course_id,visit_id,requested_by,reason,signer_id)
    VALUES(uuidv4(),$1,$2,$3,'test',$3)`,
      [rows[0].course_id, rows[1].id, owner]
    )
  ).rejects.toMatchObject({ code: '23503' })
  await expect(
    runtime.query(
      `UPDATE treatment_courses SET discharge_recorded_by=$2,
    discharge_recorded_at=now() WHERE id=$1`,
      [rows[0].course_id, owner]
    )
  ).rejects.toMatchObject({ code: '23514' })
  await expect(runtime.query('DELETE FROM course_record_queries')).rejects.toMatchObject({ code: '42501' })
})

it('POS-27-S3/S4/S5/S8 two desks create separate patients across an upgrade without opening visits', async () => {
  const { desk, stamp, send, ok } = await workflowClient()
  await approveB()
  const other = cookies(await api(tls.b, 'login', {}, { username: 'nurse', password, position: 'RECEPTION' }))
  const one = {
    action: 'CREATE_PATIENT',
    displayName: 'Hồ sơ rời A',
    identityChecked: true,
    unknownYear: true,
    phone: '0900000101'
  }
  const two = { action: 'CREATE_PATIENT', displayName: 'Hồ sơ rời B', identityChecked: true, birthYear: 2000 }
  await send(desk, { ...one, birthYear: 2000 }, 422)
  await send(desk, { ...two, birthYear: undefined }, 422)
  await send(desk, { ...two, identityChecked: false }, 422)
  await send(desk, { ...two, rawQr: 'unsupported' }, 422)
  const [a, b] = await Promise.all([
    send(desk, one),
    call(
      host.port,
      tls.b,
      '/api/v1/flow',
      { ...base, ...other, 'Idempotency-Key': randomUUID() },
      { ...stamp, command: two }
    ).then((r) => ok(r))
  ])
  expect(a.value.needsBirthYear).toBe(true)
  expect(b.value.needsBirthYear).toBe(false)
  expect(a.value.internalCode).not.toEqual(b.value.internalCode)
  for (const p of [a, b]) {
    expect(p.value.internalCode).toMatch(/^BN-\d{6}$/)
    expect(Number(p.value.internalCode.slice(3))).toBeGreaterThan(123)
  }
  const shared = { ...one, birthYear: 1980, unknownYear: undefined }
  await send(desk, shared, 409)
  await send(desk, { ...shared, distinctFrom: [{ id: a.value.id, version: 2 }] }, 409)
  const confirmed = [{ id: a.value.id, version: 1 }]
  await send(desk, { ...shared, distinctFrom: confirmed }, 409)
  const c = await send(desk, { ...shared, displayName: 'Người mẫu cùng số liên hệ', distinctFrom: confirmed })
  const found = ok(await call(host.port, tls.a, '/api/v1/patients/lookup', { ...base, ...desk }, { term: one.phone }))
  expect(found).toHaveLength(2)
  expect(found).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: a.value.id, needsBirthYear: true }),
      expect.objectContaining({ id: c.value.id, birthYear: 1980, needsBirthYear: false })
    ])
  )
  expect(JSON.stringify(found)).not.toContain(one.phone)
  expect(
    (await db.pool.query('SELECT id FROM visits WHERE patient_id=ANY($1)', [[a.value.id, b.value.id, c.value.id]]))
      .rowCount
  ).toBe(0)
  expect(
    (await db.pool.query("SELECT display_name FROM patients WHERE internal_code='BN-000123'")).rows[0].display_name
  ).toBe('Mã thử cũ')
  await send(desk, { action: 'CREATE_PATIENT', internalCode: 'BN-000123', displayName: 'Trùng mã' }, 409)
}, 20000)

it('POS-27-S3 sequence survives a year boundary and skips a collision introduced after migration', async () => {
  const store = new PgFlow(uow.resolve)
  await uow.run(async (tx) => {
    const client = uow.resolve(tx)
    const first = await store.nextPatientCode(tx)
    const n = Number(first.slice(3))
    const occupied = 'BN-' + String(n + 1).padStart(6, '0')
    const insert = (code: string, at: string) =>
      client.query(
        `INSERT INTO patients (id,internal_code,display_name,created_at)
      VALUES(uuidv4(),$1,$1,$2)`,
        [code, at]
      )
    await insert(first, '2025-12-31T23:59:59+07:00')
    await insert(occupied, '2025-12-31T23:59:59+07:00')
    const second = await store.nextPatientCode(tx)
    await insert(second, '2026-01-01T00:00:00+07:00')
    expect(Number(second.slice(3))).toBe(n + 2)
  })
})

it('POS-11-S1/S4 preserves the earliest signed primary group in the same course and flags missing facts', async () => {
  const patient = randomUUID(),
    course = randomUUID(),
    otherCourse = randomUUID(),
    namesake = randomUUID(),
    namesakeCourse = randomUUID()
  const { id: primary } = (await db.pool.query("SELECT id FROM condition_groups WHERE code='PAIR-A'")).rows[0]
  const { id: otherGroup } = (await db.pool.query("SELECT id FROM condition_groups WHERE code='PAIR-B'")).rows[0]
  const signed = Date.parse('2025-01-10T14:00:00+07:00')
  const now = Date.parse('2025-01-30T14:00:00+07:00')
  await db.pool.query(
    `INSERT INTO patients(id,internal_code,display_name,birth_year) VALUES
    ($1,'CAT-ORIGIN','Mốc nhóm mẫu',1990),($2,'CAT-OTHER','Mốc nhóm mẫu',1990)`,
    [patient, namesake]
  )
  await db.pool.query(
    `INSERT INTO treatment_courses(id,patient_id,course_no,status) VALUES
    ($1,$3,1,'PENDING_INITIAL_EXAM'),($2,$3,2,'CANCELLED'),($4,$5,1,'PENDING_INITIAL_EXAM')`,
    [course, otherCourse, patient, namesakeCourse, namesake]
  )
  async function confirmation(
    targetCourse: string,
    group: string,
    when: number,
    variation?: 'COPY' | 'IMPORT' | 'UNVERIFIED',
    person = patient
  ) {
    const visit = randomUUID()
    const evidence = {
      ...(variation === 'UNVERIFIED' ? {} : { source: 'Sổ mẫu' }),
      primaryGroupId: group,
      actor: owner,
      employeeId: employee,
      at: when,
      ...(variation === 'COPY' ? { sourceOrder: randomUUID() } : {})
    }
    await db.pool.query(
      `INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,
      intake_window_snapshot,checked_in_by_user_id,is_retroactive_backfill)
      VALUES($1,$2,$3,1,'COMPLETED',$4,'{"windowKey":"CATEGORY-TEST"}',$5,$6)`,
      [visit, person, targetCourse, new Date(when), owner, variation === 'IMPORT']
    )
    await db.pool.query(
      `INSERT INTO treatment_orders(id,visit_id,service_package_id,package_snapshot,ordered_items,confirmed_by_user_id,clinical_review)
      VALUES(uuidv4(),$1,(SELECT id FROM service_packages WHERE code='PKG_M'),'{}','[{"orderItemId":"test"}]',$2,$3)`,
      [visit, owner, evidence]
    )
    return visit
  }
  await confirmation(namesakeCourse, primary, signed - 40000, undefined, namesake)
  await confirmation(otherCourse, primary, signed - 20000)
  await confirmation(course, primary, signed - 10000, 'COPY')
  await confirmation(course, primary, signed - 5000, 'IMPORT')
  await confirmation(course, primary, signed + 20000)
  const original = await confirmation(course, primary, signed)
  await confirmation(course, otherGroup, signed, 'UNVERIFIED')
  const orders = new PgOrders(uow.resolve)
  const origins = await uow.run((tx) => orders.categoryOrigins(tx, patient, course, now))
  expect(origins).toHaveLength(2)
  expect(origins).toEqual([
    { categoryId: primary, confirmedAt: signed, lastConfirmedAt: signed + 20000 },
    { categoryId: otherGroup, confirmedAt: null, lastConfirmedAt: null }
  ])
  expect(await uow.run((tx) => orders.categoryOrigins(tx, namesake, course, now))).toEqual([])
  expect(await uow.run((tx) => orders.categoryOrigins(tx, namesake, namesakeCourse, now))).toEqual([
    { categoryId: primary, confirmedAt: signed - 40000, lastConfirmedAt: signed - 40000 }
  ])
  // The next reviewer may be a different doctor. That must not erase the original category or date.
  await db.pool.query(
    `UPDATE treatment_orders SET version=version+1,amended_at=now(),
    confirmed_by_user_id=(SELECT id FROM users WHERE username='doctor2') WHERE visit_id=$1`,
    [original]
  )
  expect(await uow.run((tx) => orders.categoryOrigins(tx, patient, course, now))).toEqual(origins)
})

it('POS-27-S7 puts deferred returns outside the present count and excludes reception corrections', async () => {
  const { desk, send, ok, state } = await workflowClient()
  const { id: actor } = (await db.pool.query("SELECT id FROM users WHERE username='reception'")).rows[0]
  const person = randomUUID(),
    course = randomUUID(),
    arrival = randomUUID(),
    previous = randomUUID()
  const day = new Date(state.now).toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' })
  const stamp = JSON.stringify({ windowKey: state.windowKey })
  const today = (filter: string, headers = desk) =>
    call(host.port, tls.a, '/api/v1/patients/today', { ...base, ...headers }, { filter }).then((r) => ok(r))
  const baseline = await today('ALL')
  const absentPerson = randomUUID(),
    absentCourse = randomUUID(),
    absentVisit = randomUUID()
  await db.pool.query("INSERT INTO patients(id,internal_code,display_name) VALUES ($1,'TEST-ABSENT','Tạm vắng mẫu')", [
    absentPerson
  ])
  await db.pool.query('INSERT INTO treatment_courses (id,patient_id,course_no) VALUES ($1,$2,1)', [
    absentCourse,
    absentPerson
  ])
  await db.pool.query(
    `INSERT INTO visits (id,patient_id,course_id,status,session_number_target,checked_in_by_user_id,
      arrived_at,queued_for_bed_at,intake_window_snapshot)
    VALUES ($1,$2,$3,'TEMPORARILY_ABSENT',1,$4,$5::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh',
      $5::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh',$6)`,
    [absentVisit, absentPerson, absentCourse, actor, day, stamp]
  )
  await db.pool.query("INSERT INTO patients(id,internal_code,display_name) VALUES($1,'TEST-LUOT','Lượt mẫu')", [person])
  await db.pool.query('INSERT INTO treatment_courses (id,patient_id,course_no) VALUES ($1,$2,1)', [course, person])
  await db.pool.query(
    `INSERT INTO visits(id,patient_id,course_id,status,session_number_target,checked_in_by_user_id,
      arrived_at,intake_window_snapshot,cancel_or_stop_reason)
    VALUES ($1,$3,$4,'WAITING_INITIAL_EXAM',1,$5,$6::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh',$7,NULL),
      ($2,$3,$4,'LEFT_WAITING',1,$5,($6::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')+interval '1 hour',
      $7,'SHIFT_CAPACITY_DEFERRED')`,
    [arrival, previous, person, course, actor, day, stamp]
  )
  const before = await today('OPEN')
  expect(before.items.map((row: { visitId: string }) => row.visitId)).toContain(arrival)
  expect(before.items).toContainEqual(expect.objectContaining({ visitId: absentVisit, status: 'TEMPORARILY_ABSENT' }))
  expect(before.present).toBe(baseline.present + 1)
  expect(before.patients).toBe(baseline.patients + 2)
  expect(before.counts.OPEN).toBe((baseline.counts.OPEN ?? 0) + 2)
  expect(before.counts.RETURNING).toBe((baseline.counts.RETURNING ?? 0) + 1)
  const lookup = await call(host.port, tls.a, '/api/v1/patients/directory', { ...base, ...desk }, { term: 'TEST-LUOT' })
  expect(ok(lookup).items).toMatchObject([
    { id: person, currentVisit: { id: arrival, status: 'WAITING_INITIAL_EXAM' } }
  ])
  expect((await today('RETURNING')).items.map((row: { visitId: string }) => row.visitId)).toContain(previous)
  const action = {
    action: 'CORRECT_OWN_RECEPTION',
    visitId: arrival,
    visitVersion: 1,
    reason: 'Đối chiếu nhầm hồ sơ mẫu'
  }
  await send(desk, action, 403)
  const template = randomUUID()
  await db.pool.query(
    `INSERT INTO position_templates(id,position,name,actions) VALUES ($1,'RECEPTION','Thử nhận nhầm',
    ARRAY['READ_DETAIL','CORRECT_OWN_RECEPTION'])`,
    [template]
  )
  const grant = (id: string | null) =>
    db.pool.query(
      `UPDATE user_positions SET template_id=$1 WHERE position='RECEPTION'
    AND user_id IN (SELECT id FROM users WHERE username IN ('reception','nurse'))`,
      [id]
    )
  try {
    await grant(template)
    const wrong = await asUser('nurse', 'RECEPTION')
    await send(wrong, action, 404)
    const right = await asUser('reception', 'RECEPTION')
    await send(right, { ...action, visitVersion: 2 }, 409)
    const key = randomUUID()
    const corrected = await send(right, action, 200, key)
    expect(corrected.value).toMatchObject({ visitId: arrival, status: 'WRONG_PATIENT', version: 2 })
    expect(await send(right, action, 200, key)).toEqual(corrected)
    const after = await today('ALL', right)
    expect(after.present).toBe(before.present - 1)
    expect(after.items.map((row: { visitId: string }) => row.visitId)).not.toContain(arrival)
    expect(
      (await db.pool.query('SELECT patient_id,cancel_or_stop_reason FROM visits WHERE id=$1', [arrival])).rows[0]
    ).toEqual({ patient_id: person, cancel_or_stop_reason: 'WRONG_PATIENT_AT_RECEPTION' })
  } finally {
    await grant(null)
  }
})

it('POS-27-S5/S6 reviews 1001 matches across pages and rechecks edits, inserts and scope at save', async () => {
  const { desk, send, ok, stamp } = await workflowClient()
  const draft = { displayName: 'Người so khớp nhiều', birthYear: 1985, phone: '0900000707' }
  await db.pool.query(
    `INSERT INTO patients(id,internal_code,display_name,birth_year,phone_normalized)
    SELECT uuidv4(),'MANY-'||n,$1,1984,$2 FROM generate_series(1,1001) n`,
    [draft.displayName, draft.phone]
  )
  const review = (cursor?: string, data: object = draft, status = 200) =>
    call(host.port, tls.a, '/api/v1/patients/duplicate-review', { ...base, ...desk }, { ...data, cursor }).then((r) =>
      ok(r, status)
    )
  const create = { action: 'CREATE_PATIENT', ...draft, identityChecked: true }
  const first = await review()
  expect(first.items).toHaveLength(50)
  expect(first.proof).toBeNull()
  expect(JSON.stringify(first)).not.toContain(draft.phone)
  await review(first.cursor, { ...draft, birthYear: 1986 }, 409)
  await review(first.cursor.replace(/.$/, first.cursor.endsWith('b') ? 'c' : 'b'), draft, 409)
  await send(
    desk,
    {
      ...create,
      distinctFrom: first.items.map(({ id, version }: { id: string; version: number }) => ({ id, version }))
    },
    409
  )
  const all = async (start = first) => {
    let page = start
    const ids = new Set<string>()
    for (let n = 0; n < 21; n++) {
      for (const row of page.items) ids.add(row.id)
      if (!page.cursor) break
      page = await review(page.cursor)
    }
    expect(page.cursor).toBeNull()
    expect(page.proof).toHaveLength(43)
    return { reviewProof: page.proof, count: ids.size }
  }
  const reviewed = await all()
  expect(reviewed.count).toBe(1001)
  const input = { ...create, reviewProof: reviewed.reviewProof }
  expect(JSON.stringify(input).length).toBeLessThan(300)
  await approveB()
  const otherDesk = cookies(await api(tls.b, 'login', {}, { username: 'nurse', password, position: 'RECEPTION' }))
  const foreign = await call(
    host.port,
    tls.b,
    '/api/v1/flow',
    { ...base, ...otherDesk, 'Idempotency-Key': randomUUID() },
    { ...stamp, command: input }
  )
  expect(ok(foreign, 409).error.code).toBe('STALE_REVISION')
  await send(desk, { ...input, birthYear: 1986 }, 409)
  await db.pool.query('UPDATE patients SET version=version+1 WHERE id=$1', [first.items[0].id])
  await send(desk, input, 409)
  const refreshed = await all(await review())
  await db.pool.query(
    `INSERT INTO patients(id,internal_code,display_name,birth_year) VALUES(uuidv4(),'MANY-NEW',$1,1983)`,
    [draft.displayName]
  )
  await send(desk, { ...create, reviewProof: refreshed.reviewProof }, 409)
  const latest = await all(await review())
  expect(latest.count).toBe(1002)
  expect((await send(desk, { ...create, reviewProof: latest.reviewProof })).value.internalCode).toMatch(/^BN-/)
  expect(
    (await db.pool.query('SELECT count(*)::int n FROM patients WHERE display_name=$1', [draft.displayName])).rows[0].n
  ).toBe(1003)
}, 30000)

it('POS-27-S5/S6 two desks cannot override a unique number or create an indistinguishable patient', async () => {
  const { desk, send, stamp, ok } = await workflowClient()
  await approveB()
  const other = cookies(await api(tls.b, 'login', {}, { username: 'nurse', password, position: 'RECEPTION' }))
  const nationalId = '000000004201'
  const input = {
    action: 'CREATE_PATIENT',
    identityChecked: true,
    displayName: 'Đồng Mẫu',
    birthDate: '2000-02-29',
    phone: '0900000421',
    nationalId
  }
  await send(desk, { ...input, birthDate: '2001-02-29' }, 422)
  await send(desk, { ...input, nationalId: '000000004201|RAW' }, 422)
  await send(desk, { ...input, internalCode: 'FAKE' }, 422)
  const write = (peer: Peer, headers: object, command: object) =>
    call(
      host.port,
      peer,
      '/api/v1/flow',
      { ...base, ...headers, 'Idempotency-Key': randomUUID() },
      { ...stamp, command }
    )
  const responses = await Promise.all([write(tls.a, desk, input), write(tls.b, other, input)])
  expect(responses.map((r) => r.status).sort()).toEqual([200, 409])
  expect(
    ok(
      responses.find((r) => r.status === 409)!,
      409
    ).error.code
  ).toBe('IDENTITY_CONFLICT')
  const { id, version } = ok(responses.find((r) => r.status === 200)!).value
  const distinctFrom = [{ id, version }]
  await send(desk, { ...input, displayName: 'Hồ sơ khác', distinctFrom }, 409)
  await send(desk, { ...input, nationalId: undefined, distinctFrom }, 409)
  const lookup = async (term: string) =>
    ok(await call(host.port, tls.a, '/api/v1/patients/lookup', { ...base, ...desk }, { term }))
  for (const term of [nationalId, '29/02/2000', '2000-02-29', 'dong mau', '2000']) {
    const rows = await lookup(term)
    expect(rows).toContainEqual(
      expect.objectContaining({ id, birthYear: 2000, birthDate: '2000-02-29', phoneTail: '0421' })
    )
    expect(JSON.stringify(rows)).not.toContain(nationalId)
    expect(JSON.stringify(rows)).not.toContain(input.phone)
  }
  expect(await lookup(nationalId.slice(1))).toEqual([])
  const second = await send(desk, { ...input, birthDate: '2000-03-01', nationalId: '000000004202', distinctFrom })
  expect(second.value.id).not.toBe(id)
  expect(await lookup(input.phone)).toHaveLength(2)
  expect(
    (await db.pool.query('SELECT id FROM visits WHERE patient_id=ANY($1)', [[id, second.value.id]])).rowCount
  ).toBe(0)
  expect((await db.pool.query('SELECT id FROM patients WHERE display_name=$1', [input.displayName])).rowCount).toBe(2)
  for (const r of responses) expect(r.text).not.toContain(nationalId)
  expect(
    (
      await db.pool.query(
        `SELECT 1 FROM audit_logs WHERE to_jsonb(audit_logs)::text LIKE $1
    UNION ALL SELECT 1 FROM idempotency_keys WHERE response_body::text LIKE $1`,
        ['%' + nationalId + '%']
      )
    ).rowCount
  ).toBe(0)
  await expect(
    runtime.query('UPDATE patient_national_ids SET national_id=$1 WHERE patient_id=$2', ['000000004203', id])
  ).rejects.toMatchObject({ code: '42501' })
}, 20000)

it('POS-17-S2/S3 POS-27-S4 first supplement is explicit, versioned and never replaces an existing identity', async () => {
  const { desk, send, ok } = await workflowClient()
  const saved = (
    await send(desk, { action: 'CREATE_PATIENT', identityChecked: true, unknownYear: true, displayName: 'Bổ sung mẫu' })
  ).value
  const command = {
    action: 'SUPPLEMENT_IDENTITY',
    identityChecked: true,
    patientId: saved.id,
    patientVersion: 1,
    birthYear: 1998
  }
  await send(desk, command, 403)
  const template = randomUUID()
  const assign = async (id: string | null) =>
    db.pool.query(
      `UPDATE user_positions SET template_id=$1
    WHERE user_id=(SELECT id FROM users WHERE username='reception') AND position='RECEPTION'`,
      [id]
    )
  await db.pool.query(
    `INSERT INTO position_templates(id,position,name,actions) VALUES ($1,'RECEPTION','Thử bổ sung',
    ARRAY['LOOKUP','SUPPLEMENT_IDENTITY'])`,
    [template]
  )
  try {
    await assign(template)
    const clerk = await asUser('reception', 'RECEPTION')
    const key = randomUUID()
    const updated = await send(clerk, command, 200, key)
    expect(updated.value).toEqual({ id: saved.id, version: 2 })
    expect(await send(clerk, command, 200, key)).toEqual(updated)
    await send(clerk, command, 409)
    const record = async () =>
      (
        await db.pool.query(
          `SELECT internal_code,birth_year,birth_date::text,version
      FROM patients WHERE id=$1`,
          [saved.id]
        )
      ).rows[0]
    expect(await record()).toEqual({
      internal_code: saved.internalCode,
      birth_year: 1998,
      birth_date: null,
      version: 2
    })
    const full = { ...command, patientVersion: 2, birthDate: '1998-02-01', nationalId: '000000004211' }
    await send(clerk, { ...full, birthYear: 1997, birthDate: '1997-02-01' }, 409)
    await send(clerk, full)
    await send(clerk, { ...command, birthYear: undefined, patientVersion: 3, nationalId: '000000004212' }, 409)
    expect(await record()).toMatchObject({ internal_code: saved.internalCode, birth_date: '1998-02-01', version: 3 })
    const directory = ok(
      await call(host.port, tls.a, '/api/v1/patients/directory', { ...base, ...clerk }, { term: full.nationalId })
    )
    expect(directory.items).toHaveLength(1)
    expect(directory.items[0]).toMatchObject({ id: saved.id, birthYear: 1998, needsBirthYear: false })
    for (const field of ['nationalId', 'birthDate', 'days', 'image', 'rawQr'])
      expect(directory.items[0]).not.toHaveProperty(field)
    expect(
      (
        await call(
          host.port,
          tls.a,
          '/api/v1/patients/activity',
          { ...base, ...clerk },
          { patientId: saved.id, from: '2026-01-01', to: '2026-12-31' }
        )
      ).status
    ).toBe(403)
    const audit = await db.pool.query(
      "SELECT after_state FROM audit_logs WHERE entity_id=$1 AND action_code='WEB_SUPPLEMENT_IDENTITY'",
      [saved.id]
    )
    expect(audit.rowCount).toBe(2)
    expect(audit.rows.map((r) => r.after_state)).toContainEqual(
      expect.objectContaining({ birthPrecision: 'DAY', numberAdded: true, version: 3 })
    )
    expect(JSON.stringify(audit.rows)).not.toContain(full.birthDate)
    expect(JSON.stringify(audit.rows)).not.toContain(full.nationalId)
  } finally {
    await assign(null)
    await db.pool.query('DELETE FROM position_templates WHERE id=$1', [template])
  }
}, 20000)

it('POS-17-S2 corrects a verified number only with an explicit grant, reason and current patient version', async () => {
  const { desk, send, ok } = await workflowClient()
  const old = '000000007500',
    taken = '000000007501',
    correct = '000000007502'
  const person = (
    await send(desk, {
      action: 'CREATE_PATIENT',
      displayName: 'Mẫu đính chính',
      birthYear: 1982,
      nationalId: old,
      identityChecked: true
    })
  ).value
  await send(desk, {
    action: 'CREATE_PATIENT',
    displayName: 'Mẫu đã có số khác',
    birthYear: 1983,
    nationalId: taken,
    identityChecked: true
  })
  const input = {
    action: 'CORRECT_PATIENT_NUMBER',
    patientId: person.id,
    patientVersion: person.version,
    nationalId: correct,
    identityChecked: true,
    reason: 'ENTRY_ERROR'
  }
  const assign = async (id: string | null) =>
    db.pool.query(
      `UPDATE user_positions SET template_id=$1
    WHERE user_id=(SELECT id FROM users WHERE username='reception') AND position='RECEPTION'`,
      [id]
    )
  await send(desk, input, 403)
  await expect(
    runtime.query('UPDATE patient_national_ids SET national_id=$1 WHERE patient_id=$2', [correct, person.id])
  ).rejects.toMatchObject({ code: '42501' })
  const template = randomUUID()
  await db.pool.query(
    `INSERT INTO position_templates (id,position,name,actions)
    VALUES ($1,'RECEPTION','Thử quyền đính chính',ARRAY['LOOKUP','READ_DETAIL','CORRECT_PATIENT_NUMBER'])`,
    [template]
  )
  const key = randomUUID()
  try {
    await assign(template)
    const clerk = await asUser('reception', 'RECEPTION')
    const directory = (term: string) =>
      call(host.port, tls.a, '/api/v1/patients/directory', { ...base, ...clerk }, { term }).then((r) => ok(r))
    expect((await directory(old)).items).toMatchObject([{ id: person.id, hasNumber: true, version: person.version }])
    await send(clerk, { ...input, reason: undefined }, 422)
    await send(clerk, { ...input, identityChecked: false }, 422)
    await send(clerk, { ...input, patientVersion: person.version + 1 }, 409)
    expect((await send(clerk, { ...input, nationalId: old }, 409)).error.code).toBe('IDENTITY_UNCHANGED')
    expect((await send(clerk, { ...input, nationalId: taken }, 409)).error.code).toBe('IDENTITY_CONFLICT')
    expect((await directory(old)).items[0].version).toBe(person.version)
    const saved = await send(clerk, input, 200, key)
    expect(saved.value).toEqual({ id: person.id, version: person.version + 1 })
    expect(await send(clerk, input, 200, key)).toEqual(saved)
    expect((await directory(old)).items).toEqual([])
    expect((await directory(correct)).items).toMatchObject([
      { id: person.id, hasNumber: true, version: person.version + 1 }
    ])
    await send(clerk, input, 409)
    const audit = await db.pool.query(
      `SELECT entity_type,reason,before_state,after_state FROM audit_logs
      WHERE entity_id=$1 AND action_code='WEB_CORRECT_PATIENT_NUMBER'`,
      [person.id]
    )
    expect(audit.rows).toMatchObject([
      {
        entity_type: 'patient',
        reason: 'ENTRY_ERROR',
        before_state: { version: person.version },
        after_state: { version: person.version + 1 }
      }
    ])
    expect(audit.rowCount).toBe(1)
    const persisted = JSON.stringify([audit.rows, saved])
    for (const number of [old, taken, correct]) expect(persisted).not.toContain(number)
    await assign(null)
    await send(await asUser('reception', 'RECEPTION'), input, 403, key)
  } finally {
    await assign(null)
  }
})

it('POS-02-S5/S6 separates creation and admission when the gate closes, never reopens from an old request', async () => {
  const { desk, state, flow, send, ok, stamp } = await workflowClient()
  const key = randomUUID()
  const command = {
    action: 'CREATE_PATIENT',
    displayName: 'Khách thử giữa ca',
    identityChecked: true,
    unknownYear: true
  }
  const next = { action: 'CHECK_IN', key: randomUUID(), windowKey: state.windowKey, present: true }
  const submit = (suffix = '', patient = command, k = key, follow = next) =>
    call(
      host.port,
      tls.a,
      '/api/v1/flow/intake' + suffix,
      { ...base, ...desk, 'Idempotency-Key': k },
      { ...stamp, command: patient, next: follow }
    )
  expect(ok(await submit('-result'))).toEqual({ first: { status: 'UNCONFIRMED' }, second: { status: 'UNCONFIRMED' } })
  const execute = web.sessions.execute.bind(web.sessions)
  const spy = vi.spyOn(web.sessions, 'execute').mockImplementationOnce(async (...args) => {
    const result = await execute(...args)
    await db.pool.query("UPDATE clinic_operational_state SET intake_gate_status='PAUSED' WHERE id=1")
    return result
  })
  let patientId: string
  try {
    const partial = ok(await submit())
    expect(partial.first.status).toBe('RECORDED')
    patientId = partial.first.receipt.value.id
    expect(partial.second).toEqual({ status: 'NOT_APPLIED', code: 'INTAKE_CLOSED' })
    expect(
      (await submit('', { ...command, displayName: 'Đã đóng' }, randomUUID(), { ...next, key: randomUUID() })).status
    ).toBe(409)
  } finally {
    spy.mockRestore()
    await db.pool.query("UPDATE clinic_operational_state SET intake_gate_status='OPEN' WHERE id=1")
  }
  expect(ok(await submit('-result')).first.receipt.value.id).toBe(patientId)
  expect(ok(await submit()).second.status).toBe('UNCONFIRMED')
  expect((await submit('', command, key, { ...next, key: randomUUID() })).status).toBe(409)
  expect((await db.pool.query('SELECT id FROM visits WHERE patient_id=$1', [patientId])).rowCount).toBe(0)
  const arrived = await send(desk, {
    action: 'CHECK_IN',
    patientId,
    patientVersion: 1,
    courseId: null,
    courseVersion: null,
    windowKey: state.windowKey,
    present: true
  })
  const id = arrived.value.visitId
  await send(desk, { action: 'DEFER', visitId: id, visitVersion: (await flow(desk, '/' + id)).visitVersion })
  const active = { ...command, displayName: 'Khách thử có mặt' }
  const key2 = randomUUID(),
    follow = { ...next, key: randomUUID() }
  const result = ok(await submit('', active, key2, follow))
  expect(result.second.receipt.value.status).toBe('WAITING_INITIAL_EXAM')
  expect(ok(await submit('-result', active, key2, follow))).toEqual(result)
  expect(ok(await submit('', active, key2, follow))).toEqual(result)
  const visitId = result.second.receipt.value.visitId
  expect(
    (await db.pool.query('SELECT id FROM visits WHERE patient_id=$1', [result.first.receipt.value.id])).rows
  ).toEqual([{ id: visitId }])
  await send(desk, { action: 'DEFER', visitId, visitVersion: (await flow(desk, '/' + visitId)).visitVersion })
}, 20000)

it('LAN-04-S8 lost responses at two reception desks can be reconciled without issuing another command', async () => {
  const { flow, desk, state, send, stamp, ok } = await workflowClient()
  await approveB()
  const second = cookies(await api(tls.b, 'login', {}, { username: 'nurse', password, position: 'RECEPTION' }))
  const create = { action: 'CREATE_PATIENT', internalCode: 'TEST-LOST', displayName: 'Mẫu đối chiếu' }
  const key = randomUUID(),
    visitKey = randomUUID()
  const read = (command: object, k: string, h: object = desk, peer = tls.a, epoch = stamp.expectedRecoveryEpoch) =>
    call(
      host.port,
      peer,
      '/api/v1/flow/intake-result',
      { ...base, ...h, 'Idempotency-Key': k },
      { ...stamp, expectedRecoveryEpoch: epoch, command }
    )
  const events = vi.spyOn(web.events, 'publish')
  try {
    expect(ok(await read(create, key))).toEqual({ status: 'UNCONFIRMED' })
    expect((await db.pool.query('SELECT key FROM idempotency_keys WHERE key=$1', [key])).rowCount).toBe(0)
    const saved = await send(desk, create, 200, key)
    const reconciled = await read(create, key)
    expect(reconciled.headers['cache-control']).toBe('no-store')
    expect(ok(reconciled)).toEqual({ status: 'RECORDED', receipt: saved })
    expect(ok(await read(create, key, second, tls.b))).toEqual({ status: 'UNCONFIRMED' })
    expect((await read({ ...create, displayName: 'Khác' }, key)).status).toBe(409)
    expect((await read(create, key, desk, tls.a, randomUUID())).status).toBe(409)
    const { id, version } = saved.value
    const input = {
      action: 'CHECK_IN',
      patientId: id,
      patientVersion: version,
      courseId: null,
      courseVersion: null,
      windowKey: state.windowKey,
      present: true
    }
    expect(ok(await read(input, visitKey))).toEqual({ status: 'UNCONFIRMED' })
    expect((await db.pool.query('SELECT id FROM visits WHERE patient_id=$1', [id])).rowCount).toBe(0)
    expect(events).toHaveBeenCalledTimes(1)
    const otherKey = randomUUID()
    const [a, b] = await Promise.all([
      send(desk, input, 200, visitKey),
      call(
        host.port,
        tls.b,
        '/api/v1/flow',
        { ...base, ...second, 'Idempotency-Key': otherKey },
        { ...stamp, command: input }
      ).then((r) => ok(r))
    ])
    expect(a.value.visitId).toBe(b.value.visitId)
    expect([a, b].filter((r) => r.value.existing)).toHaveLength(1)
    events.mockClear()
    expect(ok(await read(input, visitKey))).toEqual({ status: 'RECORDED', receipt: a })
    expect(ok(await read(input, otherKey, second, tls.b))).toEqual({ status: 'RECORDED', receipt: b })
    expect((await read(input, key)).status).toBe(409)
    expect((await db.pool.query('SELECT id FROM visits WHERE patient_id=$1', [id])).rows).toEqual([
      { id: a.value.visitId }
    ])
    expect(events).not.toHaveBeenCalled()
    const v = await flow(desk, '/' + a.value.visitId)
    await send(desk, { action: 'DEFER', visitId: a.value.visitId, visitVersion: v.visitVersion })
    const removed = await db.pool.query(`DELETE FROM user_positions
      WHERE user_id=(SELECT id FROM users WHERE username='nurse') AND position='RECEPTION' RETURNING *`)
    expect(removed.rowCount).toBe(1)
    try {
      for (const response of [
        await read(input, otherKey, second, tls.b),
        await call(
          host.port,
          tls.b,
          '/api/v1/flow',
          { ...base, ...second, 'Idempotency-Key': otherKey },
          { ...stamp, command: input }
        )
      ]) {
        expect(response.status).toBe(401)
        expect(response.text).not.toContain(b.value.visitId)
        expect(response.text).not.toContain(id)
      }
    } finally {
      await db.pool.query('INSERT INTO user_positions SELECT * FROM json_populate_record(NULL::user_positions,$1)', [
        removed.rows[0]
      ])
    }
    const other = await asUser('dispatch', 'DISPATCH')
    expect((await read(create, key, other)).status).toBe(403)
    const denied = await read(input, visitKey)
    expect(denied.status).toBe(401)
    expect(denied.text).not.toContain(a.value.visitId)
  } finally {
    events.mockRestore()
  }
}, 20000)

it('LAN-04 rollback after saving the patient visit and pair produces no event or receipt, retry commits once', async () => {
  const { flow, send, state, desk } = await workflowClient()
  const person = (
    await send(desk, { action: 'CREATE_PATIENT', internalCode: 'TEST-RETRY', displayName: 'Mẫu gửi lại' })
  ).value
  const request = {
    action: 'CHECK_IN',
    patientId: person.id,
    patientVersion: person.version,
    courseId: null,
    courseVersion: null,
    windowKey: state.windowKey,
    present: true
  }
  const key = randomUUID()
  const publish = vi.spyOn(web.events, 'publish')
  const save = PgFlow.prototype.assign
  const pair = vi.spyOn(PgFlow.prototype, 'assign').mockImplementationOnce(async function (this: PgFlow, ...args) {
    await save.call(this, ...args)
    throw new Error('test-only interruption after both reservations')
  })
  try {
    await send(desk, request, 503, key)
    expect(pair).toHaveBeenCalledTimes(1)
    expect((await db.pool.query('SELECT id FROM treatment_courses WHERE patient_id=$1', [person.id])).rowCount).toBe(0)
    expect(publish).not.toHaveBeenCalled()
    const ok = await send(desk, request, 200, key)
    expect(ok.value.assigned).toBe(true)
    expect(await send(desk, request, 200, key)).toEqual(ok)
    expect(publish).toHaveBeenCalledTimes(1)
    const { visitVersion } = await flow(desk, '/' + ok.value.visitId)
    await send(desk, { action: 'DEFER', visitId: ok.value.visitId, visitVersion })
  } finally {
    pair.mockRestore()
    publish.mockRestore()
  }
})

it('POS-07 two arrivals cannot share the desk, reassignment revokes the former doctor before start', async () => {
  const { flow, desk, state, send, stamp } = await workflowClient()
  const patients = await Promise.all(
    ['P1', 'P2'].map(
      async (code) =>
        (
          await send(desk, {
            action: 'CREATE_PATIENT',
            internalCode: 'WEB-' + code,
            displayName: 'Hai người trùng tên',
            birthYear: code === 'P1' ? 1981 : 1982
          })
        ).value
    )
  )
  const visits = await Promise.all(
    patients.map(
      async (p) =>
        (
          await send(desk, {
            action: 'CHECK_IN',
            patientId: p.id,
            patientVersion: p.version,
            present: true,
            windowKey: state.windowKey,
            courseId: null,
            courseVersion: null
          })
        ).value
    )
  )
  expect(visits.filter((v) => v.assigned)).toHaveLength(1)
  const first = visits.find((v) => v.assigned),
    second = visits.find((v) => !v.assigned)
  await send(desk, { action: 'ASSIGN_EXAM', visitId: first.visitId, visitVersion: 1, examVersion: 1 }, 403)
  const dispatcher = await asUser('dispatch', 'DISPATCH')
  const { doctors, staff, technicians } = await flow(dispatcher)
  const roster = (await db.pool.query('SELECT id,code,full_name AS name FROM employees')).rows
  expect(staff.length).toBeGreaterThan(0)
  for (const person of staff) expect(roster).toContainEqual(person)
  for (const person of [...technicians, ...doctors]) {
    const canonical = staff.find((row: { id: string }) => row.id === person.id)
    expect(canonical).toBeDefined()
    expect(person.name).toBe(canonical.name)
    if (person.code) expect(person.code).toBe(canonical.code)
  }
  const target = async (visitId: string) => {
    const { visitVersion, examVersion } = await flow(dispatcher, '/' + visitId)
    return { visitId, visitVersion, examVersion }
  }
  const previous = await target(first.visitId)
  const another = doctors.find((d: { name: string }) => d.name === 'Bác sĩ mẫu B')
  const swapped = await call(
    host.port,
    tls.a,
    '/api/v1/visits/' + second.visitId + '/assign-examiner',
    { ...base, ...dispatcher, 'Idempotency-Key': randomUUID() },
    { ...stamp, command: { action: 'ASSIGN_EXAM', ...previous, examinerId: another.id } }
  )
  expect(swapped.status).toBe(422)
  expect(await target(first.visitId)).toEqual(previous)
  await send(dispatcher, { action: 'ASSIGN_EXAM', ...(await target(second.visitId)), examinerId: another.id }, 409)
  await send(dispatcher, { action: 'ASSIGN_EXAM', ...previous, examinerId: another.id })
  const original = await asUser('doctor', 'DOCTOR')
  await send(original, { action: 'START_EXAM', ...previous }, 404)
  const replacement = await asUser('doctor2', 'DOCTOR')
  await send(replacement, { action: 'START_EXAM', ...previous }, 409)
  const row = (await db.pool.query('SELECT * FROM initial_examinations WHERE visit_id=$1', [first.visitId])).rows[0]
  expect(row.status).toBe('WAITING')
  expect(row.actual_started_at).toBeNull()
  const reception = await asUser('reception', 'RECEPTION')
  for (const { visitId } of visits)
    await send(reception, {
      action: 'DEFER',
      visitId,
      visitVersion: (await flow(reception, '/' + visitId)).visitVersion
    })
})

// Exercise the storage boundary on the actual signed order, then leave the workflow fixture untouched.
async function checkOrderRevisions(visitId: string, version: number) {
  const c = await db.pool.connect()
  try {
    await c.query('BEGIN')
    const original = (
      await c.query(
        `SELECT v.patient_id,v.course_id,v.patient_diagnosis_id,v.diagnosis_snapshot,
      o.version,o.id,o.ordered_items,o.confirmed_by_user_id,o.clinical_review FROM treatment_orders o
      JOIN visits v ON v.id=o.visit_id WHERE v.id=$1`,
        [visitId]
      )
    ).rows[0]
    const newCode = randomUUID(),
      newDiagnosis = randomUUID()
    await c.query(
      `INSERT INTO diagnosis_codes(id,code,version,display_name,status,approved_by_user_id,approved_at)
      VALUES($1,'CODE-515',2,'Mã thay thế mẫu','ACTIVE',$2,now())`,
      [newCode, owner]
    )
    await c.query('SET LOCAL ROLE ' + role)
    await c.query(
      `UPDATE patient_diagnoses SET effective_to=effective_from+interval '1 second',version=version+1 WHERE id=$1`,
      [original.patient_diagnosis_id]
    )
    await c.query(
      `INSERT INTO patient_diagnoses(id,patient_id,diagnosis_code_id,confirmed_by_employee_id,confirmed_by_user_id,
      effective_from,reason,source_ref,supersedes_id)
      SELECT $1,patient_id,$2,confirmed_by_employee_id,confirmed_by_user_id,effective_to,'Đã rà','Sổ mới',id
      FROM patient_diagnoses WHERE id=$3`,
      [newDiagnosis, newCode, original.patient_diagnosis_id]
    )
    await c.query('UPDATE treatment_orders SET version=version+1,amended_at=now() WHERE id=$1', [original.id])
    await c.query(`UPDATE visits SET patient_diagnosis_id=$2,diagnosis_snapshot=$3 WHERE id=$1`, [
      visitId,
      newDiagnosis,
      { id: newCode, code: 'CODE-515', version: 2 }
    ])
    await c.query('UPDATE treatment_orders SET version=version+1,amended_at=now() WHERE id=$1', [original.id])
    const rows = (
      await c.query(
        `SELECT h.*,d.status AS draft_status FROM treatment_order_revisions h
      JOIN visit_order_drafts d ON d.visit_id=h.visit_id AND d.version=h.draft_version
      WHERE order_id=$1 ORDER BY h.version`,
        [original.id]
      )
    ).rows
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({
      visit_id: visitId,
      patient_id: original.patient_id,
      course_id: original.course_id,
      version: original.version,
      draft_version: version,
      draft_status: 'SUBMITTED',
      signer_id: original.confirmed_by_user_id,
      diagnosis_id: original.patient_diagnosis_id,
      diagnosis_snapshot: original.diagnosis_snapshot,
      clinical_review: original.clinical_review,
      ordered_items: original.ordered_items
    })
    expect(rows[1]).toMatchObject({
      version: original.version + 1,
      diagnosis_id: newDiagnosis,
      diagnosis_snapshot: { id: newCode, version: 2 }
    })
    if (process.env.CLINICFLOW_RELATION_COVERAGE === '1') {
      // Both revisions disappear on rollback. Probe on this connection, then restore the restricted writer.
      const { checkForeignKeys } = await import('./foreign-key-probes.js')
      await c.query('SET LOCAL ROLE NONE')
      await checkForeignKeys(c, db.schema)
      await c.query('SET LOCAL ROLE ' + role)
    }
    await expect(
      c.query('DELETE FROM treatment_order_revisions WHERE order_id=$1', [original.id])
    ).rejects.toMatchObject({ code: '42501' })
  } finally {
    await c.query('ROLLBACK')
    c.release()
  }
  expect(
    (await db.pool.query('SELECT version FROM treatment_orders WHERE visit_id=$1', [visitId])).rows[0].version
  ).toBe(1)
  expect((await db.pool.query('SELECT 1 FROM treatment_order_revisions WHERE visit_id=$1', [visitId])).rowCount).toBe(0)
}

// Set CLINICFLOW_WAIT_CLEAN=1 to verify release and discharge against real server time.
it('OC07 six positions from presence to treatment and protected release', async () => {
  const { flow, desk, state, stamp, send, ok } = await workflowClient()
  const patient = {
    action: 'CREATE_PATIENT',
    internalCode: 'WEB-ONE',
    displayName: 'Người mẫu kiểm thử',
    birthYear: 1992
  }
  const key = randomUUID()
  const created = await send(desk, patient, 200, key)
  expect(await send(desk, patient, 200, key)).toEqual(created)
  const expired = await call(
    host.port,
    tls.a,
    '/api/v1/flow',
    { ...base, ...desk, 'Idempotency-Key': key },
    { ...stamp, expectedRecoveryEpoch: randomUUID(), command: patient }
  )
  expect(expired.status).toBe(409)
  await send(desk, { ...patient, displayName: 'Khác' }, 409, key)
  const found = ok(await call(host.port, tls.a, '/api/v1/patients/lookup', { ...base, ...desk }, { term: 'WEB-ONE' }))
  expect(found).toMatchObject([created.value])
  const input = {
    action: 'CHECK_IN',
    patientId: created.value.id,
    patientVersion: created.value.version,
    courseId: null,
    courseVersion: null,
    windowKey: state.windowKey,
    present: true
  }
  const responses = await Promise.all([send(desk, input), send(desk, input)])
  let { visitId } = responses[0].value
  expect(responses.map((r) => r.value.visitId)).toEqual([visitId, visitId])
  expect(responses.filter((r) => r.value.assigned)).toHaveLength(1)
  expect(responses.filter((r) => r.value.existing)).toHaveLength(1)
  let id = '/' + visitId
  await send(desk, { action: 'START_EXAM', visitId, visitVersion: 1, examVersion: 1 }, 403)
  await flow(await asUser('doctor2', 'DOCTOR'), id, 404)
  const doctor = await asUser('doctor', 'DOCTOR')
  const exam = async () => {
    const { visitVersion, examVersion } = await flow(doctor, id)
    return { visitId, visitVersion, examVersion }
  }
  const start = { action: 'START_EXAM', ...(await exam()) }
  await send(doctor, start)
  const {
    rows: [live]
  } = await db.pool.query(
    `SELECT e.id,e.version,v.id AS "visitId",v.version AS "visitVersion",
      p.internal_code AS "patientCode",p.display_name AS "patientName",v.status AS state
     FROM initial_examinations e JOIN visits v ON v.id=e.visit_id AND v.course_id=e.course_id
     JOIN patients p ON p.id=v.patient_id WHERE v.id=$1 AND e.status<>'CANCELLED'`,
    [visitId]
  )
  const { state: visitState, ...identity } = live
  const panel = await list(doctor, '/' + live.id + '/summary')
  expect(panel.status, panel.text).toBe(200)
  expect(JSON.parse(panel.text)).toMatchObject({ ...identity, position: 'DOCTOR', summary: { state: visitState } })
  await send(doctor, start, 409)
  await send(doctor, patient, 403, key)
  await send(doctor, { action: 'FINISH_PENDING', ...(await exam()), result: 'Kết quả kiểm thử' })
  const holds = await db.pool.query(
    `SELECT resource_kind,extract(epoch FROM upper(occupied_range)-work_ended_at)/60 AS minutes
    FROM resource_reservations WHERE reservation_phase='ACTUAL' AND initial_exam_id IN
    (SELECT id FROM initial_examinations WHERE visit_id=$1)`,
    [visitId]
  )
  expect(holds.rowCount).toBe(2)
  expect(holds.rows.every((h) => Number(h.minutes) > 0)).toBe(true)
  const { options } = await flow(doctor, id)
  const order = {
    action: 'SIGN_ORDER',
    ...(await exam()),
    diagnosisId: options.diagnoses[0].id,
    packageId: options.packages.find((p: { code: string }) => p.code === 'PKG_M').id,
    historyRevision: options.historyRevision,
    total: 1,
    source: 'Sổ kiểm thử'
  }
  // POS-08. Deliberate transfer, restricted read, immutable responses and exact revision on signing.
  const examRef = await exam()
  // Logging in as a different doctor supersedes the previous user on this station.
  expect((await list(await asUser('doctor2', 'DOCTOR'), '/' + live.id + '/summary')).status).toBe(404)
  const helper = () => asUser('records', 'RECORDS')
  const other = () => asUser('staff', 'RECORDS')
  const physician = () => asUser('doctor', 'DOCTOR')
  const recipientId = (await db.pool.query("SELECT id FROM users WHERE username='records'")).rows[0].id
  const bundle = options.packages.find((p: { id: string }) => p.id === order.packageId)
  const entry = {
    packageId: order.packageId,
    diagnosisId: order.diagnosisId,
    procedures: bundle.procedureIds,
    total: 1,
    source: order.source
  }
  const transfer = { ...examRef, action: 'REQUEST_DRAFT', draftVersion: 0, recipientId, entry }
  await flow(await helper(), id, 404)
  await db.pool.query('UPDATE clinic_operational_state SET record_drafts_enabled=false WHERE id=1')
  try {
    const user = await physician()
    expect(await send(user, transfer, 409)).toMatchObject({ error: { code: 'STALE_REVISION' } })
    const disabled = await flow(user, id)
    stamp.expectedConfigVersion = disabled.configVersion
    expect(disabled.draftRecipients).toEqual([])
    expect(await send(user, transfer, 403)).toMatchObject({ error: { code: 'FORBIDDEN' } })
  } finally {
    await db.pool.query('UPDATE clinic_operational_state SET record_drafts_enabled=true WHERE id=1')
  }
  const enabled = await flow(await physician(), id)
  stamp.expectedConfigVersion = enabled.configVersion
  order.historyRevision = enabled.options.historyRevision
  await send(await physician(), { ...transfer, recipientId: randomUUID() }, 409)
  const once = randomUUID()
  const sender = await physician()
  for (const route of ['/flow', '/visits/' + randomUUID() + '/drafts', '/visits/' + visitId + '/confirm-order']) {
    const rejected = await call(
      host.port,
      tls.a,
      '/api/v1' + route,
      { ...base, ...sender, 'Idempotency-Key': once },
      { ...stamp, command: transfer }
    )
    expect(rejected.status, rejected.text).toBe(422)
  }
  expect((await db.pool.query('SELECT 1 FROM visit_order_drafts WHERE visit_id=$1', [visitId])).rowCount).toBe(0)
  const dispatched = await send(sender, transfer, 200, once)
  expect(await send(await physician(), transfer, 200, once)).toEqual(dispatched)
  await flow(await other(), id, 404)
  expect((await flow(await other())).assignedDrafts).toEqual([])
  const assignedDraft = await flow(await helper(), id)
  expect(assignedDraft.assistance.entry).toEqual(entry)
  expect(assignedDraft.options).toBeUndefined()
  const reply = { ...examRef, action: 'SUBMIT_DRAFT', draftVersion: 1, originalSeen: true, entry }
  await send(await other(), reply, 404)
  await send(await helper(), order, 403)
  await send(await helper(), { ...reply, orderScope: { duration: 'VISIT' } }, 422)
  await send(await helper(), { ...reply, recipientId: randomUUID() }, 422)
  await send(await helper(), { ...reply, originalSeen: false }, 422)
  await send(await helper(), { ...reply, entry: { ...entry, source: '' } }, 422)
  await send(await physician(), order, 409)
  await send(await helper(), { ...examRef, action: 'CLARIFY_DRAFT', draftVersion: 1, reason: 'Sổ mờ' })
  await flow(await helper(), id, 404)
  expect((await flow(await physician(), id)).bookDraft).toMatchObject({ status: 'UNCLEAR', reason: 'Sổ mờ' })
  await send(await physician(), { ...transfer, draftVersion: 2 })
  await send(await helper(), reply, 409)
  await send(await physician(), { ...examRef, action: 'RECALL_DRAFT', draftVersion: 3 })
  await flow(await helper(), id, 404)
  await send(await helper(), { ...reply, draftVersion: 3 }, 409)
  await send(await physician(), { ...transfer, draftVersion: 4 })
  const draftReply = { ...reply, draftVersion: 5 }
  const receiptKey = randomUUID()
  const done = await send(await helper(), draftReply, 200, receiptKey)
  expect(await send(await helper(), draftReply, 200, receiptKey)).toEqual(done)
  await flow(await helper(), id, 404)
  expect((await flow(await physician(), id)).bookDraft).toMatchObject({ status: 'SUBMITTED', version: 6, entry })
  expect((await db.pool.query('SELECT id FROM treatment_orders WHERE visit_id=$1', [visitId])).rowCount).toBe(0)
  const signerAfterDraft = await physician()
  await send(signerAfterDraft, { ...order, draftVersion: 2 }, 409)
  // PostgreSQL also rejects mismatched draft references when the HTTP boundary is bypassed.
  for (const [version, username] of [
    [2, 'doctor'],
    [6, 'doctor2']
  ] as const) {
    await expect(
      runtime.query(
        `INSERT INTO treatment_orders(id,visit_id,ordered_items,confirmed_by_user_id,clinical_review)
      SELECT uuidv4(),$1,'[{}]',id,jsonb_build_object('draftVersion',$2::int) FROM users WHERE username=$3`,
        [visitId, version, username]
      )
    ).rejects.toMatchObject({ code: '23514' })
  }
  const group = enabled.options.primaryGroups.find((g: { code: string }) => g.code === 'PAIR-A').id
  const wrongGroup = enabled.options.primaryGroups.find((g: { code: string }) => g.code === 'PAIR-B').id
  const method = enabled.options.methods.find((m: { procedureId: string }) => m.procedureId === bundle.procedureIds[0])
  const conditions = new PgConditions(db.tx.resolve)
  const template = await db.tx.run((tx) =>
    conditions.publish(
      tx,
      group,
      {
        fields: ['Nhận định mẫu'],
        sessions: 1,
        notes: 'Mẫu đơn thủ thuật',
        procedures: [method.id],
        diagnoses: []
      },
      owner
    )
  )
  const manual = {
    ...order,
    packageId: null,
    primaryGroupId: group,
    templateId: template.id,
    procedures: [method.procedureId],
    draftVersion: 6
  }
  await send(signerAfterDraft, { ...manual, primaryGroupId: wrongGroup }, 409)
  await send(signerAfterDraft, { ...manual, procedures: [] }, 422)
  const secondary = randomUUID()
  await db.pool.query(
    `INSERT INTO diagnosis_codes(id,code,version,display_name,status,approved_by_user_id,approved_at)
    VALUES($1,'CODE-436',1,'Mã kèm mẫu','ACTIVE',$2,now())`,
    [secondary, owner]
  )
  const alternative = enabled.options.methods.find((m: { procedureId: string }) => m.procedureId !== method.procedureId)
  await send(signerAfterDraft, { ...manual, secondaryDiagnosisIds: [manual.diagnosisId] }, 409)
  const publishCap = (limit: number | null) =>
    db.pool.query(
      `
    WITH prior AS (UPDATE scheduling_policies SET ended_at=now(),is_active=false WHERE is_active RETURNING *)
    INSERT INTO scheduling_policies SELECT (jsonb_populate_record(NULL::scheduling_policies,to_jsonb(prior)||
      jsonb_build_object('id',uuidv4(),'version_no',version_no+1,'ended_at',NULL,'is_active',true,
        'approved_at',now(),'max_order_procedures',$1::int))).* FROM prior`,
      [limit]
    )
  await publishCap(1)
  const signed = await (async () => {
    try {
      const blocked = await send(
        signerAfterDraft,
        { ...manual, procedures: [method.procedureId, alternative.procedureId] },
        409
      )
      expect(blocked.error.code).toBe('ORDER_PROCEDURE_LIMIT')
      expect((await db.pool.query('SELECT 1 FROM treatment_orders WHERE visit_id=$1', [visitId])).rowCount).toBe(0)
      return await send(signerAfterDraft, { ...manual, secondaryDiagnosisIds: [secondary] })
    } finally {
      await publishCap(null)
    }
  })()
  const stored = async () =>
    (
      await db.pool.query(
        `SELECT o.service_package_id,o.ordered_items,o.clinical_review->'template' AS template,
    o.clinical_review->'secondaryDiagnoses' AS secondary,v.diagnosis_snapshot->>'id' AS "primaryId",
    c.default_package_id,c.total_sessions FROM treatment_orders o JOIN visits v ON v.id=o.visit_id
    JOIN treatment_courses c ON c.id=v.course_id WHERE o.id=$1`,
        [signed.value.orderId]
      )
    ).rows[0]
  const originalOrder = await stored()
  expect(originalOrder).toMatchObject({
    service_package_id: null,
    default_package_id: null,
    total_sessions: 1,
    primaryId: manual.diagnosisId,
    secondary: [{ id: secondary, code: 'CODE-436', version: 1 }],
    template: { id: template.id, groupId: group, version: 1 },
    ordered_items: [{ procedureId: method.procedureId, procedureVersionId: method.id }]
  })
  const v2 = await db.tx.run(async (tx) => {
    await conditions.withdraw(tx, group)
    return conditions.publish(
      tx,
      group,
      { fields: ['Nhận định cập nhật'], sessions: 3, notes: 'Mẫu thay thế', procedures: [method.id], diagnoses: [] },
      owner
    )
  })
  expect(v2.version).toBe(2)
  await db.tx.run((tx) => conditions.withdraw(tx, group))
  const versions = await db.tx.run((tx) => conditions.templates(tx, group))
  expect(versions.map((v) => [v.id, v.version, !!v.endedAt])).toEqual([
    [v2.id, 2, true],
    [template.id, 1, true]
  ])
  expect(await stored()).toEqual(originalOrder)
  await checkOrderRevisions(visitId, 6)
  await expect(
    runtime.query(
      `UPDATE treatment_orders SET version=version+1,
    clinical_review=clinical_review-'draftVersion' WHERE visit_id=$1`,
      [visitId]
    )
  ).rejects.toMatchObject({ code: '23514' })
  await send(await helper(), draftReply, 409)
  expect(
    (
      await db.pool.query('SELECT status FROM visit_order_drafts WHERE visit_id=$1 ORDER BY version', [visitId])
    ).rows.map((d) => d.status)
  ).toEqual(['REQUESTED', 'UNCLEAR', 'REQUESTED', 'RECALLED', 'REQUESTED', 'SUBMITTED'])
  const firstId = visitId
  const front = await asUser('reception', 'RECEPTION')
  await send(front, { action: 'DEFER', visitId, visitVersion: (await flow(front, id)).visitVersion })
  const person = ok(
    await call(host.port, tls.a, '/api/v1/patients/lookup', { ...base, ...front }, { term: 'WEB-ONE' })
  )[0]
  const reentry = {
    ...input,
    patientVersion: person.version,
    courseId: person.course.id,
    courseVersion: person.course.version,
    deferredFrom: firstId
  }
  await send(front, reentry, 409)
  // Simulate the independently opened next shift, without changing the application clock.
  await db.pool.query(`UPDATE clinic_operational_state SET active_window_key='RETURN-REVIEW',
    active_window_snapshot=active_window_snapshot||'{"key":"RETURN-REVIEW"}'::jsonb WHERE id=1`)
  const bookEntry = (windowKey: string, sourceOrderId: string, sourceVersion: number) => {
    const headers = { ...base, ...front, 'Idempotency-Key': randomUUID() }
    const body = {
      ...stamp,
      command: { ...reentry, deferredFrom: undefined, windowKey },
      next: { action: 'REUSE_ORDER', matchedBook: true, key: randomUUID(), sourceOrderId, sourceVersion }
    }
    return async (suffix = '') => ok(await call(host.port, tls.a, '/api/v1/flow/intake' + suffix, headers, body))
  }
  const previewBody = {
    patientId: person.id,
    patientVersion: person.version,
    courseId: person.course.id,
    courseVersion: person.course.version
  }
  const bookPreview = (body: object = previewBody, status = 200) =>
    call(host.port, tls.a, '/api/v1/patients/book-preview', { ...base, ...front }, body).then((r) => ok(r, status))
  await bookPreview({ ...previewBody, courseId: randomUUID() }, 409)
  await bookPreview({ ...previewBody, courseVersion: person.course.version + 1 }, 409)
  const preview = await bookPreview()
  expect(preview).toMatchObject({ ...previewBody, status: 'COMPARE_BOOK', sourceOrderId: signed.value.orderId })
  expect(preview.services.length).toBeGreaterThan(0)
  expect((await db.pool.query('SELECT id FROM visits WHERE patient_id=$1', [person.id])).rowCount).toBe(1)
  const staleBook = await bookEntry('RETURN-REVIEW', preview.sourceOrderId, preview.sourceVersion + 1)()
  expect(staleBook.second).toEqual({ status: 'NOT_APPLIED', code: 'RECHECK_REQUIRED' })
  const returned = staleBook.first.receipt
  expect(
    (await db.pool.query('SELECT deferred_from_visit_id FROM visits WHERE id=$1', [returned.value.visitId])).rows[0]
      .deferred_from_visit_id
  ).toBe(firstId)
  visitId = returned.value.visitId
  expect(await bookPreview()).toEqual({ status: 'ACTIVE_VISIT', visitId })
  id = '/' + visitId
  expect(visitId).not.toBe(firstId)
  const pending = await flow(front, id)
  expect(pending.state).toBe('PENDING_ORDER_DETAILS')
  expect(pending.prior.sourceOrderId).toBe(signed.value.orderId)
  // A verification request is not permission to view and reuse the previous order.
  await approveB()
  const limited = randomUUID()
  await db.pool.query(
    `INSERT INTO position_templates(id,position,name,actions)
    VALUES ($1,'RECEPTION','Chỉ gửi xác minh',ARRAY['READ_DETAIL','REQUEST_ORDER_VERIFICATION'])`,
    [limited]
  )
  const assign = (template: string | null) =>
    db.pool.query(
      `UPDATE user_positions SET template_id=$1 WHERE position='RECEPTION'
      AND user_id=(SELECT id FROM users WHERE username='nurse')`,
      [template]
    )
  try {
    await assign(limited)
    const nurse = cookies(await api(tls.b, 'login', {}, { username: 'nurse', position: 'RECEPTION', password }))
    const read = await call(host.port, tls.b, '/api/v1/flow' + id, { ...base, ...nurse })
    expect(ok(read)).toMatchObject({ mayRequestOrderVerification: true, mayVerifyForgottenBook: true, prior: null })
    expect(read.text).not.toContain(signed.value.orderId)
  } finally {
    await assign(null)
    await db.pool.query('DELETE FROM position_templates WHERE id=$1', [limited])
  }
  const copy = {
    visitId,
    action: 'REUSE_ORDER',
    visitVersion: pending.visitVersion,
    matchedBook: true,
    sourceOrderId: pending.prior.sourceOrderId,
    sourceVersion: pending.prior.sourceVersion
  }
  await send(front, { ...copy, matchedBook: false }, 422)
  await send(front, { ...copy, sourceVersion: copy.sourceVersion + 1 }, 409)
  const tries = await Promise.all([sendCopy(), sendCopy()])
  async function sendCopy() {
    return call(
      host.port,
      tls.a,
      '/api/v1/visits/' + visitId + '/confirm-order',
      { ...base, ...front, 'Idempotency-Key': randomUUID() },
      { ...stamp, command: copy }
    )
  }
  expect(tries.map((r) => r.status).sort(), JSON.stringify(tries.map((r) => r.text))).toEqual([200, 409])
  expect((await flow(front, id)).state).toBe('QUEUED_FOR_BED')
  // A second deferral lets the next desk admit against a valid signed version in one action.
  const source = (await db.pool.query('SELECT id,version FROM treatment_orders WHERE visit_id=$1', [visitId])).rows[0]
  await send(front, { action: 'DEFER', visitId, visitVersion: (await flow(front, id)).visitVersion })
  await db.pool.query(`UPDATE clinic_operational_state SET active_window_key='RETURN',
    active_window_snapshot=active_window_snapshot||'{"key":"RETURN"}'::jsonb WHERE id=1`)
  const currentBook = await bookPreview()
  expect(currentBook).toMatchObject({ status: 'COMPARE_BOOK', sourceOrderId: source.id, sourceVersion: source.version })
  const confirmBook = bookEntry('RETURN', currentBook.sourceOrderId, currentBook.sourceVersion)
  const result = await confirmBook()
  expect(result.second).toMatchObject({
    status: 'RECORDED',
    receipt: {
      value: {
        sourceOrderId: source.id,
        requiresMeasurement: true,
        status: 'QUEUED_FOR_BED'
      }
    }
  })
  expect(await confirmBook('-result')).toEqual(result)
  expect(await confirmBook()).toEqual(result)
  visitId = result.first.receipt.value.visitId
  id = '/' + visitId
  expect(result.second.receipt.value.visitId).toBe(visitId)
  expect((await bookEntry('RETURN', source.id, source.version)()).second).toEqual({
    status: 'NOT_APPLIED',
    code: 'ACTIVE_VISIT'
  })
  expect((await flow(front, id)).measured).toBe(false)
  expect((await db.pool.query('SELECT id FROM treatment_sessions WHERE visit_id=$1', [visitId])).rowCount).toBe(0)
  expect(
    (await db.pool.query('SELECT id FROM initial_examinations WHERE course_id=$1', [person.course.id])).rowCount
  ).toBe(1)
  expect((await db.pool.query('SELECT id FROM treatment_orders WHERE visit_id=$1', [visitId])).rowCount).toBe(1)
  const dispatch = await asUser('dispatch', 'DISPATCH')
  const before = (await flow(dispatch)).plan
  expect(before.immediate.some((p: { visit: string }) => p.visit === visitId)).toBe(false)
  const request = { ...stamp, visitVersion: (await flow(dispatch, id)).visitVersion }
  const targets = ok(await referrals(dispatch)).targets
  const personId = (name: string) => targets.find((t: { name: string }) => t.name === name).id
  const assigned = ok(
    await sendReferral(dispatch, visitId, {
      ...request,
      action: 'ASSIGN_GUIDE',
      current: null,
      recipientId: personId('Hướng dẫn')
    })
  )
  const former = await asUser('guide', 'GUIDE')
  const received = ok(
    await sendReferral(former, visitId, { ...request, action: 'START_GUIDE', current: current(assigned.value) })
  )
  ok(await measure(former, visitId, { ...stamp, version: request.visitVersion, confirmed: true, reviewRequired: true }))
  const desk2 = await asUser('dispatch', 'DISPATCH')
  const held = await flow(desk2)
  expect(held.plan.options.some((p: { visit: string }) => p.visit === visitId)).toBe(false)
  expect(held.plan.immediate.some((p: { visit: string }) => p.visit === visitId)).toBe(false)
  const queueItem = held.visits.find((p: { visitId: string }) => p.visitId === visitId)
  expect(queueItem).toMatchObject({ measured: true, guiding: true, bed: null })
  const choice = {
    visit: visitId,
    bed: held.beds[0].id,
    employee: null,
    monitor: null,
    machine: null,
    closer: null,
    mover: null
  }
  const blocked = await call(
    host.port,
    tls.a,
    '/api/v1/flow/manual-preview',
    { ...base, ...desk2 },
    { revision: held.plan.revision, choice }
  )
  expect(ok(blocked, 409).error.code).toBe('NOT_ELIGIBLE')
  request.visitVersion = queueItem.version
  const transferred = ok(
    await sendReferral(desk2, visitId, {
      ...request,
      action: 'ASSIGN_GUIDE',
      current: current(received.value),
      recipientId: personId('Hướng dẫn B')
    })
  )
  const old = await asUser('guide', 'GUIDE')
  expect(
    (await sendReferral(old, visitId, { ...request, action: 'FINISH_GUIDE', current: current(received.value) })).status
  ).toBe(404)
  const guide = await asUser('guide2', 'GUIDE')
  const started = ok(
    await sendReferral(guide, visitId, { ...request, action: 'START_GUIDE', current: current(transferred.value) })
  )
  ok(await sendReferral(guide, visitId, { ...request, action: 'FINISH_GUIDE', current: current(started.value) }))
  expect((await flow(await asUser('dispatch', 'DISPATCH'))).plan.immediate).not.toContainEqual(
    expect.objectContaining({ visit: visitId })
  )
  const doctorAfterMeasurement = await asUser('doctor', 'DOCTOR')
  expect((await flow(doctorAfterMeasurement)).followUp).toContainEqual(
    expect.objectContaining({ visitId, status: 'SCREENING_REVIEW' })
  )
  const screening = await flow(doctorAfterMeasurement, id)
  expect(screening.screeningPending).toBe(true)
  const resolve = { action: 'RESOLVE_SCREENING', visitId, visitVersion: screening.visitVersion }
  await send(await asUser('reception', 'RECEPTION'), resolve, 403)
  await send(await asUser('doctor2', 'DOCTOR'), resolve, 404)
  const reviewingDoctor = await asUser('doctor', 'DOCTOR')
  await send(reviewingDoctor, resolve)
  expect((await flow(reviewingDoctor, id)).screeningPending).toBe(false)
  const coordinator = await asUser('dispatch', 'DISPATCH')
  const plan = (await flow(coordinator)).plan
  expect(plan.immediate, JSON.stringify(plan)).toContainEqual(expect.objectContaining({ visit: visitId }))
  expect(plan.asOf).toBeGreaterThan(0)
  expect(['CONTINUITY', 'BALANCE_LOAD']).toContain(plan.preference)
  expect(plan.assignments).toContainEqual(expect.objectContaining({ visit: visitId, whole: true, changes: 0 }))
  const allocate = { action: 'ALLOCATE', proposal: plan.proposal, revision: plan.revision }
  await send(coordinator, { ...allocate, proposal: before.proposal }, 409)
  await send(coordinator, allocate)
  await send(coordinator, allocate, 409)
  const who = (
    await db.pool.query(
      `SELECT u.username FROM treatment_sessions t JOIN treatment_session_steps s
    ON t.id=s.session_id JOIN users u ON u.employee_id=s.assigned_employee_id WHERE t.visit_id=$1`,
      [visitId]
    )
  ).rows[0].username
  await flow(await asUser(who === 'tech' ? 'tech2' : 'tech', 'TECHNICIAN'), id, 404)
  let tech = await asUser(who, 'TECHNICIAN')
  const reserved = await flow(tech, id)
  const stepId = reserved.steps[0].id
  const linked = (
    await db.pool.query(
      `SELECT s.order_version,
    o.clinical_review->'template' AS template, s.order_item_id
    FROM treatment_session_steps s JOIN treatment_sessions t ON t.id=s.session_id
    JOIN treatment_orders o ON o.id=t.order_id WHERE s.id=$1`,
      [stepId]
    )
  ).rows[0]
  expect(linked).toMatchObject({ order_version: 1, template: { id: template.id, version: 1 } })
  for (const [foreignItem, version] of [
    [randomUUID(), 1],
    [linked.order_item_id, 2]
  ]) {
    await expect(
      runtime.query(
        `INSERT INTO treatment_session_steps
      (id,session_id,order_item_id,order_version,procedure_id,procedure_version_id,method_snapshot,
      procedure_execution_id,sequence_no,step_kind,assigned_employee_id,planned_range)
      SELECT uuidv4(),session_id,$2,$3,procedure_id,procedure_version_id,method_snapshot,
        uuidv4(),99,step_kind,assigned_employee_id,planned_range FROM treatment_session_steps WHERE id=$1`,
        [stepId, foreignItem, version]
      )
    ).rejects.toMatchObject({ code: '23514' })
  }
  await expect(
    runtime.query('UPDATE treatment_session_steps SET order_item_id=uuidv4() WHERE id=$1', [stepId])
  ).rejects.toMatchObject({ code: '23514' })
  const session = async () => ({ visitId, sessionVersion: (await flow(tech, id)).sessionVersion })
  const startStep = { action: 'START_STEP', stepId, ...(await session()) }
  await send(tech, { ...startStep, employeeId: employee }, 422)
  await send(tech, { ...startStep, action: 'PAUSE_STEP', recheck: true }, 422)
  expect((await send(tech, { ...startStep, recheck: true }, 409)).error.code).toBe('RECHECK_REQUIRED')
  expect(await session()).toEqual({ visitId, sessionVersion: startStep.sessionVersion })
  // Simulate another desk inserting a new guidance request after allocation, while the KTV still has the old screen.
  const late = randomUUID()
  await db.pool.query(
    `INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by)
    VALUES($1,$2,'GUIDE',$3,$4)`,
    [late, visitId, personId('Hướng dẫn B'), owner]
  )
  const awaitingGuide = await flow(tech, id)
  expect(awaitingGuide.guiding).toBe(true)
  expect(awaitingGuide.steps[0].canStart).toBe(false)
  expect((await send(tech, startStep, 409)).error.code).toBe('GUIDANCE_REQUIRED')
  expect((await flow(tech, id)).sessionStatus).toBe('RESERVED')
  await db.pool.query("UPDATE visit_work_assignments SET status='DONE',ended_at=clock_timestamp() WHERE id=$1", [late])
  const startOnce = () =>
    call(
      host.port,
      tls.a,
      '/api/v1/flow',
      { ...base, ...tech, 'Idempotency-Key': randomUUID() },
      { ...stamp, command: startStep }
    )
  const startRace = await Promise.all([startOnce(), startOnce()])
  expect(startRace.map((r) => r.status).sort()).toEqual([200, 409])
  await send(tech, startStep, 409)
  const finish = { action: 'COMPLETE_STEP', stepId, ...(await session()), earlyReason: 'Thử hoàn tất sớm' }
  const lastKey = randomUUID()
  // The normal regression run checks personal completion. The extended run also
  // exercises a newly authorized guide. A separate run can use the dispatcher.
  const extended = process.env.CLINICFLOW_WAIT_CLEAN === '1' || process.env.npm_lifecycle_event === 'test:flow'
  const byDispatcher = process.env.CLINICFLOW_PROXY_DISPATCH === '1'
  if (process.env.CLINICFLOW_PROXY_RACE === '1') {
    const second = cookies(await api(tls.b, 'login', {}, { username: 'proxy', position: 'DISPATCH', password }))
    const detail = ok(await call(host.port, tls.b, '/api/v1/flow' + id, { ...base, ...second }))
    const step = detail.steps.find((s: { id: string }) => s.id === stepId)
    const onBehalf = {
      visitId,
      stepId,
      sessionVersion: finish.sessionVersion,
      action: 'PROXY_COMPLETE',
      employeeId: step.employeeId,
      effectiveAt: Date.now(),
      reason: 'Kiểm cùng lúc hai máy',
      source: 'DIRECT_OBSERVATION'
    }
    const submit = (peer: Peer, headers: object, command: object, key: string) =>
      call(host.port, peer, '/api/v1/flow', { ...base, ...headers, 'Idempotency-Key': key }, { ...stamp, command })
    const key = randomUUID()
    const personal = () => submit(tls.a, tech, finish, lastKey)
    const proxy = () => submit(tls.b, second, onBehalf, key)
    const results = await Promise.all([personal(), proxy()])
    expect(results.map((r) => r.status).sort(), results.map((r) => r.text).join(' ')).toEqual([200, 409])
    const recordedByProxy = results[1].status === 200
    const winner = recordedByProxy ? proxy : personal
    expect(ok(await winner())).toEqual(ok(recordedByProxy ? results[1] : results[0]))
    const { rows } = await db.pool.query(
      `SELECT u.username,a.action_code,a.after_state FROM audit_logs a
      JOIN users u ON u.id=a.actor_user_id WHERE a.action_code IN ('WEB_PROXY_COMPLETE','WEB_COMPLETE_STEP')
      AND a.entity_id=$1 AND a.after_state->>'stepId'=$2`,
      [visitId, stepId]
    )
    expect(rows).toMatchObject([
      {
        username: recordedByProxy ? 'proxy' : who,
        action_code: recordedByProxy ? 'WEB_PROXY_COMPLETE' : 'WEB_COMPLETE_STEP',
        after_state: { stepId }
      }
    ])
  } else if (extended || byDispatcher) {
    const recorder = await asUser('proxy', 'DISPATCH')
    const active = (await flow(recorder, id)).steps[0]
    const onBehalf = {
      visitId,
      stepId,
      sessionVersion: finish.sessionVersion,
      action: 'PROXY_COMPLETE',
      employeeId: active.employeeId,
      effectiveAt: Date.now(),
      reason: 'Đã đối chiếu lượt kiểm thử',
      source: 'STAFF_REPORT'
    }
    await send(recorder, { ...onBehalf, earlyReason: finish.earlyReason }, 422)
    await send(recorder, { ...onBehalf, reason: ' ' }, 422)
    await send(recorder, { ...onBehalf, source: 'UNKNOWN' }, 422)
    await send(recorder, { ...onBehalf, effectiveAt: active.started - 1 }, 409)
    await send(recorder, { ...onBehalf, employeeId: employee }, 404)
    const noPermission = await asUser('guide2', 'GUIDE')
    await send(noPermission, onBehalf, 403)
    await db.pool.query(`UPDATE user_positions SET permissions=array_append(permissions,'CONFIRM_FOR_OTHER')
      WHERE position='GUIDE' AND user_id IN (SELECT id FROM users WHERE username IN ('guide','guide2'))`)
    await send(noPermission, onBehalf, 401)
    // An older completed assignment must not authorize a different guide today.
    await db.pool.query(
      `INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by,status,assigned_at,ended_at)
      SELECT $1,visit_id,'GUIDE',$2,assigned_by,'DONE',assigned_at-interval '2 minutes',assigned_at-interval '1 minute'
      FROM visit_work_assignments WHERE id=$3`,
      [randomUUID(), personId('Hướng dẫn'), late]
    )
    const former = await asUser('guide', 'GUIDE')
    await flow(former, id, 404)
    await send(former, onBehalf, 404)
    const operator = byDispatcher ? await asUser('proxy', 'DISPATCH') : await asUser('guide2', 'GUIDE')
    expect((await flow(operator, id)).steps[0]).toMatchObject({
      employeeId: active.employeeId,
      proxyAfter: active.proxyAfter
    })
    const receipt = await send(operator, onBehalf, 200, lastKey)
    expect(await send(operator, onBehalf, 200, lastKey)).toEqual(receipt)
    const audit = await db.pool.query(
      `SELECT u.username,a.after_state,a.reason FROM audit_logs a JOIN users u
      ON u.id=a.actor_user_id WHERE a.action_code='WEB_PROXY_COMPLETE' AND a.entity_id=$1`,
      [visitId]
    )
    expect(audit.rows).toMatchObject([
      {
        username: byDispatcher ? 'proxy' : 'guide2',
        reason: onBehalf.reason,
        after_state: {
          stepId,
          employeeId: active.employeeId,
          source: onBehalf.source,
          effectiveAt: onBehalf.effectiveAt
        }
      }
    ])
    expect(audit.rows[0].after_state.recordedAt).toBeGreaterThanOrEqual(onBehalf.effectiveAt)
    if (!byDispatcher) {
      await db.pool.query(
        `INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by,status,assigned_at,ended_at)
        VALUES($1,$2,'GUIDE',$3,$4,'DONE',now(),now())`,
        [randomUUID(), visitId, personId('Hướng dẫn'), owner]
      )
      await send(operator, onBehalf, 404, lastKey)
    }
    tech = await asUser(who, 'TECHNICIAN')
    await send(tech, finish, 409)
  } else {
    await send(tech, { ...finish, earlyReason: undefined }, 409)
    const done = await send(tech, finish, 200, lastKey)
    const result = await db.pool.query(
      "SELECT reason,after_state FROM audit_logs WHERE action_code='WEB_COMPLETE_STEP' AND entity_id=$1",
      [visitId]
    )
    expect(result.rows).toMatchObject([{ reason: finish.earlyReason, after_state: { stepId, early: true } }])
    expect(await send(tech, finish, 200, lastKey)).toEqual(done)
  }
  expect((await flow(tech, id)).sessionStatus).toBe('AWAITING_CLEANUP')
  await send(tech, { action: 'VACATE', ...(await session()) })
  const clean = { action: 'CLEAN', ...(await session()) }
  await send(tech, clean, 409)
  const until = (await flow(tech, id)).cleanAfter
  expect(until).toBeGreaterThan(Date.now())
  if (!extended) return checkClinicalRelations(db.pool, db.schema, visitId)
  await new Promise((resolve) => setTimeout(resolve, until - Date.now() + 500))
  await send(tech, clean)
  const signer = await asUser('doctor', 'DOCTOR')
  const course = await flow(signer, id)
  const recordRecipient = course.recipients.find((r: { name: string }) => r.name === 'Hồ sơ có quyền ra viện').id
  const firstRecipient = (await db.pool.query("SELECT id FROM users WHERE username='records'")).rows[0].id
  const courseId = course.courseId
  expect(ok(await call(host.port, tls.a, '/api/v1/courses/follow-up', { ...base, ...signer })).followUp).toContainEqual(
    expect.objectContaining({ visitId })
  )
  await send(signer, {
    action: 'CLOSE_COURSE',
    visitId,
    courseId,
    visitVersion: course.visitVersion,
    courseVersion: course.courseVersion,
    recordRecipient: firstRecipient,
    decision: 'Căn cứ kiểm thử'
  })
  await flow(await asUser('discharge', 'RECORDS'), id, 404)
  const recipient = await asUser('records', 'RECORDS')
  const initial = await flow(recipient, id)
  expect(initial).toMatchObject({ mayCompleteRecord: true, mayRecordDischarge: false, verified: false })
  const ref = {
    visitId,
    courseId,
    visitVersion: initial.visitVersion,
    recordId: initial.recordId,
    recordVersion: initial.recordVersion
  }
  await send(recipient, { ...ref, action: 'REQUEST_DETAIL', reason: ' ' }, 422)
  const requestDetail = { ...ref, action: 'REQUEST_DETAIL', reason: 'Đối chiếu căn cứ kết thúc' }
  await send(recipient, { ...requestDetail, courseId: randomUUID() }, 404)
  const requestAgain = () =>
    call(
      host.port,
      tls.a,
      '/api/v1/courses/' + courseId + '/issues',
      { ...base, ...recipient, 'Idempotency-Key': randomUUID() },
      { ...stamp, command: requestDetail }
    )
  const race = await Promise.all([requestAgain(), requestAgain()])
  expect(race.map((r) => r.status).sort()).toEqual([200, 409])
  const pendingCount = await db.pool.query(
    'SELECT id FROM course_record_queries WHERE course_id=$1 AND replied_at IS NULL',
    [courseId]
  )
  expect(pendingCount.rowCount).toBe(1)
  const pendingReview = await flow(recipient, id)
  await send(
    recipient,
    { ...ref, recordVersion: pendingReview.recordVersion, action: 'COMPLETE_RECORD', confirmed: true },
    409
  )
  const response = {
    action: 'SUBMIT_DETAIL',
    visitId,
    courseId,
    visitVersion: initial.visitVersion,
    queryId: pendingReview.query.id,
    reply: 'Đã bổ sung căn cứ theo hồ sơ mẫu'
  }
  await send(recipient, response, 403)
  await send(await asUser('doctor2', 'DOCTOR'), response, 404)
  const clinician = await asUser('doctor', 'DOCTOR')
  expect((await flow(clinician)).followUp).toContainEqual(
    expect.objectContaining({ visitId, status: 'DETAIL_REQUESTED' })
  )
  await send(clinician, response)
  await send(clinician, response, 409)
  // 4.24: an answered issue still needs desk review. Transfer the same closed
  // course, then request a second clarification without losing the first one.
  // All these users sign in on station A. Each sign-in revokes the previous session.
  await flow(recipient, id, 401)
  await flow(await asUser('discharge', 'RECORDS'), id, 404)
  const recordSender = await asUser('records', 'RECORDS')
  const answered = await flow(recordSender, id)
  expect(answered.query.reply).toBe(response.reply)
  const transferRecord = {
    ...stamp,
    action: 'TRANSFER_RECORD',
    visitVersion: answered.visitVersion,
    current: { id: answered.recordId, version: answered.recordVersion },
    recipientId: recordRecipient
  }
  ok(await sendReferral(recordSender, visitId, transferRecord))
  await flow(recordSender, id, 404)
  await send(recordSender, { ...requestDetail, recordVersion: answered.recordVersion }, 404)
  const receiver = await asUser('discharge', 'RECORDS')
  const assignedRecord = await flow(receiver, id)
  expect(assignedRecord.query).toEqual(answered.query)
  expect(assignedRecord.recordId).not.toBe(answered.recordId)
  const transferredRef = { ...ref, recordId: assignedRecord.recordId, recordVersion: assignedRecord.recordVersion }
  const retryIssue = { ...transferredRef, action: 'REQUEST_DETAIL', reason: 'Đối chiếu lần hai theo giấy thử' }
  await send(receiver, retryIssue)
  const pendingAgain = await flow(receiver, id)
  expect(pendingAgain.query.id).not.toBe(response.queryId)
  await send(
    receiver,
    {
      ...transferredRef,
      recordVersion: pendingAgain.recordVersion,
      action: 'COMPLETE_RECORD',
      queryId: pendingAgain.query.id,
      confirmed: true,
      discharge: true
    },
    409
  )
  const signerAgain = await asUser('doctor', 'DOCTOR')
  await send(signerAgain, response, 409)
  const secondReply = { ...response, queryId: pendingAgain.query.id, reply: 'Đã bổ sung lần hai' }
  await send(signerAgain, secondReply)
  const checker = await asUser('discharge', 'RECORDS')
  const facts = await flow(checker, id)
  expect(facts.query.reply).toBe(secondReply.reply)
  expect(
    (
      await db.pool.query(
        `SELECT requested_by,reason,reply FROM course_record_queries
    WHERE visit_id=$1 AND course_id=$2 ORDER BY requested_at`,
        [visitId, courseId]
      )
    ).rows
  ).toEqual([
    { requested_by: firstRecipient, reason: requestDetail.reason, reply: response.reply },
    { requested_by: recordRecipient, reason: retryIssue.reason, reply: secondReply.reply }
  ])
  expect(facts.completed).toBe(1)
  const proof = { ...transferredRef, recordVersion: facts.recordVersion, confirmed: true }
  await send(checker, { ...proof, action: 'DISCHARGE' }, 409)
  await send(checker, { ...proof, action: 'COMPLETE_RECORD', queryId: response.queryId }, 409)
  await send(checker, { ...proof, action: 'COMPLETE_RECORD', queryId: randomUUID() }, 409)
  await send(checker, { ...proof, action: 'COMPLETE_RECORD', queryId: facts.query.id })
  const release = { ...proof, action: 'DISCHARGE', recordVersion: (await flow(checker, id)).recordVersion }
  const releaseKey = randomUUID()
  const saved = await send(checker, release, 200, releaseKey)
  expect(saved.value.discharged).toBe(true)
  expect(await send(checker, release, 200, releaseKey)).toEqual(saved)
  await send(checker, release, 409)
  await flow(checker, id, 404)
  const checked = await db.pool.query(
    `SELECT completed_sessions,record_completed_by,discharge_recorded_by
    FROM treatment_courses WHERE id=$1`,
    [courseId]
  )
  expect(checked.rows[0]).toMatchObject({
    completed_sessions: 1,
    record_completed_by: recordRecipient,
    discharge_recorded_by: recordRecipient
  })
  await checkClinicalRelations(db.pool, db.schema, visitId)
}, 180000)

it('POS-13/29 machine phases, pause approval, monitor handoff and day guard after cleanup', async () => {
  const { flow, desk, state, stamp, send, ok } = await workflowClient()
  // Separate exam desk and extra worker so other tests may leave a real bed in cleaning.
  await db.pool.query(`
    -- Publish a separate synthetic policy. Keep v1 and the original six-position test unchanged.
    WITH prior AS (UPDATE scheduling_policies SET ended_at=now(),is_active=false WHERE is_active RETURNING *)
    INSERT INTO scheduling_policies SELECT (jsonb_populate_record(NULL::scheduling_policies,to_jsonb(prior)||
      jsonb_build_object('id',uuidv4(),'version_no',version_no+1,'ended_at',NULL,'is_active',true,
        'approved_at',now(),'staff_transition_minutes',0,'bed_cleanup_turnover_minutes',1))).* FROM prior;
    INSERT INTO beds (id,code,display_name,station_kind) VALUES (uuidv4(),'EXAM-02','Bàn mẫu B','EXAM_DESK');
    INSERT INTO employees(id,code,full_name,job_title,can_treat_on_bed,duty_status,accepts_treatment)
      VALUES (uuidv4(),'CF7-T3','Mẫu C','KTV',true,'ON_DUTY',true);
    INSERT INTO users (id,username,display_name,password_hash,employee_id,must_change_password)
      SELECT uuidv4(),'tech3','Mẫu C',o.password_hash,e.id,false FROM users o CROSS JOIN employees e
      WHERE o.username='owner' AND e.code='CF7-T3';
    INSERT INTO user_positions(user_id,position,employee_id,granted_by)
      SELECT u.id,'TECHNICIAN',u.employee_id,o.id FROM users u CROSS JOIN users o WHERE u.username='tech3' AND o.username='owner';
    INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,can_monitor,approved_by_user_id,approved_at,valid_from)
      SELECT e.id,p.id,true,true,u.id,now()-interval '1 day',now()-interval '1 day'
      FROM employees e CROSS JOIN procedures p JOIN users u ON u.username='owner' WHERE e.code='CF7-T3';
    UPDATE employee_qualifications SET can_perform_setup=true,can_perform_closeout=true
      WHERE employee_id IN (SELECT id FROM employees WHERE code LIKE 'CF7-T%');
    UPDATE employees SET max_concurrent_monitored_beds=2,monitor_limit_approved_by=(SELECT id FROM users WHERE username='owner'),
      monitor_limit_approved_at=now() WHERE code LIKE 'CF7-T%';`)
  const created = await send(desk, {
    action: 'CREATE_PATIENT',
    internalCode: 'WEB-MULTI',
    displayName: 'Mẫu nhiều pha'
  })
  const checkin = {
    action: 'CHECK_IN',
    patientId: created.value.id,
    patientVersion: created.value.version,
    courseId: null,
    courseVersion: null,
    windowKey: state.windowKey,
    present: true
  }
  const { visitId } = (await send(desk, checkin)).value
  const url = '/' + visitId
  const doctorName = (
    await db.pool.query(
      `SELECT username FROM users u JOIN initial_examinations x
    ON x.examiner_employee_id=u.employee_id WHERE x.visit_id=$1`,
      [visitId]
    )
  ).rows[0]?.username
  expect(doctorName).toBeTruthy()
  const doctor = await asUser(doctorName, 'DOCTOR')
  const exam = async () => {
    const { visitVersion, examVersion } = await flow(doctor, url)
    return { visitId, visitVersion, examVersion }
  }
  await send(doctor, { action: 'START_EXAM', ...(await exam()) })
  const { options } = await flow(doctor, url)
  await send(doctor, {
    action: 'SIGN_ORDER',
    ...(await exam()),
    result: 'Kết quả mẫu',
    diagnosisId: options.diagnoses[0].id,
    packageId: options.packages.find((p: { code: string }) => p.code === 'PKG_E').id,
    historyRevision: options.historyRevision,
    total: 1,
    source: 'Sổ mẫu nhiều pha'
  })
  async function screen(id: string) {
    const nurse = await asUser('nurse', 'RECEPTION')
    ok(await measure(nurse, id, { ...stamp, version: (await flow(nurse, '/' + id)).visitVersion, confirmed: true }))
  }
  await screen(visitId)
  const dispatcher = await asUser('dispatch', 'DISPATCH')
  const plan = (await flow(dispatcher)).plan
  expect(plan.gap?.targetMinutes).toBe(30)
  const proposed = plan.immediate.find((v: { visit: string }) => v.visit === visitId)
  expect(proposed, JSON.stringify(plan)).toBeTruthy()
  expect(proposed.parts.map((p: { kind: string }) => p.kind)).toEqual(['SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT'])
  await send(dispatcher, { action: 'ALLOCATE', revision: plan.revision, proposal: plan.proposal })
  const staff = (await db.pool.query(`SELECT username,employee_id FROM users WHERE username LIKE 'tech%'`)).rows
  const loginTech = (id: string) => asUser(staff.find((r) => r.employee_id === id).username, 'TECHNICIAN')
  const performer = proposed.parts[0].employee
  let tech = await loginTech(performer)
  const reserved = await flow(tech, url)
  const [setup, run, close] = reserved.steps
  const contact = { action: 'BED_CONTACT', visitId, sessionVersion: reserved.sessionVersion }
  const contactKey = randomUUID()
  const acknowledged = await send(tech, contact, 200, contactKey)
  expect(await send(tech, contact, 200, contactKey)).toEqual(acknowledged)
  const beforeStart = await asUser('dispatch', 'DISPATCH')
  const touched = await flow(beforeStart, url)
  expect(touched.bedContact).toBeTruthy()
  expect(touched.dayLimit.used).toBe(0)
  await send(
    beforeStart,
    {
      action: 'INTERRUPT',
      visitId,
      sessionVersion: touched.sessionVersion,
      decision: 'COUNT',
      reason: 'Chưa làm thủ thuật'
    },
    409
  )
  tech = await loginTech(performer)
  const operation = async (action: string, stepId: string) => ({
    visitId,
    action,
    stepId,
    ...(action === 'COMPLETE_STEP' ? { earlyReason: 'Thử kết thúc sớm' } : {}),
    sessionVersion: (await flow(tech, url)).sessionVersion
  })
  await send(tech, await operation('START_STEP', run.id), 409)
  await send(tech, await operation('START_STEP', setup.id))
  await send(tech, await operation('COMPLETE_STEP', setup.id))
  await send(tech, await operation('START_STEP', run.id))
  await send(tech, await operation('PAUSE_STEP', run.id))
  const pauseId = (await flow(tech, url)).steps[1].pauseId
  await send(tech, { ...(await operation('RESUME_STEP', run.id)), pauseId }, 409)
  const approver = await asUser(doctorName, 'DOCTOR')
  const approved = {
    visitId,
    action: 'APPROVE_RESUME',
    stepId: run.id,
    sessionVersion: (await flow(approver, url)).sessionVersion,
    pauseId,
    source: 'Kiểm tra tình trạng máy mẫu'
  }
  await send(approver, approved)
  tech = await loginTech(performer)
  await send(tech, { ...(await operation('RESUME_STEP', run.id)), pauseId })
  const coordinator = await asUser('dispatch', 'DISPATCH')
  const active = await flow(coordinator, url)
  expect(active.dayLimit.used).toBe(1)
  const target = active.technicians.find((e: { id: string }) => e.id !== performer)
  const handoff = {
    visitId,
    action: 'HANDOFF',
    sessionVersion: active.sessionVersion,
    stepId: run.id,
    recipientId: target.id,
    reason: 'Đổi người giám sát'
  }
  await send(coordinator, { ...handoff, recipientId: performer }, 409)
  const key = randomUUID()
  const saved = await send(coordinator, handoff, 200, key)
  expect(await send(coordinator, handoff, 200, key)).toEqual(saved)
  await send(coordinator, handoff, 409)
  // 3.2: the effective boundary belongs to the handoff, not the original machine start.
  await uow.run(async (tx) => {
    const database = uow.resolve(tx)
    const roster = new PgRecipients(database)
    const staffIds = await roster.linked('TECHNICIAN')
    expect(staffIds).toContain(target.id)
    const fact = (
      await database.query(
        `SELECT session_id,effective_segments FROM treatment_session_steps
      WHERE id=$1`,
        [run.id]
      )
    ).rows[0]
    const monitors = fact.effective_segments.filter((x: { kind: string }) => x.kind === 'MONITOR')
    const boundary = monitors.at(-1).start
    expect(boundary).toBeGreaterThan(monitors[0].start)
    expect(monitors.at(-2)).toMatchObject({ employeeId: performer, end: boundary })
    expect(monitors.at(-1)).toMatchObject({ employeeId: target.id, end: null })
    // The first run was included. A separate price effective only on resume cannot retroactively bill this use.
    const runs = fact.effective_segments.filter((x: { kind: string }) => x.kind === 'MACHINE_RUN')
    expect(runs).toHaveLength(2)
    expect(runs[1].start).toBeGreaterThan(runs[0].start)
    await database.query(
      `INSERT INTO service_prices(id,kind,machine_id,version,effective,amount_vnd,created_by)
        VALUES(uuidv4(),'MACHINE',$1,1,tstzrange($2,NULL,'[)'),12000,$3)`,
      [runs[1].machineId, new Date(runs[1].start), owner]
    )
    const jobs = new PgFlow(uow.resolve)
    expect(await jobs.assigned(tx, fact.session_id, performer, run.id)).toBe(false)
    expect(await jobs.assigned(tx, fact.session_id, target.id, run.id)).toBe(true)
    const calendar = new PgClinicalReader(uow.resolve)
    const duty = await calendar.responsibilities(tx, target.id)
    expect(duty.busy).toContainEqual(expect.objectContaining({ kind: 'MONITOR', start: boundary, end: null }))
    expect((await calendar.holds(tx, boundary)).filter((h) => h.stepId === run.id && h.kind === 'MONITOR')).toEqual([
      expect.objectContaining({ id: target.id, start: boundary, end: null })
    ])
  })
  tech = await loginTech(performer)
  await send(tech, await operation('COMPLETE_STEP', run.id), 404)
  tech = await loginTech(target.id)
  await send(tech, await operation('COMPLETE_STEP', run.id))
  tech = await loginTech(performer)
  await send(tech, await operation('START_STEP', close.id))
  const interrupted = async (sessionVisit: string, decision: 'COUNT' | 'PRESERVE') => {
    const user = await asUser('proxy', 'DISPATCH')
    const context = await flow(user, '/' + sessionVisit)
    const stop = {
      action: 'INTERRUPT',
      visitId: sessionVisit,
      sessionVersion: context.sessionVersion,
      decision,
      reason: 'Dừng theo xác nhận mẫu'
    }
    await send(user, stop, 403)
    const authorized = await asUser('dispatch', 'DISPATCH')
    await send(authorized, { ...stop, reason: '  ' }, 422)
    const key = randomUUID()
    const first = await send(authorized, stop, 200, key)
    expect(await send(authorized, stop, 200, key)).toEqual(first)
    await send(authorized, stop, 409)
    const stateAfter = await db.pool.query(
      `SELECT t.status,t.treatment_outcome,t.actual_started_at,v.counted_in_course,
      v.course_counted_at,c.completed_sessions,b.operational_status,v.cancel_or_stop_reason FROM treatment_sessions t
      JOIN visits v ON v.id=t.visit_id JOIN treatment_courses c ON c.id=v.course_id JOIN beds b ON b.id=t.bed_id
      WHERE v.id=$1`,
      [sessionVisit]
    )
    expect(stateAfter.rows[0]).toMatchObject({
      status: 'AWAITING_CLEANUP',
      operational_status: 'CLEANING',
      treatment_outcome: decision === 'COUNT' ? 'INTERRUPTED_COUNTED' : 'INTERRUPTED_PRESERVED',
      counted_in_course: decision === 'COUNT',
      course_counted_at: null,
      cancel_or_stop_reason: stop.reason
    })
    expect(stateAfter.rows[0].actual_started_at).toBeTruthy()
    const audit = await db.pool.query(
      `SELECT u.username,a.reason FROM audit_logs a JOIN users u ON u.id=a.actor_user_id
      WHERE a.entity_id=$1 AND a.action_code='WEB_INTERRUPT'`,
      [sessionVisit]
    )
    expect(audit.rows).toEqual([{ username: 'dispatch', reason: stop.reason }])
  }
  const extended = process.env.CLINICFLOW_WAIT_CLEAN === '1' || process.env.npm_lifecycle_event === 'test:flow'
  if (!extended) {
    await interrupted(visitId, 'COUNT')
    tech = await loginTech(performer)
    const cleanup = await flow(tech, url)
    // The monitor's completed phase must not reappear in the original worker's personal list.
    expect(cleanup.steps.map((s: { status: string }) => s.status)).toEqual(['COMPLETED', 'INTERRUPTED'])
    expect((await db.pool.query('SELECT status FROM treatment_session_steps WHERE id=$1', [run.id])).rows).toEqual([
      { status: 'COMPLETED' }
    ])
    await send(tech, { action: 'VACATE', visitId, sessionVersion: cleanup.sessionVersion })
    expect((await flow(tech, url)).cleanAfter).toBeGreaterThan(Date.now())
    return
  }
  await send(tech, await operation('COMPLETE_STEP', close.id))
  const firstStatus = async () => ({ visitId, sessionVersion: (await flow(tech, url)).sessionVersion })
  await send(tech, { ...(await firstStatus()), action: 'VACATE' })
  const clean = { ...(await firstStatus()), action: 'CLEAN' }
  const { cleanAfter } = await flow(tech, url)
  await send(tech, clean, 409)
  const counts = await db.pool.query(
    `SELECT count(DISTINCT st.procedure_execution_id)::int AS executions,
    count(*)::int AS phases FROM treatment_session_steps st JOIN treatment_sessions t ON st.session_id=t.id
    WHERE t.visit_id=$1 AND st.status='COMPLETED'`,
    [visitId]
  )
  expect(counts.rows[0]).toEqual({ executions: 1, phases: 3 })
  // POS-20/21. Inspect committed workstation evidence, independently of the report reader.
  const ledger = await db.pool.query(
    `SELECT kind, basis->'source'->'work' AS work, basis->'recipients' AS recipients, basis->'source'->'machines' AS machines
     FROM service_value_entries WHERE visit_id=$1 ORDER BY kind`,
    [visitId]
  )
  expect(ledger.rows.map((r) => r.kind)).toEqual(['EXAM', 'PROCEDURE'])
  expect(ledger.rows[0].recipients).toHaveLength(1)
  expect(ledger.rows[1].work).toContainEqual(expect.objectContaining({ role: 'SUPERVISION' }))
  expect(new Set(ledger.rows[1].recipients).size).toBeGreaterThanOrEqual(2)
  expect(ledger.rows[1].machines).toEqual([])
  expect(cleanAfter).toBeGreaterThan(Date.now())
  const front = await asUser('reception', 'RECEPTION')
  const profile = async (h: object) =>
    ok(await call(host.port, tls.a, '/api/v1/patients/lookup', { ...base, ...h }, { term: 'WEB-MULTI' }))[0]
  const before = await profile(front)
  expect(before.id).toBe(created.value.id)
  const day = new Date(state.now + 7 * 3600000).toISOString().slice(0, 10)
  const history = ok(
    await call(
      host.port,
      tls.a,
      '/api/v1/patients/activity',
      { ...base, ...front },
      { patientId: before.id, from: day, to: day }
    )
  )
  const served = history.items.find((v: { visitId: string }) => v.visitId === visitId)
  expect(served.exam.name).toBeTruthy()
  expect(served.procedures).toHaveLength(1)
  expect(served.procedures[0].status).toBe('COMPLETED')
  const people = served.procedures[0].participants
  expect(new Set(people.map((p: { name: string }) => p.name)).size).toBeGreaterThanOrEqual(2)
  expect(people).toContainEqual(expect.objectContaining({ role: 'MONITOR' }))
  expect(JSON.stringify(history)).not.toContain('diagnosis')
  expect(
    (
      await send(front, {
        ...checkin,
        patientVersion: before.version,
        courseId: before.course.id,
        courseVersion: before.course.version
      })
    ).value
  ).toMatchObject({ existing: true, visitId })
  await new Promise((resolve) => setTimeout(resolve, cleanAfter - Date.now() + 100))
  tech = await loginTech(performer)
  const cleanKey = randomUUID()
  const receipt = await send(tech, clean, 200, cleanKey)
  expect(await send(tech, clean, 200, cleanKey)).toEqual(receipt)
  const again = await asUser('reception', 'RECEPTION')
  const next = await profile(again)
  const id = (
    await send(again, {
      ...checkin,
      patientVersion: next.version,
      courseId: next.course.id,
      courseVersion: next.course.version
    })
  ).value.visitId
  expect(id).not.toBe(visitId)
  const pending = await flow(again, '/' + id)
  expect(pending).toMatchObject({ completed: 1, total: 1, next: 2, over: 1, dayLimit: { used: 1, allowed: 1 } })
  const reuse = {
    visitId: id,
    action: 'REUSE_ORDER',
    visitVersion: pending.visitVersion,
    matchedBook: true,
    sourceOrderId: pending.prior.sourceOrderId,
    sourceVersion: pending.prior.sourceVersion
  }
  await send(again, reuse, 409)
  const ack = {
    action: 'ACK_OVERRUN',
    visitId: id,
    visitVersion: pending.visitVersion,
    completed: 1,
    total: 1,
    courseVersion: pending.courseVersion,
    reason: 'Căn cứ mẫu đã xác nhận'
  }
  await send(again, ack, 403)
  await send(await asUser('proxy', 'DISPATCH'), ack, 403)
  const dispatch = await asUser('dispatch', 'DISPATCH')
  await send(dispatch, { ...ack, completed: 2 }, 409)
  await send(dispatch, ack)
  const intake = await asUser('reception', 'RECEPTION')
  await send(intake, { ...reuse, visitVersion: (await flow(intake, '/' + id)).visitVersion })
  await screen(id)
  const controller = await asUser('dispatch', 'DISPATCH')
  expect((await flow(controller)).plan.skipped).toContainEqual({ visit: id, reason: 'CLINICAL_HOLD' })
  const approval = {
    action: 'APPROVE_DAY',
    day: pending.dayLimit.day,
    visitId: id,
    visitVersion: (await flow(controller, '/' + id)).visitVersion,
    total: 2,
    reason: 'Bác sĩ xác nhận tổng trong ngày'
  }
  await send(controller, approval, 403)
  const signer = await asUser(doctorName, 'DOCTOR')
  expect((await flow(signer)).followUp).toContainEqual(
    expect.objectContaining({ visitId: id, status: 'DAY_LIMIT_REVIEW' })
  )
  await send(signer, { ...approval, day: '2000-01-01' }, 409)
  await send(signer, approval)
  await send(signer, approval, 409)
  expect((await flow(signer, '/' + id)).dayLimit).toMatchObject({ used: 1, allowed: 2 })
  // Read only at the two sides of local midnight. No clock change or backdating a treatment.
  const midnight = Date.parse(approval.day + 'T00:00:00+07:00') + 86400000
  await db.tx.run(async (tx) => {
    const repo = new PgFlow((ctx) => db.tx.resolve(ctx))
    expect(await repo.daily(tx, created.value.id, midnight - 1)).toMatchObject({ allowed: 2, used: 1 })
    expect(await repo.daily(tx, created.value.id, midnight)).toMatchObject({ allowed: 1, used: 0 })
  })
  const allocator = await asUser('dispatch', 'DISPATCH')
  const reschedule = (await flow(allocator)).plan
  expect(reschedule.immediate.some((p: { visit: string }) => p.visit === id)).toBe(true)
  await send(allocator, { action: 'ALLOCATE', revision: reschedule.revision, proposal: reschedule.proposal })
  const nextPart = reschedule.immediate.find((p: { visit: string }) => p.visit === id).parts[0]
  const nextTech = await loginTech(nextPart.employee)
  const secondSession = await flow(nextTech, '/' + id)
  await send(nextTech, {
    action: 'START_STEP',
    visitId: id,
    stepId: secondSession.steps[0].id,
    sessionVersion: secondSession.sessionVersion
  })
  await interrupted(id, 'PRESERVE')
  const cleaner = await loginTech(nextPart.employee)
  const status = await flow(cleaner, '/' + id)
  expect(status.steps.map((s: { status: string }) => s.status)).toEqual(['INTERRUPTED', 'SKIPPED', 'SKIPPED'])
  await send(cleaner, { action: 'VACATE', visitId: id, sessionVersion: status.sessionVersion })
  const after = await flow(cleaner, '/' + id)
  await new Promise((resolve) => setTimeout(resolve, after.cleanAfter - Date.now() + 100))
  const closeKey = randomUUID()
  const final = { action: 'CLEAN', visitId: id, sessionVersion: after.sessionVersion }
  const result = await send(cleaner, final, 200, closeKey)
  expect(await send(cleaner, final, 200, closeKey)).toEqual(result)
  const finalCount = await db.pool.query(
    `SELECT c.completed_sessions,count(DISTINCT t.visit_id)::int AS used
    FROM treatment_courses c JOIN visits v ON c.id=v.course_id JOIN treatment_sessions t ON t.visit_id=v.id
    WHERE c.id=$1 AND t.actual_started_at IS NOT NULL GROUP BY c.id`,
    [next.course.id]
  )
  expect(finalCount.rows).toEqual([{ completed_sessions: 1, used: 2 }])
}, 190000)

it.each(['single', 'pair', 'contact', 'triple'])(
  'POS-29-S2 explicit overlap or early bed contact only (%s)',
  async (scenario) => {
    const contactOnly = scenario === 'contact'
    const triple = scenario === 'triple'
    const same = scenario === 'single' || triple
    const suffix = triple ? 'd' : same ? 'a' : contactOnly ? 'b' : 'c'
    // Leave enough time for the combination but not the serial plan. No simulated patients in the solver.
    await db.pool.query(`
    UPDATE clinic_operational_state SET active_window_snapshot=active_window_snapshot||jsonb_build_object(
      'end',floor(extract(epoch FROM now())*1000)+${triple ? 3300000 : 2100000},'cutoff',floor(extract(epoch FROM now())*1000)+900000);
    INSERT INTO beds(id,code,display_name,station_kind) VALUES (uuidv4(),'EXAM-03${suffix}','Bàn mẫu C','EXAM_DESK');
    INSERT INTO employees(id,code,full_name,job_title,can_examine,can_treat_on_bed,duty_status,accepts_exam,accepts_treatment,
      max_concurrent_monitored_beds,monitor_limit_approved_by,monitor_limit_approved_at)
      SELECT uuidv4(),x.name,x.name,x.name,x.exam,NOT x.exam,'ON_DUTY',x.exam,NOT x.exam,1,u.id,now()
      FROM (VALUES ('doctor3${suffix}',true),('tech4${suffix}',false),('tech5${suffix}',false)) x(name,exam) JOIN users u ON u.username='owner';
    INSERT INTO users (id,username,display_name,password_hash,employee_id,must_change_password)
      SELECT uuidv4(),e.code,e.full_name,o.password_hash,e.id,false FROM users o CROSS JOIN employees e
      WHERE o.username='owner' AND e.code IN ('doctor3${suffix}','tech4${suffix}','tech5${suffix}');
    INSERT INTO user_positions(user_id,position,employee_id,granted_by)
      SELECT u.id,CASE WHEN u.username='doctor3${suffix}' THEN 'DOCTOR' ELSE 'TECHNICIAN' END,u.employee_id,o.id
      FROM users u CROSS JOIN users o WHERE u.username IN ('doctor3${suffix}','tech4${suffix}','tech5${suffix}') AND o.username='owner';
    INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,can_monitor,can_perform_setup,
      can_perform_closeout,approved_by_user_id,approved_at,valid_from)
      SELECT e.id,p.id,true,true,true,true,u.id,now()-interval '1 day',now()-interval '1 day'
      FROM employees e CROSS JOIN procedures p JOIN users u ON u.username='owner' WHERE e.code IN ('tech4${suffix}','tech5${suffix}');`)
    const { flow, state, desk, send, stamp, ok } = await workflowClient()
    const patient = (
      await send(desk, { action: 'CREATE_PATIENT', internalCode: 'WEB-PAIR-' + suffix, displayName: 'Mẫu phối hợp' })
    ).value
    const { visitId } = (
      await send(desk, {
        action: 'CHECK_IN',
        patientId: patient.id,
        patientVersion: patient.version,
        courseId: null,
        courseVersion: null,
        windowKey: state.windowKey,
        present: true
      })
    ).value
    const path = '/' + visitId
    const doctorName = (
      await db.pool.query(
        `SELECT username FROM users u JOIN initial_examinations x
    ON x.examiner_employee_id=u.employee_id WHERE x.visit_id=$1`,
        [visitId]
      )
    ).rows[0].username
    const doctor = await asUser(doctorName, 'DOCTOR')
    const exam = await flow(doctor, path)
    await send(doctor, {
      action: 'START_EXAM',
      visitId,
      visitVersion: exam.visitVersion,
      examVersion: exam.examVersion
    })
    const { options, examVersion, visitVersion } = await flow(doctor, path)
    const pkg = options.packages.find((p: { code: string }) => p.code === 'PKG_EC')
    expect(pkg.allowedPairs).toEqual([])
    const order = {
      action: 'SIGN_ORDER',
      visitId,
      visitVersion,
      examVersion,
      historyRevision: options.historyRevision,
      packageId: pkg.id,
      total: 5,
      result: 'Kết quả mẫu',
      source: 'Chỉ định kết hợp mẫu',
      diagnosisId: options.diagnoses[0].id
    }
    const group = (code: string) => options.primaryGroups.find((x: { code: string }) => x.code === code).id
    const proof = pkg.phaseOptions[group(same ? 'PAIR-A' : 'PAIR-B')][0]
    const other = pkg.phaseOptions[group(same ? 'PAIR-B' : 'PAIR-A')][0]
    expect(proof.runWithDirect).toEqual(pkg.procedureIds)
    expect(proof.allowSameEmployee).toBe(same)
    const grant = {
      primaryGroupId: proof.primaryGroupId,
      overlapRuleId: proof.overlapRuleId,
      runWithDirect: pkg.procedureIds
    }
    await send(doctor, { ...order, runWithDirect: pkg.procedureIds }, 422)
    await send(doctor, { ...order, runWithDirect: pkg.procedureIds, overlapRuleId: proof.overlapRuleId }, 422)
    await send(doctor, { ...order, ...grant, primaryGroupId: other.primaryGroupId }, 422)
    await send(doctor, { ...order, ...grant, runWithDirect: [...pkg.procedureIds].reverse() }, 422)
    if (triple) {
      const massage = options.methods.find((m: { name: string }) => m.name === 'Xoa bóp').procedureId
      const [machine, insert] = pkg.procedureIds
      await send(doctor, { ...order, ...grant, procedures: [machine, massage, insert] }, 422)
      await send(doctor, { ...order, ...grant, procedures: [machine, insert, massage] })
    } else await send(doctor, { ...order, ...grant })
    const nurse = await asUser('nurse', 'RECEPTION')
    ok(await measure(nurse, visitId, { ...stamp, version: (await flow(nurse, path)).visitVersion, confirmed: true }))
    const coordinator = await asUser('dispatch', 'DISPATCH')
    const plan = (await flow(coordinator)).plan
    const proposed = plan.immediate.find((v: { visit: string }) => v.visit === visitId)
    expect(proposed, JSON.stringify(plan)).toBeTruthy()
    expect(proposed.parts[3].start).toBeGreaterThanOrEqual(proposed.parts[1].start)
    expect(proposed.parts[3].busyUntil).toBeLessThanOrEqual(proposed.parts[1].end)
    await send(coordinator, { action: 'ALLOCATE', revision: plan.revision, proposal: plan.proposal })
    const rows = (
      await db.pool.query(
        `SELECT step.id,step.step_kind,u.username,step.procedure_execution_id FROM treatment_sessions t
    JOIN treatment_session_steps step ON step.session_id=t.id JOIN users u
    ON u.employee_id=coalesce(step.monitor_employee_id,step.assigned_employee_id)
    WHERE t.visit_id=$1 ORDER BY step.sequence_no`,
        [visitId]
      )
    ).rows
    const [setup, run, close, direct] = rows
    expect(new Set(rows.map((x) => x.procedure_execution_id)).size).toBe(triple ? 3 : 2)
    expect(run.username === direct.username).toBe(same)
    if (same) expect(new Set(rows.map((x) => x.username)).size).toBe(1)
    const bedHolds = async (phase: string) =>
      (
        await db.pool.query(
          `SELECT r.id FROM resource_reservations r
    JOIN treatment_sessions t ON r.session_id=t.id WHERE t.visit_id=$1 AND r.resource_kind='BED'
    AND r.reservation_phase=$2 AND r.status='ACTIVE'`,
          [visitId, phase]
        )
      ).rows
    expect(await bedHolds('PLANNED')).toHaveLength(1)
    if (contactOnly) {
      const primary = await asUser(setup.username, 'TECHNICIAN')
      const sessionVersion = (await flow(primary, path)).sessionVersion
      // The assigned pair has been withdrawn since allocation. Starting the stale plan must roll back.
      await db.pool.query('UPDATE condition_phase_rules SET ended_at=clock_timestamp() WHERE id=$1', [
        grant.overlapRuleId
      ])
      onTestFinished(async () => {
        await db.pool.query('UPDATE condition_phase_rules SET ended_at=NULL WHERE id=$1', [grant.overlapRuleId])
      })
      await send(primary, { action: 'START_STEP', stepId: setup.id, visitId, sessionVersion }, 409)
      await send(primary, { action: 'BED_CONTACT', visitId, sessionVersion })
      const dispatch = await asUser('dispatch', 'DISPATCH')
      const touched = await flow(dispatch, path)
      await send(dispatch, {
        action: 'INTERRUPT',
        visitId,
        sessionVersion: touched.sessionVersion,
        decision: 'PRESERVE',
        reason: 'Đã tiếp xúc giường, chưa thực hiện'
      })
      const cleaner = await asUser(setup.username, 'TECHNICIAN')
      expect((await flow(cleaner)).followUp).toContainEqual(
        expect.objectContaining({ visitId, status: 'AWAITING_CLEANUP' })
      )
      const status = await flow(cleaner, path)
      await send(cleaner, { action: 'VACATE', visitId, sessionVersion: status.sessionVersion })
      const visit = await flow(await asUser('dispatch', 'DISPATCH'), path)
      expect(visit.dayLimit.used).toBe(0)
      const facts = await db.pool.query(
        `SELECT t.actual_started_at,t.status,v.course_counted_at,b.operational_status
      FROM treatment_sessions t JOIN visits v ON v.id=t.visit_id JOIN beds b ON b.id=t.bed_id WHERE v.id=$1`,
        [visitId]
      )
      expect(facts.rows).toEqual([
        { actual_started_at: null, status: 'AWAITING_CLEANUP', course_counted_at: null, operational_status: 'CLEANING' }
      ])
      return
    }
    async function phase(step: typeof setup, action: string, status = 200) {
      const worker = await asUser(step.username, 'TECHNICIAN')
      await send(
        worker,
        {
          action,
          stepId: step.id,
          visitId,
          ...(action === 'COMPLETE_STEP' ? { earlyReason: 'Ca thử' } : {}),
          sessionVersion: (await flow(worker, path)).sessionVersion
        },
        status
      )
    }
    async function waitForBuffer(previous: typeof setup, next: typeof setup) {
      if (previous.username !== next.username) return
      const buffer = await db.pool.query(
        `SELECT upper(occupied_range) AS ends FROM resource_reservations
      WHERE session_step_id=$1 AND resource_kind='STAFF_DIRECT' AND reservation_phase='ACTUAL'`,
        [previous.id]
      )
      const wait = Number(buffer.rows[0].ends) - Date.now()
      if (wait > 0) {
        if (wait > 2000) await phase(next, 'START_STEP', 409)
        await new Promise((resolve) => setTimeout(resolve, wait + 100))
      }
    }
    await phase(setup, 'START_STEP')
    await phase(setup, 'COMPLETE_STEP')
    await phase(direct, 'START_STEP', 409)
    await phase(run, 'START_STEP')
    await waitForBuffer(setup, direct)
    await web.administration.register.execute(adminDigest, tls.b.fingerprint, Date.now() + 3600000)
    const operator = await asUser(direct.username, 'TECHNICIAN')
    const monitor = cookies(await api(tls.b, 'login', {}, { username: run.username, password, position: 'TECHNICIAN' }))
    const submit = (peer: Peer, headers: object, command: object, key = randomUUID()) =>
      call(host.port, peer, '/api/v1/flow', { ...base, ...headers, 'Idempotency-Key': key }, { ...stamp, command })
    const sessionVersion = (await flow(operator, path)).sessionVersion
    const start = { action: 'START_STEP', visitId, stepId: direct.id, sessionVersion }
    if (same) {
      const attempts = await raceVisit(
        visitId,
        () => submit(tls.a, operator, start),
        () => submit(tls.b, monitor, start)
      )
      expect(attempts.map((r) => r.status).sort(), JSON.stringify(attempts.map((r) => r.text))).toEqual([200, 409])
    } else ok(await submit(tls.a, operator, start))
    const running = await flow(operator, path)
    expect(running.sessionVersion).toBe(sessionVersion + 1)
    const active = await db.pool.query(
      `SELECT s.id,s.monitor_employee_id,u.username FROM treatment_session_steps s
    JOIN treatment_sessions t ON s.session_id=t.id LEFT JOIN users u ON u.employee_id=s.monitor_employee_id
    WHERE t.visit_id=$1 AND s.status='IN_PROGRESS' ORDER BY s.sequence_no`,
      [visitId]
    )
    expect(active.rows).toMatchObject([
      { id: run.id, username: run.username },
      { id: direct.id, monitor_employee_id: null }
    ])
    const actualBed = await bedHolds('ACTUAL')
    expect(actualBed).toHaveLength(1)
    const holds = await db.pool.query(
      `SELECT resource_kind FROM resource_reservations r JOIN treatment_sessions t ON r.session_id=t.id
    WHERE t.visit_id=$1 AND r.reservation_phase='ACTUAL' AND r.status='ACTIVE' AND upper_inf(r.occupied_range)`,
      [visitId]
    )
    expect(holds.rows.map((r) => r.resource_kind).sort()).toEqual(['BED', 'MACHINE', 'STAFF_DIRECT'])
    const complete = {
      action: 'COMPLETE_STEP',
      visitId,
      stepId: direct.id,
      sessionVersion: running.sessionVersion,
      earlyReason: 'Ca thử'
    }
    const key = randomUUID()
    const [completed, blocked] = await raceVisit(
      visitId,
      () => submit(tls.a, operator, complete, key),
      () => submit(tls.b, monitor, { ...complete, stepId: run.id })
    )
    ok(blocked, 409)
    expect(ok(await submit(tls.a, operator, complete, key))).toEqual(ok(completed))
    expect(await bedHolds('ACTUAL')).toEqual(actualBed)
    expect(
      (
        await db.pool.query(`SELECT id,status FROM treatment_session_steps WHERE id IN ($1,$2) ORDER BY sequence_no`, [
          run.id,
          direct.id
        ])
      ).rows
    ).toEqual([
      { id: run.id, status: 'IN_PROGRESS' },
      { id: direct.id, status: 'COMPLETED' }
    ])
    expect(
      (
        await db.pool.query(
          `SELECT action_code FROM audit_logs WHERE entity_id=$1 AND after_state->>'stepId'=$2
      AND action_code IN ('WEB_START_STEP','WEB_COMPLETE_STEP') ORDER BY occurred_at`,
          [visitId, direct.id]
        )
      ).rows
    ).toEqual([{ action_code: 'WEB_START_STEP' }, { action_code: 'WEB_COMPLETE_STEP' }])
    await phase(run, 'COMPLETE_STEP')
    // A different operator can start DIRECT immediately. The closer may still
    // be in the buffer of their own SETUP, not the other operator's DIRECT.
    await waitForBuffer(close.username === direct.username ? direct : setup, close)
    await phase(close, 'START_STEP')
    await phase(close, 'COMPLETE_STEP')
    if (triple) {
      await waitForBuffer(close, rows[4])
      await phase(rows[4], 'START_STEP')
      await phase(rows[4], 'COMPLETE_STEP')
    }
    const worker = await asUser(close.username, 'TECHNICIAN')
    const cleanup = await flow(worker, path)
    expect(cleanup.sessionStatus).toBe('AWAITING_CLEANUP')
    await send(worker, { action: 'VACATE', visitId, sessionVersion: cleanup.sessionVersion })
    expect(
      (
        await db.pool.query(
          `SELECT count(*)::int AS done,count(DISTINCT s.procedure_execution_id)::int AS executions
    FROM treatment_session_steps s JOIN treatment_sessions t ON t.id=s.session_id
    WHERE t.visit_id=$1 AND s.status='COMPLETED'`,
          [visitId]
        )
      ).rows
    ).toEqual([{ done: triple ? 5 : 4, executions: triple ? 3 : 2 }])
  },
  255000
)

function pair(result: Awaited<ReturnType<typeof call>>) {
  const access = cookies(result)
  const second = result.headers['set-cookie']![1]!
  expect(second).toContain('HttpOnly')
  expect(second).toContain('Secure')
  expect(second).toContain('SameSite=Strict')
  const refresh = second.split(';')[0]!
  expect(result.text).not.toContain(refresh.split('=')[1]!)
  return { ...access, Cookie: access.Cookie + '; ' + refresh }
}

it('POS-27-S1/S2 searches across pages and groups three local activity days without hiding earlier visits', async () => {
  const { desk, ok } = await workflowClient()
  const query = (path: string, body: object, headers: object = desk, status = 200) =>
    call(host.port, tls.a, '/api/v1/patients/' + path, { ...base, ...headers }, body).then((r) => ok(r, status))
  const patientId = randomUUID(),
    course = randomUUID()
  await db.pool.query(`INSERT INTO patients(id,internal_code,external_ref_code,display_name,birth_year)
    SELECT uuidv4(),'PAGE-'||lpad(n::text,4,'0'),'REMOTE-'||n,'Trang mẫu',1999 FROM generate_series(1,1000) n`)
  await db.pool.query(
    `INSERT INTO patients(id,internal_code,external_ref_code,display_name,birth_year)
    VALUES($1,'PAGE-1001','REMOTE-1001','Trang mẫu',1999)`,
    [patientId]
  )
  await db.pool.query('INSERT INTO treatment_courses(id,patient_id,course_no) VALUES($1,$2,1)', [course, patientId])
  await db.pool.query(
    `INSERT INTO visits(id,patient_id,course_id,session_number_target,status,
    is_retroactive_backfill,arrived_at,checked_in_by_user_id)
    SELECT uuidv4(),$1,$2,1,'LEFT_WAITING',true,d,$3 FROM unnest(ARRAY[
      '2026-12-10T08:00:00+07','2026-12-12T09:00:00+07','2026-12-15T09:00:00+07',
      '2026-12-21T17:00:00Z','2026-12-22T16:59:59Z']::timestamptz[]) d`,
    [patientId, course, owner]
  )
  const first = await query('directory', { term: 'trang mau', limit: 50 })
  expect(first.items).toHaveLength(50)
  expect(first.hasMore).toBe(true)
  expect(new Set(first.items.map((i: { id: string }) => i.id)).size).toBe(50)
  const end = await query('directory', { term: 'trang mau', offset: 1000, limit: 50 })
  expect(end.hasMore).toBe(false)
  expect(end.items).toHaveLength(1)
  expect(end.items[0]).toMatchObject({ id: patientId, days: ['2026-12-22', '2026-12-15', '2026-12-12'] })
  expect((await query('lookup', { term: 'REMOTE-1001' }))[0].id).toBe(patientId)
  expect((await query('directory', { term: 'PAGE-1001' })).items).toEqual(end.items)
  const next = await query('directory', { term: 'trang mau', afterCode: first.nextCode, limit: 50 })
  expect(next.items[0].internalCode).toBe('PAGE-0051')
  expect(next.items).toEqual((await query('directory', { term: 'trang mau', offset: 50, limit: 50 })).items)
  expect((await query('directory', { term: 'trang mau', afterCode: 'PAGE-1000' })).items).toEqual(end.items)
  await query('directory', { afterCode: 'PAGE-1000', offset: 1 }, desk, 422)
  await db.pool.query(`INSERT INTO patients(id,internal_code,display_name) VALUES
    (uuidv4(),'QZ','Ưu tiên mã'),(uuidv4(),'AZ-QZ','Cùng một phần mã'),(uuidv4(),'ZZ-QZ','Mã cuối')`)
  const exact = await query('directory', { term: 'qz', limit: 1 })
  expect(exact.nextCode).toBe('QZ')
  const rest = await query('directory', { term: 'qz', afterCode: exact.nextCode })
  expect(rest.items.map((p: { internalCode: string }) => p.internalCode)).toEqual(['AZ-QZ', 'ZZ-QZ'])
  expect(rest.nextCode).toBeNull()
  const suffixPage = { afterCode: 'PAGE-1000', limit: 1 }
  expect((await query('directory', { term: 'ẫu', ...suffixPage })).items).toEqual(end.items)
  expect((await query('directory', { term: 'au', ...suffixPage })).items).toEqual(end.items)
  expect((await query('directory', { term: '_%' })).items).toEqual([])
  expect((await query('directory', { term: 'PAGE-%' })).items).toEqual([])
  const period = { patientId, from: '2026-12-10', to: '2026-12-22' }
  const recent = await query('activity', { ...period, limit: 2 })
  expect(recent.hasMore).toBe(true)
  expect(recent.items.map((v: { day: string }) => v.day)).toEqual(['2026-12-22', '2026-12-22'])
  expect((await query('activity', { ...period, visitId: recent.items[1].visitId })).items).toEqual([recent.items[1]])
  expect(
    (await query('activity', { ...period, visitId: recent.items[1].visitId, patientId: randomUUID() })).items
  ).toEqual([])
  const prior = await query('activity', { ...period, offset: 2 })
  expect(prior.items.map((v: { day: string }) => v.day)).toEqual(['2026-12-15', '2026-12-12', '2026-12-10'])
  expect(prior.items[0]).toMatchObject({ exam: null, procedures: [] })
  expect((await query('activity', { ...period, to: '2026-12-21' })).items).toEqual(prior.items)
  await query('activity', { ...period, to: '2026-12-09' }, desk, 422)
  await query('directory', { term: '', limit: 51 }, desk, 422)
  await query('directory', { rawQr: 'RAW' }, desk, 422)
  const dispatch = await asUser('dispatch', 'DISPATCH')
  await query('directory', { term: 'Trang mẫu' }, dispatch, 403)
  await query('activity', period, dispatch, 403)
  expect((await db.pool.query('SELECT id FROM visits WHERE patient_id=$1', [patientId])).rowCount).toBe(5)
}, 20000)

it('LAN-03-S8/S9 refresh after access expiry preserves idle, rejects replay and isolates another station', async () => {
  await approveB()
  const first = pair(await api(tls.a, 'login', {}, credentials))
  const other = await login(tls.b)
  const profile = JSON.parse((await api(tls.a, 'me', first)).text)
  const oldRefresh = { Cookie: first.Cookie.split('; ')[1]! }
  expect((await api(tls.a, 'refresh', oldRefresh, {})).status).toBe(403)
  expect((await api(tls.a, 'refresh', { ...first, Origin: 'https://other.invalid' }, {})).status).toBe(403)
  expect((await api(tls.b, 'refresh', { ...first, ...oldRefresh }, {})).status).toBe(401)
  const future = Date.now() + 16 * 60_000
  const spy = vi.spyOn(Date, 'now').mockReturnValue(future)
  try {
    expect((await api(tls.a, 'me', first)).status).toBe(401)
    const proof = JSON.parse((await api(tls.a, 'csrf', oldRefresh)).text)
    expect(proof.csrfToken).toBe(profile.csrfToken)
    const fresh = pair(await api(tls.a, 'refresh', first, {}))
    expect(fresh.Cookie.split('; ')[1]).not.toBe(oldRefresh.Cookie)
    expect(JSON.parse((await api(tls.a, 'me', fresh)).text)).toMatchObject({
      expires: profile.expires,
      idleUntil: profile.idleUntil,
      id: profile.id
    })
    expect((await api(tls.a, 'refresh', first, {})).status).toBe(401)
    expect((await api(tls.a, 'me', fresh)).status).toBe(401)
    expect((await api(tls.a, 'refresh', fresh, {})).status).toBe(401)
  } finally {
    spy.mockRestore()
  }
  expect((await api(tls.b, 'me', other)).status).toBe(200)
})

it('LAN-03-S8 concurrent refresh has a single winner and replay revokes the family', async () => {
  const first = pair(await api(tls.a, 'login', {}, credentials))
  const responses = await Promise.all([api(tls.a, 'refresh', first, {}), api(tls.a, 'refresh', first, {})])
  expect(responses.map((r) => r.status).sort()).toEqual([200, 401])
  expect((await api(tls.a, 'me', pair(responses.find((r) => r.status === 200)!))).status).toBe(401)
})

it('LAN-03-S9 rejects malformed JWTs and blocks refresh after logout, permission change and idle timeout', async () => {
  const first = pair(await api(tls.a, 'login', {}, credentials))
  const [head, payload, signature] = first.Cookie.split(';')[0]!.split('.')
  const invalid = head + '.' + payload + '.' + (signature![0] === 'a' ? 'b' : 'a') + signature!.slice(1)
  expect((await api(tls.a, 'me', { Cookie: invalid })).status).toBe(401)
  expect((await api(tls.a, 'logout', first, {})).status).toBe(204)
  expect((await api(tls.a, 'refresh', first, {})).status).toBe(401)
  const old = pair(await api(tls.a, 'login', {}, credentials))
  await db.pool.query("UPDATE user_positions SET permissions='{}' WHERE user_id=$1", [worker])
  expect((await api(tls.a, 'me', old)).status).toBe(401)
  expect((await api(tls.a, 'refresh', old, {})).status).toBe(401)
  const idle = pair(await api(tls.a, 'login', {}, credentials))
  await db.pool.query("UPDATE user_sessions SET last_seen_at=now()-interval '31 minutes' WHERE token_sha256=$1", [
    digest(idle)
  ])
  expect((await api(tls.a, 'refresh', idle, {})).status).toBe(401)
})

it('POS-15-S4 assigned staff need both rights for atomic completion and discharge, even on retry', async () => {
  await db.pool.query(await readFile('tests/integration/fixtures/oc07-ready-records.sql', 'utf8'))
  const { flow, send, stamp } = await workflowClient()
  const {
    rows: [target]
  } = await db.pool.query(`
    SELECT v.id AS "visitId",v.course_id AS "courseId",a.id AS "recordId",a.recipient_id AS "recipient",
      a.version AS "recordVersion",v.version AS "visitVersion"
    FROM patients p JOIN visits v ON v.patient_id=p.id JOIN visit_work_assignments a ON a.visit_id=v.id
    WHERE p.internal_code='POS15-BOTH'`)
  const { recipient, ...reference } = target
  const initial = { ...reference, action: 'COMPLETE_RECORD', confirmed: true, discharge: true }
  const key = randomUUID()
  const read = async () =>
    (
      await db.pool.query(
        `
    SELECT c.version,c.completed_sessions,c.closure_decision,c.record_completed_at,c.record_completed_by,
      c.total_sessions,c.completed_at,c.status AS course_status,c.completed_by_user_id,
      (SELECT count(*) FROM treatment_orders o WHERE o.visit_id=v.id) AS orders,
      (SELECT count(*) FROM treatment_sessions s WHERE s.visit_id=v.id) AS sessions,
      c.discharge_recorded_at,c.discharge_recorded_by,a.status,a.version AS assignment_version,a.ended_at
    FROM treatment_courses c JOIN visits v ON v.course_id=c.id
    JOIN visit_work_assignments a ON a.visit_id=v.id WHERE a.id=$1`,
        [reference.recordId]
      )
    ).rows[0]
  const before = await read()
  expect(before).toMatchObject({
    status: 'ASSIGNED',
    completed_sessions: 1,
    record_completed_at: null,
    discharge_recorded_at: null
  })
  const change = (grants: string[]) =>
    db.pool.query("UPDATE user_positions SET permissions=$1 WHERE user_id=$2 AND position='RECORDS'", [
      grants,
      recipient
    ])
  await send(await asUser('records', 'RECORDS'), initial, 403, key)
  try {
    for (const grant of ['COMPLETE_RECORD', 'RECORD_DISCHARGE']) {
      await change([grant])
      await send(await asUser('discharge', 'RECORDS'), initial, 403, key)
    }
  } finally {
    await change(['COMPLETE_RECORD', 'RECORD_DISCHARGE'])
  }
  await send(await asUser('doctor', 'DOCTOR'), initial, 403, key)
  const checker = await asUser('discharge', 'RECORDS')
  const {
    rows: [unassigned]
  } = await db.pool.query(`
    SELECT v.id FROM visits v JOIN patients p ON p.id=v.patient_id WHERE p.internal_code='POS15-CHECK'`)
  await send(checker, { ...initial, visitId: unassigned.id }, 404, key)
  await send(checker, { ...initial, recordVersion: reference.recordVersion + 1 }, 409, key)
  await send(checker, { ...initial, courseId: randomUUID() }, 404, key)
  await send(checker, { ...initial, confirmed: false }, 422, key)
  await send(checker, { ...initial, discharge: 'true' }, 422, key)
  const queryId = randomUUID()
  await db.pool.query(
    `INSERT INTO course_record_queries(id,course_id,visit_id,requested_by,reason,signer_id)
    SELECT $1,$2,$3,$4,'Đối chiếu giấy thử',id FROM users WHERE username='doctor'`,
    [queryId, reference.courseId, reference.visitId, recipient]
  )
  const combined = { ...initial, queryId }
  await send(checker, combined, 409, key)
  expect(await read()).toEqual(before)
  await db.pool.query(
    "UPDATE course_record_queries SET reply='Đã đối chiếu',replied_at=clock_timestamp() WHERE id=$1",
    [queryId]
  )
  await send(checker, initial, 409, key)

  // A document for a different visit of this same course must not fall back to a legacy decision.
  const otherVisit = randomUUID()
  await db.pool.query(
    `INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,
      checked_in_by_user_id,intake_window_snapshot)
    SELECT $1,patient_id,course_id,1,'LEFT_WAITING',arrived_at-interval '1 day',checked_in_by_user_id,intake_window_snapshot
    FROM visits WHERE id=$2`,
    [otherVisit, reference.visitId]
  )
  await db.pool.query(
    `INSERT INTO course_closure_documents(course_id,visit_id,revision,source,outcome,decision,
    signed_by,signed_on,recorded_by) SELECT id,$1,1,'DOCTOR','COMPLETE',closure_decision,
    completed_by_user_id,(completed_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,completed_by_user_id
    FROM treatment_courses WHERE id=$2`,
    [otherVisit, reference.courseId]
  )
  await send(checker, combined, 409, key)
  expect(await read()).toEqual(before)
  await db.pool.query('DELETE FROM course_closure_documents WHERE visit_id=$1', [otherVisit])

  // Fail after the course update, while ending the assignment.
  await db.pool.query(`
    CREATE FUNCTION test_fail_record_end() RETURNS trigger LANGUAGE plpgsql AS $test$
    BEGIN
      IF NEW.status='DONE' THEN RAISE EXCEPTION 'synthetic assignment failure'; END IF;
      RETURN NEW;
    END;
    $test$;
    CREATE TRIGGER test_fail_record_end BEFORE UPDATE ON visit_work_assignments
      FOR EACH ROW EXECUTE FUNCTION test_fail_record_end()`)
  try {
    expect(await send(checker, combined, 503, key)).toEqual({ error: { code: 'UNAVAILABLE' } })
    expect(await read()).toEqual(before)
    expect((await db.pool.query('SELECT 1 FROM audit_logs WHERE entity_id=$1', [reference.visitId])).rowCount).toBe(0)
    expect((await db.pool.query('SELECT 1 FROM idempotency_keys WHERE key=$1', [key])).rowCount).toBe(0)
  } finally {
    await db.pool.query(
      'DROP TRIGGER test_fail_record_end ON visit_work_assignments; DROP FUNCTION test_fail_record_end()'
    )
  }
  const path = '/api/v1/courses/' + reference.courseId + '/issues/' + queryId + '/verify'
  const commit = () =>
    call(host.port, tls.a, path, { ...base, ...checker, 'Idempotency-Key': key }, { ...stamp, command: combined })
  const [first, retry] = await Promise.all([commit(), commit()])
  const saved = JSON.parse(first.text)
  expect(first.status, first.text).toBe(200)
  expect(retry.status, retry.text).toBe(200)
  expect(JSON.parse(retry.text)).toEqual(saved)
  expect(saved.value).toEqual({
    visitId: reference.visitId,
    verified: true,
    discharged: true,
    recordVersion: reference.recordVersion + 1
  })
  await send(checker, combined, 409)
  await send(checker, { ...combined, discharge: undefined }, 409, key)
  expect(await items(checker)).not.toContainEqual(expect.objectContaining({ patientCode: 'POS15-BOTH' }))
  await flow(checker, '/' + reference.visitId, 404)
  const after = await read()
  expect(after).toMatchObject({
    status: 'DONE',
    version: before.version + 1,
    assignment_version: reference.recordVersion + 1,
    completed_sessions: before.completed_sessions,
    closure_decision: before.closure_decision,
    total_sessions: before.total_sessions,
    completed_at: before.completed_at,
    course_status: before.course_status,
    completed_by_user_id: before.completed_by_user_id,
    orders: before.orders,
    sessions: before.sessions,
    record_completed_by: recipient,
    discharge_recorded_by: recipient
  })
  expect(after.record_completed_at).toBeInstanceOf(Date)
  expect(after.discharge_recorded_at).toEqual(after.record_completed_at)
  expect(after.ended_at.getTime()).toBeGreaterThanOrEqual(after.discharge_recorded_at.getTime())
  expect(
    (
      await db.pool.query('SELECT actor_user_id,action_code,after_state FROM audit_logs WHERE entity_id=$1', [
        reference.visitId
      ])
    ).rows
  ).toMatchObject([
    {
      actor_user_id: recipient,
      action_code: 'WEB_COMPLETE_RECORD',
      after_state: {
        id: reference.recordId,
        courseId: reference.courseId,
        version: reference.recordVersion + 1,
        status: 'DISCHARGED',
        courseVersion: before.version,
        closureRevision: null,
        closureSource: 'COURSE_DECISION'
      }
    }
  ])
  await change(['COMPLETE_RECORD'])
  try {
    await send(checker, combined, 401, key)
    await send(await asUser('discharge', 'RECORDS'), combined, 403, key)
    expect(await read()).toEqual(after)
  } finally {
    await change(['COMPLETE_RECORD', 'RECORD_DISCHARGE'])
  }
}, 30000)

it('5.24 8.18 POS-26-S2/S3 LAN-05-S5 preserves corrections and reminders across reviewed recoveries', () =>
  checkPeriodRace(uow, db.pool))
it('POS-26-S4 reads real dates, multiple visits and late backfill from PostgreSQL', () => checkTreatmentDays(uow))
it('POS-18-S5 binds receipts to a visit, revision, position and active grant', () => checkLegacyReceipts(uow, db.pool))

it('W9 and period delivery enforce active desk, field grants, recipient, immutable bytes and trusted save', async () => {
  const { target, sourceId } = await legacyTarget(db.pool)
  const key = { patientId: target.patientId, courseId: target.courseId }
  await db.pool.query(
    "UPDATE treatment_courses SET status='COMPLETED',completed_at='2025-03-08T16:30:00+07:00' WHERE id=$1",
    [key.courseId]
  )
  await db.pool.query(
    "UPDATE visits SET is_retroactive_backfill=false,intake_window_snapshot=jsonb_build_object('windowKey','W9') WHERE id=$1",
    [target.visitId]
  )
  const auth = async (position: string) => cookies(await api(tls.a, 'login', {}, { ...credentials, position }))
  let session = await auth('RECORDS')
  const post = (route: string, body: object, requestId?: string) =>
    call(
      host.port,
      tls.a,
      '/api/v1/' + route,
      { ...base, ...session, ...(requestId ? { 'Idempotency-Key': requestId } : {}) },
      body
    )
  const fields = () => post('legacy-entry/fields', target)
  const days = () => post('legacy-entry/days', {})
  expect((await days()).status).toBe(403)
  const list = () => post('record-periods/list', key)
  expect((await list()).status).toBe(403)
  const grant = async (...extra: string[]) => {
    await db.pool.query("UPDATE user_positions SET permissions=$2 WHERE user_id=$1 AND position='RECORDS'", [
      worker,
      ['ENTRY_METHOD_READ', 'ENTRY_EMPLOYEE_CONFIRM', 'ENTRY_TIME_READ', 'ENTRY_TIME_CONFIRM', 'PERIOD_LIST', ...extra]
    ])
    session = await auth('RECORDS')
  }
  await grant()
  expect((await fields()).status).toBe(403)
  expect(JSON.parse((await days()).text)).toEqual([])
  const recordId = randomUUID()
  await db.pool.query(
    "INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by) VALUES ($1,$2,'RECORDS',$3,$4)",
    [recordId, target.visitId, worker, owner]
  )
  session = await auth('DOCTOR')
  expect((await days()).status).toBe(403)
  expect((await list()).status).toBe(403)
  expect((await fields()).status).toBe(403)
  session = await auth('RECORDS')
  expect((await post('legacy-entry/days', { accountId: owner })).status).toBe(422)
  const index = await days()
  expect(index.status, index.text).toBe(200)
  expect(JSON.parse(index.text)).toEqual([{ ...target, recordId }])
  // A heartbeat can update the session between the first snapshot read and the station lock.
  const heartbeat = await db.pool.connect()
  try {
    await heartbeat.query('BEGIN')
    const updated = await heartbeat.query(
      'UPDATE user_sessions SET last_seen_at=clock_timestamp() WHERE token_sha256=$1',
      [digest(session)]
    )
    expect(updated.rowCount).toBe(1)
    const inflight = days()
    await vi.waitFor(
      async () => {
        const waiting = await db.pool.query(
          "SELECT 1 FROM pg_stat_activity WHERE application_name=$1 AND wait_event_type='Lock' AND query LIKE '%user_sessions%FOR UPDATE%'",
          [role]
        )
        expect(waiting.rowCount).toBeGreaterThan(0)
      },
      { timeout: 3000 }
    )
    await heartbeat.query('COMMIT')
    const concurrentDays = await inflight
    expect(concurrentDays.status, concurrentDays.text).toBe(200)
    expect(JSON.parse(concurrentDays.text)).toEqual([{ ...target, recordId }])
  } finally {
    await heartbeat.query('ROLLBACK')
    heartbeat.release()
  }
  const read = await fields()
  expect(read.status, read.text).toBe(200)
  const { items, epoch, configVersion } = JSON.parse(read.text)
  expect(items).toMatchObject([
    { field: 'method', canConfirm: false },
    { field: 'time', canConfirm: true }
  ])
  expect(read.text).not.toContain('CF7-T1')
  const submit = (item: { field: string; revision: string }) =>
    post(
      'legacy-entry/confirm',
      {
        ...target,
        sourceId,
        field: item.field,
        revision: item.revision,
        expectedRecoveryEpoch: epoch,
        expectedConfigVersion: configVersion,
        compared: true
      },
      randomUUID()
    )
  expect((await submit(items[0])).status).toBe(403)
  expect((await submit(items[1])).status).toBe(200)
  const row = async () => {
    const result = await list()
    expect(result.status, result.text).toBe(200)
    return JSON.parse(result.text)[0]
  }
  const first = await row()
  expect(first.canIssue).toBe(false)
  const { contentId, start, end } = first
  const id = randomUUID()
  const issue = () => post('record-periods/issue', { ...key, epoch, contentId, start, end }, id)
  expect((await issue()).status).toBe(403)
  await grant('PERIOD_ISSUE')
  expect((await issue()).status).toBe(403)
  await grant('PERIOD_ISSUE', 'PERIOD_DOWNLOAD')
  expect((await row()).canIssue).toBe(true)
  // Independent tabs may prepare the same current version before the other response arrives.
  const candidateIds = [id, randomUUID()]
  const attempts = await Promise.all(
    candidateIds.map((requestId) => post('record-periods/issue', { ...key, epoch, contentId, start, end }, requestId))
  )
  expect(attempts.map((r) => r.status).sort()).toEqual([200, 409])
  const winner = attempts.findIndex((r) => r.status === 200)
  const issued = attempts[winner]!
  const replay = () => post('record-periods/issue', { ...key, epoch, contentId, start, end }, candidateIds[winner])
  expect(attempts[1 - winner]!.headers['x-clinicflow-export']).toBeUndefined()
  expect((await post('record-periods/issue', { ...key, epoch, contentId, start, end }, randomUUID())).status).toBe(409)
  const exportId = issued.headers['x-clinicflow-export']
  const sha256 = issued.headers['x-clinicflow-sha256']
  expect((await replay()).headers['x-clinicflow-export']).toBe(exportId)
  const file = { ...key, exportId }
  const download = () => post('record-periods/download', file)
  const copy = await download()
  expect(copy.headers['x-clinicflow-sha256']).toBe(sha256)
  expect(copy.text).toBe(issued.text)
  const { rows } = await db.pool.query('SELECT payload FROM record_period_files WHERE course_id=$1', [key.courseId])
  expect(rows).toHaveLength(1)
  const entries = unzipSync(rows[0].payload)
  expect(Object.keys(entries)).toContain('xl/worksheets/sheet1.xml')
  expect((await post('record-periods/confirm', { ...file, sha256, proof: 'browser' })).status).toBe(403)
  expect(await row()).toMatchObject({
    delivery: 'AWAITING_CONFIRMATION',
    canIssue: false,
    file: { id: exportId, current: true }
  })
  // Two stations can use the same account, but only the issuing session can download its copy.
  await approveB()
  const atB = cookies(await api(tls.b, 'login', {}, { ...credentials, position: 'RECORDS' }))
  const other = (route: string, payload: object) =>
    call(
      host.port,
      tls.b,
      '/api/v1/record-periods/' + route,
      { ...base, ...atB, 'Idempotency-Key': randomUUID() },
      payload
    )
  expect(JSON.parse((await other('list', key)).text)[0].file).toBeUndefined()
  expect((await other('download', file)).status).toBe(403)
  const second = await other('issue', { ...key, epoch, contentId, start, end })
  expect(second.status).toBe(200)
  const secondId = second.headers['x-clinicflow-export']
  expect(secondId).not.toBe(exportId)
  expect(JSON.parse((await other('list', key)).text)[0].file).toEqual({ id: secondId, current: true })
  expect(await row()).toMatchObject({
    delivery: 'AWAITING_CONFIRMATION',
    canIssue: false,
    file: { id: exportId, current: true }
  })
  expect((await post('record-periods/download', { ...key, exportId: secondId })).status).toBe(403)
  expect((await download()).headers['x-clinicflow-sha256']).toBe(sha256)
  const transfer = (recipient: string) =>
    db.pool.query("UPDATE visit_work_assignments SET recipient_id=$2 WHERE visit_id=$1 AND position='RECORDS'", [
      target.visitId,
      recipient
    ])
  // A second connection commits the handoff after the snapshot has read the workbook.
  const original = PgRecordPeriods.prototype.issued
  const archive = vi.spyOn(PgRecordPeriods.prototype, 'issued').mockImplementationOnce(async function (
    this: PgRecordPeriods,
    tx,
    id
  ) {
    const stored = await original.call(this, tx, id)
    await transfer(owner)
    return stored
  })
  try {
    const denied = await download()
    expect(archive).toHaveBeenCalledOnce()
    expect(JSON.parse((await days()).text)).toEqual([])
    expect(denied.status).toBe(403)
    expect(denied.headers['x-clinicflow-export']).toBeUndefined()
    expect(denied.headers['x-clinicflow-sha256']).toBeUndefined()
    expect(denied.text).not.toContain(key.patientId)
    expect((await submit(items[1])).status).toBe(403)
    expect((await issue()).status).toBe(403)
  } finally {
    archive.mockRestore()
    await transfer(worker)
  }
  expect((await download()).text).toBe(issued.text)
  await grant('PERIOD_DOWNLOAD')
  expect((await row()).file).toBeUndefined()
  expect((await download()).status).toBe(403)
  await transfer(owner)
  expect((await list()).status).toBe(403)
  expect((await fields()).status).toBe(403)
})

it('6.21 POS-26-S3 blocks file access without a policy or after access is withdrawn', async () => {
  const { target } = await legacyTarget(db.pool)
  const key = { patientId: target.patientId, courseId: target.courseId }
  await db.pool.query(
    "UPDATE treatment_courses SET status='COMPLETED',completed_at='2025-03-08T16:30:00+07:00' WHERE id=$1",
    [key.courseId]
  )
  const route = '/api/v1/record-periods/'
  const auth = cookies(await api(tls.a, 'login', {}, { ...credentials, position: 'RECORDS' }))
  expect((await call(host.port, tls.a, route + 'list', { ...base, ...auth }, key)).status).toBe(403)
  let allowed = true,
    download = true
  const proof = randomUUID()
  const scoped = composeWebAccess(
    uow,
    config,
    { failureLimit: 5, cooldownMs: 60000, attemptsPerMinute: 15 },
    undefined,
    undefined,
    {
      async allows(_tx, actor, _station, object, op) {
        return (
          allowed &&
          actor.accountId === worker &&
          actor.position === 'RECORDS' &&
          object.patientId === key.patientId &&
          object.courseId === key.courseId &&
          (op !== 'DOWNLOAD' || download)
        )
      },
      write: async (data) => new TextEncoder().encode(JSON.stringify(data)),
      trustedPeriodSave: (input) => input.proof === proof
    }
  )
  const server = await startWebHost(config, tls.server, scoped.app)
  try {
    const login = async (position: string) =>
      cookies(await call(server.port, tls.a, path + 'login', base, { ...credentials, position }))
    const wrong = await login('DOCTOR')
    expect((await call(server.port, tls.a, route + 'list', { ...base, ...wrong }, key)).status).toBe(403)
    const user = await login('RECORDS')
    const post = (name: string, body: object, headers = {}) =>
      call(server.port, tls.a, route + name, { ...base, ...user, ...headers }, body)
    const list = async () => {
      const response = await post('list', key)
      expect(response.status, response.text).toBe(200)
      return JSON.parse(response.text)
    }
    expect((await post('list', { ...key, patientId: randomUUID() })).status).toBe(403)
    expect((await post('list', key, { 'X-CSRF-Token': '' })).status).toBe(403)
    const items = await list()
    expect(items).toMatchObject([{ status: 'FINAL', delivery: 'READY', start: '2025-03-06', end: '2025-03-08' }])
    const { epoch, contentId, start, end } = items[0]
    const input = { ...key, epoch, contentId, start, end }
    const issue = () => post('issue', input, { 'Idempotency-Key': requestId })
    const requestId = randomUUID()
    download = false
    expect((await issue()).status).toBe(403)
    download = true
    const first = await issue()
    expect(first.status, first.text).toBe(200)
    expect(first.headers['cache-control']).toBe('no-store')
    const exportId = first.headers['x-clinicflow-export']
    const sha256 = first.headers['x-clinicflow-sha256']
    expect(exportId).toBeTruthy()
    expect(JSON.parse(first.text).services).toHaveLength(1)
    const again = await issue()
    expect(again.headers['x-clinicflow-export']).toEqual(exportId)
    expect(again.text).toBe(first.text)
    const targetFile = { ...key, exportId }
    const fetchFile = () => post('download', targetFile)
    expect((await fetchFile()).text).toBe(first.text)
    expect((await list())[0].delivery).toBe('AWAITING_CONFIRMATION')
    const save = { ...targetFile, sha256, proof }
    expect((await post('confirm', { ...save, proof: 'untrusted' })).status).toBe(403)
    expect((await list())[0].delivery).toBe('AWAITING_CONFIRMATION')
    expect((await post('confirm', save)).status).toBe(204)
    expect((await list())[0].delivery).toBe('SAVED')
    allowed = false
    for (const read of [fetchFile, issue, () => post('confirm', save)]) {
      const response = await read()
      expect(response.status).toBe(403)
      expect(response.headers['x-clinicflow-export']).toBeUndefined()
      expect(response.text).not.toContain(key.patientId)
    }
    allowed = true
    await scoped.administration.revoke.execute(adminDigest, tls.a.fingerprint)
    expect((await fetchFile()).status).toBe(403)
    expect(
      (
        await db.pool.query("SELECT 1 FROM audit_logs WHERE entity_id=$1 AND action_code='RECORD_PERIOD_SAVED'", [
          key.courseId
        ])
      ).rowCount
    ).toBe(1)
  } finally {
    scoped.events.close()
    await server.close()
  }
})

it('POS-18-S5 denies W9 by default even for an authenticated records operator', async () => {
  const auth = cookies(await api(tls.a, 'login', {}, { ...credentials, position: 'RECORDS' }))
  const { target } = await legacyTarget(db.pool)
  const result = await call(host.port, tls.a, '/api/v1/legacy-entry/fields', { ...base, ...auth }, target)
  expect(result.status, result.text).toBe(403)
  expect(JSON.parse(result.text)).toEqual({ error: { code: 'FORBIDDEN' } })
})

it('POS-18-S5 HTTPS checks field, position, station, target and revision even on retries', async () => {
  const { target, sourceId } = await legacyTarget(db.pool)
  const {
    rows: [station]
  } = await db.pool.query('SELECT id FROM workstations WHERE fingerprint=$1', [tls.a.fingerprint])
  let allowed = true
  const checks: boolean[] = []
  const scoped = composeWebAccess(
    uow,
    config,
    { failureLimit: 5, cooldownMs: 60000, attemptsPerMinute: 15 },
    undefined,
    async (tx, { actor, stationId }, key, lock) => {
      expect(uow.resolve(tx)).toBeDefined()
      if (
        !allowed ||
        actor.accountId !== worker ||
        actor.position !== 'RECORDS' ||
        stationId !== station.id ||
        key.patientId !== target.patientId ||
        key.visitId !== target.visitId ||
        key.day !== target.day ||
        key.courseId !== target.courseId
      )
        return null
      checks.push(lock)
      return { readable: ['time', 'method'], confirmable: ['time'] }
    }
  )
  const publish = vi.spyOn(scoped.events, 'publish')
  const server = await startWebHost(config, tls.server, scoped.app)
  try {
    const signIn = async (peer: Peer, position: string) =>
      cookies(await call(server.port, peer, path + 'login', base, { ...credentials, position }))
    const workerAuth = await signIn(tls.a, 'RECORDS')
    const post = (route: string, body: object, headers: Record<string, string> = workerAuth, peer = tls.a) =>
      call(server.port, peer, '/api/v1/legacy-entry/' + route, { ...base, ...headers }, body)
    const list = () => post('fields', target)
    const result = await list()
    expect(result.status, result.text).toBe(200)
    expect(result.headers['cache-control']).toBe('no-store')
    expect(checks).toEqual([false])
    const { items, epoch, configVersion } = JSON.parse(result.text)
    expect(items).toMatchObject([
      { field: 'method', canConfirm: false, status: 'PENDING' },
      { field: 'time', canConfirm: true, status: 'PENDING', sourceId }
    ])
    expect(result.text).not.toContain('CF7-T1')
    expect((await post('fields', target, {})).status).toBe(401)
    expect((await post('fields', target, { Cookie: workerAuth.Cookie })).status).toBe(403)
    expect((await post('fields', target, { ...workerAuth, 'X-ClinicFlow-Viewer': randomUUID() })).status).toBe(401)
    for (const key of ['patientId', 'courseId', 'visitId', 'day']) {
      const denied = await post('fields', { ...target, [key]: key === 'day' ? '2025-03-07' : randomUUID() })
      expect(denied.status).toBe(403)
      expect(denied.text).not.toContain(sourceId)
    }
    await approveB()
    expect((await post('fields', target, await signIn(tls.b, 'RECORDS'), tls.b)).status).toBe(403)
    const input = {
      ...target,
      sourceId,
      field: 'time',
      revision: items[1].revision,
      expectedRecoveryEpoch: epoch,
      expectedConfigVersion: configVersion,
      compared: true
    }
    const headers = { ...workerAuth, 'Idempotency-Key': randomUUID() }
    const submit = (patch: object = {}) => post('confirm', { ...input, ...patch }, headers)
    for (const bad of [
      { compared: false },
      { actorId: owner },
      { value: 'test' },
      { clipboard: 'test' },
      { position: 'DOCTOR' },
      { field: 'unknown' }
    ])
      expect((await submit(bad)).status).toBe(422)
    expect((await post('confirm', input)).status).toBe(422)
    for (const bad of [{ sourceId: randomUUID() }, { field: 'employee' }, { field: 'method' }])
      expect((await submit(bad)).status).toBe(403)
    for (const bad of [
      { revision: 'obsolete' },
      { expectedRecoveryEpoch: randomUUID() },
      { expectedConfigVersion: configVersion + 1 }
    ])
      expect((await submit(bad)).status).toBe(409)
    const receipts = async () =>
      (await db.pool.query('SELECT * FROM legacy_entry_receipts WHERE visit_id=$1', [target.visitId])).rows
    expect(await receipts()).toHaveLength(0)
    publish.mockClear()
    const confirmed = await submit()
    expect(confirmed.status, confirmed.text).toBe(200)
    expect(checks.at(-1)).toBe(true)
    expect(JSON.parse(confirmed.text)).toMatchObject({
      ...target,
      sourceId,
      actorId: worker,
      position: 'RECORDS',
      field: 'time'
    })
    expect(confirmed.text).not.toContain(items[1].value)
    const retry = await submit()
    expect(retry.status).toBe(200)
    expect(JSON.parse(retry.text)).toEqual(JSON.parse(confirmed.text))
    expect(publish).toHaveBeenCalledTimes(1)
    expect(JSON.parse((await list()).text).items).toMatchObject([{ status: 'PENDING' }, { status: 'CONFIRMED' }])
    expect((await submit({ revision: 'obsolete' })).status).toBe(409)
    allowed = false
    expect((await submit()).status).toBe(403)
    expect((await list()).status).toBe(403)
    allowed = true
    const doctor = cookies(
      await call(server.port, tls.a, path + 'active-role', { ...base, ...workerAuth }, { position: 'DOCTOR' })
    )
    expect((await post('fields', target, doctor)).status).toBe(403)
    expect((await submit()).status).toBe(401)
    expect(await receipts()).toHaveLength(1)
  } finally {
    publish.mockRestore()
    scoped.events.close()
    await server.close()
  }
}, 20000)

async function pendingRecord(code: string) {
  const {
    rows: [dual]
  } = await db.pool.query("SELECT id FROM users WHERE username='doctor'")
  // Dedicated pending course, separate from the other record scenarios.
  const {
    rows: [job]
  } = await db.pool.query(
    `WITH patient AS (
      INSERT INTO patients(id,internal_code,display_name) VALUES(uuidv4(),$2,'Hồ sơ cần đối chiếu') RETURNING id
    ), course AS (
      INSERT INTO treatment_courses(id,patient_id,course_no,default_package_id,total_sessions,completed_sessions,
        status,started_at,completed_at,completed_by_user_id,closure_decision)
      SELECT uuidv4(),p.id,1,pkg.id,3,1,'COMPLETED',now()-interval '8 days',now()-interval '7 days',$1,'Căn cứ mẫu'
      FROM patient p CROSS JOIN service_packages pkg WHERE pkg.code='PKG_M' RETURNING id,patient_id
    ), arrival AS (
      INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,checked_in_by_user_id,
        intake_window_snapshot,counted_in_course,course_counted_at)
      SELECT uuidv4(),patient_id,id,1,'COMPLETED',now()-interval '7 days 1 hour',$1,'{"windowKey":"POS30"}',true,now()-interval '7 days'
      FROM course RETURNING id,course_id
    ), work AS (
      INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by)
      SELECT uuidv4(),v.id,'RECORDS',u.id,$1 FROM arrival v JOIN users u ON u.username='records' RETURNING *
    ) INSERT INTO course_record_queries(id,course_id,visit_id,requested_by,reason,signer_id)
      SELECT uuidv4(),v.course_id,v.id,w.recipient_id,'Thiếu căn cứ mẫu',$1 FROM work w JOIN arrival v ON v.id=w.visit_id
      RETURNING *`,
    [dual.id, code]
  )
  return { dual, job }
}

it('POS-30-S1 concurrent record desk handover retains pending queries and never leaves work unassigned', async () => {
  const {
    rows: [doctor]
  } = await db.pool.query("SELECT id FROM users WHERE username='doctor2'")
  const { dual, job } = await pendingRecord('POS30-01')
  const state = await uow.run((tx) => new PgSettings(uow.resolve).read(tx, false))
  const pending = async () =>
    (
      await db.pool.query<{ id: string; visitId: string; version: number; recipientId: string }>(`
    SELECT id,visit_id AS "visitId",version,recipient_id AS "recipientId" FROM visit_work_assignments
    WHERE position='RECORDS' AND ended_at IS NULL ORDER BY visit_id`)
    ).rows
  const before = await pending()
  const confirmed = before.map((row) => ({ ...row, recipientId: doctor.id }))
  const input = { expectedRecoveryEpoch: state.epoch, expectedConfigVersion: state.version, confirmed }
  const handover = (list: typeof confirmed, hash = adminDigest) =>
    uow.run((tx) => web.administration.recordDesk.stage(tx, hash, { ...input, confirmed: list }))
  const logs = async () =>
    (
      await db.pool.query(
        `SELECT actor_user_id,before_state,after_state FROM audit_logs
    WHERE entity_id=$1 AND action_code='TRANSFER_RECORD'`,
        [job.visit_id]
      )
    ).rows
  await expect(handover(confirmed, secrets.digest(randomUUID()))).rejects.toThrow('UNAUTHENTICATED')
  await expect(
    uow.run((tx) =>
      web.administration.recordDesk.stage(tx, adminDigest, { ...input, expectedConfigVersion: state.version + 1 })
    )
  ).rejects.toThrow('STALE_REVISION')
  await expect(handover([...confirmed, confirmed[0]!])).rejects.toThrow('RECORD_RECIPIENT_REQUIRED')
  await expect(handover(confirmed.filter((r) => r.visitId !== job.visit_id))).rejects.toThrow(
    'RECORD_RECIPIENT_REQUIRED'
  )
  // doctor has COMPLETE_RECORD at RECORDS, but cannot borrow it at DOCTOR.
  await expect(handover(confirmed.map((r) => ({ ...r, recipientId: dual.id })))).rejects.toThrow(
    'RECORD_RECIPIENT_REQUIRED'
  )
  const permission = async (enable: boolean) =>
    db.pool.query(
      `UPDATE user_positions SET permissions=CASE WHEN $2 THEN
    array_append(permissions,'COMPLETE_RECORD') ELSE array_remove(permissions,'COMPLETE_RECORD') END
    WHERE user_id=$1 AND position='DOCTOR'`,
      [doctor.id, enable]
    )
  await permission(true)
  await permission(false)
  await expect(handover(confirmed)).rejects.toThrow('RECORD_RECIPIENT_REQUIRED')
  expect(await pending()).toEqual(before)
  expect(await logs()).toEqual([])
  await permission(true)
  await expect(
    uow.run(async (tx) => {
      expect(await web.administration.recordDesk.stage(tx, adminDigest, input)).toBe(before.length)
      throw new Error('settings write failed')
    })
  ).rejects.toThrow('settings write failed')
  expect(await pending()).toEqual(before)
  expect(await logs()).toEqual([])
  const attempt = () => handover(confirmed).catch((error: Error) => error.message)
  const result = await raceVisit(job.visit_id, attempt, attempt)
  expect(result).toEqual(expect.arrayContaining([before.length, 'STALE_REVISION']))
  await expect(handover(confirmed)).rejects.toThrow('STALE_REVISION')
  const after = await pending()
  expect(after.map((r) => r.visitId)).toEqual(before.map((r) => r.visitId))
  expect(after.every((r) => r.recipientId === doctor.id)).toBe(true)
  expect(await logs()).toMatchObject([
    {
      actor_user_id: owner,
      before_state: { recipientId: job.requested_by },
      after_state: { recipientId: doctor.id, position: 'DOCTOR' }
    }
  ])
  expect((await db.pool.query('SELECT * FROM course_record_queries WHERE visit_id=$1', [job.visit_id])).rows).toEqual([
    job
  ])
  expect(
    (
      await db.pool.query('SELECT record_completed_at,discharge_recorded_at FROM treatment_courses WHERE id=$1', [
        job.course_id
      ])
    ).rows
  ).toEqual([{ record_completed_at: null, discharge_recorded_at: null }])
}, 15000)

it('4.41 locks the exact backlog, rechecks the current position and never grants discharge on reassignment', async () => {
  await pendingRecord('POS30-02')
  const desk = web.administration.recordDesk
  const grant = (who: string, on: boolean) =>
    db.pool.query(
      `UPDATE user_positions SET permissions=CASE WHEN $2
    THEN array_append(array_remove(permissions,'COMPLETE_RECORD'),'COMPLETE_RECORD')
    ELSE array_remove(permissions,'COMPLETE_RECORD') END WHERE position='DOCTOR' AND user_id=(SELECT id FROM users WHERE username=$1)`,
      [who, on]
    )
  await grant('doctor', true)
  await grant('doctor2', true)
  const {
    rows: [user]
  } = await db.pool.query("SELECT id FROM users WHERE username='doctor'")
  const preview = await desk.preview(adminDigest)
  expect(preview.targets.map((t) => t.id)).toContain(user.id)
  const confirmed = preview.pending.map(({ id, visitId, version }) => ({ id, visitId, version, recipientId: user.id }))
  const job = preview.pending.find((j) => j.code === 'POS30-02')!
  const input = {
    expectedRecoveryEpoch: preview.epoch,
    expectedConfigVersion: preview.version,
    dedicated: false,
    confirmed
  }
  await expect(desk.change(adminDigest, randomUUID(), { ...input, confirmed: confirmed.slice(1) })).rejects.toThrow(
    'RECORD_RECIPIENT_REQUIRED'
  )
  await grant('doctor', false)
  await expect(desk.change(adminDigest, randomUUID(), input)).rejects.toThrow('RECORD_RECIPIENT_REQUIRED')
  expect((await desk.preview(adminDigest)).pending).toEqual(preview.pending)
  await grant('doctor', true)
  const key = randomUUID()
  const result = await desk.change(adminDigest, key, input)
  expect(result.changed).toBe(true)
  expect(await desk.change(adminDigest, key, input)).toEqual({ changed: false, receipt: result.receipt })
  await expect(desk.change(adminDigest, randomUUID(), input)).rejects.toThrow('STALE_REVISION')
  const { flow, send } = await workflowClient()
  const hasJob = async (who: string, position = 'DOCTOR') =>
    (await items(await asUser(who, position))).find((j) => j.patientCode === job.code)
  expect(await hasJob('doctor', 'RECORDS')).toBeUndefined()
  // W5: a RECORDS grant is independent of the doctor's rights. A confirm-only
  // grant cannot even list a delivery. A period reader sees no clinical details.
  const asRecords = async (permissions: string[]) => {
    await db.pool.query("UPDATE user_positions SET permissions=$2 WHERE user_id=$1 AND position='RECORDS'", [
      user.id,
      permissions
    ])
    return asUser('doctor', 'RECORDS')
  }
  const hidden = await asRecords(['ENTRY_METHOD_CONFIRM'])
  expect((await items(hidden)).find((j) => j.patientCode === job.code)).toBeUndefined()
  await flow(hidden, '/' + job.visitId, 404)
  const readOnly = await asRecords(['ENTRY_METHOD_READ'])
  const empty = await flow(readOnly, '/' + job.visitId)
  expect(empty).toMatchObject({ deliveryOnly: true })
  for (const field of ['legacyTargets', 'periodTarget', 'recordHistory', 'query'])
    expect(empty).not.toHaveProperty(field)
  const receiving = await asRecords(['PERIOD_LIST', 'COMPLETE_RECORD'])
  const delivery = (await items(receiving)).find((j) => j.patientCode === job.code)!
  expect(delivery).toMatchObject({ kind: 'RECORD', next: 'Chuyển dữ liệu' })
  expect(delivery).not.toHaveProperty('pending')
  expect((await list(receiving, '/' + delivery.id + '/summary')).status).toBe(404)
  const narrow = await flow(receiving, '/' + job.visitId)
  expect(narrow).toMatchObject({
    deliveryOnly: true,
    recordId: delivery.id,
    periodTarget: { courseId: narrow.courseId }
  })
  for (const field of ['recordHistory', 'query', 'legacyTargets', 'decision', 'closure', 'mayCompleteRecord'])
    expect(narrow).not.toHaveProperty(field)
  await send(
    receiving,
    {
      action: 'COMPLETE_RECORD',
      visitId: job.visitId,
      visitVersion: narrow.visitVersion,
      courseId: narrow.courseId,
      recordId: delivery.id,
      recordVersion: narrow.recordVersion,
      confirmed: true
    },
    404
  )
  const revoked = await asRecords(['COMPLETE_RECORD'])
  await flow(revoked, '/' + job.visitId, 404)
  expect((await items(revoked)).find((j) => j.patientCode === job.code)).toBeUndefined()
  expect(await hasJob('doctor2')).toBeUndefined()
  await flow(await asUser('doctor2', 'DOCTOR'), '/' + job.visitId, 404)
  expect(await hasJob('doctor')).toMatchObject({ kind: 'RECORD', pending: 'RECORD' })
  expect(await flow(await asUser('doctor', 'DOCTOR'), '/' + job.visitId)).toMatchObject({
    mayCompleteRecord: true,
    mayRecordDischarge: false,
    verified: false,
    discharged: false
  })
  await grant('doctor', false)
  expect(await hasJob('doctor')).toBeUndefined()
  const stranded = await desk.preview(adminDigest)
  expect(stranded.pending.every((j) => j.missing)).toBe(true)
  const substitute = stranded.current.find((target) => target.id !== user.id)!
  const replace = {
    dedicated: false,
    expectedRecoveryEpoch: stranded.epoch,
    expectedConfigVersion: stranded.version,
    confirmed: stranded.pending.map(({ visitId, id, version }) => ({
      visitId,
      id,
      version,
      recipientId: substitute.id
    }))
  }
  await grant('doctor', true)
  await expect(desk.change(adminDigest, randomUUID(), replace)).rejects.toThrow('STALE_REVISION')
  await grant('doctor', false)
  expect((await desk.change(adminDigest, randomUUID(), replace)).changed).toBe(true)
  await grant('doctor', true)
  expect(await hasJob('doctor')).toBeUndefined()
  const transferred = await asRecords(['PERIOD_LIST'])
  expect((await items(transferred)).find((j) => j.patientCode === job.code)).toBeUndefined()
  await flow(transferred, '/' + job.visitId, 404)
  await asRecords(['COMPLETE_RECORD'])
  const after = await desk.preview(adminDigest)
  expect(after.dedicated).toBe(false)
  expect(after.pending).toHaveLength(confirmed.length)
  await desk.change(adminDigest, randomUUID(), {
    expectedRecoveryEpoch: after.epoch,
    expectedConfigVersion: after.version,
    dedicated: true,
    confirmed: after.pending.map(({ visitId, id, version }) => ({
      visitId,
      id,
      version,
      recipientId: after.targets[0]!.id
    }))
  })
  expect(await hasJob('doctor')).toBeUndefined()
  expect((await desk.preview(adminDigest)).dedicated).toBe(true)
}, 20000)

it('POS-24-S6 mTLS grants only the current paper operation, checks evidence at write and prevents duplicate visits', async () => {
  const patientId = randomUUID(),
    courseId = randomUUID()
  const account = async (username: string, position: string) => {
    const headers = await asUser(username, position)
    const { id } = JSON.parse((await api(tls.a, 'me', headers)).text)
    expect(id).toBeTruthy()
    return (route: string, body?: object, key = randomUUID()) =>
      call(
        host.port,
        tls.a,
        '/api/v1/intake/paper/' + route,
        { ...base, ...headers, 'X-ClinicFlow-Viewer': id, 'Idempotency-Key': key },
        body
      )
  }
  const old = await account('staff', 'RECORDS')
  expect((await old('print')).status).toBe(403)
  await db.pool.query("INSERT INTO patients(id,internal_code,display_name) VALUES($1,'PM-01','Hồ sơ thử riêng')", [
    patientId
  ])
  await db.pool.query(
    "INSERT INTO treatment_courses(id,patient_id,course_no,status,default_package_id,total_sessions,started_at) SELECT $1,$2,1,'ACTIVE',id,10,'2025-11-30' FROM service_packages WHERE code='PKG_M'",
    [courseId, patientId]
  )
  await db.pool.query(
    "UPDATE user_positions SET permissions=permissions||ARRAY['PAPER_PREVIEW','PAPER_VERIFY'] WHERE position='DOCTOR' AND user_id=$1",
    [worker]
  )
  await db.pool.query(
    "UPDATE user_positions SET permissions=permissions||ARRAY['PAPER_PRINT','PAPER_PREVIEW','PAPER_CONFIRM'] WHERE position='RECORDS' AND user_id=$1",
    [worker]
  )
  const previous = (await db.pool.query('SELECT history_import_enabled FROM clinic_operational_state')).rows[0]
    .history_import_enabled
  await db.pool.query('UPDATE clinic_operational_state SET history_import_enabled=false')
  try {
    const doctor = await account('staff', 'DOCTOR')
    const visit = {
      patientId,
      courseId,
      reference: 'PG19',
      diagnosis: 'DEMO-01',
      sourceRef: 'Chứng từ thử',
      originalConfirmer: 'Người xác nhận thử',
      outcome: 'Hoàn tất',
      items: [
        {
          method: 'MASSAGE',
          start: '2025-12-01T08:00',
          end: '2025-12-01T08:30',
          outcome: 'Hoàn tất',
          people: [{ code: 'CF7-T2', role: 'Trực tiếp' }]
        }
      ]
    }
    const read = async (req: ReturnType<typeof doctor>) => {
      const r = await req
      expect(r.status, r.text).toBe(200)
      expect(r.headers['cache-control']).toContain('no-store')
      return JSON.parse(r.text)
    }
    const command = (
      view: {
        epoch: string
        configVersion: number
        groups: { token: string; group: string; courses: { packageId: string }[] }[]
      },
      verify = false
    ) => {
      const g = view.groups[0]!
      const mapping = {
        employeeId: employee,
        steps: [],
        data: [{ row: 0, id: g.courses[0]!.packageId, status: 'ACTIVE', courseId }]
      }
      return {
        op: verify ? 'verify' : 'confirm',
        visit,
        reason: 'Phiếu thử',
        expectedRecoveryEpoch: view.epoch,
        expectedConfigVersion: view.configVersion,
        decisions: [{ token: g.token, group: g.group, acknowledgeOverrun: false, ...(verify ? { mapping } : {}) }]
      }
    }
    expect((await doctor('print')).status).toBe(403)
    expect((await doctor('confirm', {})).status).toBe(403)
    const preview = { op: 'preview', visit }
    const first = await read(doctor('preview', preview))
    expect(first.groups[0].problems).toEqual([])
    expect(first.reviewers).toMatchObject([{ id: employee }])
    const spoof = command(first, true)
    spoof.decisions[0]!.mapping!.employeeId = randomUUID()
    expect((await doctor('verify', spoof)).status).toBe(403)
    expect((await read(doctor('verify', command(first, true)))).results[0].status).toBe('VERIFIED')
    const records = await account('staff', 'RECORDS')
    expect((await read(records('print'))).format).toBe('A4')
    expect((await records('verify', {})).status).toBe(403)
    expect((await read(records('confirm', command(first)))).results[0].status).toBe('STALE_PREVIEW')
    const next = await read(records('preview', preview))
    expect(next.reviewers).toEqual([])
    const body = command(next)
    const key = randomUUID()
    for (let i = 0; i < 2; i++) expect((await read(records('confirm', body, key))).results[0].status).toBe('IMPORTED')
    expect((await read(records('preview', preview))).groups[0].pending).toBe(0)
    await db.pool.query(
      "UPDATE user_positions SET permissions=array_remove(permissions,'PAPER_CONFIRM') WHERE user_id=$1 AND position='RECORDS'",
      [worker]
    )
    expect([401, 403]).toContain((await records('confirm', body, key)).status)
    expect(
      (
        await db.pool.query('SELECT count(*)::int n FROM visits WHERE course_id=$1 AND is_retroactive_backfill', [
          courseId
        ])
      ).rows[0].n
    ).toBe(1)
    expect(
      (
        await db.pool.query("SELECT after_state FROM audit_logs WHERE entity_id=$1 AND action_code='PAPER_IMPORTED'", [
          patientId
        ])
      ).rows
    ).toMatchObject([{ after_state: { approvedBy: worker, position: 'RECORDS', dates: ['2025-12-01'] } }])
  } finally {
    await db.pool.query('UPDATE clinic_operational_state SET history_import_enabled=$1', [previous])
  }
}, 20000)
