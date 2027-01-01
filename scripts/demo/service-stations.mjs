import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { unzipSync, strFromU8 } from 'fflate'
import { request } from 'playwright-core'
import { PgUnitOfWork } from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import { composeServiceCapture } from '../../dist/backend/bootstrap/service-capture.js'

const url = '/api/v1/'
const values = 'reports/services'
const select = (page, name) => page.getByRole('button', { name, exact: true })
async function ok(promise, status = 200) {
  const r = await promise
  if (r.status() !== status)
    throw Error(r.url() + ' expected ' + status + ' received ' + r.status() + ' ' + (await r.text()).slice(0, 180))
  return r
}
async function denied(response, code) {
  const r = await ok(response, code)
  assert.equal(r.headers()['x-export-id'], undefined)
  assert.doesNotMatch(r.headers()['content-type'], /spreadsheet|octet-stream/)
  assert.doesNotMatch(await r.text(), /amountVnd|knownVnd|CF7-|Người bệnh|employeeId|sha256|deltaVnd/)
}
async function station(page, origin, account, pool) {
  const client = page.request
  const get = async (path) => (await ok(client.get(url + path))).json()
  const { csrfToken } = await get('auth/me')
  const {
    rows: [{ id }]
  } = await pool.query('SELECT id FROM users WHERE username=$1', [account])
  const headers = { Origin: origin, 'X-CSRF-Token': csrfToken, 'X-ClinicFlow-Viewer': id }
  const post = (path, data) => client.post(url + path, { data, headers })
  const configure = async (patch) => {
    const { epoch, version, qr, drafts, history, simulation, days, basis, pendingDrafts, services, allocation } =
      await get('system/settings')
    await ok(
      client.patch(url + 'system/settings', {
        headers,
        data: {
          epoch,
          version,
          qr,
          drafts,
          history,
          simulation,
          days,
          basis,
          pendingDrafts,
          services,
          allocation,
          ...patch
        }
      })
    )
  }
  return { page, client, account, post, get, configure, headers }
}

async function login(browser, demo, account, width, height) {
  const view = await browser.newPage({ baseURL: demo.origin, viewport: { width, height }, locale: 'vi-VN' })
  view.setDefaultTimeout(10000)
  await view.goto('/login')
  await view.fill('[name=username]', account)
  await view.fill('[name=password]', demo.password)
  await select(view, 'Đăng nhập').click()
  await view.waitForURL((u) => !u.pathname.endsWith('/login'))
  return view
}

// This schema belongs to a single test. Hold the last ledger read after authorization,
// then commit the switch on A before B can complete its repeatable-read snapshot.
async function changeWhileExporting(pool, exportFile, change, status = 403, gate = 'service_value_changes') {
  const blocker = await pool.connect()
  let pending
  try {
    await blocker.query('BEGIN')
    await blocker.query("SET LOCAL lock_timeout='3s'")
    // Block only the name lookup during a price correction. The writer needs service_value_changes.
    await blocker.query(
      gate === 'machines'
        ? 'LOCK TABLE machines IN ACCESS EXCLUSIVE MODE'
        : 'LOCK TABLE service_value_changes IN ACCESS EXCLUSIVE MODE'
    )
    pending = exportFile()
    for (let n = 0; n < 125; n++) {
      const {
        rows: [{ waiting }]
      } = await blocker.query(
        `SELECT EXISTS (SELECT FROM pg_locks WHERE relation=$1::regclass AND NOT granted AND mode='AccessShareLock') AS waiting`,
        [gate]
      )
      if (waiting) {
        await change()
        return
      }
      await sleep(20)
    }
    throw Error('No report read queued before delivery')
  } finally {
    await blocker.query('ROLLBACK')
    blocker.release()
    if (pending) await denied(pending, status)
  }
}

