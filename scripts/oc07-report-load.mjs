// LAN-06-S3 · one local sample with real HTTP, two isolated Chrome profiles and 18 API clients.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { startLocalWeb } from './web.mjs'
import { sandbox } from './demo/database.mjs'
import { reportReference, seedReportSample } from './demo/report-sample.mjs'
import { lookupAfterLoad } from './demo/lookup-after-load.mjs'
import { seedReportHistory } from './demo/report-archive.mjs'

const small = process.argv.includes('--small')
const maintain = process.argv.includes('--maintained')
assert.ok(!(small && maintain), 'Use 100000 rows to compare lookup plans')
const size = small ? 120 : 100000
const repeat = small ? 1 : 20
const dir = process.env.CLINICFLOW_SHOTS
const timings = new Map()
const faults = []
const started = new Date().toISOString()
let peak = 0

function observe(name, start) {
  const duration = performance.now() - start
  if (!timings.has(name)) timings.set(name, [])
  timings.get(name).push(duration)
  peak = Math.max(peak, process.memoryUsage.rss())
}
function summarize(list) {
  const ordered = list.toSorted((a, b) => a - b)
  const at = (p) => Math.round(ordered[Math.ceil(ordered.length * p) - 1] * 100) / 100
  return { samples: list.length, p50: at(0.5), p95: at(0.95), max: at(1) }
}
function validate(kind, data, reference) {
  if (kind === 'daily') {
    assert.equal(data.rowCount, 121)
    assert.equal(data.completedPatients, 120)
    assert.equal(data.completedExecutions, 121)
    assert.equal(
      data.contributions.reduce((n, entry) => n + entry.completed, 0),
      122
    )
    assert.equal(
      data.contributions.reduce((n, entry) => n + entry.backfill, 0),
      119
    )
    assert.equal(data.revision, reference.board)
  } else if (kind === 'discharges') {
    assert.equal(data.summary.discharged, 119)
    assert.equal(data.summary.waiting, 1)
    assert.equal(data.more, true)
  } else if (kind === 'detail') {
    assert.equal(data.course.courseId, reference.course)
    assert.equal(data.executions.length, 2)
    assert.equal(data.executions.flatMap((row) => row.staff).length, 3)
    return
  } else if (kind === 'kpi') {
    assert.equal(data.revision, reference.board)
    assert.ok(data.live.beds.active > 0)
    return
  } else throw Error('Unexpected report')
  assert.equal(data.rows.length, 50)
  assert.ok(data.rows.every((r) => r.patientCode === 'CF7-12' || /^R1-\d{6}$/.test(r.patientCode)))
}

async function client(site, datasetId, username, sessions) {
  const headers = {
    Origin: site.origin,
    'Content-Type': 'application/json',
    'X-ClinicFlow-Protocol': '1',
    'X-ClinicFlow-Dataset': datasetId
  }
  async function api(path, body) {
    const response = await fetch(site.origin + '/api/v1/' + path, {
      headers,
      method: body ? 'POST' : 'GET',
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
      redirect: 'error'
    })
    assert.equal(response.status, 200, path.split('?')[0] + ' HTTP ' + response.status)
    if (path.startsWith('reports/')) assert.match(response.headers.get('cache-control') ?? '', /no-store/)
    const json = await response.json()
    if (path === 'auth/login') {
      headers.Cookie = response.headers
        .getSetCookie()
        .map((c) => c.split(';')[0])
        .join('; ')
      assert.ok(headers.Cookie && json.csrfToken)
      sessions.add(headers.Cookie)
      headers['X-CSRF-Token'] = json.csrfToken
    }
    return json
  }
  await api('auth/login', { username, password: site.password })
  return api
}

async function station(browser, site, mobile) {
  const context = await browser.newContext({
    baseURL: site.origin,
    hasTouch: mobile,
    reducedMotion: mobile ? 'reduce' : 'no-preference',
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }
  })
  const page = await context.newPage()
  page.setDefaultTimeout(30000)
  page.on('pageerror', (error) => faults.push(error.name))
  page.on('response', (r) => {
    if (r.status() >= 400) faults.push(r.status())
  })
  await page.goto('/login')
  await page.locator('[name=username]').fill(mobile ? 'leader' : 'owner')
  await page.locator('[name=password]').fill(site.password)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.waitForURL('/board')
  await page.goto('/reports/kpis')
  await page.getByRole('button', { name: /^Cơ cấu(?: và mô phỏng)?$/ }).waitFor()
  return { page, mobile }
}

