import { readMigration } from '../migrations.js'
import { createServer } from 'node:https'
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

it('CAT-01 through CAT-09 opens the compiled workspace on local HTTPS, checks both viewports and commits with the signed-in user', async () => {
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
      await client.query(`UPDATE beds SET room_zone=CASE WHEN code<'G05' THEN 'Phòng A' ELSE 'Phòng B' END,
        display_name='Giường châm cứu '||right(code,2),
        operational_status=CASE WHEN code IN ('G02','G05','G07') THEN 'IN_TREATMENT'
          WHEN code='G04' THEN 'RESERVED' WHEN code='G08' THEN 'CLEANING' ELSE 'READY' END
        WHERE station_kind='TREATMENT_BED';
        UPDATE machines SET admin_status='MAINTENANCE' WHERE code='M03';
        UPDATE machines SET display_name='Máy điện châm' WHERE code='M10'`)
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
        clinical: {
          responsibilities: async () => ({ actual: 0, monitors: 0, plannedIds: [], busy: [] }),
          affectedOrders: async () => [],
          machineOccupied: async () => false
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
    for (const [width, height] of [
      [1440, 900],
      [1024, 768]
    ] as const) {
      await page.setViewportSize({ width, height })
      await page.goto(origin + '/resources')
      const g03 = button(/^G03/)
      await g03.focus()
      await page.keyboard.press('Enter')
      await drawer.waitFor()
      await page.getByLabel('Chọn máy thay thế').selectOption({ label: 'M10 · Máy điện châm (Cố định · Chưa gắn)' })
      await page.getByLabel('Lý do').fill('Dùng máy dự phòng trong thời gian bảo trì M03.')
      await page.getByText(/^Gắn M03/).waitFor()
      await page.evaluate(() => document.fonts.ready)
      await screenshot('swap-' + width)
      expect(
        await drawer
          .locator('button')
          .evaluateAll((items) => items.every((btn) => btn.getBoundingClientRect().height >= 48))
      ).toBe(true)
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll('main,dialog,form,footer')].every((e) => e.scrollWidth <= e.clientWidth + 1)
        )
      ).toBe(true)
      if (width === 1024) {
        for (let i = 0; i < 14; i++) {
          await page.keyboard.press(i < 10 ? 'Tab' : 'Shift+Tab')
          expect(await drawer.evaluate((el) => el.contains(document.activeElement))).toBe(true)
        }
        await page.getByLabel('Lý do').focus()
        await page.keyboard.press('Escape')
        await button('Bỏ thay đổi').click()
        await drawer.waitFor({ state: 'hidden' })
        expect(await g03.evaluate((el) => el === document.activeElement)).toBe(true)
      } else {
        await page.mouse.click(120, 240)
        const discard = page.getByRole('alertdialog')
        await discard.waitFor()
        expect(await button('Tiếp tục nhập').evaluate((el) => el === document.activeElement)).toBe(true)
        await page.keyboard.press('Shift+Tab')
        expect(await button('Bỏ thay đổi').evaluate((el) => el === document.activeElement)).toBe(true)
        await page.mouse.click(50, 220)
        await discard.waitFor({ state: 'hidden' })
        expect(await drawer.isVisible()).toBe(true)
        await page.mouse.click(120, 240)
        await discard.waitFor()
        await button('Tiếp tục nhập').click()
        expect(await page.getByLabel('Lý do').inputValue()).toContain('M03')
        await page.mouse.click(120, 240)
        await button('Bỏ thay đổi').click()
        await drawer.waitFor({ state: 'hidden' })
        await button('Bảng').click()
        await screenshot('table')
        await button('Sơ đồ').click()
      }
    }
    await button(/^G03/).click()
    await page.getByLabel('Chọn máy thay thế').selectOption({ label: 'M10 · Máy điện châm (Cố định · Chưa gắn)' })
    await page.getByLabel('Lý do').fill('Thay máy dự phòng.')
    await button('Gắn M10 vào G03').click()
    await button(/^G03.*M10/).waitFor()
    await button(/^G05/).click()
    await button('Ngừng dùng').click()
    await page.getByLabel('Lý do').fill('Điều chỉnh số giường.')
    await screenshot('retire')
    await button('Chờ ngừng dùng G05').click()
    await button('Xác nhận ngừng dùng').click()
    await button(/^G05.*Chờ ngừng dùng.*Đang điều trị.*M05/).waitFor()
    await button('Thêm trạm').click()
    await page.getByLabel('Mã trạm').fill('G10')
    await page.getByLabel('Tên trạm').fill('Giường châm cứu 10')
    await drawer.getByLabel('Khu vực').fill('Phòng B')
    await drawer.getByRole('button', { name: 'Thêm trạm' }).click()
    await button(/^G10/).waitFor()
    await page.setViewportSize({ width: 1440, height: 900 })
    await button(/^G03/).click()
    await page.getByText(/^Tháo M03/).waitFor()
    await page.getByText(/^Gắn M10/).waitFor()
    await button('Sửa thông tin').click()
    await drawer.getByLabel('Tên trạm').fill('Giường điều trị 03')
    await button('Lưu thay đổi').click()
    await drawer.waitFor({ state: 'hidden' })
    await button('Bảng').click()
    await button(/^G03.*Giường điều trị 03/).waitFor()
    await screenshot('stations')
    // A second command updates the name while the operator has only edited the room.
    await page.setViewportSize({ width: 1024, height: 768 })
    await button(/^G03.*Giường điều trị 03/).click()
    await button('Sửa thông tin').click()
    await drawer.getByLabel('Khu vực').fill('Phòng C')
    const session = await (await page.request.get(api + 'me')).json()
    const stations = origin + '/api/v1/resources/stations'
    const state = (await (await page.request.get(stations)).json()).value
    const bed = state.beds.find((b: { code: string }) => b.code === 'G03')
    const update = await page.request.patch(origin + '/api/v1/resources/beds/' + bed.id, {
      headers: { origin, 'X-CSRF-Token': session.csrfToken, 'Idempotency-Key': randomUUID() },
      data: {
        expectedRecoveryEpoch: state.recoveryEpoch,
        expectedConfigVersion: state.configVersion,
        reason: 'Đồng bộ tên trạm',
        data: { expectedVersion: bed.version, patch: { name: 'Giường phục hồi 03' } }
      }
    })
    expect(update.status()).toBe(200)
    const expectedConflict = page.waitForResponse((r) => r.url().endsWith('/beds/' + bed.id) && r.status() === 409)
    await button('Lưu thay đổi').click()
    await expectedConflict
    await button('Tải lại để đối chiếu').click()
    await drawer.getByText(/Hiện tại là Giường phục hồi 03/).waitFor()
    expect(await drawer.getByLabel('Tên trạm').inputValue()).toBe('Giường phục hồi 03')
    expect(await drawer.getByLabel('Khu vực').inputValue()).toBe('Phòng C')
    expect(await drawer.getByLabel('Khu vực').getAttribute('aria-describedby')).toBe('zone-saved')
    expect(await drawer.locator('#zone-saved').textContent()).toContain('Phòng A')
    expect(await drawer.getByLabel('Tên trạm').getAttribute('aria-describedby')).toBeNull()
    await screenshot('compare-1024')
    await button('Lưu thay đổi').click()
    await drawer.waitFor({ state: 'hidden' })
    const after = (await (await page.request.get(stations)).json()).value
    expect(after.beds.find((b: { code: string }) => b.code === 'G03')).toMatchObject({
      name: 'Giường phục hồi 03',
      zone: 'Phòng C'
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await button(/^Máy/).click()
    await button('Thêm máy').click()
    await button('Lưu động').click()
    await drawer.getByLabel('Mã máy').fill('M12')
    await drawer.getByLabel('Tên máy').fill('Máy điện châm dự phòng')
    await drawer.getByLabel('Loại thiết bị').fill('ELECTRO')
    await drawer.getByLabel('Vị trí cất máy').fill('Kho B')
    await screenshot('machines')
    await drawer.getByRole('button', { name: 'Thêm máy' }).click()
    await page.getByRole('row', { name: /M12.*Lưu động.*Kho B/ }).waitFor()

    const link = (name: string) => page.getByRole('link', { name, exact: true }).click()
    const field = (name: string) => drawer.getByLabel(name, { exact: name !== 'Lý do' })
    const fit = async (name: string) => {
      expect(
        await page.evaluate(() =>
          [...document.querySelectorAll('main,dialog,form,footer,nav,.sheet,fieldset')]
            .filter((el) => el.scrollWidth > el.clientWidth + 2)
            .map((el) => el.tagName + ' ' + el.className)
        )
      ).toEqual([])
      await screenshot(name)
    }
    const confirm = async (name: string) => {
      if (name === 'Phê duyệt và công bố') await field('Người duyệt chuyên môn').fill('Người mẫu')
      await field('Lý do').fill('Đối chiếu tại quầy')
      await button(name).click()
      await drawer.waitFor({ state: 'hidden' })
      await page.getByText('Đã lưu thay đổi.', { exact: true }).waitFor()
    }

    await page.getByRole('row', { name: /M06/ }).getByRole('button', { name: 'Bảo trì' }).click()
    await field('Lý do').fill('Kiểm tra máy')
    await button('Bảo trì M06').click()
    await drawer.waitFor({ state: 'hidden' })
    await page.getByRole('row', { name: /M06.*Bảo trì.*Hoàn tất/ }).waitFor()
    await button(/^Giường và bàn khám/).click()
    await button(/^G01/).click()
    await button('Tháo máy').click()
    await field('Vị trí cất máy').fill('Kho thử')
    await field('Lý do').fill('Di chuyển máy dự phòng')
    await fit('detach')
    await button('Tháo M01').click()
    await drawer.waitFor({ state: 'hidden' })
    const detached = (await (await page.request.get(stations)).json()).value
    expect(detached.machines.find((m: { code: string }) => m.code === 'M01')).toMatchObject({
      storageZone: 'Kho thử',
      location: null
    })
    await button(/^G10/).click()
    await button('Gắn máy').first().click()
    await drawer
      .getByLabel('Chọn máy cố định')
      .selectOption(detached.machines.find((m: { code: string }) => m.code === 'M01').id)
    await field('Lý do').fill('Gắn lần đầu')
    await button('Gắn M01 vào G10').click()
    await drawer.waitFor({ state: 'hidden' })
    await page.getByRole('row', { name: /G10.*M01/ }).waitFor()
    await link('Nhân viên')
    await button('Thêm nhân viên').click()
    await field('Mã nhân viên').fill('NV04')
    await field('Họ và tên').fill('Lan Minh')
    await field('Chức danh').fill('Kỹ thuật viên')
    await field('Có thể điều trị').check()
    expect(await field('Lý do').getAttribute('required')).toBeNull()
    expect(await drawer.getByRole('button', { name: 'Thêm nhân viên' }).isEnabled()).toBe(true)
    await fit('staff-create-1440')
    await drawer.getByRole('button', { name: 'Thêm nhân viên' }).click()
    await drawer.waitFor({ state: 'hidden' })
    await button('NV04 · Đi làm').click()
    await confirm('Xác nhận Đi làm')
    await page.reload()
    await button(/^Lan Minh/).waitFor()
    expect(await button('NV04 · Đi làm').getAttribute('aria-pressed')).toBe('true')
    await fit('staff-1440')
    await page.setViewportSize({ width: 1024, height: 768 })
    await button('NV04 · Nghỉ').click()
    expect(await button('Xác nhận Nghỉ').isDisabled()).toBe(true)
    await fit('staff-off-1024')
    await page.keyboard.press('Escape')
    await drawer.waitFor({ state: 'hidden' })
    await button(/^Lan Minh/).click()
    await fit('staff-1024')
    await page.keyboard.press('Escape')
    expect(await button(/^Lan Minh/).evaluate((el) => el === document.activeElement)).toBe(true)
    await link('Lịch làm việc')
    await button('Thêm ca làm việc').click()
    await field('Mã ca').fill('EV')
    await field('Giờ bắt đầu').fill('18:00')
    await field('Giờ kết thúc').fill('20:30')
    await drawer.getByText('20:10').waitFor()
    await fit('shift-1024')
    // Never add a window that is already running at test time.
    const hour = new Date(Date.now() + 7 * 3600000).getUTCHours()
    const evening = hour >= 18 && hour <= 20
    if (evening) {
      await field('Giờ kết thúc').fill('22:30')
      await field('Giờ bắt đầu').fill('21:30')
    }
    await confirm('Xác nhận thêm ca')
    await page.getByRole('row', { name: evening ? /EV.*22:10/ : /EV.*20:10/ }).waitFor()
    await page.setViewportSize({ width: 1440, height: 900 })
    await fit('calendar')
    await link('Danh mục')
    await link('Mã bệnh')
    await button('Thêm mã bệnh').click()
    await field('Mã bệnh').fill('DEMO-01')
    await field('Tên hiển thị').fill('Mã kiểm tra')
    await confirm('Lưu bản nháp')
    await button(/^DEMO-01/).click()
    expect(await button('Đối chiếu và duyệt').count()).toBe(1)
    await page.keyboard.press('Escape')
    await link('Tùy chọn điều phối')
    await page.getByLabel('Cân bằng tải').check()
    await page.getByLabel('Lý do').fill('Kiểm tra ưu tiên')
    await button('Lưu thay đổi').click()
    await page.getByText('Đã lưu thay đổi.', { exact: true }).waitFor()
    expect(await page.getByLabel('Cân bằng tải').isChecked()).toBe(true)
    expect(await page.getByText('Đã đối chiếu cấu hình mới').count()).toBe(0)
    await fit('preferences')

    const credentials = { username: 'clinical', password: randomUUID() }
    const user = await (await page.request.get(api + 'me')).json()
    const change = await page.request.post(origin + '/api/v1/users', {
      headers: { origin, 'X-CSRF-Token': user.csrfToken },
      data: { username: 'clinical', displayName: 'Chuyên môn mẫu', employeeId: null, roles: ['ADMIN'] }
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
    await page.goto(origin + '/catalog')
    await button(/^ELECTRO_ACUPUNCTURE/).click()
    await button('Sửa bản nháp').click()
    await fit('procedure-1440')
    await page.setViewportSize({ width: 1024, height: 768 })
    await fit('procedure-1024')
    await page.keyboard.press('Escape')
    await button(/^ELECTRO_ACUPUNCTURE/).click()
    await button('Đối chiếu và duyệt').click()
    await confirm('Phê duyệt và công bố')
    await link('Mã bệnh')
    await button(/^DEMO-01/).click()
    await button('Đối chiếu và duyệt').click()
    await drawer.getByText(/0 chỉ định cần kiểm tra/).waitFor()
    await fit('review-1024')
    await confirm('Phê duyệt và công bố')
    await page
      .getByRole('row', { name: /DEMO-01/ })
      .getByRole('button', { name: 'Sửa', exact: true })
      .click()
    await field('Tên hiển thị').fill('Mã minh họa sửa tại quầy')
    await field('Lý do').fill('Cập nhật tên hiển thị')
    expect(await button('Lưu và áp dụng').isDisabled()).toBe(true)
    await field('Người duyệt chuyên môn').fill('Người mẫu')
    await button('Lưu và áp dụng').click()
    const modal = page.getByRole('alertdialog')
    await modal.waitFor()
    await fit('apply-1024')
    await modal.getByRole('button', { name: 'Lưu và áp dụng' }).click()
    await drawer.waitFor({ state: 'hidden' })
    await button(/^DEMO-01.*v2/).waitFor()
    await link('Gói điều trị')
    await button('Thêm gói điều trị').click()
    await field('Mã gói điều trị').fill('GOI-MOI')
    await field('Tên hiển thị').fill('Gói điện châm')
    await drawer.getByLabel('Số buổi mặc định').fill('12')
    await drawer.getByLabel('Thêm thủ thuật').selectOption({ label: 'Điện châm · 27 phút' })
    await confirm('Lưu bản nháp')
    await button(/^GOI-MOI/).click()
    await button('Đối chiếu và duyệt').click()
    await confirm('Phê duyệt và công bố')
    await page.setViewportSize({ width: 1440, height: 900 })
    await fit('packages')
    await link('Chính sách')
    await button(/^DEFAULT/).click()
    await button('Sửa bản nháp').click()
    await drawer.getByLabel('Số lần tối đa').fill('25')
    await confirm('Lưu bản nháp')
    await button(/^DEFAULT/).click()
    await button('Đối chiếu và duyệt').click()
    await confirm('Phê duyệt và công bố')
    await button(/^DEFAULT/).click()
    await button('Chỉnh sửa').click()
    await drawer.getByLabel('Số lần tối đa').fill('18')
    await drawer.getByLabel('Số ngày sau khi').fill('9')
    await drawer.getByLabel('Số buổi liên tiếp').fill('35')
    await confirm('Lưu bản nháp')
    await button(/^DEFAULT.*v2/).click()
    await button('Đối chiếu và duyệt').click()
    await drawer.getByText(/0 chỉ định cần kiểm tra/).waitFor()
    await fit('policy')
    await confirm('Phê duyệt và công bố')
    await page.getByRole('row', { name: /18 lần.*9 ngày.*35 buổi.*Đang áp dụng/ }).waitFor()
    await link('Nguồn lực')
    await link('Nhân viên')
    await button(/^Lan Minh/).click()
    await button('Duyệt giới hạn').click()
    await drawer.getByLabel('Giới hạn giám sát đồng thời').fill('2')
    await confirm('Duyệt giới hạn')
    await button(/^Lan Minh/).click()
    await button('Năng lực chuyên môn').click()
    await drawer.getByText('Chưa có khoảng hiệu lực.').waitFor()
    await field('Hiệu lực từ').fill('2026-12-01T08:00')
    await field('Giám sát').check()
    await confirm('Duyệt kỹ năng')
    await button(/^Lan Minh/).click()
    await button('Năng lực chuyên môn').click()
    await drawer.getByText('Đang hiệu lực').waitFor()
    await fit('qualification')
    expect((await page.request.post(api + 'login', { headers: { origin }, data: login })).status()).toBe(200)
    await page.goto(origin + '/resources')
    const me = await (await page.request.get(api + 'me')).json()
    const issued = await page.request.post(origin + '/api/v1/users', {
      headers: { origin, 'X-CSRF-Token': me.csrfToken },
      data: { username: 'desk', displayName: 'Quầy mẫu', employeeId: null, roles: ['TEAM_LEAD'] }
    })
    expect(issued.status()).toBe(200)
    const current = (await issued.json()).temporaryPassword
    const desk = { username: 'desk', password: randomUUID() }
    const limited = await page.request.post(api + 'login', {
      headers: { origin },
      data: { username: 'desk', password: current }
    })
    const limitedCsrf = (await limited.json()).csrfToken
    expect(
      (
        await page.request.post(api + 'change-password', {
          headers: { origin, 'X-CSRF-Token': limitedCsrf },
          data: { current, password: desk.password }
        })
      ).status()
    ).toBe(204)
    expect((await page.request.post(api + 'login', { headers: { origin }, data: desk })).status()).toBe(200)
    await page.reload()
    await button(/^G03/).click()
    await page.getByText(/Điều phối viên · Chỉ xem/).waitFor()
    expect(await button(/Thêm trạm|Thay máy|Ngừng dùng$/).count()).toBe(0)
    expect(await page.getByText('Lịch sử gắn và tháo').count()).toBe(0)
    const rooms = page.locator('main section h2')
    expect((await rooms.allTextContents()).map((t) => t.slice(0, 7))).toEqual(['Phòng A', 'Phòng B', 'Phòng C'])
    const single = await button(/^G03/).boundingBox()
    expect(single?.height).toBeLessThan(120)
    await button(/^G03/).scrollIntoViewIfNeeded()
    await screenshot('read-only')
    // Chrome can also log a console error for the deliberate conflict above.
    expect(
      failures.filter(
        (message) => !(message.startsWith(origin + '/api/v1/resources/beds/' + bed.id + ' ') && message.includes('409'))
      )
    ).toEqual([])
    console.info('Chrome ' + chrome.version() + ' / HTTPS / 1440×900 + 1024×768')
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
