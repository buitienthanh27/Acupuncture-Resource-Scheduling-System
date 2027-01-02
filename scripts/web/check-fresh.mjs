import assert from 'node:assert/strict'
import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'
import { launchBrowser } from '../demo/browser.mjs'
import { Pool } from 'pg'
import { isolatedTrialDatabase } from '../demo/trial-database.mjs'
import { call, certificates, hostConfig } from '../../tests/web-certificates.ts'
import * as tools from './install-fresh.mjs'
import { approve } from './site.mjs'
import { rehearseKit } from './check-kit.mjs'
import { serveStationHost } from './uat.mjs'
const { newInstallation, installation } = tools

test('Fresh host needs a separate HTTPS origin, two identities and the exact migration batch', () => {
  const cfg = newInstallation(hostConfig.origin)
  const pin = 'a'.repeat(64)
  const kit = { migrationBatch: cfg.migrationBatch, kind: 'rehearsal', clean: false }
  approve(kit, pin, cfg, null)
  const site = newInstallation('https://clinic.example.org')
  assert.throws(() => approve(kit, pin, site, null), /NOT_APPROVED/)
  const candidate = { ...kit, kind: 'candidate', clean: true, baseRevision: 'b'.repeat(40) }
  const decision = {
    manifest: pin,
    datasetId: site.datasetId,
    epoch: site.epoch,
    origin: site.origin,
    revision: candidate.baseRevision,
    g6: 'GO',
    approvedBy: 'synthetic',
    deploymentAuthorization: 'synthetic'
  }
  approve(candidate, pin, site, decision)
  for (const patch of [
    { epoch: randomUUID() },
    { datasetId: randomUUID() },
    { manifest: 'other' },
    { revision: 'old' },
    { origin: cfg.origin },
    { g6: 'pending' },
    { approvedBy: '' },
    { deploymentAuthorization: '' }
  ])
    assert.throws(() => approve(candidate, pin, site, { ...decision, ...patch }), /NOT_APPROVED/)
  assert.throws(() => approve({ ...candidate, clean: false }, pin, site, decision), /NOT_APPROVED/)
  for (const origin of [
    'https://uat.clinic.test',
    'https://www.shbagents.site',
    'https://127.0.0.1',
    'http://clinic.test',
    'https://clinic.test:18444',
    'https://clinic.test/phong-kham',
    'https://bad@clinic.test'
  ]) {
    assert.throws(() => newInstallation(origin))
  }
  for (const patch of [{ epoch: cfg.datasetId }, { migrationBatch: 'other' }, { password: 'unexpected' }])
    assert.equal(installation.safeParse({ ...cfg, ...patch }).success, false)
})

test('Cold install on a dedicated empty cluster, handover, station enrollment and HTTPS restart', async () => {
  const cluster = await isolatedTrialDatabase({ emptyCluster: true })
  try {
    const index = process.argv.indexOf('--archive')
    if (index !== -1) return await rehearseKit(process.argv[index + 1], (api) => coldStart(cluster, api))
    await coldStart(cluster, { ...tools, serveStationHost })
  } finally {
    await cluster.close()
  }
})