async function exercise({ page, mobile }, tab, reference, stage, workers) {
  const form = mobile ? 'mobile' : 'desktop'
  await page.bringToFront()
  const nav = page.getByRole('navigation', { name: 'Báo cáo tại quầy' })
  const select = nav.getByLabel('Loại báo cáo')
  const label = tab === 'daily' ? 'Báo cáo ngày' : 'Bệnh nhân ra viện'
  const link = nav.getByRole('link', { name: label, exact: true })
  const compact = await select.isVisible()
  await (compact ? select : link).waitFor()
  const target = page.locator('main[data-report="' + tab + '"]')
  const path = reference.paths[tab].split('?')[0]
  const response = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/' + path)
  const ui = async () => {
    const start = performance.now()
    if (compact) await select.selectOption(tab)
    else if (mobile) await link.tap()
    else await link.click()
    const reply = await response
    assert.equal(reply.status(), 200)
    await target.locator('tbody tr').first().waitFor()
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    )
    observe(stage + '.ui.' + form + '.' + tab, start)
    const data = await reply.json()
    validate(tab, data, reference)
    // Match the rendered first page with all 50 identifiers from this response, in order.
    const codes = await target.locator('tbody tr td:first-child small').allTextContents()
    assert.equal(codes.length, data.rows.length)
    assert.ok(codes.every((code, i) => code.includes(data.rows[i].patientCode)))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    if (tab === 'daily') {
      const totals = await target.getByRole('group', { name: 'Kết quả theo ngày kết thúc thủ thuật' }).innerText()
      assert.match(totals, /120\s+Bệnh nhân/)
      assert.match(totals, /121\s+Thủ thuật/)
    }
  }
  const batch = await Promise.allSettled([ui(), ...workers.map((fn) => fn())])
  for (const result of batch) if (result.status === 'rejected') throw result.reason
  assert.deepEqual(faults, [])
  if (dir && stage === 'first') await page.screenshot({ path: join(dir, tab + '-' + form + '.png') })
}

