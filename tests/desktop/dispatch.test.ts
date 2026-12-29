import { readMigration } from '../migrations.js'
import { createServer } from 'node:https'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Pool } from 'pg'
import { chromium } from 'playwright-core'
import { generate } from 'selfsigned'
import { it, expect, vi } from 'vitest'
import { fixture } from '../integration/catalog-fixture.js'
import { testDatabase } from '../integration/provider.js'
import { PgUnitOfWork } from '../../src/backend/infrastructure/database/pg-unit-of-work.js'
import { ResourcePorts } from '../../src/backend/application/use-cases/resources/read-catalog.js'
import { protectedApi } from '../../src/backend/bootstrap/container.js'
import { createApp } from '../../src/backend/bootstrap/app.js'

it('DSP-05/06/10/11 and SIM-03, six dispatch groups on local HTTPS', async () => {
  const executablePath = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  ].find((file) => existsSync(file))
  if (!executablePath || !existsSync('dist/frontend/index.html'))
    throw new Error('Requires local Chrome or Edge and npm run build:desktop')
  const db = fixture()
  const role = 'runtime_' + db.schema
  const runtime = new Pool({
    ...testDatabase(process.env),
    options: '-c search_path=' + db.schema + ',public -c role=' + role
  })
  const chrome = await chromium.launch({
    executablePath,
    headless: true,
    env: Object.fromEntries(
      Object.entries(process.env).filter(([key]) =>
        /^(SystemRoot|WINDIR|TEMP|TMP|LOCALAPPDATA|APPDATA|USERPROFILE|PATH)$/i.test(key)
      )
    )
  })
  const pair = await generate([{ name: 'commonName', value: '127.0.0.1' }], { keySize: 2048, algorithm: 'sha256' })
  const server = createServer({ cert: pair.cert, key: pair.private })
  try {
    await db.create()
    const ddl = await readMigration('020_identity_audit')
    await db.tx.run(async (tx) => {
      const client = db.tx.resolve(tx)
      await client.query('CREATE ROLE ' + role + ' NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE')
      await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)", [role])
      await client.query(ddl)
      for (const file of ['030_intake_diagnoses', '031_exam_reservations', '040_treatment_execution'] as const) {
        await client.query(await readMigration(file))
      }
    })
    let initial = true,
      origin = ''
    const token = randomUUID()
    const failures: string[] = []
    let revoke = false
    const { router, events } = protectedApi(
      new PgUnitOfWork(runtime),
      {
        async inspect() {
          return {
            binding: initial ? ('handover' as const) : ('established' as const),
            recovery: false,
            autoResumeRequired: false
          }
        },
        async requireAutoConfirmation() {},
        enableAutoEvaluation() {}
      },
      {
        origin: () => origin,
        attemptsPerMinute: 90,
        failureLimit: 4,
        cooldownMs: 60000,
        datasetId: db.dataset,
        async handover(req) {
          return req.get('x-test-handover') === token ? db.dataset : null
        },
        publish: vi.fn(),
        notifyFailure: vi.fn(),
        revokeStreams: vi.fn()
      }
    )
    server.on(
      'request',
      createApp(
        {
          ready: async () => true,
          development: false,
          launchKey: undefined,
          startup: {
            async read() {
              throw new Error('Unexpected startup')
            }
          }
        },
        {
          catalog: router,
          spaOrigin: '',
          assets: resolve('dist/frontend'),
          onError: () => failures.push('server error')
        }
      )
    )
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Missing port')
    origin = 'https://127.0.0.1:' + address.port
    const page = await chrome.newPage({ ignoreHTTPSErrors: true })
    page.setDefaultTimeout(8500)
    page.on('response', async (r) => {
      if (revoke && [401, 403].includes(r.status()) && /\/(auth\/me|events\/station-board)$/.test(r.url())) return
      if (r.status() >= 400) failures.push(r.url() + ' ' + (await r.text()).slice(0, 300))
    })
    page.on('pageerror', (e) => failures.push(e.message))
    page.on('console', (msg) => {
      if (msg.location().url.endsWith('/contact') && msg.text().includes('ERR_FAILED')) return
      if (revoke && /\/(auth\/me|events\/station-board)$/.test(msg.location().url) && /40[13]/.test(msg.text())) return
      if (msg.type() === 'error') failures.push(msg.location().url + ' ' + msg.text())
    })
    page.on('request', (req) => {
      if (new URL(req.url()).origin !== origin) failures.push('Non-local request')
    })
    const login = { username: 'owner', password: randomUUID() }
    const api = origin + '/api/v1/auth/'
    expect(
      (
        await page.request.post(api + 'owner/initialize', {
          headers: { origin, 'x-test-handover': token },
          data: { ...login, displayName: 'Tài khoản mẫu' }
        })
      ).status()
    ).toBe(200)
    initial = false
    const owner = await page.request.post(api + 'login', { headers: { origin }, data: login })
    expect(owner.status()).toBe(200)
    const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
    const drawer = page.getByRole('dialog')
    const screenshot = async (name: string) => {
      if (process.env.CLINICFLOW_SCREENSHOTS)
        await page.screenshot({ path: resolve(process.env.CLINICFLOW_SCREENSHOTS, name + '.png') })
    }
    const headers = { origin, 'X-CSRF-Token': (await owner.json()).csrfToken }
    const root = origin + '/api/v1/'
    const medic = await chrome.newPage({ ignoreHTTPSErrors: true })
    async function account(client: typeof page, username: string, role: string) {
      const password = randomUUID()
      const created = await page.request.post(root + 'users', {
        headers,
        data: { username, displayName: 'Mẫu', employeeId: null, roles: [role] }
      })
      const current = (await created.json()).temporaryPassword
      const sign = async (pw: string) => ({
        origin,
        'X-CSRF-Token': (
          await (
            await client.request.post(api + 'login', { headers: { origin }, data: { username, password: pw } })
          ).json()
        ).csrfToken
      })
      expect(
        (
          await client.request.post(api + 'change-password', {
            headers: await sign(current),
            data: { current, password }
          })
        ).status()
      ).toBe(204)
      return sign(password)
    }
    const medical = await account(medic, 'medic', 'ADMIN')
    const windowKey = '2026-12-18/TEST'
    const operator = (await runtime.query("SELECT id FROM users WHERE username='owner'")).rows[0].id
    const now = Date.now()
    await db.pool.query(
      `UPDATE clinic_operational_state SET active_window_key=$1,active_window_snapshot=$2,
      intake_gate_status='OPEN' WHERE id=1`,
      [
        windowKey,
        {
          key: windowKey,
          start: now - 60000,
          end: now + 3600000,
          cutoff: now + 2400000,
          calendarVersion: 1,
          openedAt: now - 1000,
          openedBy: operator
        }
      ]
    )
    await db.pool.query(`
      UPDATE procedures SET status='ACTIVE';
      UPDATE procedure_versions SET status='ACTIVE',approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1);
      UPDATE service_packages SET status='ACTIVE',default_sessions=10,approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1);
      INSERT INTO diagnosis_codes(id,code,display_name,status,approved_by_user_id,approved_at)
        SELECT uuidv4(),'D-DEMO','Test','ACTIVE',id,now() FROM users LIMIT 1;
      UPDATE scheduling_policies SET is_active=true,approved_at=now(),search_budget_ms=2000,
        approved_by_user_id=(SELECT id FROM users LIMIT 1);
      UPDATE employees SET duty_status='ON_DUTY',max_concurrent_monitored_beds=1,
        monitor_limit_approved_at=now(),monitor_limit_approved_by=(SELECT id FROM users LIMIT 1);
      INSERT INTO employee_qualifications (employee_id,procedure_id,can_perform_direct,can_perform_setup,
          can_monitor,can_perform_closeout,approved_by_user_id,approved_at)
        SELECT e.id,p.id,true,true,true,true,(SELECT id FROM users LIMIT 1),now()
        FROM employees e CROSS JOIN procedures p WHERE e.can_examine;
    `)
    const employee = (await runtime.query('SELECT id FROM employees WHERE can_examine')).rows[0].id
    const packageId = (await runtime.query("SELECT id FROM service_packages WHERE code='PKG_E'")).rows[0].id
    const config = (await runtime.query('SELECT config_version FROM clinic_operational_state')).rows[0].config_version
    const envelope = { expectedConfigVersion: config, expectedRecoveryEpoch: db.epoch, reason: 'Test' }
    const prepare = async (name: string, code: string) => {
      const patientId = randomUUID()
      await runtime.query('INSERT INTO patients(id,internal_code,display_name) VALUES ($1,$2,$3)', [
        patientId,
        code,
        name
      ])
      const admission = await page.request.post(root + 'intake/check-in', {
        headers: { ...headers, 'Idempotency-Key': randomUUID() },
        data: {
          ...envelope,
          data: {
            patientId,
            patientVersion: 1,
            present: true,
            windowKey,
            courseId: null,
            courseVersion: null,
            external: true
          }
        }
      })
      expect(admission.status()).toBe(200)
      const { visitId, courseId } = (await admission.json()).value
      const path = root + 'visits/' + visitId + '/'
      const options = (
        await (await medic.request.get(path + 'order-options', { headers: medical, params: { patientId } })).json()
      ).value
      const order = await medic.request.post(path + 'confirm-order', {
        headers: { ...medical, 'Idempotency-Key': randomUUID() },
        data: {
          ...envelope,
          data: {
            patientId,
            courseId,
            courseVersion: 1,
            version: 1,
            historyRevision: options.historyRevision,
            employeeId: employee,
            diagnosisId: options.diagnoses[0].id,
            packageId,
            total: 10,
            clinicalReason: 'Test',
            source: 'EXT-TEST',
            externalVerified: true,
            allowReorder: false,
            review: null
          }
        }
      })
      expect(order.status()).toBe(200)
    }
    await prepare('An Mẫu', 'BN-001')
    await prepare('Bình Mẫu', 'BN-002')
    const fit = async (name: string) => {
      await page.evaluate(() => document.fonts.ready)
      await page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running'))
      await screenshot(name)
      expect(
        await page.evaluate(() =>
          [document.documentElement, ...document.querySelectorAll('main,dialog,form,section,footer,header,nav')]
            .filter((e) => e.scrollWidth > e.clientWidth + 1)
            .map((e) => e.tagName)
        )
      ).toEqual([])
    }
    const press = async (name: string | RegExp) => {
      try {
        await button(name).click()
      } catch (error) {
        await screenshot('failure')
        console.error('Desk state', await page.locator('body').innerText(), failures)
        throw error
      }
    }

    const close = async () => {
      await page.keyboard.press('Escape')
      if (await button('Bỏ thay đổi').count()) await press('Bỏ thay đổi')
      await drawer.waitFor({ state: 'hidden' })
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    // A terminal stream response must not strand the operator on a permanently stale board.
    await page.route('**/events/station-board', (route) => route.fulfill({ status: 204 }), { times: 1 })
    await page.goto(origin + '/board')
    await page
      .getByText(/Mất kết nối cập nhật/)
      .first()
      .waitFor()
    const review = /Xem và duyệt/
    await button(review).waitFor()
    await button('Chi tiết').waitFor()
    const audit = async () =>
      expect(await page.evaluate(readFileSync('scripts/demo/board-audit.js', 'utf8'))).toEqual([])
    await fit('44-board')
    await audit()
    await press(review)
    await drawer.getByText(/Vì sao chọn/).waitFor()
    await fit('44-review')
    await close()
    expect(await button(review).evaluate((el) => el === document.activeElement)).toBe(true)
    await page.setViewportSize({ width: 1024, height: 768 })
    await fit('44-compact')
    await audit()
    await press(/^G01/)
    await drawer.waitFor()
    const rect = await drawer.boundingBox()
    await page.mouse.move(rect!.x + 90, rect!.y + 34)
    await page.mouse.down()
    await page.mouse.move(40, 200, { steps: 6 })
    await page.mouse.up()
    expect(await drawer.isVisible()).toBe(true)
    await page.mouse.click(40, 200)
    await drawer.waitFor({ state: 'hidden' })
    await press(/Bình Mẫu/)
    expect(await button(review).count()).toBe(0)
    await page
      .getByText(/Dự kiến sau/)
      .first()
      .waitFor()
    await press(/An Mẫu/)
    await press('Xếp tay')
    await press('Kiểm tra lịch')
    await drawer.getByText(/Kết thúc điều trị/).waitFor()
    expect(await button('Xác nhận phân công').isDisabled()).toBe(true)
    await fit('45-manual')
    await close()
    await press(/Gợi ý/)
    await press('Chuyển sang Tự động')
    await fit('47-mode')
    await close()
    await press('Chi tiết')
    await press('Điều chỉnh giả định')
    await drawer.getByLabel(/Tỷ lệ cần khám/).fill('20')
    await fit('48-profile')
    await press('Tính lại dự báo')
    await drawer.waitFor()
    await drawer.getByText(/Giả định · Khám đầu 20%/).waitFor()
    await fit('48-forecast')
    await close()
    await page.getByRole('link', { name: 'Mô phỏng' }).click()
    await press('Chạy mô phỏng')
    await page.getByText('1 / 2', { exact: true }).waitFor()
    await fit('49-results')
    await press('So sánh A và B')
    await page.getByText(/\+1 lượt hoàn tất · -17 phút chờ/).waitFor()
    await fit('49-compare')
    await page.setViewportSize({ width: 1440, height: 900 })
    await press('Kết quả')
    await press('B · Thêm 1 nhân viên')
    await page.getByText('2 / 2', { exact: true }).waitFor()
    await fit('49-wide')
    await press('Thông tin lần chạy')
    await page.getByText(/Mã kiểm tra đầu vào/).waitFor()
    await press('Giới hạn')
    await page.getByText(/Trần theo giường · 2 lượt/).waitFor()
    await page.setViewportSize({ width: 1024, height: 768 })
    await account(page, 'leader', 'TEAM_LEAD')
    await page.goto(origin + '/board')
    await press('Đặt chờ')
    await press('Sau 10 phút')
    await drawer.getByLabel(/Lý do đặt chờ/).fill('Khách xin đợi tại quầy')
    await fit('46-wait')
    await close()
    await press(/Bình Mẫu/)
    await press('Xếp tay')
    await press('Kiểm tra lịch')
    await drawer.getByText(/Phải xác nhận ngoại lệ/).waitFor()
    await drawer.getByLabel(/Lý do xếp tay/).fill('Điều phối tại quầy')
    expect(await button('Xác nhận phân công').isDisabled()).toBe(true)
    await drawer.getByLabel(/Cho BN-002 vượt/).fill('Đã đối chiếu với khách đến trước')
    expect(await button('Xác nhận phân công').isEnabled()).toBe(true)
    await fit('45-exception')
    await db.pool.query('UPDATE clinic_operational_state SET board_revision=board_revision+1')
    events.publish()
    await drawer.getByText(/Dữ liệu đã thay đổi/).waitFor()
    expect(await button('Xác nhận phân công').isDisabled()).toBe(true)
    await press('Tính lại phương án')
    await drawer.waitFor({ state: 'hidden' })
    await button('Chi tiết').waitFor()
    const other = (
      await runtime.query('SELECT id FROM employees WHERE can_treat_on_bed AND id<>$1 LIMIT 1', [employee])
    ).rows[0].id
    await db.pool.query(
      `INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,can_perform_setup,
      can_monitor,can_perform_closeout,approved_by_user_id,approved_at)
      SELECT $1,id,true,true,true,true,$2,now() FROM procedures`,
      [other, operator]
    )
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.reload()
    await press('Xem và duyệt 2 lượt')
    await fit('44-group')
    await press(/Duyệt \d+ phân công/)
    await page.getByText(/Đã giữ chỗ cho/).waitFor()
    expect((await runtime.query('SELECT status FROM treatment_sessions')).rows).toEqual([
      { status: 'RESERVED' },
      { status: 'RESERVED' }
    ])
    await button('Tải lại').waitFor()
    expect(await page.getByText('Đã giữ', { exact: true }).count()).toBe(2)
    await fit('44-assigned')
    await fit('50-board')
    await press('Đã giữ 2')
    expect(await button(/Đã giữ.*BN-00/).count()).toBe(2)
    await press(/^Tất cả \d+$/)
    // EXE-01..03/06/09/10/11/12. Advance only the fixture's operating clock.
    let offset = 0
    const actual = ResourcePorts.prototype.current
    vi.spyOn(ResourcePorts.prototype, 'current').mockImplementation(async function (this: ResourcePorts, tx, lock) {
      const state = await actual.call(this, tx, lock)
      return { ...state, now: state.now + offset }
    })
    const station = button(/Đã giữ.*BN-001/)
    // Retain the logical station when the server changes display order.
    await station.focus()
    const beforeFocus = await station.innerText()
    const latest = page.waitForResponse((r) => r.url() === root + 'dispatch/board')
    await db.pool.query('UPDATE beds SET sort_order=sort_order+100 WHERE id IN (SELECT bed_id FROM treatment_sessions)')
    await db.pool.query('UPDATE clinic_operational_state SET board_revision=board_revision+1')
    events.publish()
    await latest
    await button('Tải lại').waitFor()
    expect(await station.evaluate((e) => e === document.activeElement)).toBe(true)
    expect(await station.innerText()).toBe(beforeFocus)
    await page.keyboard.press('Enter')
    await drawer.getByText(/Chưa xác minh tiếp xúc/).waitFor()
    await fit('51-first')
    await page.setViewportSize({ width: 1024, height: 768 })
    await drawer.getByText('Cập nhật chỉ định', { exact: true }).click()
    await drawer.getByLabel(/Thủ thuật bổ sung/).selectOption({ index: 1 })
    await drawer.getByText(/Đã dùng .*Chính sách/).waitFor()
    await drawer.getByText('Cập nhật chỉ định', { exact: true }).evaluate((e) => e.scrollIntoView({ block: 'start' }))
    await fit('54-guard')
    await close()
    await page.setViewportSize({ width: 1440, height: 900 })
    await station.click()
    const confirm = async (label: string, advance = 0) => {
      offset += advance * 60000
      await drawer.getByRole('button', { name: label, exact: true }).click()
      const popup = page.getByRole('alertdialog')
      await popup.getByRole('button', { name: 'Hủy' }).waitFor()
      expect(await popup.getByRole('button', { name: 'Hủy' }).evaluate((e) => document.activeElement === e)).toBe(true)
      const response = page.waitForResponse((r) => r.url().includes('/sessions/') && r.request().method() === 'POST')
      await popup.getByRole('button', { name: label, exact: true }).click()
      const saved = await response
      expect(saved.status(), await saved.text()).toBe(200)
      await button('Tải lại').waitFor()
    }
    // Lose the response after commit. A replay uses exactly the captured key and payload.
    const contact = page.waitForRequest((r) => r.url().endsWith('/contact'))
    const committed = Promise.withResolvers<number>()
    await page.route(
      '**/contact',
      async (route) => {
        const response = await route.fetch()
        committed.resolve(response.status())
        await route.abort('failed')
      },
      { times: 1 }
    )
    await press('Ghi nhận tiếp xúc')
    await page.getByRole('alertdialog').getByRole('button', { name: 'Ghi nhận tiếp xúc' }).click()
    expect(await committed.promise).toBe(200)
    await button('Tính lại phương án').waitFor()
    const sent = await contact
    const replay = await page.request.post(sent.url(), {
      headers: {
        origin,
        'Idempotency-Key': sent.headers()['idempotency-key']!,
        'X-CSRF-Token': sent.headers()['x-csrf-token']!
      },
      data: sent.postDataJSON()
    })
    expect(replay.status()).toBe(200)
    expect(
      (await runtime.query("SELECT count(*) AS n FROM audit_logs WHERE action_code='EXECUTION_CONTACT'")).rows[0].n
    ).toBe('1')
    await db.pool.query('UPDATE employees SET max_concurrent_monitored_beds=2')
    await db.pool.query(
      "UPDATE clinic_operational_state SET auto_resume_required=true,dispatch_mode='AUTO_ASSIGN',board_revision=board_revision+1"
    )
    await page.reload()
    await press('Xem lại phân công')
    await drawer.getByText(/Kiểm tra tình trạng thực tế/).waitFor()
    expect(await button('Tiếp tục tự động').isDisabled()).toBe(true)
    await drawer.getByRole('checkbox').check()
    await drawer.getByLabel(/Lý do/).fill('Đã đối chiếu tại quầy')
    await press('Tiếp tục tự động')
    await page.getByText(/Đã mở lại việc xét tự động/).waitFor()
    await station.click()
    await drawer.getByText(/Đã tiếp xúc lúc/).waitFor()
    await confirm('Bắt đầu bước')
    await button('Hoàn tất bước').waitFor()
    await fit('52-setup')
    await confirm('Hoàn tất bước', 3)
    await confirm('Bắt đầu bước')
    await button('Tạm dừng máy').waitFor()
    await page.setViewportSize({ width: 1024, height: 768 })
    await fit('52-machine-compact')
    await drawer.getByText('Bàn giao giám sát', { exact: true }).click()
    await drawer.getByLabel(/Người nhận/).selectOption({ index: 1 })
    await drawer.getByLabel(/Lý do/).first().fill('Đổi người giám sát mẫu')
    await confirm('Xác nhận bàn giao', 1)
    await button('Tạm dừng máy').waitFor()
    expect(
      (
        await runtime.query(
          "SELECT jsonb_array_length(effective_segments) AS n FROM treatment_session_steps WHERE status='IN_PROGRESS'"
        )
      ).rows[0].n
    ).toBe(3)
    await drawer.getByLabel(/Lý do/).first().fill('Tạm dừng theo chỉ định mẫu')
    await confirm('Tạm dừng máy', 21)
    await button('Đã thấy').waitFor()
    await fit('53-pause')
    await confirm('Đã thấy')
    await drawer.getByRole('combobox', { name: /Người xác nhận chuyên môn/ }).selectOption(employee)
    await drawer.getByRole('textbox', { name: /Căn cứ xác nhận/ }).fill('Phiếu mẫu')
    await confirm('Xác nhận đủ điều kiện tiếp tục')
    await confirm('Tiếp tục chạy máy', 1)
    await close()
    // Only a few minutes remain. Forecast zero must not close the open intake gate.
    const shorten = async (cutoff: number) => {
      await db.pool.query(
        'UPDATE clinic_operational_state SET board_revision=board_revision+1,active_window_snapshot=active_window_snapshot||$1::jsonb',
        [{ cutoff, end: now + 35 * 60000 }]
      )
      events.publish()
    }
    const shortRead = page.waitForResponse((r) => r.url() === root + 'dispatch/board')
    await shorten(now + 30 * 60000)
    await shortRead
    await button('Tải lại').waitFor()
    await press('Chi tiết')
    await press('Điều chỉnh giả định')
    await press('Tính lại dự báo')
    await drawer.getByText(/cửa tiếp nhận vẫn mở/).waitFor()
    await fit('50-advisory')
    await close()
    const expiredRead = page.waitForResponse((r) => r.url() === root + 'dispatch/board')
    await shorten(now + 23 * 60000)
    await expiredRead
    await page.getByText('Đã hết giờ nhận', { exact: true }).waitFor()
    const forecast = page.getByRole('region', { name: 'Dự báo cuối ca' })
    await forecast.getByText('Đã ngừng nhận', { exact: true }).waitFor()
    await forecast.getByRole('button', { name: 'Chi tiết' }).click()
    await drawer.getByLabel('Thao tác').selectOption('extend')
    const until = new Date(now + 33 * 60000 + 7 * 3600000).toISOString().slice(11, 16)
    await drawer.getByLabel('Gia hạn đến', { exact: true }).fill(until)
    await drawer.getByLabel('Lý do xác nhận').fill('Đã kiểm tra năng lực còn lại')
    await button('Xác nhận gia hạn').scrollIntoViewIfNeeded()
    await fit('50-extension')
    await press('Xác nhận gia hạn')
    await page.getByText(/Đã cập nhật cửa nhận/).waitFor()
    await page.getByText('Đang nhận bệnh', { exact: true }).waitFor()
    expect(
      (await runtime.query('SELECT intake_gate_status FROM clinic_operational_state')).rows[0].intake_gate_status
    ).toBe('OPEN')
    await button(/BN-001/)
      .first()
      .click()
    await button('Hoàn tất bước').waitFor()
    await confirm('Hoàn tất bước', 1)
    await confirm('Bắt đầu tháo máy')
    await confirm('Hoàn tất tháo máy', 3)
    await confirm('Kết thúc điều trị')
    await confirm('Ghi nhận rời giường')
    await confirm('Bắt đầu vệ sinh')
    const clean = 'Xác nhận sạch và chốt lượt'
    await button(clean).waitFor()
    expect(await button(clean).isDisabled()).toBe(true)
    await fit('55-cleaning')
    offset += 40 * 60000
    await page.reload()
    await page.getByText(/Đã hết ca/).waitFor()
    await fit('50-after-shift')
    await button(/Đang vệ sinh|Chờ xác nhận sạch/)
      .first()
      .click()
    await confirm(clean)
    await drawer.waitFor({ state: 'hidden' })
    expect(Number((await runtime.query('SELECT sum(completed_sessions) AS n FROM treatment_courses')).rows[0].n)).toBe(
      1
    )
    await page.getByText(/Đã tính 1\/10/).waitFor()
    await press('Đính chính buổi')
    await drawer
      .getByRole('button', { name: /BN-001/ })
      .first()
      .click()
    await drawer.getByText('Thông tin đúng').waitFor()
    await fit('56-compare')
    await close()
    await press(/Nhắc việc/)
    await drawer.getByText(/Không có bước quá giờ/).waitFor()
    await fit('57-notices')
    await close()
    expect(failures).toEqual([])
    // The operator can trace a real multi-employee execution through the daily preview.
    const finished = await runtime.query(
      "SELECT (max(actual_ended_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS day FROM treatment_session_steps"
    )
    await page.goto(origin + '/reports/daily?date=' + finished.rows[0].day)
    await button('An Mẫu').first().waitFor()
    expect(await button('An Mẫu').count()).toBeGreaterThanOrEqual(2)
    for (const width of [1440, 1024]) {
      await page.setViewportSize({ width, height: width === 1440 ? 900 : 768 })
      await fit('62A-execution-' + width)
      await button('An Mẫu').first().click()
      await drawer.getByText('Mã lần thực hiện').waitFor()
      await fit('62B-detail-' + width)
      await close()
      expect(
        await button('An Mẫu')
          .first()
          .evaluate((el) => document.activeElement === el)
      ).toBe(true)
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(origin + '/board')
    // Revoking one operator while a drawer is open removes its patient data.
    await press('Đính chính buổi')
    await drawer
      .getByRole('button', { name: /BN-001/ })
      .first()
      .click()
    await drawer.getByText('Thông tin đúng').waitFor()
    revoke = true
    await db.pool.query("UPDATE users SET is_active=false WHERE username='leader'")
    events.publish()
    await page.getByText(/Cần đăng nhập lại/).waitFor()
    expect(await page.getByText(/BN-001/).count()).toBe(0)
    expect(await drawer.count()).toBe(0)
    expect((await page.request.post(api + 'login', { headers: { origin }, data: login })).status()).toBe(200)
    await page.reload()
    await press('Đính chính buổi')
    await drawer
      .getByRole('button', { name: /BN-001/ })
      .first()
      .click()
    await drawer.getByText('Thông tin đúng').waitFor()
    await drawer.getByLabel(/Lý do/).first().fill('Đề nghị đang nhập')
    const after = randomUUID()
    await db.pool.query('UPDATE clinic_operational_state SET recovery_epoch=$1,board_revision=1', [after])
    events.publish()
    await page.getByText(/Cần đăng nhập lại/).waitFor()
    expect(await page.getByText(/BN-001/).count()).toBe(0)
    expect(await drawer.count()).toBe(0)
    expect(
      (await runtime.query("SELECT count(*) AS n FROM audit_logs WHERE action_code='EXECUTION_CORRECT'")).rows[0].n
    ).toBe('0')
    expect(failures).toEqual([])
  } finally {
    vi.restoreAllMocks()
    await chrome.close()
    server.close()
    await runtime.end()
    await db.close()
    const admin = new Pool(testDatabase(process.env))
    try {
      await admin.query('DROP ROLE IF EXISTS ' + role)
    } finally {
      await admin.end()
    }
  }
}, 120000)