async function coldStart(cluster, { installFresh, checkRuntime, operator, serveStationHost }) {
  const base = {
    host: '127.0.0.1',
    port: cluster.port,
    user: cluster.user,
    password: cluster.password,
    database: 'postgres'
  }
  const root = new Pool(base)
  const installer = new Pool({ ...base, database: 'clinicflow', user: 'clinicflow_install', password: randomUUID() })
  const runtime = new Pool({
    ...base,
    database: 'clinicflow',
    user: 'clinicflow_web',
    password: randomUUID(),
    options: '-c search_path=clinicflow,public',
    max: 8
  })
  const cfg = newInstallation(hostConfig.origin)
  const provision = () =>
    execFileSync(
      join(cluster.bin, process.platform === 'win32' ? 'psql.exe' : 'psql'),
      [
        '-X',
        '-w',
        '-h',
        base.host,
        '-p',
        String(base.port),
        '-U',
        base.user,
        '-d',
        base.database,
        '-f',
        'deploy/production/prepare.sql'
      ],
      { stdio: 'pipe', windowsHide: true, env: { ...process.env, PGPASSWORD: base.password } }
    )
  let host
  try {
    await assert.rejects(installFresh(root, cfg), /NEW_DATABASE_REQUIRED|does not exist/)
    provision()
    assert.throws(provision)
    // This temporary cluster uses SCRAM over loopback. The real service uses local peer accounts.
    for (const {
      options: { user, password }
    } of [installer, runtime]) {
      assert.match(password, /^[a-f0-9-]{36}$/)
      await root.query(`ALTER ROLE ${user} PASSWORD '${password}'`)
    }
    await assert.rejects(installFresh(runtime, cfg), /NEW_DATABASE_REQUIRED/)
    // Force a failure AFTER 010 by blocking creation of the audit table.
    const privileged = new Pool({ ...base, database: 'clinicflow' })
    try {
      await privileged.query(`CREATE FUNCTION public.stop_install() RETURNS event_trigger LANGUAGE plpgsql AS $$
        BEGIN IF to_regclass('clinicflow.clinic_operational_state') IS NOT NULL THEN
        RAISE EXCEPTION 'injected failure'; END IF; END $$;
        CREATE EVENT TRIGGER fail_install ON ddl_command_start WHEN TAG IN ('CREATE TABLE')
        EXECUTE FUNCTION public.stop_install()`)
      await assert.rejects(installFresh(installer, cfg), /injected failure/)
      assert.equal((await privileged.query("SELECT 1 FROM pg_namespace WHERE nspname='clinicflow'")).rowCount, 0)
      await privileged.query('DROP EVENT TRIGGER fail_install; DROP FUNCTION public.stop_install()')
    } finally {
      await privileged.end()
    }
    const stats = await installFresh(installer, cfg)
    assert.deepEqual(stats, { tables: 62, empty: true })
    await assert.rejects(installFresh(installer, newInstallation(cfg.origin)), /NEW_DATABASE_REQUIRED/)
    await assert.rejects(checkRuntime(installer, cfg), /DATABASE_REFUSED/)
    await assert.rejects(checkRuntime(runtime, { ...cfg, epoch: randomUUID() }), /BINDING_REFUSED/)
    await checkRuntime(runtime, cfg)
    await assert.rejects(runtime.query('SELECT * FROM patient_identity_images'), { code: '42501' })
    await assert.rejects(runtime.query('DELETE FROM audit_logs'), { code: '42501' })
    const tls = await certificates()
    const start = () => serveStationHost(runtime, cfg, tls.server, tls.a, 0)
    await assert.rejects(start(), /PROBE_FAILED/)
    const credentials = { username: 'operator-test', password: randomUUID() }
    const admin = (action, options = {}) => operator(runtime, cfg, credentials, { action, ...options })
    await assert.rejects(admin('register', { certificate: tls.a.cert }))
    const owner = await admin('owner', { displayName: 'Chủ thử' })
    assert.ok(owner.recoveryCode)
    await assert.rejects(admin('owner', { displayName: 'Khác' }), { code: 'ALREADY_INITIALIZED' })
    await assert.rejects(admin('register', { certificate: tls.a.ca }), /INVALID_STATION_CERT/)
    await admin('register', { certificate: tls.a.cert })
    const profile = {
      username: 'intake-test',
      displayName: 'Quầy thử',
      employeeId: null,
      roles: [],
      grants: [{ position: 'RECEPTION', medicalStaff: false, templateId: null, templateVersion: null, permissions: [] }]
    }
    await assert.rejects(
      admin('account', { profile: { ...profile, grants: [{ ...profile.grants[0], permissions: ['MEASURE'] }] } })
    )
    const resource = async (kind, data, reason) => ({
      kind,
      key: randomUUID(),
      request: { ...(await admin('version')), data, reason }
    })
    const create = (profile) => admin('resource', { profile })
    const bed = await resource(
      'bed',
      { code: 'B01', name: 'Giường thử', zone: 'MAIN', kind: 'TREATMENT_BED', sortOrder: 1 },
      'Cài thử'
    )
    await assert.rejects(create(bed), { code: 'INVALID_DATA' })
    assert.ok((await create(await resource('room', { code: 'MAIN', name: 'Phòng thử', notes: '' }, 'Cài thử'))).id)
    const stale = await resource('bed', { ...bed.request.data, code: 'B02' }, 'Cài thử')
    const validBed = await resource('bed', bed.request.data, 'Cài thử')
    const saved = await create(validBed)
    assert.ok(saved.id)
    assert.deepEqual(await create(validBed), saved)
    await assert.rejects(create(stale))
    assert.equal((await runtime.query('SELECT 1 FROM beds')).rowCount, 1)
    const machine = await resource(
      'machine',
      { code: 'M01', name: 'Máy thử', device: 'DEVICE', mobility: 'PORTABLE_POOL' },
      'Cài thử'
    )
    const device = await create(machine)
    assert.ok(device.id)
    await assert.rejects(
      create(
        await resource(
          'mount',
          { bedId: saved.id, expectedVersion: saved.version, remove: null, install: device.id },
          'Máy di động'
        )
      ),
      { code: 'INVALID_ASSIGNMENT' }
    )
    const fixed = await create(
      await resource('machine', { ...machine.request.data, code: 'M02', mobility: 'FIXED_TO_STATION' }, 'Máy cố định')
    )
    await exerciseSetup(admin, create, resource, saved, fixed)
    const principals = []
    const grantFor = (position, employeeId) => ({
      ...profile,
      username: 'test-' + position.toLowerCase(),
      employeeId,
      grants: [{ ...profile.grants[0], position }]
    })
    await assert.rejects(admin('account', { profile: grantFor('DOCTOR', null) }), { code: 'INVALID_EMPLOYEE_LINK' })
    for (const position of ['DOCTOR', 'GUIDE', 'TECHNICIAN', 'DISPATCH', 'RECORDS']) {
      const employeeId = ['DISPATCH', 'RECORDS'].includes(position)
        ? null
        : (
            await create(
              await resource('employee', {
                code: 'TEST_' + position,
                name: 'Thử ' + position,
                jobTitle: 'Thử nghiệm',
                canExamine: position === 'DOCTOR',
                canTreat: position === 'TECHNICIAN'
              })
            )
          ).id
      const user = grantFor(position, employeeId)
      const issued = await admin('account', { profile: user })
      principals.push({ position, username: user.username, password: issued.temporaryPassword })
    }
    assert.equal((await runtime.query("SELECT 1 FROM employees WHERE duty_status='OFF_DUTY'")).rowCount, 3)
    const staff = (await admin('catalog')).employees
    const tech = staff.find((row) => row.code === 'TEST_TECHNICIAN')
    const procedure = (await admin('catalog')).definitions.procedures[0]
    const skill = {
      id: tech.id,
      expectedVersion: tech.version,
      procedureId: procedure.procedureId,
      start: '2026-01-01T00:00:00+07:00',
      end: null,
      skills: ['DIRECT']
    }
    const write = async (kind, data) => create(await resource(kind, data, 'Căn cứ giả'))
    await assert.rejects(write('qualifications', { ...skill, procedureId: procedure.id }))
    const qualified = await write('qualifications', skill)
    await assert.rejects(write('limit', { id: tech.id, expectedVersion: tech.version, limit: 1 }), {
      code: 'STALE_REVISION'
    })
    const updated = await write('limit', { id: tech.id, expectedVersion: qualified.version, limit: 1 })
    const on = await write('duty', { id: tech.id, expectedVersion: updated.version, targetStatus: 'ON_DUTY' })
    assert.equal((await admin('catalog')).employees.find((row) => row.id === tech.id).duty, 'ON_DUTY')
    await write('duty', { id: tech.id, expectedVersion: on.version, targetStatus: 'OFF_DUTY' })
    const { temporaryPassword } = await admin('account', { profile })
    assert.ok(temporaryPassword)
    host = await start()
    assert.equal((await call(host.port, tls.a, '/login')).status, 200)
    assert.equal((await call(host.port, tls.b, '/login')).status, 403)
    const headers = { 'X-ClinicFlow-Dataset': cfg.datasetId, 'X-ClinicFlow-Protocol': '1' }
    const login = await call(host.port, tls.a, '/api/v1/auth/login', headers, {
      position: 'RECEPTION',
      username: profile.username,
      password: temporaryPassword
    })
    assert.equal(login.status, 200)
    const temporary = JSON.parse(login.text)
    assert.equal(temporary.requiresPasswordChange, true)
    assert.equal(temporary.position, undefined)
    const session = (res) => ({
      ...headers,
      Cookie: res.headers['set-cookie'][0].split(';')[0],
      'X-CSRF-Token': JSON.parse(res.text).csrfToken
    })
    const limited = session(login)
    const request = (path, auth, body) => call(host.port, tls.a, '/api/v1/' + path, auth, body)
    const me = JSON.parse((await request('auth/me', limited)).text)
    assert.equal(me.requiresPasswordChange, true)
    assert.deepEqual(me.roles, [])
    assert.deepEqual(me.positions, [])
    assert.equal(me.position, undefined)
    assert.equal((await request('worklist', limited)).status, 403)
    assert.equal((await request('flow', limited)).status, 403)
    assert.equal((await request('auth/active-role', limited, { position: 'RECEPTION' })).status, 403)
    const password = randomUUID()
    const change = { current: temporaryPassword, password }
    assert.equal((await request('auth/change-password', { ...limited, 'X-CSRF-Token': 'wrong' }, change)).status, 403)
    assert.equal((await request('auth/change-password', limited, { current: 'wrong', password })).status, 403)
    assert.equal((await request('auth/change-password', limited, { current: temporaryPassword, password })).status, 204)
    assert.equal((await request('auth/me', limited)).status, 401)
    const refresh = login.headers['set-cookie'].find((c) => c.startsWith('__Host-clinicflow-refresh=')).split(';')[0]
    assert.equal((await request('auth/refresh', { ...limited, Cookie: refresh }, {})).status, 401)
    assert.equal((await runtime.query("SELECT 1 FROM audit_logs WHERE action_code='PASSWORD_CHANGED'")).rowCount, 1)
    const signIn = (pw) => request('auth/login', headers, { username: profile.username, password: pw })
    assert.equal((await signIn(temporaryPassword)).status, 401)
    const active = await signIn(password)
    assert.equal(active.status, 200)
    assert.equal(JSON.parse((await request('auth/me', session(active))).text).position, 'RECEPTION')
    assert.equal((await request('worklist', session(active))).status, 200)
    for (const person of principals) {
      const limitedLogin = await request('auth/login', headers, person)
      assert.equal(limitedLogin.status, 200, person.position)
      const freshPassword = randomUUID()
      assert.equal(
        (
          await request('auth/change-password', session(limitedLogin), {
            current: person.password,
            password: freshPassword
          })
        ).status,
        204
      )
      const fullLogin = await request('auth/login', headers, { ...person, password: freshPassword })
      assert.equal(fullLogin.status, 200)
      const identity = JSON.parse((await request('auth/me', session(fullLogin))).text)
      assert.deepEqual(identity.positions, [person.position])
      assert.equal((await request('worklist', session(fullLogin))).status, 200, person.position)
    }
    assert.equal((await runtime.query("SELECT 1 FROM employees WHERE duty_status='OFF_DUTY'")).rowCount, 3)
    assert.equal((await runtime.query('SELECT 1 FROM user_positions WHERE cardinality(permissions)>0')).rowCount, 0)
    await host.close()
    host = await start()
    assert.equal((await call(host.port, tls.a, '/login')).status, 200)
    const short = await admin('account', { profile: { ...profile, username: 'expired-test' } })
    const dbChange = async (seconds) =>
      installer.query(
        'UPDATE clinicflow.users SET temporary_password_expires_at=clock_timestamp()+make_interval(secs=>$1) WHERE id=$2',
        [seconds, short.id]
      )
    await dbChange(90)
    const temporaryLogin = () =>
      request('auth/login', headers, { username: 'expired-test', password: short.temporaryPassword })
    const nearExpiry = await temporaryLogin()
    assert.equal(nearExpiry.status, 200)
    assert.ok(JSON.parse(nearExpiry.text).expires <= Date.now() + 90000)
    await dbChange(-1)
    assert.equal((await request('auth/me', session(nearExpiry))).status, 401)
    assert.equal((await temporaryLogin()).status, 401)
    const another = await admin('account', { profile: { ...profile, username: 'exit-test' } })
    const exit = await request('auth/login', headers, { username: 'exit-test', password: another.temporaryPassword })
    assert.equal(exit.status, 200)
    assert.equal((await request('auth/logout', session(exit), {})).status, 204)
    assert.equal((await request('auth/me', session(exit))).status, 401)
    if (process.argv.includes('--headed')) {
      const pc = await admin('account', { profile: { ...profile, username: 'pc-test' } })
      await host.close()
      await exerciseBrowser(runtime, cfg, tls, host.port, pc.temporaryPassword)
      host = await start()
    }
    await admin('revoke', { certificate: tls.a.cert })
    assert.equal((await call(host.port, tls.a, '/login')).status, 403)
    assert.equal((await runtime.query("SELECT 1 FROM audit_logs WHERE action_code='OWNER_INITIALIZED'")).rowCount, 1)
    assert.equal((await runtime.query('SELECT 1 FROM users')).rowCount, process.argv.includes('--headed') ? 10 : 9)
    assert.equal((await runtime.query('SELECT 1 FROM patients')).rowCount, 0)
    assert.equal((await runtime.query('SELECT 1 FROM visits')).rowCount, 0)
  } finally {
    await host?.close()
    await Promise.all([root.end(), installer.end(), runtime.end()])
  }
}

