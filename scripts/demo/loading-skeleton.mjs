import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { importAccess } from './import-access.mjs'
import { startLocalWeb } from '../web.mjs'
import { launchBrowser } from './browser.mjs'

// Each run gets the local server's own disposable schema. Hold one request, never replace its response.
const app = await startLocalWeb({ port: 0, dispatch: true })
const dir = 'tmp/oc07-p1-web'
const errors = []
let browser
try {
  await mkdir(dir, { recursive: true })
  browser = await launchBrowser()
  const inspect = async (username, position, routes, width = 1366, height = 768) => {
    const ctx = await browser.newContext({
      baseURL: app.origin,
      viewport: { width, height },
      hasTouch: width < 1100,
      reducedMotion: width < 500 ? 'reduce' : 'no-preference'
    })
    try {
      if (username) {
        const result = await ctx.request.post('/api/v1/auth/login', {
          headers: { Origin: app.origin },
          data: { username, position, password: app.password }
        })
        assert.equal(result.status(), 200, username)
      }
      const page = await ctx.newPage()
      page.setDefaultTimeout(5000)
      page.on('pageerror', (e) => errors.push(e.message))
      for (const [url, endpoint, image] of routes) {
        let release
        const gate = new Promise((resolve) => {
          release = resolve
        })
        const pattern = endpoint.startsWith('/assets/') ? '**/assets/*.js' : '**/api/v1/**'
        const prefix = endpoint.startsWith('/') ? endpoint : '/api/v1/' + endpoint
        const isTarget = (req) => req.method() === 'GET' && new URL(req.url()).pathname.startsWith(prefix)
        const hold = async (route) => {
          if (isTarget(route.request())) await gate
          await route.continue()
        }
        await page.route(pattern, hold)
        try {
          const reached = page.waitForRequest(isTarget)
          const navigate = async () => {
            await page.goto(url, { waitUntil: 'domcontentloaded' })
            if (endpoint === 'intake/paper/patients')
              await page.getByRole('searchbox', { name: 'Tìm bệnh nhân' }).fill('CF7')
          }
          await Promise.all([reached, navigate()])
          const skeleton = page.locator('[data-skeleton]:visible').first()
          await skeleton.waitFor()
          await page.evaluate(() => document.fonts.ready)
          await delay(265)
          const state = await skeleton.evaluate((el) => ({
            variant: el.dataset.skeleton,
            label: el.textContent,
            status: el.role,
            focused: el.contains(document.activeElement),
            overflow: document.documentElement.scrollWidth > innerWidth + 1,
            motion: getComputedStyle(el.lastElementChild).animationName
          }))
          assert.equal(state.status, 'status')
          assert.ok(state.label && !state.focused && !state.overflow)
          if (width < 500) assert.equal(state.motion, 'none')
          assert.equal(
            await page.getByText(/Chưa có quyền tra cứu|Chưa có quyền xem lượt|Chưa có lượt cần xử lý/).count(),
            0
          )
          if (image) await page.screenshot({ path: dir + '/' + image + '.png', animations: 'disabled' })
          release()
          await page.locator('[data-skeleton]:visible').first().waitFor({ state: 'hidden' })
          await delay(210)
          await page.locator('[data-skeleton]:visible').first().waitFor({ state: 'hidden' })
          assert.equal(new URL(page.url()).pathname, url.split('?')[0])
          assert.equal(
            await page
              .locator('[role=alert]')
              .filter({ hasText: /Không có quyền|Không thể tải|Chưa tải được|Chưa thể tải|Chưa mở được/ })
              .count(),
            0
          )
          console.log(position ?? '', url, state.variant, state.label, 'OK')
        } catch (e) {
          console.log('Failed', url, endpoint, position, (await page.locator('body').innerText()).slice(0, 100))
          throw e
        } finally {
          release()
          await page.unroute(pattern, hold)
        }
      }
    } finally {
      await ctx.close()
    }
  }
  if (!process.argv.includes('--imports-only')) {
    await inspect(null, null, [['/login', 'system/client', '18-dang-nhap']], 390, 844)
    await inspect('owner', undefined, [
      ['/users', 'system/accounts', '19-tai-khoan'],
      ['/role-templates', 'system/accounts'],
      ['/settings', 'system/settings', '20-cau-hinh'],
      ['/sessions', 'system/sessions'],
      ['/audit', 'audit-logs'],
      ['/reports/kpis', 'reports/', '21-bao-cao'],
      ['/reports/daily', 'reports/'],
      ['/reports/discharges', 'reports/'],
      ['/reports/pending', 'reports/'],
      ['/reports/overruns', 'reports/'],
      ['/catalog?tab=conditions', 'catalog/conditions', '22-danh-muc'],
      ...['procedures', 'packages', 'diagnosis-codes', 'policies'].map((tab) => ['/catalog?tab=' + tab, 'catalog']),
      ['/catalog?tab=preferences', 'resources/operating-calendar'],
      ['/resources', 'resources/stations'],
      ['/resources?tab=staff', 'resources/'],
      ['/resources?tab=calendar', 'resources/'],
      ['/resources?tab=rooms', 'catalog/conditions'],
      ['/board', 'dispatch/board'],
      ['/simulation', 'system/features'],
      ['/intake', 'intake'],
      ['/change-password', 'auth/me'],
      ['/intake/history-import', 'system/features']
    ])
    for (const [user, role, label] of [
      ['reception', 'RECEPTION', '23-tiep-nhan'],
      ['doctor', 'DOCTOR', '24-ban-kham'],
      ['guide', 'GUIDE', '25-huong-dan'],
      ['dispatch', 'DISPATCH', '26-dieu-phoi'],
      ['tech', 'TECHNICIAN', '27-ktv'],
      ['records', 'RECORDS', '28-ho-so']
    ]) {
      const mobile = role === 'TECHNICIAN' || role === 'GUIDE'
      await inspect(
        user,
        role,
        [['/worklist', role === 'RECEPTION' ? 'flow' : 'worklist', label]],
        mobile ? 390 : 1024,
        mobile ? 844 : 768
      )
    }
  }
  const { admin, assign } = await importAccess(browser, app)
  await assign('reception', 'RECEPTION', ['PAPER_PRINT', 'PAPER_PREVIEW', 'HISTORY_UPLOAD', 'HISTORY_PREVIEW'])
  await admin.close()
  await inspect(
    'reception',
    'RECEPTION',
    [
      ['/worklist?paper=print', 'intake/paper/print', '29-phieu'],
      ['/worklist?paper=backfill', 'intake/paper/patients', '30-nhap-bu'],
      ['/worklist?history=1', '/assets/HistoryImport-', '31-lich-su']
    ],
    1024,
    768
  )
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await app.close()
}
