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

it('DSP-05/06/10/11 and SIM-03, six dispatch groups on local HTTPS', async () => {
  const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(file => existsSync(file))
  if (!executablePath || !existsSync('dist/frontend/index.html')) throw new Error('Requires local Chrome or Edge and npm run build')
  const db = fixture()
  const role = 'runtime_' + db.schema
  const runtime = new Pool({ ...testDatabase(process.env), options: '-c search_path=' + db.schema + ',public -c role=' + role })
  const chrome = await chromium.launch({ executablePath, headless: true,
    env: Object.fromEntries(Object.entries(process.env)
      .filter(([key]) => /^(SystemRoot|WINDIR|TEMP|TMP|LOCALAPPDATA|APPDATA|USERPROFILE|PATH)$/i.test(key))) })
  const pair = await generate([{ name: 'commonName', value: '127.0.0.1' }], { keySize: 2048, algorithm: 'sha256' })
  const server = createServer({ cert: pair.cert, key: pair.private })
  try {
    await db.create()
    const ddl = await readMigration('020_identity_audit')
    await db.tx.run(async tx => {
      const client = db.tx.resolve(tx)
      await client.query('CREATE ROLE '+role+' NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE')
      await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)",[role])
      await client.query(ddl)
      for(const file of ['030_intake_diagnoses','031_exam_reservations','040_treatment_execution'] as const){
        await client.query(await readMigration(file))
      }
    })
    let initial = true, origin = ''
    const token = randomUUID()
    const failures: string[] = []
    const { router, events } = protectedApi(new PgUnitOfWork(runtime), {
      async inspect() { return { binding: initial ? 'handover' as const : 'established' as const, recovery: false, autoResumeRequired: false } },
      async requireAutoConfirmation() {}, enableAutoEvaluation() {},
    }, {
      origin: () => origin, attemptsPerMinute: 90, failureLimit: 4, cooldownMs: 60000, datasetId: db.dataset,
      async handover(req) { return req.get('x-test-handover') === token ? db.dataset : null },
      publish: vi.fn(), notifyFailure: vi.fn(), revokeStreams: vi.fn(),
    })
    server.on('request', createApp({ ready: async () => true, development: false, launchKey: undefined,
      startup: { async read() { throw new Error('Unexpected startup') } } },
    { catalog: router, spaOrigin: '', assets: resolve('dist/frontend'), onError: () => failures.push('server error') }))
    server.listen(0, '127.0.0.1')
    await once(server,'listening')
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Missing port')
    origin = 'https://127.0.0.1:' + address.port
    const page = await chrome.newPage({ ignoreHTTPSErrors: true })
    page.setDefaultTimeout(8500)
    page.on('response',async r=>{if(r.status()>=400)failures.push(r.url()+' '+(await r.text()).slice(0,300))})
    page.on('pageerror', e => failures.push(e.message))
    page.on('console', msg => { if (msg.type() === 'error') failures.push(msg.location().url + ' ' + msg.text()) })
    page.on('request', req => { if (new URL(req.url()).origin !== origin) failures.push('Non-local request') })
    const login = { username:'owner', password:randomUUID() }
    const api = origin + '/api/v1/auth/'
    expect((await page.request.post(api+'owner/initialize', { headers: {origin, 'x-test-handover':token},
      data: {...login,displayName:'Tài khoản mẫu'} })).status()).toBe(200)
    initial = false
    const owner=await page.request.post(api+'login', { headers:{origin},data:login })
    expect(owner.status()).toBe(200)
    const button = (name: string | RegExp) => page.getByRole('button',{name, exact:typeof name === 'string'})
    const drawer = page.getByRole('dialog')
    const screenshot = async (name: string) => {
      if (process.env.CLINICFLOW_SCREENSHOTS) await page.screenshot({ path: resolve(process.env.CLINICFLOW_SCREENSHOTS,name+'.png') })
    }
    const headers={origin,'X-CSRF-Token':(await owner.json()).csrfToken}
    const root=origin+'/api/v1/'
    const medic=await chrome.newPage({ignoreHTTPSErrors:true})
    async function account(client:typeof page,username:string,role:string){
      const password=randomUUID()
      const created=await page.request.post(root+'users',{headers,data:{username,displayName:'Mẫu',employeeId:null,roles:[role]}})
      const current=(await created.json()).temporaryPassword
      const sign=async(pw:string)=>({origin,'X-CSRF-Token':(await (await client.request.post(api+'login',
        {headers:{origin},data:{username,password:pw}})).json()).csrfToken})
      expect((await client.request.post(api+'change-password',{headers:await sign(current),data:{current,password}})).status()).toBe(204)
      return sign(password)
    }
    const medical=await account(medic,'medic','ADMIN')
    const windowKey='2026-12-18/TEST'
    const operator=(await runtime.query("SELECT id FROM users WHERE username='owner'")).rows[0].id
    const now = Date.now()
    await db.pool.query(`UPDATE clinic_operational_state SET active_window_key=$1,active_window_snapshot=$2,
      intake_gate_status='OPEN' WHERE id=1`, [windowKey, { key: windowKey, start: now-60000, end: now+3600000,
      cutoff: now+2400000, calendarVersion:1, openedAt:now-1000, openedBy:operator }])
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
    const config=(await runtime.query('SELECT config_version FROM clinic_operational_state')).rows[0].config_version
    const envelope={expectedConfigVersion:config,expectedRecoveryEpoch:db.epoch,reason:'Test'}
    const prepare=async(name:string,code:string)=>{
      const patientId=randomUUID()
      await runtime.query('INSERT INTO patients(id,internal_code,display_name) VALUES ($1,$2,$3)',[patientId,code,name])
      const admission=await page.request.post(root+'intake/check-in',{headers:{...headers,'Idempotency-Key':randomUUID()},
        data:{...envelope,data:{patientId,patientVersion:1,present:true,windowKey,courseId:null,courseVersion:null,external:true}}})
      expect(admission.status()).toBe(200)
      const {visitId,courseId}=(await admission.json()).value
      const path=root+'visits/'+visitId+'/'
      const options=(await (await medic.request.get(path+'order-options',{headers:medical,params:{patientId}})).json()).value
      const order=await medic.request.post(path+'confirm-order',{headers:{...medical,'Idempotency-Key':randomUUID()},
        data:{...envelope,data:{patientId,courseId,courseVersion:1,version:1,historyRevision:options.historyRevision,
          employeeId:employee,diagnosisId:options.diagnoses[0].id,packageId,total:10,clinicalReason:'Test',
          source:'EXT-TEST',externalVerified:true,allowReorder:false,review:null}}})
      expect(order.status()).toBe(200)
    }
    await prepare('An Mẫu','BN-001')
    await prepare('Bình Mẫu','BN-002')
    const fit=async(name:string)=>{
      await page.evaluate(()=>document.fonts.ready)
      await page.waitForFunction(()=>!document.getAnimations().some(a=>a.playState==='running'))
      await screenshot(name)
      expect(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('main,dialog,form,section,footer,header,nav')]
        .filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.tagName))).toEqual([])
    }
    const press=(name:string|RegExp)=>button(name).click()

    const close=async()=>{await page.keyboard.press('Escape');if(await button('Bỏ thay đổi').count())await press('Bỏ thay đổi');await drawer.waitFor({state:'hidden'})}
    await page.setViewportSize({width:1440,height:900})
    // A terminal stream response must not strand the operator on a permanently stale board.
    await page.route('**/events/station-board',route=>route.fulfill({status:204}),{times:1})
    await page.goto(origin+'/board')
    await page.getByText(/Mất kết nối cập nhật/).first().waitFor()
    const review=/Xem và duyệt/
    await button(review).waitFor()
    await button('Chi tiết').waitFor()
    await fit('44-board')
    await press(review)
    await drawer.getByText(/Vì sao chọn/).waitFor()
    await fit('44-review')
    await close()
    expect(await button(review).evaluate(el=>el===document.activeElement)).toBe(true)
    await page.setViewportSize({width:1024,height:768})
    await fit('44-compact')
    await press(/^G01/)
    await drawer.waitFor()
    const rect=await drawer.boundingBox()
    await page.mouse.move(rect!.x+90,rect!.y+34)
    await page.mouse.down()
    await page.mouse.move(40,200,{steps:6})
    await page.mouse.up()
    expect(await drawer.isVisible()).toBe(true)
    await page.mouse.click(40,200)
    await drawer.waitFor({state:'hidden'})
    await press(/Bình Mẫu/)
    expect(await button(review).count()).toBe(0)
    await page.getByText(/Dự kiến sau/).first().waitFor()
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
    await page.getByRole('link',{name:'Mô phỏng'}).click()
    await press('Chạy mô phỏng')
    await page.getByText('1 / 2',{exact:true}).waitFor()
    await fit('49-results')
    await press('So sánh A và B')
    await page.getByText(/\+1 lượt hoàn tất · -17 phút chờ/).waitFor()
    await fit('49-compare')
    await page.setViewportSize({width:1440,height:900})
    await press('Kết quả')
    await press('B · Thêm 1 nhân viên')
    await page.getByText('2 / 2',{exact:true}).waitFor()
    await fit('49-wide')
    await press('Thông tin lần chạy')
    await page.getByText(/Mã kiểm tra đầu vào/).waitFor()
    await press('Giới hạn')
    await page.getByText(/Trần theo giường · 2 lượt/).waitFor()
    await page.setViewportSize({width:1024,height:768})
    await account(page,'leader','TEAM_LEAD')
    await page.goto(origin+'/board')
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
    await db.pool.query("UPDATE clinic_operational_state SET board_revision=board_revision+1")
    events.publish()
    await drawer.getByText(/Dữ liệu đã thay đổi/).waitFor()
    expect(await button('Xác nhận phân công').isDisabled()).toBe(true)
    await press('Tính lại phương án')
    await drawer.waitFor({state:'hidden'})
    await button('Chi tiết').waitFor()
    const other=(await runtime.query('SELECT id FROM employees WHERE can_treat_on_bed AND id<>$1 LIMIT 1',[employee])).rows[0].id
    await db.pool.query(`INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,can_perform_setup,
      can_monitor,can_perform_closeout,approved_by_user_id,approved_at)
      SELECT $1,id,true,true,true,true,$2,now() FROM procedures`,[other,operator])
    await page.setViewportSize({width:1440,height:900})
    await page.reload()
    await press('Xem và duyệt 2 lượt')
    await fit('44-group')
    await press(/Duyệt \d+ phân công/)
    await page.getByText(/Đã giữ chỗ cho/).waitFor()
    expect((await runtime.query("SELECT status FROM treatment_sessions")).rows).toEqual([{status:'RESERVED'},{status:'RESERVED'}])
    await button('Tải lại').waitFor()
    expect(await page.getByText('Đã giữ',{exact:true}).count()).toBe(2)
    await fit('44-assigned')
    expect(failures).toEqual([])
  } finally {
    await chrome.close()
    server.close()
    await runtime.end()
    await db.close()
    const admin = new Pool(testDatabase(process.env))
    try { await admin.query('DROP ROLE IF EXISTS '+role) } finally { await admin.end() }
  }
},90000)