async function exerciseSetup(admin, create, resource, bed, machine) {
  const write = async (kind, data) => create(await resource(kind, data, 'Thử cấu hình ban đầu'))
  const view = () => admin('catalog')
  const start = await view()
  assert.equal(start.schedule.accepting, false)
  assert.equal(start.definitions.procedures.length, 0)
  const mount = { bedId: bed.id, expectedVersion: bed.version, remove: null, install: machine.id }
  await assert.rejects(write('mount', { ...mount, install: randomUUID() }))
  await write('mount', mount)
  await write('bed', { code: 'DESK', name: 'Bàn thử', zone: 'MAIN', kind: 'EXAM_DESK', sortOrder: 2 })
  // Keep today's windows unchanged even when this check runs during clinic hours.
  const nextDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(
    start.schedule.now + 86400000
  )
  const calendar = {
    timezone: 'Asia/Ho_Chi_Minh',
    transferHoldMinutes: 4,
    cutoffBeforeEndMinutes: 20,
    windows: start.schedule.calendar.windows,
    exceptions: [
      {
        date: nextDate,
        windows: [
          { code: 'AM', start: '07:00', end: '11:40' },
          { code: 'PM', start: '13:00', end: '17:00' }
        ]
      }
    ]
  }
  const expectedVersion = start.schedule.version
  await assert.rejects(
    write('calendar', {
      expectedVersion,
      calendar: { ...calendar, windows: [...calendar.windows, { code: 'X', start: '08:00', end: '10:00' }] }
    }),
    { code: 'INVALID_WINDOW' }
  )
  await write('calendar', { expectedVersion, calendar })
  await assert.rejects(write('calendar', { expectedVersion, calendar }), { code: 'STALE_REVISION' })
  await write('preferences', {
    tieBreakMode: 'BALANCE_LOAD',
    waitAlertBypasses: 3,
    waitAlertMinutes: 25,
    overdueReminderMinutes: 3
  })
  const group = await write('group', { code: 'G1', name: 'Nhóm thử', notes: '' })
  await write('detail', { groupId: group.id, code: 'G1_D1', name: 'Chi tiết thử', notes: '' })
  const approve = async (family, code, data) => {
    const draft = await write('draft', { family, definition: { code, data } })
    assert.equal(draft.status, 'DRAFT')
    const signed = {
      family,
      code,
      id: draft.id,
      rowVersion: draft.rowVersion,
      replaces: null,
      approver: 'Người duyệt thử',
      affected: []
    }
    if (family === 'procedures') {
      await assert.rejects(write('approve', { ...signed, approver: '' }))
      await assert.rejects(write('approve', { ...signed, rowVersion: draft.rowVersion + 1 }), {
        code: 'STALE_REVISION'
      })
      assert.equal((await view()).definitions.procedures[0].status, 'DRAFT')
    }
    const approved = await write('approve', signed)
    assert.equal(approved.status, 'ACTIVE')
    return approved
  }
  const procedure = await approve('procedures', 'PROC1', {
    name: 'Thủ thuật thử',
    totalMinutes: 15,
    requiredDeviceType: null,
    steps: [{ stepOrder: 1, stepKind: 'DIRECT', durationMinutes: 15, allowCloseoutHandoff: false }]
  })
  assert.notEqual(procedure.id, procedure.procedureId)
  const diagnosis = await approve('diagnosis-codes', 'CODE1', { name: 'Mã thử' })
  await approve('policies', 'DEFAULT', {
    exam: 10,
    between: 1,
    cleanup: 5,
    transition: 1,
    move: 3,
    budgetMs: 200,
    horizon: 120,
    candidates: 10,
    uses: 8,
    returnDays: 5,
    reviewAfter: 21
  })
  await approve('packages', 'PKG1', { name: 'Gói thử', defaultSessions: 5, procedureIds: [procedure.procedureId] })
  const template = {
    fields: ['Mẫu thử'],
    notes: '',
    sessions: 5,
    procedures: [procedure.id],
    diagnoses: [diagnosis.id]
  }
  await assert.rejects(
    write('publish', {
      id: group.id,
      version: group.version,
      template: { ...template, procedures: [procedure.procedureId] }
    })
  )
  await write('publish', { id: group.id, version: group.version, template })
  const ready = await view()
  assert.equal(ready.schedule.accepting, false)
  assert.equal(ready.schedule.calendar.transferHoldMinutes, 4)
  assert.deepEqual(ready.schedule.calendar.exceptions, calendar.exceptions)
  assert.equal(ready.schedule.preferences.waitAlertMinutes, 25)
  assert.equal(ready.machines.find((m) => m.id === machine.id).location, bed.id)
  assert.equal(ready.details[0].groupId, group.id)
  assert.equal(ready.templates.length, 1)
  assert.deepEqual(ready.definitions.packages[0].data.procedureIds, [procedure.procedureId])
}

