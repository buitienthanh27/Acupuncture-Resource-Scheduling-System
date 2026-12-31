import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { request } from 'node:http'
import { chromium } from 'playwright-core'
import { startLocalWeb } from './web.mjs'

const executablePath = [
  process.env.CLINICFLOW_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(file => file && existsSync(file))
if (!executablePath) throw new Error('Cần Chrome hoặc Edge, có thể đặt CLINICFLOW_BROWSER')
const pages = [
  ['/reports/daily','Báo cáo ngày'],['/reports/pending','Ngày cần xuất lại'],
  ['/reports/overruns','Liệu trình vượt số buổi'],['/reports/kpis','KPI vận hành'],
  ['/simulation','Mô phỏng công suất'],['/catalog','Thủ thuật'],
  ['/catalog?tab=packages','Gói điều trị'],['/catalog?tab=diagnosis-codes','Mã bệnh'],
  ['/catalog?tab=policies','Chính sách điều trị'],['/catalog?tab=preferences','Tùy chọn điều phối'],
  ['/users','Quản lý tài khoản'],['/audit','Nhật ký thao tác'],
  ['/intake','Tiếp nhận bệnh nhân'],['/intake?tab=queue','Lượt đang hoạt động'],
  ['/intake/history-import','Nhập lịch sử điều trị'],['/intake/print-sheet','Phiếu dự phòng'],
  ['/intake/backfill','Nhập bù từ phiếu giấy'],['/resources','Giường và máy'],
  ['/resources?tab=staff','Nhân viên'],['/resources?tab=calendar','Lịch làm việc'],
  ['/board','Điều phối điều trị'],
]
const local = await startLocalWeb({ port: 0 })
let browser
try {
  const { origin, password } = local
  const status = async (path, init) => (await fetch(origin + path, init)).status
  assert.equal(await status('/health/ready'), 200)
  assert.equal(await status('/api/v1/auth/me'), 401)
  assert.equal(await status('/api/v1/auth/login', { method: 'POST', headers: { Origin: 'https://other.invalid' } }), 403)
  const wrongHost = await new Promise((resolve, reject) => {
    request(origin + '/', { headers: { Host: 'other.invalid' } }, res => {
      res.resume()
      resolve(res.statusCode)
    }).on('error', reject).end()
  })
  assert.equal(wrongHost, 403)
  for (const path of ['/ops/status', '/setup', '/recover', '/api/v1/system/startup', '/api/v1/typo', '/unknown']) {
    assert.equal(await status(path), 404, path)
  }
  assert.equal(await status('/api/v1/auth/owner/recover', { method: 'POST', headers: { Origin: origin } }), 404)
  browser = await chromium.launch({ executablePath, headless: true })
  console.info('Web local · Chromium ' + browser.version())
  const failures = []
  for (const [username, width, height] of [['owner',1440,900], ['leader',1024,768], ['admin',1440,900]]) {
    const context = await browser.newContext({ baseURL: origin, viewport: { width, height } })
    const page = await context.newPage()
    page.setDefaultTimeout(9000)
    page.on('pageerror', e => failures.push(e.message.slice(0, 100)))
    page.on('response', res => {
      const path = new URL(res.url()).pathname
      if (res.status() >= 400 && !(path === '/api/v1/auth/me' && res.status() === 401))
        failures.push(path + ' ' + res.status())
    })
    async function heading(title) {
      try {
        await page.locator('h1').filter({hasText:title}).first().waitFor()
      } catch (error) {
        console.error(new URL(page.url()).pathname, title, await page.locator('h1').allTextContents(), failures)
        throw error
      }
    }
    const staff = username === 'owner'
    await page.goto(staff ? '/resources/staff' : '/')
    await page.waitForURL('/login')
    await page.locator('[name=username]').fill(username)
    await page.locator('[name=password]').fill(password)
    // The board header renders before scheduling and forecasting complete.
    const forecast = () => page.waitForResponse(res => new URL(res.url()).pathname === '/api/v1/dispatch/shift-capacity/evaluate')
    const [capacity] = await Promise.all([
      staff ? undefined : forecast(),
      page.getByRole('button',{name:'Đăng nhập',exact:true}).click(),
    ])
    if (!staff) assert.equal(capacity.status(),200)
    await page.waitForURL(staff ? '/resources?tab=staff' : '/board')
    await heading(staff ? 'Nhân viên' : 'Điều phối điều trị')
    const me = await context.request.get('/api/v1/auth/me')
    assert.equal(me.status(), 200)
    const { csrfToken } = await me.json()
    const post = (action, token) => context.request.post('/api/v1/auth/' + action, {
      headers:{ Origin: origin, 'X-CSRF-Token': token }, data: {}
    })
    assert.equal((await post('activity','wrong')).status(),403)
    assert.equal((await post('activity',csrfToken)).status(),200)
    if (staff) {
      await page.reload()
      await heading('Nhân viên')
      const drawer = page.getByRole('dialog')
      const button = name => page.getByRole('button',{name,exact:true})
      await button('Thêm nhân viên').click()
      await drawer.getByLabel('Mã nhân viên').fill('NV-WEB')
      await drawer.getByLabel('Họ và tên').fill('Nhân viên mẫu Web')
      await drawer.getByLabel('Chức danh').fill('Kỹ thuật viên')
      await drawer.getByLabel('Có thể điều trị').check()
      await drawer.getByRole('button',{name:'Thêm nhân viên'}).click()
      await drawer.waitFor({state:'hidden'})
      await page.reload()
      await button('NV-WEB · Đi làm').waitFor()

      // Keep a second signed-in viewer open while reception records a visit.
      const observer = await browser.newContext({baseURL:origin,viewport:{width:1024,height:768}})
      const board = await observer.newPage()
      board.setDefaultTimeout(12000)
      await board.goto('/board')
      await board.locator('[name=username]').fill('leader')
      await board.locator('[name=password]').fill(password)
      await board.getByRole('button',{name:'Đăng nhập',exact:true}).click()
      await board.locator('h1').filter({hasText:'Điều phối điều trị'}).waitFor()
      const observerLogin = await observer.request.get('/api/v1/auth/me')
      assert.equal(observerLogin.status(),200)
      const leader = await observerLogin.json()
      assert.notEqual(leader.csrfToken,csrfToken)
      assert.equal((await post('activity',leader.csrfToken)).status(),403)

      await page.goto('/intake')
      await button('Thêm bệnh nhân').click()
      await drawer.getByLabel('Mã bệnh nhân').fill('BN-WEB')
      await drawer.getByLabel('Họ và tên').fill('Khách Mẫu Web')
      await button('Lưu hồ sơ').click()
      await page.getByText('Đã tạo hồ sơ BN-WEB').waitFor()
      await button('Xem Khách Mẫu Web BN-WEB').click()
      await button('Tiếp nhận bệnh nhân').click()
      await drawer.getByLabel('Đã đối chiếu').check()
      await button('Xác nhận có mặt').click()
      await page.getByText(/BN-WEB · Đã ghi nhận/).waitFor()
      await board.goto('/intake/queue')
      await board.getByText('Khách Mẫu Web',{exact:true}).first().waitFor()
      await observer.close()
      assert.equal((await context.request.get('/api/v1/auth/me')).status(),200)
      console.info('Ghi nhân viên, F5, nhận bệnh nhân và đối chiếu hai phiên OK')
      await page.goto('/reports')
      await page.waitForURL('/reports/kpis')
      await heading('KPI vận hành')
      await page.getByRole('region',{name:'Trong kỳ',exact:true}).waitFor()
      await page.getByRole('link',{name:'Báo cáo ngày',exact:true}).click()
      await heading('Báo cáo ngày')
      async function download(action, file) {
        await page.getByRole('button',{name:action,exact:true}).click()
        const [saved] = await Promise.all([
          page.waitForEvent('download'),
          page.getByRole('button',{name:'Tải Excel',exact:true}).click(),
        ])
        assert.match(saved.suggestedFilename(), file)
        assert.equal(await saved.failure(), null)
        await saved.delete()
      }
      await download('Lưu Excel', /^ClinicFlow-Daily-\d{4}-\d{2}-\d{2}\.xlsx$/)
      await page.goto('/reports/kpis')
      await download('Xuất tổng hợp', /^ClinicFlow-KPI\.xlsx$/)
      await page.locator('a[href="/simulation"]').first().click()
      await heading('Mô phỏng công suất')
      for (const [path,title] of pages) {
        const [response, projection] = await Promise.all([page.goto(path), path === '/board' ? forecast() : undefined])
        if (projection) assert.equal(projection.status(),200)
        assert.equal(response.status(),200,path)
        assert.match(response.headers()['cache-control'],/no-store/)
        await heading(title)
        if (path==='/intake'||path==='/intake?tab=queue') {
          const tab=page.getByRole('button',{name:path==='/intake'?/^Hồ sơ bệnh nhân$/:/^Lượt đang hoạt động/})
          const length=await page.evaluate(()=>history.length)
          await tab.click()
          await tab.press('Enter')
          assert.equal(await page.evaluate(()=>history.length),length)
        }
        if (path==='/resources?tab=calendar') {
          const shift=page.getByRole('heading',{name:/^(Ca |Chưa có ca)/})
          await shift.waitFor()
          assert.doesNotMatch(await shift.innerText(),/undefined|null/)
        }
        if (path==='/intake/print-sheet'||path==='/intake/backfill') {
          await page.getByText(/Liên kết cũ không còn/).waitFor()
          assert.equal(await page.locator('a[href*="paper="]').count(),0)
          assert.equal(await page.getByRole('link',{name:'Về điều phối'}).getAttribute('href'),'/board')
        }
      }
      for (const alias of ['/intake/queue','/resources/calendar','/catalog/procedures','/catalog/packages',
        '/catalog/policies','/catalog/preferences','/catalog/diagnosis-codes']) {
        const destination = new URL((await context.request.get(alias)).url())
        assert.ok(pages.some(([path])=>path===destination.pathname+destination.search),alias)
      }
    } else if (username==='leader') {
      assert.equal(await page.locator('a[href="/users"],a[href="/audit"]').count(),0)
    }
    const cookie = (await context.cookies(origin)).find(item => item.name === 'clinicflow-access')
    assert.ok(cookie?.httpOnly)
    const stream = await fetch(origin + '/api/v1/events/station-board', {
      headers: { Cookie: cookie.name + '=' + cookie.value, Origin: origin },
      signal: AbortSignal.timeout(6000),
    })
    assert.equal(stream.status,200)
    assert.match(stream.headers.get('content-type'),/text\/event-stream/)
    const reader = stream.body.getReader()
    assert.match(new TextDecoder().decode((await reader.read()).value),/"type":"ready"/)
    await page.getByLabel('Tài khoản người trực').click()
    await page.getByRole('button',{name:'Đăng xuất',exact:true}).click()
    await page.getByRole('alertdialog').getByRole('button',{name:'Đăng xuất'}).click()
    await page.waitForURL('/login')
    assert.equal((await reader.read()).done,true)
    assert.equal((await context.request.get('/api/v1/auth/me')).status(),401)
    await context.close()
    assert.equal(await status('/health/ready'),200)
    console.info(username, width + '×' + height, 'OK')
  }
  assert.deepEqual(failures,[])
  console.info(pages.length + ' trang, đăng nhập, đường dẫn, tải lại, Excel, phân quyền, SSE và đăng xuất OK')
} finally {
  try { await browser?.close() } finally { await local.close() }
}