async function checkFile(pool, station, range, view) {
  const { report, snapshotId, revision } = view
  const res = await ok(station.post(values + '/export', { ...range, snapshotId }))
  const bytes = await res.body()
  const id = res.headers()['x-export-id']
  assert.equal(res.headers()['x-report-revision'], revision)
  assert.equal(res.headers()['x-report-snapshot'], snapshotId)
  const { rows } = await pool.query(
    `SELECT u.username,a.after_state AS receipt,e.saved_at,e.revision AS period,e.sha256
 FROM service_value_exports e JOIN users u ON u.id=e.actor
 JOIN audit_logs a ON a.entity_id=e.id::text AND a.actor_user_id=e.actor AND a.action_code='SERVICE_VALUE_EXPORT_ISSUED'
 WHERE e.id=$1`,
    [id]
  )
  assert.equal(rows.length, 1)
  const { receipt, username, saved_at, period, sha256 } = rows[0]
  assert.equal(username, station.account)
  assert.equal(saved_at, null)
  assert.equal(receipt.sha256, createHash('sha256').update(bytes).digest('hex'))
  assert.equal(sha256, receipt.sha256)
  assert.equal(receipt.snapshotId, snapshotId)
  assert.equal(receipt.revision, revision)
  assert.equal(receipt.complete, true)
  assert.equal(receipt.allocation, !!report.people)
  assert.match(receipt.settingsRevision, /^\d+$/)
  const zip = unzipSync(bytes)
  const names = [...strFromU8(zip['xl/workbook.xml']).matchAll(/<sheet name="([^"]+)"/g)].map((m) => m[1])
  const labels = [
    'Tổng quan',
    'Theo ngày',
    'Theo thủ thuật',
    ...(report.people ? ['Theo nhân viên'] : []),
    'Chi tiết thực hiện',
    'Thiếu đơn giá',
    'Lịch sử điều chỉnh'
  ]
  assert.deepEqual(names, labels)
  // Read only this synthetic workbook, with simple fixture labels and amounts.
  const sheets = Object.fromEntries(
    names.map((name, k) => {
      const xml = strFromU8(zip['xl/worksheets/sheet' + (k + 1) + '.xml'])
      if (!report.people) assert.doesNotMatch(xml, /CF7-T|Người được phân bổ|Người tham gia|Chưa phân bổ/)
      return [
        name,
        [...xml.matchAll(/<row [^>]*>(.*?)<\/row>/gs)]
          .slice(1)
          .map((row) =>
            [...row[1].matchAll(/<c [^>]*?\/>|<c [^>]*>(.*?)<\/c>/gs)].map((c) => (c[1] ?? '').replace(/<[^>]*>/g, ''))
          )
      ]
    })
  )
  assert.match(strFromU8(zip['xl/worksheets/sheet1.xml']), />Số dòng</)
  const numbers = (t) => [t.count, t.priced, t.missing, t.knownVnd].map(String)
  assert.deepEqual(
    sheets['Tổng quan'].map((r) => r.slice(3, 7)),
    [report.totals, report.byKind.EXAM, report.byKind.PROCEDURE, report.byKind.MACHINE].map(numbers)
  )
  assert.deepEqual(
    sheets['Theo ngày'],
    report.days.map((x) => [x.day, ...numbers(x.totals)])
  )
  assert.deepEqual(
    sheets['Theo thủ thuật'],
    report.methods.map((x) => [x.service, ...numbers(x.totals)])
  )
  if (report.people) {
    assert.equal(sheets['Tổng quan'][0][7], report.unassignedVnd)
    assert.deepEqual(
      sheets['Theo nhân viên'],
      report.people.map((x) => [x.employeeId, x.examVnd, x.procedureVnd, x.totalVnd])
    )
  }
  assert.deepEqual(
    sheets['Chi tiết thực hiện'],
    report.details.map((x) => [
      x.day,
      x.service,
      x.id,
      x.amountVnd ?? '',
      ...(report.people ? [x.people.join(', '), x.recipients.join(', ')] : [])
    ])
  )
  assert.deepEqual(
    sheets['Thiếu đơn giá'],
    report.details.filter((x) => x.amountVnd === null).map((x) => [x.day, x.service, x.id])
  )
  assert.deepEqual(
    sheets['Lịch sử điều chỉnh'],
    report.changes.map((x) => [x.day, x.service, x.beforeVnd ?? '', x.afterVnd, x.actor, x.reason ?? ''])
  )
  return {
    account: username,
    revision,
    settings: receipt.settingsRevision,
    period,
    snapshotId,
    sha256,
    sheets: names.length,
    total: report.totals.knownVnd
  }
}

