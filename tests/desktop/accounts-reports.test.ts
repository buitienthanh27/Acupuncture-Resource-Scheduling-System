import { readMigration } from '../migrations.js'
import { createServer } from 'node:https'
import type { ErrorRequestHandler } from 'express'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { Pool } from 'pg'
import { chromium } from 'playwright-core'
import { generate } from 'selfsigned'
import { it, expect, vi } from 'vitest'
import { fixture } from '../integration/catalog-fixture.js'
import { testDatabase } from '../integration/provider.js'
import { PgUnitOfWork } from '../../src/backend/infrastructure/database/pg-unit-of-work.js'
import { protectedApi } from '../../src/backend/bootstrap/container.js'
import { createApp } from '../../src/backend/bootstrap/app.js'

it('SEC-01/02/03/05 RPT-01, desk accounts and reports on local HTTPS', async () => {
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
    const { router, beginRecovery } = protectedApi(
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
    const observe: ErrorRequestHandler = (error, req, _res, next) => {
      failures.push(req.method + ' ' + req.path + ' ' + error?.name + ' ' + error?.code)
      next(error)
    }
    router.use(observe)
    server.on(
      'request',
      createApp(
        {
          ready: async () => true,
          development: false,
          launchKey: token,
          startup: {
            async read() {
              return { status: initial ? ('SETUP_REQUIRED' as const) : ('READY' as const) }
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
    page.on('response', (reply) => {
      if (reply.status() >= 500) failures.push('HTTP ' + reply.status() + ' ' + new URL(reply.url()).pathname)
    })
    page.on('pageerror', (e) => failures.push(e.message))
    page.on('request', (req) => {
      if (new URL(req.url()).origin !== origin) failures.push('Non-local request')
    })
    const login = { username: 'owner', password: randomUUID() }
    // Test-only launcher and handover proofs. No renderer code can supply a path or bypass backend checks.
    await page.route(origin + '/api/v1/system/startup', (r) =>
      r.continue({ headers: { ...r.request().headers(), 'X-ClinicFlow-Launch': token } })
    )
    await page.route(origin + '/api/v1/auth/owner/initialize', (r) =>
      r.continue({ headers: { ...r.request().headers(), 'x-test-handover': token } })
    )

    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const input = (key: string) => page.locator('input[name="' + key + '"]')
    const menu = () => page.getByLabel('Tài khoản người trực').click()
    const signIn = async (username: string, password: string) => {
      await input('username').fill(username)
      await input('password').fill(password)
      await input('password').press('Enter')
    }
    const fit = async (label: string) => {
      await page.evaluate(() => document.fonts.ready)
      const overflow = await page.evaluate(() =>
        [document.documentElement, ...document.querySelectorAll('header,main,dialog[open],table')].some(
          (el) => el.scrollWidth > el.clientWidth + 2 || el.getBoundingClientRect().right > innerWidth + 2
        )
      )
      expect(overflow, label).toBe(false)
      if (process.env.CLINICFLOW_SCREENSHOTS)
        await page.screenshot({ path: resolve(process.env.CLINICFLOW_SCREENSHOTS, label + '.png') })
    }
    await page.setViewportSize({ width: 1024, height: 768 })
    async function both(label: string) {
      for (const width of [1440, 1024]) {
        await page.setViewportSize({ width, height: width === 1440 ? 900 : 768 })
        await fit(label + '-' + width)
      }
    }
    await page.goto(origin + '/')
    await input('displayName').waitFor()
    await both('59A')
    await input('username').fill(login.username)
    await input('displayName').fill('Tài khoản mẫu')
    await input('password').fill(login.password)
    await input('repeat').fill(login.password)
    await button('Tạo Chủ phòng khám').click()
    const receive = async () => {
      await button('Hiện mã').click()
      const value = await page.locator('code').innerText()
      await page.getByRole('checkbox').check()
      await button('Tiếp tục').click()
      await page.locator('code').waitFor({ state: 'detached' })
      return value
    }
    await button('Hiện mã').waitFor()
    initial = false
    await both('59B')
    const first = await receive()
    await button('Trợ giúp đăng nhập').click()
    await page.getByText('Quên mật khẩu Chủ phòng khám').click()
    login.password = randomUUID()
    await input('username').fill(login.username)
    await input('recoveryCode').fill(first)
    await input('password').fill(login.password)
    await input('repeat').fill(login.password)
    await button('Khôi phục tài khoản').click()
    const second = await receive()
    expect(first !== second).toBe(true)
    await page.goto(origin + '/')
    await input('username').waitFor()
    await signIn(login.username, login.password)
    await menu()
    await page.getByRole('link', { name: 'Thay mã khôi phục' }).click()
    await input('password').fill(login.password)
    await button('Thay mã khôi phục').click()
    await button('Thay mã').click()
    const third = await receive()
    expect(second !== third).toBe(true)
    await menu()
    await button('Đăng xuất').click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Đăng xuất' }).click()
    await input('username').waitFor()
    await db.pool.query(`
      UPDATE service_packages SET status='ACTIVE',default_sessions=10,approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1);
      UPDATE procedures SET status='ACTIVE';
      UPDATE procedure_versions SET status='ACTIVE',approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1);
      UPDATE scheduling_policies SET is_active=true,approved_at=now(),approved_by_user_id=(SELECT id FROM users LIMIT 1);
      INSERT INTO diagnosis_codes(id,code,display_name,status,approved_by_user_id,approved_at)
        SELECT uuidv4(),'D-TEST','Mã minh họa','ACTIVE',id,now() FROM users LIMIT 1;
      INSERT INTO patients(id,internal_code,display_name) VALUES(uuidv4(),'BN-001','An Mẫu');
      INSERT INTO treatment_courses(id,patient_id,course_no,default_package_id,total_sessions,completed_sessions,status)
        SELECT uuidv4(),id,1,(SELECT id FROM service_packages LIMIT 1),10,11,'ACTIVE' FROM patients WHERE internal_code='BN-001'`)
    for (const width of [1024, 1440]) {
      await page.setViewportSize({ width, height: width === 1024 ? 768 : 900 })
      await page.goto(origin + '/login')
      await input('username').waitFor()
      await fit('58A-' + width)
      await signIn(login.username, login.password)
      await page.getByRole('link', { name: 'Tài khoản', exact: true }).click()
      await page.getByText('Đang đăng nhập').waitFor()
      await fit('61A-' + width)
      const rail = page.locator('aside[aria-label="Điều hướng chính"]')
      expect((await rail.boundingBox())!.width).toBe(width === 1024 ? 96 : 212)
      const x = await page.locator('main').evaluate((el) => el.getBoundingClientRect().left)
      if (width === 1024) {
        await button('Mở rộng menu').click()
        await page.getByRole('dialog', { name: 'Điều hướng mở rộng' }).waitFor()
        expect(await page.locator('main').evaluate((el) => el.getBoundingClientRect().left)).toBe(x)
        await fit('NAV04')
        await page.keyboard.press('Escape')
        expect(await button('Mở rộng menu').evaluate((el) => el === document.activeElement)).toBe(true)
        await button('Mở rộng menu').click()
        await page.mouse.click(640, 465)
        await page.getByRole('dialog').waitFor({ state: 'detached' })
      } else {
        await button('Thu gọn menu').click()
        expect((await rail.boundingBox())!.width).toBe(96)
        await fit('NAV02')
        await button('Mở rộng menu').click()
      }
      await menu()
      await fit('NAV06-' + width)
      await page.getByRole('link', { name: 'Tình trạng hệ thống' }).click()
      await page.getByText(/Chưa có bản ghi giám sát/).waitFor()
      await fit('69A-' + width)
      await page.getByRole('link', { name: 'Sao lưu và ổ đĩa' }).click()
      await button('Đặt ngưỡng GB').waitFor()
      await fit('70A-' + width)
      await button('Đặt ngưỡng GB').click()
      await page.getByLabel('Dung lượng tối thiểu (GB)').fill(width === 1024 ? '15' : '20')
      await page.getByLabel('Lý do thay đổi').fill('Bản thử tại quầy')
      await fit('70E-' + width)
      await button('Lưu thay đổi').click()
      await button('Lưu ngưỡng').click()
      await page.getByText(/Đã lưu ngưỡng dung lượng/).waitFor()
      await page.getByRole('link', { name: 'Mô phỏng', exact: true }).click()
      const count = page.getByLabel('Lượt đang chờ')
      await count.fill('37')
      const dashboard = page.getByRole('link', { name: 'Điều phối', exact: true })
      await dashboard.click()
      await page.getByRole('alertdialog').waitFor()
      await fit('NAV13-' + width)
      await button('Tiếp tục nhập').click()
      expect(await count.inputValue()).toBe('37')
      await dashboard.click()
      await button('Bỏ thay đổi').click()
      await page.waitForURL(origin + '/board')
      await page.getByRole('link', { name: 'Tài khoản', exact: true }).click()
      await button('+ Thêm tài khoản').click()
      await input('username').fill('fixture')
      await page.keyboard.press('Escape')
      await page.getByRole('alertdialog').waitFor()
      await page.keyboard.press('Escape')
      expect(await input('username').inputValue()).toBe('fixture')
      await page.mouse.click(5, 100)
      await button('Bỏ thay đổi').click()
      await page.getByRole('link', { name: 'Báo cáo', exact: true }).click()
      await page.getByText(/Không có dòng trong/).waitFor()
      await fit('62A-' + width)
      await button('Lưu Excel').click()
      await page.getByRole('dialog').waitFor()
      await fit('62C-' + width)
      await page.keyboard.press('Escape')
      await page.getByRole('link', { name: /Ngày cần xuất lại/ }).click()
      await page.getByText(/Không còn ngày/).waitFor()
      await fit('63A-' + width)
      await page.getByRole('link', { name: 'KPI vận hành' }).click()
      const formula = button('Cách tính Sử dụng giường')
      await formula.waitFor()
      await fit('65A-' + width)
      await formula.click()
      await page.getByRole('dialog').waitFor()
      await fit('65B-' + width)
      await page.keyboard.press('Escape')
      expect(await formula.evaluate((el) => el === document.activeElement)).toBe(true)
      await button('Cơ cấu và mô phỏng').click()
      await page.getByText(/Chưa có gói hoặc thủ thuật/).waitFor()
      await fit('65D-' + width)
      await button('Xuất tổng hợp').click()
      await page.getByRole('dialog').waitFor()
      await fit('65E-' + width)
      await page.mouse.click(4, 100)
      await page.getByRole('dialog').waitFor({ state: 'detached' })
      await page.getByRole('link', { name: 'Nhật ký', exact: true }).click()
      await page.getByRole('row').nth(1).waitFor()
      await fit('66A-' + width)
      await page.getByRole('row').nth(1).getByRole('button').click()
      await page.getByRole('dialog').waitFor()
      await fit('66B-' + width)
      await page.keyboard.press('Escape')
      await page.goto(origin + '/intake/print-sheet')
      await button('In phiếu A4').waitFor()
      await fit('67A-' + width)
      const pdf = await page.pdf({ preferCSSPageSize: true, displayHeaderFooter: false })
      expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1)
      await page.getByRole('link', { name: 'Nhập bù từ phiếu giấy' }).click()
      await page.getByLabel('Tìm bệnh nhân').fill('BN-001')
      await button('Chọn hồ sơ').waitFor()
      await fit('68A-' + width)
      await button('Chọn hồ sơ').click()
      const form = page.locator('#paper-form')
      await form.getByLabel('Mã phiếu').fill('TEST-' + width)
      await page.keyboard.press('Escape')
      await page.getByRole('alertdialog').getByRole('button', { name: 'Tiếp tục nhập' }).click()
      await form.getByLabel('Liệu trình').selectOption({ index: 1 })
      await form.getByLabel('Người xác nhận trên phiếu').fill('Người xác nhận mẫu')
      await form.getByLabel('Căn cứ xác nhận').fill('CT-01')
      await form.getByLabel('Mã bệnh').selectOption('D-TEST')
      await form.getByLabel('Kết quả buổi').selectOption('Hoàn tất')
      await form.getByLabel(/^Thủ thuật/).selectOption('MASSAGE')
      await form.getByLabel('Kết quả thủ thuật').selectOption('Hoàn tất')
      const on = width === 1024 ? '2025-12-01' : '2025-12-02'
      await form.getByLabel('Bắt đầu thực tế').fill(on + 'T08:00')
      await form.getByLabel('Kết thúc thực tế').fill(on + 'T08:30')
      await form.getByLabel('Nhân viên 1').selectOption({ index: 1 })
      await form.getByLabel('Vai trò 1').selectOption('Trực tiếp')
      await fit('68B-' + width)
      await button('Kiểm tra phiếu').click()
      await form.getByLabel('Người đối chiếu chuyên môn').selectOption({ index: 1 })
      await form.getByRole('checkbox').check()
      await form.getByLabel('Lý do nhập bù').fill('Đã kiểm trên phiếu mẫu')
      await fit('68C-' + width)
      await button('Xác minh chứng từ').click()
      await button('Xác minh phiếu').click()
      await button('Ghi nhập bù').click()
      await page.getByRole('alertdialog').waitFor()
      await fit('68D-' + width)
      await button('Xác nhận nhập bù').click()
      await page.getByText(/Đã nhập bù phiếu/).waitFor()
      await fit('68E-' + width)
      await page.getByRole('link', { name: 'Báo cáo', exact: true }).click()
      await page.getByRole('link', { name: 'Liệu trình vượt số buổi' }).click()
      await input('patient').fill('An Mẫu')
      await input('courseNo').fill('1')
      await button('Lọc kết quả').click()
      await button('An Mẫu').waitFor()
      await fit('64A-' + width)
      await button('An Mẫu').click()
      await button('Mở hồ sơ bệnh nhân').click()
      await page
        .getByRole('dialog')
        .getByText(/BN-001/)
        .first()
        .waitFor()
      await page.keyboard.press('Escape')
      await menu()
      await button('Đăng xuất').click()
      await page.getByRole('alertdialog').getByRole('button', { name: 'Đăng xuất' }).click()
      await input('username').waitFor()
    }
    await signIn(login.username, login.password)
    await page.getByRole('link', { name: 'Tài khoản', exact: true }).click()
    await button('+ Thêm tài khoản').click()
    await input('username').fill('lead')
    await input('displayName').fill('Trực Mẫu')
    await page.getByRole('checkbox', { name: 'Điều phối viên' }).check()
    await button('Tạo tài khoản').click()
    await button('Hiện mật khẩu').waitFor()
    await both('61C')
    await button('Hiện mật khẩu').click()
    const credential = await page.locator('code').innerText()
    await page.keyboard.press('Escape')
    await page.getByRole('checkbox', { name: 'Tôi đã nhận mật khẩu tạm' }).check()
    await button('Đóng').click()
    await menu()
    await button('Đăng xuất').click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Đăng xuất' }).click()
    await signIn('lead', credential)
    await page.getByRole('heading', { name: 'Đổi mật khẩu lần đầu' }).waitFor()
    await page.goto(origin + '/users')
    await input('current').waitFor()
    await both('60A')
    await input('current').fill(credential)
    const replacement = randomUUID()
    await input('password').fill(replacement)
    await input('repeat').fill(replacement)
    await button('Lưu và đăng nhập lại').click()
    await page.getByText(/Đã đổi mật khẩu/).waitFor()
    await signIn('lead', replacement)
    await menu()
    expect(await page.getByRole('link', { name: /^(Tài khoản|Nhật ký)$/ }).count()).toBe(0)
    await page.getByRole('link', { name: 'Tình trạng hệ thống' }).click()
    await page.getByRole('link', { name: 'Sao lưu và ổ đĩa' }).click()
    await page.getByText(/Chưa có bản ghi giám sát/).waitFor()
    expect(await button('Đặt ngưỡng GB').count()).toBe(0)
    await fit('NAV08')
    await page.goto(origin + '/users')
    await page.getByText('Không có quyền truy cập').waitFor()
    await page.goto(origin + '/audit')
    await page.getByText('Không có quyền xem nhật ký').waitFor()
    expect(await page.getByRole('table').count()).toBe(0)
    await both('66C')
    await page.goto(origin + '/reports/daily')
    await button('Lưu Excel').click()
    await page.getByRole('dialog').waitFor()
    await page.context().clearCookies()
    const check = page.waitForResponse((r) => r.url().endsWith('/auth/me'))
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    expect((await check).status()).toBe(401)
    await page.getByText('Cần đăng nhập lại').waitFor()
    expect(await page.getByRole('dialog').count()).toBe(0)
    await both('58C')
    const now = Date.now()
    await beginRecovery.execute({
      epoch: randomUUID(),
      datasetId: db.dataset,
      point: now - 2400000,
      startedAt: now - 2040000
    })
    await page.goto(origin + '/login')
    await signIn(login.username, login.password)
    await page.getByText(/Vượt mục tiêu 30 phút/).waitFor()
    expect(await page.locator('aside a[href^="/ops/recovery?tab="]').count()).toBe(6)
    expect(await page.locator('aside a:not([href^="/ops/recovery?tab="])').count()).toBe(0)
    await both('71A')
    for (const [tab, shot] of [
      ['history', '71C'],
      ['users', '71D'],
      ['exports', '71E'],
      ['stations', '']
    ] as const) {
      await page.locator('aside a[href$="tab=' + tab + '"]').click()
      await page.locator('aside a[href$="tab=' + tab + '"][aria-current="page"]').waitFor()
      if (shot) await both(shot)
    }
    expect(await button('Kết thúc đối chiếu').isDisabled()).toBe(true)
    await button('Đối chiếu').first().click()
    await page.getByLabel('Kết quả kiểm tra thực tế').selectOption('no')
    await page.getByLabel('Căn cứ đối chiếu').fill('Kiểm tại quầy mẫu')
    await page.getByLabel('Lý do').fill('Cần kiểm tra lại')
    await both('71B')
    await button('Ghi đối chiếu').click()
    await button('Ghi kết quả').click()
    await page.getByText('Còn sai lệch', { exact: true }).waitFor()
    await page.goto(origin + '/board')
    await page.waitForURL(origin + '/ops/recovery')
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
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
