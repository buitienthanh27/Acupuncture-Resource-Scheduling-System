import { readMigration } from '../migrations.js'
import { createServer } from 'node:https'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { Pool } from 'pg'
import { chromium } from 'playwright-core'
import { generate } from 'selfsigned'
import { it, expect, vi } from 'vitest'
import { historyLine, workbook } from '../history-fixture.js'
import { fixture } from '../integration/catalog-fixture.js'
import { testDatabase } from '../integration/provider.js'
import { PgUnitOfWork } from '../../src/backend/infrastructure/database/pg-unit-of-work.js'
import { protectedApi } from '../../src/backend/bootstrap/container.js'
import { createApp } from '../../src/backend/bootstrap/app.js'

it('INT-01 through INT-12 reception desk and initial exam on local HTTPS', async () => {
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
    const { router } = protectedApi(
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
    page.setDefaultTimeout(4500)
    page.on('pageerror', (e) => failures.push(e.message))
    page.on('console', (msg) => {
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
    expect((await page.request.post(api + 'login', { headers: { origin }, data: login })).status()).toBe(200)
    const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
    const drawer = page.getByRole('dialog')
    const screenshot = async (name: string) => {
      if (process.env.CLINICFLOW_SCREENSHOTS)
        await page.screenshot({ path: resolve(process.env.CLINICFLOW_SCREENSHOTS, name + '.png') })
    }
    const snapshot = () => {
      const now = Date.now()
      return {
        key: '2026-12-17/TEST',
        start: now - 3600000,
        end: now + 5400000,
        cutoff: now + 4200000,
        calendarVersion: 1,
        openedAt: now - 3600000,
        openedBy: randomUUID()
      }
    }
    const w = snapshot()
    await db.pool.query(
      "UPDATE clinic_operational_state SET active_window_snapshot=$1,active_window_key=$2,intake_gate_status='OPEN' WHERE id=1",
      [w, w.key]
    )
    await db.pool.query(`UPDATE employees SET duty_status='ON_DUTY' WHERE can_examine;
      UPDATE scheduling_policies SET is_active=true,approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1);
      UPDATE procedures SET status='ACTIVE';
    UPDATE procedure_versions SET status='ACTIVE',approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1);
    INSERT INTO service_package_items(package_id,procedure_id,default_order)
      SELECT id,(SELECT id FROM procedures WHERE code='MASSAGE'),2 FROM service_packages WHERE code='PKG_M';
    UPDATE service_packages SET status='ACTIVE',default_sessions=10,approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1);
    INSERT INTO diagnosis_codes(id,code,display_name,status,approved_by_user_id,approved_at)
      SELECT uuidv4(),'D-TEST','Mã minh họa','ACTIVE',id,now() FROM users LIMIT 1;
      INSERT INTO patients(id,internal_code,display_name,birth_year,phone_normalized)
      VALUES(uuidv4(),'BN-001','An Mẫu',1985,'0000001024'),(uuidv4(),'BN-015','An Mẫu',1972,'0000005821'),
      (uuidv4(),'BN-023','Bình Mẫu',1990,'0000007732'),(uuidv4(),'BN-035','Châu Mẫu',1968,'0000003618'),
      (uuidv4(),'BN-048','Duy Mẫu',1982,'0000009021');
      INSERT INTO treatment_courses(id,patient_id,course_no,default_package_id,total_sessions,completed_sessions,status)
      SELECT uuidv4(),id,1,(SELECT id FROM service_packages LIMIT 1),10,
        CASE internal_code WHEN 'BN-001' THEN 3 WHEN 'BN-015' THEN 8 ELSE 10 END,'ACTIVE'
      FROM patients WHERE internal_code IN ('BN-001','BN-015','BN-023')`)
    const fit = async (name: string) => {
      await page.evaluate(() => document.fonts.ready)
      await page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running'))
      await screenshot(name)
      expect(
        await page.evaluate(() =>
          [document.documentElement, ...document.querySelectorAll('main,dialog,form,section,footer')]
            .filter((e) => e.scrollWidth > e.clientWidth + 1)
            .map((e) => e.tagName)
        )
      ).toEqual([])
    }
    const press = (name: string | RegExp) => button(name).click()
    const choose = (name: string) => drawer.getByLabel(name)
    const close = async () => {
      await page.keyboard.press('Escape')
      if (await button('Bỏ thay đổi').count()) await press('Bỏ thay đổi')
      await drawer.waitFor({ state: 'hidden' })
    }
    for (const [width, height] of [
      [1440, 900],
      [1024, 768]
    ] as const) {
      await page.setViewportSize({ width, height })
      await page.goto(origin + '/intake')
      const search = page.getByLabel('Tìm bệnh nhân')
      await search.waitFor()
      expect(await search.evaluate((e) => e === document.activeElement)).toBe(true)
      await fit('reception-' + width)
      await search.fill('an mau')
      await page.getByText('Bình Mẫu').waitFor({ state: 'hidden' })
      expect(await page.getByRole('row').count()).toBe(3)
      await press('Xem An Mẫu BN-001')
      await drawer.getByText('4/10', { exact: true }).waitFor()
      await fit('profile-' + width)
      await close()
      expect(await button('Xem An Mẫu BN-001').evaluate((e) => e === document.activeElement)).toBe(true)
      await search.clear()
      await button('Xem Châu Mẫu BN-035').waitFor()
      await press('Thêm bệnh nhân')
      await choose('Tìm hồ sơ đã có').fill('BN-001')
      const found = drawer.getByRole('button', { name: /An Mẫu.*BN-001/ })
      await found.waitFor()
      await fit('lookup-' + width)
      await found.click()
      await drawer.getByText('4/10', { exact: true }).waitFor()
      await drawer.getByText('Chưa có buổi điều trị đã ghi.').waitFor()
      await close()
    }
    await press('Thêm bệnh nhân')
    await choose('Mã bệnh nhân').fill('BN-062')
    await choose('Tìm hồ sơ đã có').fill('Hà Mẫu')
    await press('Dùng thông tin tìm kiếm để tạo hồ sơ mới')
    await page.mouse.click(36, 280)
    await page.getByRole('alertdialog').waitFor()
    await fit('discard-1024')
    await page.keyboard.press('Escape')
    expect(await choose('Họ và tên').inputValue()).toBe('Hà Mẫu')
    await choose('Năm sinh').fill('1995')
    await choose('Số điện thoại').fill('0001111024')
    await drawer.getByText('Đối chiếu hồ sơ cùng đuôi số').waitFor()
    await fit('compare-1024')
    await choose('Số điện thoại').fill('0001115050')
    await fit('create-1024')
    await press('Lưu hồ sơ')
    await page.getByText('Đã tạo hồ sơ BN-062').waitFor()
    await press('Xem Hà Mẫu BN-062')
    await press('Tiếp nhận bệnh nhân')
    await choose('Đã đối chiếu').check()
    await fit('confirm-1024')
    await press('Xác nhận có mặt')
    await page.getByText(/BN-062 · Đã ghi nhận/).waitFor()
    await press('Xem Hà Mẫu BN-062')
    await drawer.getByText(/Đã có lượt lúc/).waitFor()
    expect(await button('Tiếp nhận bệnh nhân').count()).toBe(0)
    await fit('existing-1024')
    await close()
    await press('Nhập CSV')
    const upload = async (text: string) =>
      drawer
        .locator('input[type=file]')
        .setInputFiles({ name: 'ho-so-mau.csv', mimeType: 'text/csv', buffer: Buffer.from(text) })
    const header = (await (await page.request.get(origin + '/api/v1/patients/import-csv/template')).text()).trim()
    await upload(header + '\nCSV1,Test,00001,,,,\nCSV2,Test,00001,,,,')
    await press('Xem trước dữ liệu')
    await drawer.getByText(/Chưa ghi hồ sơ nào/).waitFor()
    await fit('csv-errors')
    await upload(header + '\nCSV1,Test,00001,,,,')
    await press('Xem trước dữ liệu')
    await press('Nhập 1 hồ sơ')
    await press('Xác nhận nhập')
    await page.getByText('Đã nhập hồ sơ từ CSV').waitFor()
    await press(/^Đang nhận bệnh nhân/)
    await choose('Thao tác').selectOption('extend')
    await fit('extension')
    await close()
    await page.setViewportSize({ width: 1440, height: 900 })
    await press(/Lượt đang hoạt động/)
    await button('Xem lượt BN-062').waitFor()
    await fit('queue-1440')
    await press('Xem lượt BN-062')
    expect(await button('Bắt đầu khám').count()).toBe(1)
    await close()
    const credentials = { username: 'clinical', password: randomUUID() }
    const user = await (await page.request.get(api + 'me')).json()
    const change = await page.request.post(origin + '/api/v1/users', {
      headers: { origin, 'X-CSRF-Token': user.csrfToken },
      data: { username: 'clinical', displayName: 'Chuyên môn mẫu', employeeId: null, roles: ['TEAM_LEAD'] }
    })
    expect(change.status()).toBe(200)
    const temp = (await change.json()).temporaryPassword
    const signIn = await page.request.post(api + 'login', {
      headers: { origin },
      data: { username: 'clinical', password: temp }
    })
    const csrf = (await signIn.json()).csrfToken
    expect(
      (
        await page.request.post(api + 'change-password', {
          headers: { origin, 'X-CSRF-Token': csrf },
          data: { current: temp, password: credentials.password }
        })
      ).status()
    ).toBe(204)
    expect((await page.request.post(api + 'login', { headers: { origin }, data: credentials })).status()).toBe(200)
    await page.goto(origin + '/intake')
    await press(/Lượt đang hoạt động/)
    await press('Xem lượt BN-062')
    await press('Bắt đầu khám')
    await choose('Bàn khám').selectOption({ index: 1 })
    await choose('Người trực tiếp khám').selectOption({ index: 1 })
    await fit('exam-start')
    await press('Xác nhận bắt đầu')
    await page.getByText(/BN-062 · Đang khám/).waitFor()
    await press('Xem lượt BN-062')
    await press('Kết thúc khám')
    await choose('Kết quả khám').fill('Dữ liệu minh họa. Chờ bổ sung chỉ định.')
    await fit('exam-complete')
    await press('Lưu kết quả và kết thúc')
    await page.getByText(/BN-062 · Đã khám/).waitFor()
    await fit('buffer')
    await press('Xem lượt BN-062')
    await press('Bổ sung chỉ định')
    await choose('Gói đã duyệt').selectOption({ label: 'Điện châm + Cứu · Bản 1' })
    await choose('Số buổi được duyệt').fill('9')
    await drawer.getByText('Điều kiện thủ thuật', { exact: false }).scrollIntoViewIfNeeded()
    await fit('order-checks')
    await page.setViewportSize({ width: 1024, height: 768 })
    await button('Tiếp tục xác nhận mã bệnh').scrollIntoViewIfNeeded()
    await fit('eligibility-1024')
    await press('Tiếp tục xác nhận mã bệnh')
    await choose('Mã bệnh chính').selectOption({ index: 1 })
    await choose('Người xác nhận chuyên môn').selectOption({ index: 1 })
    await choose('Nguồn xác nhận').fill('Phiếu minh họa')
    await choose('Căn cứ chuyên môn').fill('Đã đối chiếu phiếu thử nghiệm')
    await choose('Đã đối chiếu chỉ định').check()
    await fit('diagnosis-1024')
    await page.setViewportSize({ width: 1440, height: 900 })
    await fit('diagnosis')
    await press('Xác nhận chỉ định')
    await page.getByText(/BN-062 · Đã vào hàng chờ giường/).waitFor()
    await fit('ready-for-bed')
    await press('Xem lượt BN-062')
    await press('Rà soát chỉ định')
    await choose('Thủ thuật sau rà soát').first().selectOption({ index: 1 })
    await choose('Nguồn xác nhận').fill('Phiếu thử nghiệm')
    await choose('Căn cứ chuyên môn').fill('Đối chiếu bản sửa thử nghiệm')
    await fit('review-order')
    await page.setViewportSize({ width: 1024, height: 768 })
    await button('Duyệt lại chỉ định').scrollIntoViewIfNeeded()
    await fit('review-order-1024')
    await choose('Đã đối chiếu các mục').check()
    await press('Duyệt lại chỉ định')
    await page.getByText(/BN-062 · Đã duyệt lại chỉ định/).waitFor()
    await page.setViewportSize({ width: 1440, height: 900 })
    const example = (
      await runtime.query(`SELECT c.id,c.patient_id,(SELECT id FROM users WHERE username='owner') AS owner,
      (SELECT id FROM employees WHERE can_examine LIMIT 1) AS examiner,(SELECT id FROM diagnosis_codes LIMIT 1) AS code
      FROM patients p JOIN treatment_courses c ON p.id=c.patient_id WHERE p.internal_code='BN-023'`)
    ).rows[0]
    const old = randomUUID()
    await runtime.query(
      `INSERT INTO treatment_courses(id,patient_id,course_no,status,default_package_id,total_sessions,
      completed_sessions,started_at,completed_at) SELECT $1,$2,2,'COMPLETED',id,42,42,now()-interval '50 days',
      now()-interval '20 hours' FROM service_packages LIMIT 1`,
      [old, example.patient_id]
    )
    await runtime.query(await readFile('tests/integration/fixtures/oc03-history.sql', 'utf8'), [
      example.patient_id,
      old,
      example.owner,
      example.code,
      example.examiner
    ])
    await runtime.query(
      `INSERT INTO visits(id,patient_id,course_id,session_number_target,status,checked_in_by_user_id,intake_window_snapshot)
      VALUES(uuidv4(),$1,$2,11,'PENDING_ORDER_DETAILS',$3,$4)`,
      [example.patient_id, example.id, example.owner, { windowKey: w.key }]
    )
    await page.reload()
    await press(/Lượt đang hoạt động/)
    await press('Xem lượt BN-023')
    await drawer.getByText(/Buổi dự kiến 11\/10/).waitFor()
    await fit('overrun')
    await press('Bổ sung chỉ định')
    await choose('Gói đã duyệt').selectOption({ label: 'Xoa bóp · Bản 1' })
    await drawer.getByText(/Số lần trong chỉ định vượt/).scrollIntoViewIfNeeded()
    expect(await button('Tiếp tục xác nhận mã bệnh').isDisabled()).toBe(true)
    await button('Tiếp tục xác nhận mã bệnh').scrollIntoViewIfNeeded()
    await fit('limit')
    await choose('Gói đã duyệt').selectOption({ label: 'Điện châm · Bản 1' })
    await press('Tiếp tục xác nhận mã bệnh')
    expect(await choose('Mã bệnh chính').inputValue()).toBe('')
    await drawer.getByText(/42 lượt hoàn tất liên tiếp/).waitFor()
    await fit('review')
    await drawer.getByText(/Lịch sử mã bệnh · 42 lượt/).click()
    await fit('timeline')
    await drawer.getByText(/Lịch sử mã bệnh · 42 lượt/).click()
    await choose('Mã bệnh chính').selectOption({ index: 1 })
    await choose('Quyết định').selectOption('CONTINUE')
    await choose('Nguồn rà soát').fill('Phiếu kiểm tra thử')
    await choose('Lý do rà soát').fill('Dữ liệu mẫu đã được đối chiếu')
    await button('Xác nhận chỉ định').scrollIntoViewIfNeeded()
    expect(await button('Xác nhận chỉ định').isDisabled()).toBe(true)
    await fit('review-reason')
    await close()
    const sheet = workbook([
      historyLine('XL-01'),
      historyLine('XL-01', 'B01', 'TEST-2'),
      historyLine('XL-01', 'B02', 'TEST-1', 'TH02', 'MASSAGE', 2),
      historyLine('XL-01', 'B03', 'TEST-1', 'TH03', 'MASSAGE', 3),
      historyLine('XL-02', 'B01', 'BAD')
    ])
    const excel = async () => {
      await page.locator('input[type=file]').setInputFiles({
        name: 'Lich-su-mau.xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        buffer: sheet
      })
      await press('Xem trước lịch sử')
      await page.getByText('Lịch sử · A–P').waitFor({ state: 'hidden' })
      await page.getByText('1', { exact: true }).first().waitFor()
    }
    await page.getByRole('link', { name: 'Nhập lịch sử' }).click()
    await button('Chọn tệp Excel').waitFor()
    await fit('history-start')
    await page.getByRole('link', { name: 'Bỏ qua bước này' }).click()
    await button('Hồ sơ bệnh nhân').waitFor()
    await page.getByRole('link', { name: 'Nhập lịch sử' }).click()
    await page.getByLabel('Đối chiếu chuyên môn', { exact: true }).check()
    await excel()
    await page.getByLabel('Người đối chiếu chuyên môn').selectOption({ index: 1 })
    await page.getByLabel('Gói theo hồ sơ gốc').selectOption({ label: 'Xoa bóp · Bản 1' })
    await page.getByLabel('Trạng thái liệu trình').selectOption('ACTIVE')
    await fit('history-preview')
    expect(await button('Chọn 0 nhóm đủ điều kiện').isDisabled()).toBe(true)
    await page.getByLabel('Người chính buổi B01').selectOption({ label: 'TEST-2' })
    await press('Chọn 1 nhóm đủ điều kiện')
    await page.getByLabel('Lý do xác nhận').fill('Đã đối chiếu chứng từ minh họa')
    await page.getByLabel(/Đã kiểm chứng chứng từ/).check()
    await fit('history-primary')
    await press('Xác minh 1 nhóm')
    await press('Xác nhận đối chiếu')
    await page.getByText(/Đã xác minh 1 \/ 2 nhóm/).waitFor()
    await page.setViewportSize({ width: 1024, height: 768 })
    await page.reload()
    await excel()
    await press(/XL-02/)
    const download = page.waitForEvent('download')
    await page.getByRole('link', { name: 'Tải danh sách lỗi' }).click()
    const errors = await download
    expect(errors.suggestedFilename()).toBe('Loi-lich-su.csv')
    const csv = await readFile(await errors.path(), 'utf8')
    expect(csv).toContain('XL-02')
    expect(csv).not.toContain('Người mẫu')
    await fit('history-errors')
    await press('Chọn 1 nhóm đủ điều kiện')
    await page.getByLabel('Lý do xác nhận').fill('Nhập thử')
    await page.getByLabel(/Đã đối chiếu số buổi/).check()
    await press('Ghi lịch sử 1 nhóm')
    await press('Xác nhận ghi')
    await page.getByText(/Đã ghi 1 \/ 2 nhóm/).waitFor()
    await page.getByRole('heading', { name: 'Nhập lịch sử điều trị' }).scrollIntoViewIfNeeded()
    await fit('history-saved')
    await press('Đối chiếu lại')
    await button(/XL-01.*Đã có/).waitFor()
    expect(failures).toEqual([])
  } finally {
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
}, 90000)