async function captureOnce(pool, sessionId, ids) {
  const db = new PgUnitOfWork(pool)
  const capture = composeServiceCapture(db.resolve)
  await db.run(async (tx) => {
    for (let i = 0; i < 2; i++) await capture(tx, { kind: 'PROCEDURE', sessionId, ids })
    await db.resolve(tx).query('UPDATE clinic_operational_state SET board_revision=board_revision+1 WHERE id=1')
  })
}

// CF7-08 already has an electro-acupuncture order. Create closed phase evidence in the disposable schema.
async function captureMachine(pool, configurePrice, included = false) {
  const {
    rows: [item]
  } = await pool.query(`SELECT o.id AS ord,v.id AS visit,p.id AS method,
 (o.ordered_items->0->>'procedureVersionId')::uuid AS version,(o.ordered_items->0->>'orderItemId')::uuid AS item,
 (SELECT id FROM beds WHERE code='G01') AS bed,(SELECT id FROM machines WHERE code='M01') AS machine,
 (SELECT id FROM employees WHERE code='CF7-T1') AS first,(SELECT id FROM employees WHERE code='CF7-T2') AS second,
 (SELECT id FROM users WHERE username='owner') AS actor,uuidv4() AS session,uuidv4() AS execution
 FROM treatment_orders o JOIN visits v ON v.id=o.visit_id JOIN patients t ON t.id=v.patient_id
 JOIN procedures p ON p.id=(o.ordered_items->0->>'procedureId')::uuid WHERE t.internal_code='CF7-08' AND p.code='ELECTRO_ACUPUNCTURE'`)
  assert.ok(item)
  const start = Date.now() - 1800000
  const at = (n) => start + n * 60000
  await configurePrice('PROCEDURE', item.method, '90000')
  if (included) {
    // First independent price starts during the pause, after the first actual use.
    await configurePrice('MACHINE', item.machine, '17000', 0, at(16))
  } else {
    await configurePrice('MACHINE', item.machine, '12000')
    await configurePrice('MACHINE', item.machine, '17000', 1, Date.now() + 86400000)
  }
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query(
      `INSERT INTO treatment_sessions(id,visit_id,order_id,bed_id,primary_employee_id,policy_id,dispatch_source,
 status,planned_start_at,planned_treatment_end_at,planned_bed_release_at,actual_started_at,actual_treatment_end_at,treatment_outcome)
 SELECT $1,$2,$3,$4,$5,id,'RECOMMENDED_APPROVED','COMPLETED',$6,$7,$8,$6,$7,'NORMAL' FROM scheduling_policies WHERE is_active`,
      [
        item.session,
        item.visit,
        item.ord,
        item.bed,
        item.first,
        new Date(start),
        new Date(start + 1680000),
        new Date(start + 1800000)
      ]
    )
    const segment = (kind, from, to, employeeId) => ({
      id: randomUUID(),
      actorId: item.actor,
      source: 'Web test',
      kind,
      start: at(from),
      end: at(to),
      machineId: item.machine,
      employeeId
    })
    const steps = [
      ['SETUP_DIRECT', 0, 5, [segment('DIRECT', 0, 5, item.first)]],
      [
        'MACHINE_RUN',
        5,
        26,
        [
          segment('MACHINE_RUN', 5, 15),
          segment('MONITOR', 5, 15, item.first),
          segment('PAUSE', 15, 16),
          segment('MACHINE_RUN', 16, 26),
          segment('MONITOR', 16, 26, item.second)
        ]
      ],
      ['CLOSEOUT', 26, 28, [segment('DIRECT', 26, 28, item.second)]]
    ]
    for (const [i, [kind, from, to, segments]] of steps.entries()) {
      await client.query(
        `INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,method_snapshot,
 procedure_execution_id,order_item_id,sequence_no,step_kind,assigned_employee_id,monitor_employee_id,machine_id,
 planned_range,status,actual_started_at,actual_ended_at,confirmed_by_user_id,effective_segments)
 VALUES(uuidv4(),$1,$2,$3,'{"name":"Điện châm"}',$4,$5,$6,$7,$8,$9,$10,tstzrange($11,$12,'[)'),'COMPLETED',$11,$12,$13,$14)`,
        [
          item.session,
          item.method,
          item.version,
          item.execution,
          item.item,
          i + 1,
          kind,
          i === 1 ? null : i === 0 ? item.first : item.second,
          i === 1 ? item.second : null,
          item.machine,
          new Date(at(from)),
          new Date(at(to)),
          item.actor,
          JSON.stringify(segments)
        ]
      )
    }
    await client.query("UPDATE visits SET status='COMPLETED',counted_in_course=true,course_counted_at=$2 WHERE id=$1", [
      item.visit,
      new Date(at(28))
    ])
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
  await captureOnce(pool, item.session, [item.execution])
  const { rows } = await pool.query(
    `SELECT basis->'source'->'machines' AS uses FROM service_value_entries WHERE source_id=$1`,
    [item.execution]
  )
  assert.equal(rows.length, 1)
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(at(28))
  const evidence = { day, execution: item.execution, method: item.method, session: item.session, uses: rows[0].uses }
  if (included) {
    assert.deepEqual(rows[0].uses, [])
    return evidence
  }
  assert.equal(rows[0].uses.length, 1)
  const { machineId, actualStart, amountVnd, version } = rows[0].uses[0]
  assert.deepEqual(
    { machineId, actualStart, amountVnd, version },
    { machineId: item.machine, actualStart: at(5), amountVnd: '12000', version: 1 }
  )
  return evidence
}