let db, browser
const site = await startLocalWeb({
  port: 0,
  dispatch: true,
  createDb: async () => {
    db = await sandbox()
    return db
  }
})
try {
  const { course, today } = await seedReportSample(db.pool)
  const { paths } = await reportReference(db.pool, course, today)
  const reference = {
    course,
    paths: { daily: paths.day, discharges: paths.list, kpi: paths.kpi, detail: paths.detail }
  }
  console.info('Preparing report sample', size)
  await seedReportHistory(db.pool, size, today)
  const lookupPlans = maintain ? await lookupAfterLoad(db.pool) : undefined
  const snapshot = async () =>
    (
      await db.pool.query(
        `SELECT board_revision::text AS board,config_version,
       (SELECT count(*) FROM visits) AS visits,(SELECT count(*) FROM treatment_orders) AS orders,
       (SELECT count(*) FROM treatment_sessions) AS sessions,(SELECT count(*) FROM resource_reservations) AS holds
     FROM clinic_operational_state WHERE id=1`
      )
    ).rows[0]
  const sessions = new Set()
  const staff = []
  const roles = ['reception', 'dispatch', 'doctor', 'guide', 'tech2', 'records']
  for (let index = 0; index < 18; index++) {
    const name = index < 16 ? roles[index % 6] : index === 16 ? 'owner' : 'leader'
    staff.push({ name, api: await client(site, db.datasetId, name, sessions) })
  }
  assert.equal(sessions.size, 18)
  if (dir) await mkdir(dir, { recursive: true })
  browser = await chromium.launch({ channel: 'chrome', headless: !process.argv.includes('--headed') })
  const screens = [await station(browser, site, false), await station(browser, site, true)]
  const before = await snapshot()
  const activeSessions = await db.pool.query('SELECT count(*)::int AS n FROM user_sessions WHERE revoked_at IS NULL')
  assert.ok(activeSessions.rows[0].n >= 20)
  assert.ok(Number(before.visits) >= size)
  assert.ok(Number(before.sessions) >= size)
  reference.board = before.board
  const browserName = browser.version()
  console.info('Ready', browserName, '18 HTTP + 2 Chrome')
  const {
    rows: [{ bytes }]
  } = await db.pool.query(
    "SELECT sum(pg_total_relation_size(oid))::bigint AS bytes FROM pg_class WHERE relnamespace=current_schema()::regnamespace AND relkind='r'"
  )
  const measurementStart = performance.now()
  const cpuStart = process.cpuUsage()
  for (let round = 0; round <= repeat; round++) {
    const stage = round ? 'repeat' : 'first'
    for (const screen of screens) {
      const background = screens.find((s) => s !== screen).page
      for (const tab of ['daily', 'discharges']) {
        const workers = staff.map(({ name, api }, index) => async () => {
          const start = performance.now()
          if (name === 'owner' || name === 'leader') {
            const kind = name === 'owner' ? tab : tab === 'daily' ? 'detail' : 'kpi'
            const data = await api(reference.paths[kind])
            observe(stage + '.http.' + kind, start)
            validate(kind, data, reference)
          } else if (name === 'reception') {
            const term = 'R1-' + String(2 + index + round).padStart(6, '0')
            const found = await api('patients/lookup', { term })
            observe(stage + '.http.search', start)
            assert.equal(found.length, 1)
            assert.equal(found[0].internalCode, term)
          } else if (name === 'dispatch') {
            const { plan, visits } = await api('flow')
            observe(stage + '.http.plan', start)
            assert.ok(plan && visits.length)
            const proposed = [...plan.immediate, ...plan.future]
            assert.ok(proposed.length || plan.skipped.length)
            assert.equal(new Set(proposed.map((p) => p.visit)).size, proposed.length)
          } else {
            const data = await api('worklist')
            observe(stage + '.http.worklist', start)
            assert.equal(data.position, name === 'tech2' ? 'TECHNICIAN' : name.toUpperCase())
          }
        })
        workers.push(async () => {
          const start = performance.now()
          const reply = await background.request.get('/api/v1/' + reference.paths[tab])
          assert.equal(reply.status(), 200)
          const body = await reply.json()
          observe(stage + '.background.' + tab, start)
          validate(tab, body, reference)
          await reply.dispose()
        })
        await exercise(screen, tab, reference, stage, workers)
      }
    }
    console.info('Round', round, 'OK')
  }
  const measuredMs = Math.round(performance.now() - measurementStart)
  const cpu = process.cpuUsage(cpuStart)
  assert.deepEqual(await snapshot(), before)
  assert.deepEqual(faults, [])
  const samples = Object.fromEntries([...timings].map(([key, list]) => [key, summarize(list)]))
  const count = (type) =>
    Object.entries(samples)
      .filter(([key]) => key.split('.')[1] === type)
      .reduce((n, [, s]) => n + s.samples, 0)
  const batches = 4 * (repeat + 1)
  assert.equal(count('http'), 18 * batches)
  assert.equal(count('background'), batches)
  assert.equal(count('ui'), batches)
  const report = {
    scope: 'local-synthetic-only',
    started,
    finished: new Date().toISOString(),
    browserName,
    records: size,
    lookupPlans,
    reportPatients: 120,
    completed: 121,
    employeeContributions: 122,
    apiClients: 18,
    browserContexts: 2,
    positions: 6,
    first: 1,
    repeat,
    measuredMs,
    nodeCpuMs: Math.round((cpu.user + cpu.system) / 1000),
    schemaBytes: Number(bytes),
    batches,
    httpSamples: count('http'),
    browserBackgroundSamples: count('background'),
    uiSamples: count('ui'),
    errors: 0,
    peakNodeRssMiB: Math.ceil(peak / 2 ** 20),
    samples
  }
  if (dir) await writeFile(join(dir, 'metrics.json'), JSON.stringify(report, null, 2) + '\n')
  console.info(JSON.stringify(report))
} finally {
  try {
    await browser?.close()
  } finally {
    await site.close()
  }
}