// Local test CA only. The HTTPS probe above independently checks the chain and the station.
async function exerciseBrowser(pool, cfg, tls, port, temporary) {
  const origin = 'https://localhost:' + port
  const server = await tls.issue('localhost')
  const host = await serveStationHost(pool, { ...cfg, origin }, server, tls.a, port)
  let browser
  try {
    browser = await launchBrowser()
    const page = await browser.newPage({
      viewport: { width: 1366, height: 768 },
      ignoreHTTPSErrors: true,
      clientCertificates: [{ origin, cert: Buffer.from(tls.a.cert), key: Buffer.from(tls.a.key) }]
    })
    const folder = 'tmp/oc07-813-825/first-login'
    await mkdir(folder, { recursive: true })
    const snap = async (name) => page.screenshot({ path: join(folder, name + '.png'), animations: 'disabled' })
    page.setDefaultTimeout(12500)
    const submit = () => page.locator('form button[type=submit]').click()
    const enter = async (password) => {
      await page.locator('[name=username]').fill('pc-test')
      await page.locator('[name=password]').fill(password)
      await submit()
    }
    await page.goto(origin + '/login')
    await enter(temporary)
    await page.waitForURL('**/change-password')
    await page.reload()
    await page.locator('[name=current]').waitFor()
    await snap('desktop')
    await page.setViewportSize({ width: 390, height: 844 })
    await snap('mobile')
    const next = randomUUID()
    await page.locator('[name=current]').fill(temporary)
    await page.locator('[name=password]').fill(next)
    await page.locator('[name=repeat]').fill(next)
    await submit()
    await page.waitForURL('**/login')
    await page.getByText(/Đã đổi mật khẩu/).waitFor()
    await snap('changed')
    await Promise.all([page.waitForResponse((r) => r.url() === origin + '/api/v1/worklist' && r.ok()), enter(next)])
    await page.waitForURL('**/worklist')
    await page.locator('main').first().waitFor()
    await snap('reception')
  } finally {
    await browser?.close()
    await host.close()
  }
}