async function openPeriod(page, from, to) {
  await page.bringToFront()
  await page.goto('/reports/services')
  await select(page, 'Từng lần').waitFor()
  for (const [name, date] of [
    ['Từ ngày', from],
    ['Đến ngày', to]
  ]) {
    const field = page.getByRole('textbox', { name })
    await field.fill(date.split('-').reverse().join('/'))
    await field.press('Tab')
  }
  await select(page, 'Xem kỳ').click()
}

async function verifyDailyExecution(s, machine, shot, label) {
  const { day, execution } = machine
  const data = await s.get('reports/daily-executions?date=' + day)
  const rows = data.rows.filter((r) => r.procedureExecutionId === execution)
  assert.equal(rows.length, 1)
  const [row] = rows
  assert.equal(row.patientCode, 'CF7-08')
  assert.equal(row.methodCode, 'ELECTRO_ACUPUNCTURE')
  assert.deepEqual(row.staff.map((e) => e.employeeCode).sort(), ['CF7-T1', 'CF7-T2'])
  const { page } = s
  await page.bringToFront()
  await page.goto('/reports/daily?date=' + day)
  const line = page.getByRole('row').filter({ hasText: 'CF7-08' })
  await line.waitFor()
  assert.equal(await line.count(), 1)
  await line.locator('summary').filter({ hasText: '2 nhân viên' }).click()
  const text = await line.innerText()
  for (const code of ['CF7-T1', 'CF7-T2']) assert.ok(text.includes(code))
  assert.doesNotMatch(text, /₫|Máy · M01/)
  await line.scrollIntoViewIfNeeded()
  await shot(s, label)
  return data.rows
}

export async function checkIncludedMachine({ pool, browser, demo, shot }) {
  const page = await login(browser, demo, 'owner', 1440, 900)
  try {
    const a = await station(page, demo.origin, 'owner', pool)
    const configure = (kind, target, amountVnd, version = 0, from = Date.now() - 86400000) =>
      ok(a.post('prices/configure', { type: 'RATE', kind, target, version, from, amountVnd }), 204)
    const machine = await captureMachine(pool, configure, true)
    const { day } = machine
    const range = { from: day, to: day }
    const read = () => a.get(values + '?' + new URLSearchParams(range))
    const view = await read()
    const { report: r } = view
    assert.equal(r.byKind.MACHINE.count, 0)
    assert.equal(r.byKind.EXAM.count, 0)
    assert.equal(r.byKind.PROCEDURE.count, 1)
    assert.equal(r.totals.knownVnd, '90000')
    assert.equal(r.unassignedVnd, '0')
    assert.equal(r.details.length, 1)
    assert.equal(r.details[0].id, machine.execution)
    assert.equal(r.details[0].people.length, 2)
    assert.equal(
      r.people.reduce((sum, v) => sum + Number(v.totalVnd), 0),
      90000
    )
    const first = await checkFile(pool, a, range, view)
    await captureOnce(pool, machine.session, [machine.execution])
    const repeat = await read()
    assert.deepEqual(repeat.report, r)
    assert.equal((await checkFile(pool, a, range, repeat)).period, first.period)
    await verifyDailyExecution(a, machine, shot, 'included-daily')
    await openPeriod(page, day, day)
    await page.getByText('1 / 1 dòng', { exact: true }).waitFor()
    await page.getByText('Máy có giá riêng · 0', { exact: true }).waitFor()
    await page.getByText('90.000 ₫', { exact: true }).first().waitFor()
    await shot(a, 'included-total')
    await select(page, 'Từng lần').click()
    const line = page.locator('article table tbody tr')
    await line.waitFor()
    assert.equal(await line.count(), 1)
    assert.match(await line.innerText(), /CF7-T1/)
    assert.match(await line.innerText(), /CF7-T2/)
    await shot(a, 'included-detail')
    await select(page, 'Nhân viên').click()
    await page.locator('article table tbody tr').first().waitFor()
    await shot(a, 'included-staff')
    console.log('POS-31-S1 · one execution, two staff, no extra charge on restart, two verified workbooks OK')
  } finally {
    await page.close()
  }
}

export async function checkServiceStations({ pool, browser, demo, page, source, today, shot }) {
  const admin = await login(browser, demo, 'admin', 1024, 768)
  const issues = []
  admin.on('pageerror', (e) => issues.push(e.message))
  const receipts = []
  let delayed
  try {
    const a = await station(page, demo.origin, 'owner', pool)
    const b = await station(admin, demo.origin, 'admin', pool)
    const range = { from: today, to: today }
    const midnight = Date.parse(today + 'T00:00+07:00')
    const load = (s, r = range) => s.get(values + '?' + new URLSearchParams(r))
    const configurePrice = (kind, target, amountVnd, version = 0, from = midnight - 86400000) =>
      ok(a.post('prices/configure', { type: 'RATE', kind, target, version, from, amountVnd }), 204)
    const ids = source.map((x) => x.execution)
    const { rows } = await pool.query(
      'SELECT procedure_id FROM treatment_session_steps WHERE session_id=$1 ORDER BY sequence_no',
      [source[0].session]
    )
    assert.equal(rows.length, 2)
    await configurePrice('PROCEDURE', rows[0].procedure_id, '80000')
    await configurePrice('PROCEDURE', rows[1].procedure_id, '70000')
    await captureOnce(pool, source[0].session, ids)
    async function pair(total, allocated = true, r = range) {
      const first = await load(a, r),
        second = await load(b, r)
      assert.deepEqual(first.report, second.report)
      assert.equal(first.revision, second.revision)
      assert.equal(first.snapshotId, second.snapshotId)
      assert.equal(first.report.totals.knownVnd, total)
      assert.equal(!!first.report.people, allocated)
      if (!allocated) assert.doesNotMatch(JSON.stringify(first.report), /CF7-T|recipients|people|unassignedVnd/)
      const pair = await Promise.all([checkFile(pool, a, r, first), checkFile(pool, b, r, second)])
      assert.equal(pair[0].period, pair[1].period)
      assert.equal(pair[0].settings, pair[1].settings)
      receipts.push(...pair)
      console.log('Service stations', first.revision, pair[0].settings, pair[0].sheets, total)
      return first
    }
    async function open(station, label, amount) {
      const p = station.page
      await p.bringToFront()
      await p.goto('/reports/services')
      await select(p, 'Hôm nay').click()
      await p
        .getByText(amount + ' ₫', { exact: true })
        .first()
        .waitFor()
      await sleep(280)
      await shot({ page: p }, label)
    }
    const initial = await pair('150000')
    assert.equal(initial.report.details.length, 2)
    assert.deepEqual(initial.report.details.map((r) => r.id).sort(), [...ids].sort())
    assert.deepEqual(initial.report.people.map((r) => r.totalVnd).sort(), ['40000', '40000', '70000'])
    assert.equal(initial.report.details.flatMap((r) => r.people).length, 3)
    const daily = await b.get('reports/daily-executions?date=' + today)
    assert.equal(daily.revision, initial.revision)
    assert.equal(daily.rows.length, 2)
    assert.equal(daily.rows.flatMap((r) => r.staff).length, 3)
    await open(a, '01-owner', '150.000')
    await select(page, 'Nhân viên').click()
    await shot({ page }, '02-staff')
    await open(b, '03-other', '150.000')
    const rate = initial.book.rates.find((r) => r.target === rows[0].procedure_id)
    const target = {
      priceId: rate.id,
      version: rate.version,
      type: 'CORRECT',
      amountVnd: '75000',
      from: midnight - 86400000,
      until: midnight + 86400000
    }
    const prepare = async (s, proposal = target) => ({
      target: proposal,
      token: (await (await ok(s.post('prices/preview', proposal))).json()).token,
      reason: 'Đối chiếu giá thử'
    })
    // Clone only the transient session. This API client never opens an SSE connection.
    delayed = await request.newContext({ baseURL: demo.origin, storageState: await admin.context().storageState() })
    const stalePost = (path, data) => delayed.post(url + path, { headers: b.headers, data })
    const previous = await prepare(b)
    await ok(a.post('prices/confirm', await prepare(a)))
    await denied(stalePost('prices/confirm', previous), 409)
    const download = async (p) => {
      const pending = p.waitForResponse((r) => r.url().endsWith('/reports/services/export'))
      await select(p, 'Tải Excel').click()
      return pending
    }
    await denied(download(admin), 409)
    await admin.getByRole('alert').filter({ hasText: 'Dữ liệu đã thay đổi' }).waitFor()
    assert.ok(await select(admin, 'Tải Excel').isDisabled())
    assert.doesNotMatch(await admin.locator('article').innerText(), /150\.000/)
    await shot({ page: admin }, '04-stale')
    await select(admin, 'Cập nhật').click()
    await admin.getByText('145.000 ₫', { exact: true }).first().waitFor()
    const changed = await pair('145000')
    assert.equal(changed.report.changes.length, 1)
    assert.notEqual(changed.snapshotId, initial.snapshotId)
    assert.deepEqual((await b.get('reports/daily-executions?date=' + today)).rows, daily.rows)
    await select(admin, 'Điều chỉnh').click()
    await shot({ page: admin }, '05-revised')
    const count = async () => (await pool.query('SELECT count(*) AS n FROM service_value_exports')).rows[0].n
    const before = await count()
    const oldFile = () => stalePost(values + '/export', { ...range, snapshotId: changed.snapshotId })
    await changeWhileExporting(pool, oldFile, () => a.configure({ allocation: false }))
    assert.equal(await count(), before)
    await denied(oldFile(), 409)
    const reduced = await pair('145000', false)
    assert.deepEqual(reduced.pending, changed.pending)
    await open(b, '06-no-staff', '145.000')
    assert.equal(await select(admin, 'Nhân viên').count(), 0)
    const inactiveCount = await count()
    await a.configure({ services: false })
    for (const allocation of [false, true]) {
      if (allocation) await a.configure({ allocation })
      await denied(delayed.get(url + values + '?' + new URLSearchParams(range)), 403)
      await denied(oldFile(), 403)
      await denied(stalePost('prices/preview', target), 403)
      await denied(stalePost('prices/confirm', previous), 403)
      assert.equal((await b.get('reports/daily-executions?date=' + today)).rows.length, 2)
    }
    assert.equal(await count(), inactiveCount)
    await admin.getByText(/Chức năng đang tắt/).waitFor()
    assert.doesNotMatch(await admin.locator('body').innerText(), /145.000|CF7-T/)
    await shot({ page: admin }, '07-disabled')
    await a.configure({ services: true })
    await denied(oldFile(), 409)
    const restored = await pair('145000')
    assert.deepEqual(restored.report, changed.report)
    assert.deepEqual(restored.pending, changed.pending)
    const machine = await captureMachine(pool, configurePrice)
    const { day: machineDay } = machine
    const result = await pair('247000', true, { from: machineDay, to: today })
    const r = result.report
    assert.equal(r.byKind.MACHINE.count, 1)
    assert.equal(r.byKind.MACHINE.knownVnd, '12000')
    assert.equal(r.byKind.PROCEDURE.count, 3)
    assert.equal(r.byKind.EXAM.count, 0)
    assert.equal(
      r.people.reduce((t, x) => t + Number(x.totalVnd), 0),
      235000
    )
    assert.equal(r.details.filter((x) => x.service === 'Máy · M01').length, 1)
    const guide = await login(browser, demo, 'guide', 390, 844)
    try {
      const g = await station(guide, demo.origin, 'guide', pool)
      // The six-position router does not expose the management report routes.
      assert.equal((await g.get('auth/me')).position, 'GUIDE')
      await denied(g.client.get(url + values + '?' + new URLSearchParams(range)), 404)
      await denied(g.post(values + '/export', range), 404)
    } finally {
      await guide.close()
    }
    await openPeriod(page, machineDay, today)
    await page.getByText('247.000 ₫', { exact: true }).first().waitFor()
    await shot(a, '08-machine')
    await select(page, 'Từng lần').click()
    const machineMetric = page.locator('[data-warn]').filter({ hasText: 'Tiền máy riêng' })
    await machineMetric.getByText('12.000 ₫', { exact: true }).waitFor()
    assert.equal(await machineMetric.getAttribute('data-warn'), 'false')
    assert.match(await machineMetric.innerText(), /Không chia cho nhân viên/)
    const metricTops = await page
      .locator('article div > div > strong')
      .evaluateAll((items) => items.slice(0, 4).map((n) => n.getBoundingClientRect().top))
    assert.equal(metricTops.length, 4)
    assert.ok(Math.max(...metricTops) - Math.min(...metricTops) < 1)
    const dates = page.locator('article table tbody td:first-child')
    assert.equal(await dates.count(), 4)
    assert.ok(
      await dates.evaluateAll((cells) =>
        cells.every(
          (cell) => getComputedStyle(cell).whiteSpace === 'nowrap' && cell.scrollWidth <= cell.clientWidth + 1
        )
      )
    )
    await shot({ page }, '09-lines')
    await page.setViewportSize({ width: 390, height: 844 })
    await select(page, 'Tổng quan').click()
    await shot({ page }, '10-mobile')
    await page.setViewportSize({ width: 1440, height: 900 })
    // POS-31-S2. Keep the report transaction open across an actual concurrent correction.
    const machineRange = { from: machineDay, to: today }
    const dailyWithMachine = await verifyDailyExecution(a, machine, shot, '12-daily-machine')
    const rateAtStart = result.book.rates.find((p) => p.kind === 'PROCEDURE' && p.target === machine.method)
    const proposal = await prepare(a, {
      ...target,
      priceId: rateAtStart.id,
      version: rateAtStart.version,
      amountVnd: '85000'
    })
    const oldReceipts = async () =>
      (await pool.query('SELECT id,sha256,revision,saved_at FROM service_value_exports ORDER BY id')).rows
    const issued = await oldReceipts()
    const staleFile = () => stalePost(values + '/export', { ...machineRange, snapshotId: result.snapshotId })
    await changeWhileExporting(
      pool,
      staleFile,
      async () => {
        const confirmed = await (await ok(a.post('prices/confirm', proposal))).json()
        assert.equal(confirmed.count, 1)
        assert.equal(confirmed.deltaVnd, '-5000')
      },
      409,
      'machines'
    )
    await denied(staleFile(), 409)
    await denied(a.post('prices/confirm', proposal), 409)
    assert.deepEqual(await oldReceipts(), issued)
    await captureOnce(pool, machine.session, [machine.execution])
    const pins = (
      await pool.query(
        "SELECT basis->'source'->'machines' AS uses,revision,amount_vnd::text AS amount FROM service_value_entries WHERE source_id=$1",
        [machine.execution]
      )
    ).rows
    assert.deepEqual(pins, [{ uses: machine.uses, revision: 2, amount: '85000' }])
    const corrected = await pair('242000', true, machineRange)
    assert.notEqual(corrected.snapshotId, result.snapshotId)
    assert.notEqual(receipts.at(-1).period, receipts.at(-3).period)
    const period = (v) => v.pending.find((p) => p.from === machineDay && p.to === today)
    const old = period(result),
      latest = period(corrected)
    assert.equal(latest.count, (old?.count ?? 0) + 1)
    assert.equal(Number(latest.deltaVnd), Number(old?.deltaVnd ?? 0) - 5000)
    assert.deepEqual(corrected.report.byKind.MACHINE, r.byKind.MACHINE)
    assert.equal(corrected.report.byKind.PROCEDURE.count, 3)
    assert.equal(corrected.report.byKind.PROCEDURE.knownVnd, '230000')
    assert.equal(corrected.report.unassignedVnd, '12000')
    assert.equal(corrected.report.changes.length, r.changes.length + 1)
    assert.deepEqual((await a.get('reports/daily-executions?date=' + machineDay)).rows, dailyWithMachine)
    await openPeriod(page, machineDay, today)
    await page.getByText('242.000 ₫', { exact: true }).first().waitFor()
    await page.getByText('4 / 4 dòng', { exact: true }).waitFor()
    await page.getByText('Thủ thuật · 3', { exact: true }).waitFor()
    await page.getByText('Máy có giá riêng · 1', { exact: true }).waitFor()
    await shot(a, '13-corrected')
    await page.getByText(/Cần xuất lại ·/).click()
    await select(page, 'Điều chỉnh').click()
    await page.getByText('85.000 ₫', { exact: true }).first().waitFor()
    await shot(a, '14-history')
    console.log('5.24 · 409 on concurrent export, original receipts intact, one correction and one machine price OK')
    // Revoke B after the server has read the file's original permissions. A retains access.
    const profile = (await a.get('system/accounts')).accounts.find((t) => t.username === b.account)
    const { id, username, displayName, employeeId, active } = profile
    const countAtRevoke = await count()
    const lastFile = () => stalePost(values + '/export', { ...machineRange, snapshotId: corrected.snapshotId })
    const revoke = () =>
      ok(
        a.client.patch(url + 'system/accounts/' + id, {
          headers: a.headers,
          data: {
            username,
            displayName,
            employeeId,
            active,
            expectedVersion: profile.version,
            roles: [],
            grants: [
              { position: 'RECEPTION', templateId: null, templateVersion: null, medicalStaff: false, permissions: [] }
            ]
          }
        })
      )
    await changeWhileExporting(pool, lastFile, revoke, 401)
    await denied(lastFile(), 401)
    assert.equal(await count(), countAtRevoke)
    await admin.reload()
    await admin.locator('[name=username]').waitFor()
    assert.doesNotMatch(await admin.locator('body').innerText(), /CF7-|145.000|247.000/)
    await shot({ page: admin }, '11-revoked')
    assert.deepEqual((await load(a, machineRange)).report, corrected.report)
    assert.deepEqual(issues, [])
    if (process.env.CLINICFLOW_SHOTS)
      await writeFile(
        join(process.env.CLINICFLOW_SHOTS, 'service-revisions.json'),
        JSON.stringify(receipts, null, 2) + '\n'
      )
    console.info('6.18, 6.21, 8.17 · 2 stations, stale snapshot, switches, machine, receipts OK')
  } finally {
    await delayed?.dispose()
    await admin.close()
  }
}
