import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { startLocalWeb } from './web.mjs'
import { launchBrowser, showStation } from './demo/browser.mjs'
import { sandbox } from './demo/database.mjs'
import { seedPatientDirectory,seedPatientDay } from './demo/patients.mjs'
import {capture} from './demo/workspace-readiness.mjs'

async function checkIntakeColumns(page,panel,longList=false){
  const previous=page.viewportSize()
  try{
    for(const [width,height] of [[1920,1080],[1440,900],[1366,768],[1024,768],[901,720],[768,1024],[390,844],[320,680]]){
      await page.setViewportSize({width,height})
      const layout=await panel.evaluate((right,scroll)=>{
        const left=right.previousElementSibling
        const tab=left.querySelector('[role=tabpanel]:not([hidden])')
        if(scroll&&innerWidth>900)tab.scrollTop=tab.scrollHeight
        const a=left.getBoundingClientRect(),b=right.getBoundingClientRect()
        const overflow=[left,right,tab,...right.children].some(el=>el.scrollWidth>el.clientWidth+1)
        return {top:a.top-b.top,bottom:a.bottom-b.bottom,width:a.width-b.width,stacked:b.bottom<=a.top,
          scrolled:tab.scrollTop>0,overflow,visible:b.top>=0&&b.bottom<=innerHeight+1}
      },longList)
      assert.ok(!layout.overflow,'Tràn ngang '+width)
      if(width<=900)assert.ok(layout.stacked,'Hồ sơ ở trên danh sách '+width)
      else{
        assert.ok(layout.visible&&Math.abs(layout.top)<=1&&Math.abs(layout.bottom)<=1,'Hai cột thẳng hàng '+width)
        if(width>=1200)assert.ok(Math.abs(layout.width)<=1,'Hai cột rộng bằng nhau '+width)
        if(longList)assert.ok(layout.scrolled,'Cuộn riêng danh sách dài '+width)
      }
      if(process.env.CLINICFLOW_SHOTS&&[1366,1920].includes(width))
        await page.screenshot({animations:'disabled',path:process.env.CLINICFLOW_SHOTS+'/'+(longList?'long':'short')+'-'+width+'.png'})
    }
  }finally{await page.setViewportSize(previous)}
}

async function checkPatientDirectory(page){
  const table=page.getByRole('table',{name:'Danh sách bệnh nhân'})
  const open=table.getByRole('button',{name:'Mở hồ sơ BN-001',exact:true})
  await open.waitFor()
  assert.deepEqual(await table.getByRole('columnheader').allTextContents(),
    ['Bệnh nhân','Ngày đến gần đây','Lượt hiện tại','Thao tác'])
  for(const detail of [false,true]){
    if(detail)await open.press('Enter')
    if(detail)await page.getByRole('button',{name:'Đóng hồ sơ'}).waitFor()
    for(const selector of ['[aria-label^="Lịch sử "]','[data-open-result]']){
      const xs=await table.locator('tbody tr').evaluateAll((rows,selector)=>rows
        .map(row=>row.querySelector(selector)?.getBoundingClientRect().left)
        .filter(x=>x!=null),selector)
      assert.ok(xs.length>=2&&Math.max(...xs)-Math.min(...xs)<=1,selector+' lệch cột '+xs)
    }
  }
  await page.getByRole('button',{name:'Đóng hồ sơ'}).press('Enter')
  await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Mở hồ sơ BN-001')
}

async function checkDirectoryRefresh(page, search) {
  const table = page.locator('table[aria-label="Danh sách bệnh nhân"]')
  const held = Promise.withResolvers()
  const route = async request => {
    await held.promise
    await request.continue().catch(() => {})
  }
  const url = '**/api/v1/patients/directory'
  await page.route(url, route, {times:1})
  const row = await table.locator('tbody tr').first().elementHandle()
  try {
    const started = page.waitForRequest(url)
    await search.fill('BN-0')
    await started
    assert.ok(await table.evaluate(e => e.inert && e.getAttribute('aria-busy') === 'true'))
    assert.equal(await row.evaluate(e => e.isConnected),true)
    assert.equal(await page.locator('[data-skeleton]:visible').count(),0)
    await search.press('Enter')
    assert.equal(await page.getByRole('complementary',{name:'Hồ sơ bệnh nhân'}).count(),0)
  } finally {
    held.resolve()
    await page.unroute(url,route)
  }
  await page.getByRole('button',{name:'Mở hồ sơ BN-005'}).waitFor()
  await search.fill('')
  await page.getByRole('button',{name:'Mở hồ sơ CF7-01'}).waitFor()
}

async function checkMobileProfile(page) {
  const original = page.viewportSize()
  try {
    for(const width of [320,390]){
      await page.setViewportSize({width,height:740})
      const trigger=page.getByRole('button',{name:'Mở hồ sơ BN-005'})
      await trigger.evaluate(e=>e.scrollIntoView({block:'center'}))
      await trigger.tap()
      const panel=page.getByRole('complementary',{name:'Hồ sơ bệnh nhân'})
      await panel.getByText('BN-005',{exact:true}).waitFor()
      await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Hồ sơ bệnh nhân')
      const close=panel.getByRole('button',{name:'Đóng hồ sơ'})
      assert.ok(await close.evaluate(e=>{
        const r=e.getBoundingClientRect()
        const bar=document.querySelector('header').getBoundingClientRect()
        return bar.top>=0 && r.top>=bar.bottom && r.bottom<=innerHeight && r.right<=innerWidth
      }))
      await close.tap()
      await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Mở hồ sơ BN-005')
    }
  } finally { await page.setViewportSize(original) }
}

async function checkTodayFilters(page){
  const panel=page.getByRole('tabpanel',{name:'Lượt hôm nay'})
  const filters=panel.getByRole('group',{name:'Lọc lượt hôm nay'})
  const open=filters.getByRole('button',{name:/^Chưa xong/})
  const returning=filters.getByRole('button',{name:/^Hẹn quay lại/})
  const snapshot=()=>panel.evaluate(el=>({
    summary:el.querySelector('p[role=status]')?.textContent,
    buttons:[...el.querySelectorAll('[aria-pressed]')].map(b=>[b.textContent,b.offsetLeft,b.offsetTop]),
    skeleton:!!el.querySelector('[data-skeleton]')
  }))
  const initial=await snapshot()
  const url='**/api/v1/patients/today'
  const release=Promise.withResolvers()
  await page.route(url,async route=>{
    await release.promise
    await route.continue()
  },{times:1})
  const request=page.waitForRequest(url)
  await open.click()
  const repeated=await snapshot()
  await returning.click()
  try{
    assert.equal((await request).postDataJSON().filter,'RETURNING')
    assert.deepEqual(repeated,initial)
    assert.deepEqual(await snapshot(),initial)
    assert.equal(await open.getAttribute('aria-pressed'),'true')
    assert.equal(await returning.getAttribute('aria-busy'),'true')
    assert.equal(await panel.locator('ul[inert]').count(),1)
    assert.equal(await returning.evaluate(b=>b===document.activeElement),true)
  }finally{release.resolve()}
  await panel.getByRole('button',{name:'Tra hồ sơ',exact:true}).waitFor()
  await returning.press('Enter')
  assert.equal(await returning.getAttribute('aria-pressed'),'true')
  assert.deepEqual(await snapshot(),initial)
  const reads=[]
  const observe=request=>{
    if(new URL(request.url()).pathname.endsWith('/patients/today'))reads.push(request.postDataJSON().filter)
  }
  page.on('request',observe)
  try{
    const done=page.waitForResponse(url)
    await page.getByRole('button',{name:'Cập nhật',exact:true}).click()
    await (await done).finished()
    assert.deepEqual(reads,['RETURNING'])
  }finally{page.off('request',observe)}
}

let database
const demo = await startLocalWeb({port:Number(process.env.CLINICFLOW_SMOKE_PORT??0),
  createDb:async()=>database=await sandbox()})
let browser
try {
  browser = await launchBrowser()
  const [a,b] = await Promise.all([0,1].map(async i=>{
    const origin=demo.origin
    const profile=await browser.newContext()
    const page=await profile.newPage()
    page.setDefaultTimeout(9000)
    await page.setViewportSize(i?{width:1024,height:768}:{width:1440,height:900})
    const request=profile.request
    const get=path=>request.get(origin+'/api/v1/'+path)
    const post=(path,data,csrfToken='',from=origin)=>request.post(origin+'/api/v1/auth/'+path,{
      headers:{Origin:from,'X-CSRF-Token':csrfToken},data,
    })
    async function login(username,position) {
      await showStation(page)
      await page.goto(origin+'/login')
      await page.locator('[name=username]').fill(username)
      await page.locator('[name=password]').fill(demo.password)
      const [response]=await Promise.all([
        page.waitForResponse(r=>r.url()===origin+'/api/v1/worklist'),
        page.getByRole('button',{name:'Đăng nhập',exact:true}).click().then(async()=>{
          if(username==='doctor')await page.getByRole('button',{name:'Chọn Bàn khám'}).click()
        }),
      ])
      assert.equal(response.status(),200)
      assert.match(response.headers()['cache-control'],/no-store/)
      const result=await response.json()
      assert.equal(result.position,position)
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true)
      assert.equal((await (await get('auth/me')).json()).position,position)
      assert.doesNotMatch(JSON.stringify(result),/email|phone|diagnosis|assignee|actorId|token|amount|password/i)
      await page.waitForURL(origin+'/worklist')
      await page.locator('h1').waitFor()
      return result.items
    }
    assert.equal((await get('worklist')).status(),401)
    return {get,post,login,page,origin,request}
  }))
  async function preview(station,path,data,status){
    const {csrfToken}=await (await station.get('auth/me')).json()
    const res=await station.request.post(station.origin+'/api/v1/'+path,{
      headers:{Origin:station.origin,'X-CSRF-Token':csrfToken},data,
    })
    assert.equal(res.status(),status,path+' · '+res.status())
    const body=await res.json()
    if(status!==200)assert.doesNotMatch(JSON.stringify(body),/patientName|phoneTail|plan|slots|templates|CF7-|BROWSER-/i)
    return body
  }
  async function outsideAssignment(station,item){
    const summary=await station.get('worklist/'+item.id+'/summary')
    assert.equal(summary.status(),404)
    assert.equal(await summary.text(),await (await station.get('worklist/'+randomUUID()+'/summary')).text())
    for(const [path,id] of [['worklist/',item.id],['flow/',item.visitId]]){
      const hidden=await station.get(path+id)
      const missing=await station.get(path+randomUUID())
      assert.equal(hidden.status(),404,path)
      assert.equal(missing.status(),404,path)
      assert.equal(await hidden.text(),await missing.text(),path)
      assert.doesNotMatch(await hidden.text(),/CF7-|patientName|patientCode|steps|query|assignee|employeeId/i)
    }
  }
  async function noReports(station){
    // Valid report parameters distinguish a denied export from a rejected date.
    const date='2026-12-22'
    for(const [name,query] of [['daily-executions','date='+date],['kpis','date='+date],['discharges','from='+date+'&to='+date]]){
      for(const suffix of ['','.xlsx']){
        const path='reports/'+name+suffix+'?'+query
        const response=await station.get(path)
        assert.equal(response.status(),404,path)
        assert.equal(response.headers()['content-disposition'],undefined)
        assert.doesNotMatch(response.headers()['content-type']??'',/spreadsheet|octet-stream/)
        assert.doesNotMatch(await response.text(),/CF7-|patientName|patientCode|rows|exportId|employeeId|PK\x03\x04/i)
      }
    }
  }
  async function picture(page,name){
    if(!process.env.CLINICFLOW_SHOTS)return
    const prior=page.viewportSize()
    try{
      for(const width of [1440,390]){
        await page.setViewportSize({width,height:width===1440?900:844})
        await page.screenshot({animations:'disabled',path:process.env.CLINICFLOW_SHOTS+'/'+name+width+'.png'})
      }
    }finally{await page.setViewportSize(prior)}
  }
  const rows=await a.login('reception','RECEPTION')
  assert.equal(rows.filter(r=>r.patientCode.startsWith('CF7-')).length,4)
  assert.ok(rows.every(r=>r.kind==='VISIT'&&r.services.length===0))
  assert.equal((await a.get('worklist?reminders=true')).status(),403)
  const dispatch=await b.login('dispatch','DISPATCH')
  assert.equal(dispatch.filter(r=>r.reminder).length,1)
  assert.equal((await (await a.get('auth/me')).json()).position,'RECEPTION')
  console.info('Tiếp nhận, Điều phối · hai phiên độc lập trên cùng nguồn OK')
  await showStation(a.page)
  await a.page.getByRole('heading',{name:'Bệnh nhân',exact:true}).waitFor()
  await picture(a.page,'benh-nhan-tiep-nhan')
  const queryBox=a.page.getByRole('searchbox',{name:'Tìm bệnh nhân'})
  const currentJob=rows.find(row=>row.patientCode==='CF7-01')
  await database.pool.query("UPDATE patients SET birth_date='1986-03-19',birth_year=1986,gender='FEMALE' WHERE internal_code='CF7-01'")
  assert.ok(rows.every(row=>!('summary' in row)))
  const summary=await a.get('worklist/'+currentJob.id+'/summary')
  assert.equal(summary.status(),200)
  assert.match(summary.headers()['cache-control'],/no-store/)
  const resultSummary=await summary.json()
  assert.equal(resultSummary.visitId,currentJob.visitId)
  assert.deepEqual(resultSummary.summary.identity,{birthYear:1986,birthDate:'1986-03-19',gender:'FEMALE'})
  assert.doesNotMatch(JSON.stringify(resultSummary),/nationalId|phone|systolic|diastolic|diagnosis|employeeId|patientId|examiner/i)
  const actual=await database.pool.query('SELECT arrived_at,bp_measured_at FROM visits WHERE id=$1',[currentJob.visitId])
  assert.equal(Date.parse(resultSummary.summary.arrivedAt),actual.rows[0].arrived_at.getTime())
  assert.equal(resultSummary.summary.measuredAt,null)
  assert.equal(resultSummary.summary.examination.startedAt,null)
  await queryBox.fill('CF7-01')
  await a.page.getByRole('button',{name:'Mở hồ sơ CF7-01'}).click()
  await a.page.getByRole('region',{name:'Hồ sơ bệnh nhân'}).or(a.page.getByRole('complementary',{name:'Hồ sơ bệnh nhân'})).waitFor()
  const timeline=a.page.getByRole('list',{name:'Các mốc của lượt'})
  await timeline.getByText('Bàn khám').waitFor()
  await a.page.getByText('19/03/1986 · Nữ',{exact:true}).waitFor()
  assert.equal(await timeline.locator('time').count(),1)
  assert.equal(await timeline.getByText('Hướng dẫn').count(),0)
  await capture(a.page,'ps-profile',a.page.getByRole('complementary',{name:'Hồ sơ bệnh nhân'}))
  await checkIntakeColumns(a.page,a.page.getByRole('complementary',{name:'Hồ sơ bệnh nhân'}))
  const progressButton=a.page.getByRole('button',{name:'Tiến trình lượt',exact:true})
  await progressButton.press('Space')
  await timeline.waitFor({state:'hidden'})
  await progressButton.press('Enter')
  await timeline.waitFor()
  await a.page.getByRole('button',{name:'Xem theo khoảng ngày'}).click()
  await a.page.getByRole('dialog',{name:'Lịch sử đến và thực hiện'}).waitFor()
  await picture(a.page,'benh-nhan-lich-su')
  await a.page.keyboard.press('Escape')
  await a.page.getByRole('button',{name:'Mở lượt đang có'}).click()
  await a.page.getByRole('complementary',{name:'Chi tiết lượt'}).waitFor()
  await a.page.getByRole('button',{name:'Đóng lượt'}).click()
  await a.page.route('**/api/v1/worklist/*/summary',route=>route.abort('failed'),{times:1})
  await queryBox.fill('CF7-01')
  await a.page.getByRole('button',{name:'Mở hồ sơ CF7-01'}).click()
  await a.page.getByRole('alert').getByRole('button',{name:'Thử lại'}).click()
  await timeline.waitFor()
  await a.page.getByRole('button',{name:'Đóng hồ sơ'}).click()
  await a.page.getByRole('tab',{name:'Lượt hôm nay'}).click()
  await a.page.getByRole('button',{name:/Chưa xong/}).waitFor()
  await a.page.getByRole('button',{name:/Hẹn quay lại/}).click()
  await a.page.getByRole('tab',{name:'Danh sách bệnh nhân'}).click()
  await queryBox.fill('')
  for(const width of [1440,1024,390,320]){
    await a.page.setViewportSize({width,height:768})
    assert.equal(await a.page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true)
    assert.equal(await queryBox.isVisible(),true)
  }
  await a.page.emulateMedia({reducedMotion:'reduce'})
  await queryBox.focus()
  await a.page.keyboard.press('Tab')
  assert.equal(await a.page.evaluate(()=>document.activeElement?.tagName==='BUTTON'),true)
  await a.page.setViewportSize({width:1440,height:900})
  await checkPatientDirectory(a.page)
  await checkDirectoryRefresh(a.page,queryBox)
  console.info('Bệnh nhân · tra cứu, lịch sử, bộ lọc, bàn phím và 4 kích thước OK')
  await seedPatientDirectory(database)
  await queryBox.fill('Mẫu danh sách dài')
  await a.page.getByRole('button',{name:'Mở hồ sơ WEB-LARGE-0025'}).waitFor()
  assert.equal(await a.page.getByRole('button',{name:/^Mở hồ sơ WEB-LARGE-/}).count(),25)
  await a.page.getByRole('button',{name:'Mở hồ sơ WEB-LARGE-0025'}).click()
  const profilePanel=a.page.getByRole('complementary',{name:'Hồ sơ bệnh nhân'})
  await checkIntakeColumns(a.page,profilePanel,true)
  await profilePanel.getByRole('button',{name:'Đóng hồ sơ'}).click()
  console.info('Tiếp nhận · cân đối hai khung và cuộn riêng với 1 và 25 kết quả trên 8 kích thước OK')
  await a.page.getByRole('button',{name:'Trang sau',exact:true}).click()
  const historyButtons=a.page.getByRole('button',{name:/^Lịch sử WEB-LARGE-0026/})
  await historyButtons.first().waitFor()
  assert.equal(await historyButtons.count(),3)
  const dayButton=a.page.getByRole('button',{name:'Lịch sử WEB-LARGE-0026 ngày 22/01/2025'})
  if(process.env.CLINICFLOW_SHOTS)await capture(a.page,'741-directory',dayButton)
  await dayButton.click()
  const history=a.page.getByRole('dialog',{name:'Lịch sử đến và thực hiện'})
  const quick=day=>history.getByRole('button',{name:day+'/01/2025',exact:true})
  const arrival=day=>history.getByText(day+'/01/2025 · 09:00')
  await arrival(22).waitFor()
  await history.getByText('Minh Mẫu · Trực tiếp').waitFor()
  await history.getByText('Lan Mẫu · Trực tiếp').waitFor()
  assert.equal(await history.getByText(/09:05.*09:25/).count(),1)
  assert.equal(await history.getByText(/09:27.*09:42/).count(),1)
  if(process.env.CLINICFLOW_SHOTS)await capture(a.page,'741-procedures',arrival(22))
  await quick(15).press('Enter')
  await arrival(15).waitFor()
  assert.equal(await arrival(22).count(),0)
  await quick(22).click()
  await arrival(22).waitFor()
  await history.getByLabel('Từ ngày').fill('2025-01-10')
  assert.equal(await arrival(22).count(),0)
  await history.getByRole('button',{name:'Xem khoảng ngày'}).click()
  await arrival(10).waitFor()
  assert.equal(await history.getByText(/\/01\/2025 · 09:00/).count(),4)
  if(process.env.CLINICFLOW_SHOTS)await capture(a.page,'741-history',arrival(10))
  for(const [width,height] of [[320,680],[390,844],[1440,900]]){
    await a.page.setViewportSize({width,height})
    assert.ok(await history.evaluate(el=>el.scrollHeight<=el.clientHeight+1),'Lịch sử chỉ cuộn vùng lượt, '+width)
  }
  await a.page.route('**/api/v1/patients/activity',route=>route.abort('failed'),{times:1})
  await quick(12).click()
  const retryHistory=history.getByRole('alert').getByRole('button',{name:'Tải lại'})
  await retryHistory.waitFor()
  assert.equal(await history.getByRole('listitem').count(),0)
  if(process.env.CLINICFLOW_SHOTS)await capture(a.page,'741-history-error',retryHistory)
  await retryHistory.click()
  await arrival(12).waitFor()
  await a.page.keyboard.press('Escape')
  assert.equal(await dayButton.evaluate(node=>document.activeElement===node),true)
  assert.equal(await queryBox.inputValue(),'Mẫu danh sách dài')
  assert.equal(await a.page.getByRole('button',{name:'Mở hồ sơ WEB-LARGE-0026'}).isVisible(),true)
  await a.page.getByRole('button',{name:'Mở hồ sơ WEB-LARGE-0026'}).click()
  await a.page.getByRole('button',{name:'Đối chiếu sổ',exact:true}).click()
  await a.page.getByRole('status').filter({hasText:'Chỉ định cần được rà lại'}).waitFor()
  assert.equal(await a.page.getByRole('button',{name:'Tiếp nhận theo sổ'}).count(),0)
  if(process.env.CLINICFLOW_SHOTS)await capture(a.page,'fig-recheck')
  await a.page.keyboard.press('Escape')
  assert.ok(await a.page.getByRole('button',{name:'Đối chiếu sổ',exact:true}).evaluate(el=>el===document.activeElement))
  await a.page.getByRole('button',{name:'Đóng hồ sơ'}).click()
  await a.page.evaluate(()=>{document.documentElement.style.zoom='2'})
  await a.page.getByRole('main').getByRole('tab',{name:'Danh sách bệnh nhân'}).waitFor()
  assert.equal(await a.page.getByRole('main').evaluate(node=>node.scrollWidth<=node.clientWidth),true)
  await a.page.evaluate(()=>{document.documentElement.style.zoom=''})
  const touch=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'})
  try{
    const phone=await touch.newPage()
    await phone.goto(a.origin+'/login')
    await phone.locator('[name=username]').fill('nurse')
    await phone.locator('[name=password]').fill(demo.password)
    await phone.getByRole('button',{name:'Đăng nhập',exact:true}).tap()
    await phone.getByRole('tab',{name:'Danh sách bệnh nhân'}).tap()
    const phoneSearch=phone.getByRole('searchbox',{name:'Tìm bệnh nhân'})
    await checkMobileProfile(phone)
    await phoneSearch.fill('WEB-LARGE-0026')
    await phone.getByRole('button',{name:'Lịch sử WEB-LARGE-0026 ngày 22/01/2025'}).tap()
    const phoneHistory=phone.getByRole('dialog',{name:'Lịch sử đến và thực hiện'})
    await phoneHistory.getByText('22/01/2025 · 09:00').waitFor()
    await phoneHistory.getByRole('button',{name:'15/01/2025',exact:true}).tap()
    await phoneHistory.getByText('15/01/2025 · 09:00').waitFor()
    await phoneHistory.getByRole('button',{name:'Đóng',exact:true}).tap()
    assert.equal(await phoneHistory.count(),0)
    await phone.getByRole('tab',{name:'Tiếp nhận',exact:true}).tap()
    await phoneSearch.fill('WEB-LARGE-0026')
    await phone.getByRole('button',{name:'Đối chiếu sổ WEB-LARGE-0026'}).tap()
    const compare=phone.getByRole('dialog',{name:'Đối chiếu sổ'})
    await compare.getByText(/Chỉ định cần được rà lại/).waitFor()
    assert.equal(await compare.getByRole('button',{name:'Tiếp nhận theo sổ'}).count(),0)
    await compare.getByRole('button',{name:'Xem hồ sơ'}).tap()
    const profile=phone.getByRole('complementary',{name:'Hồ sơ bệnh nhân'})
    await profile.getByText('WEB-LARGE-0026',{exact:true}).waitFor()
    assert.ok(await profile.getByRole('button',{name:'Tiếp nhận để rà chỉ định'}).isEnabled())
    console.info('Cảm ứng 390 · chặn sổ cần kiểm, mở đúng hồ sơ gốc, chưa tiếp nhận')
  }finally{await touch.close()}
  await queryBox.fill('')
  console.info('POS-27-S2 · Chromium 1.200 bệnh nhân, trang kế, lịch sử ở dòng, khoảng ngày và focus OK')
  await seedPatientDay(database)
  await a.page.getByRole('tab',{name:'Lượt hôm nay'}).click()
  await a.page.getByRole('button',{name:/^Chưa xong(?: |$)/}).click()
  const opened=await preview(a,'patients/today',{filter:'OPEN'},200)
  const totalVisits=Object.values(opened.counts).reduce((sum,n)=>sum+n,0)
  assert.ok(totalVisits>opened.patients)
  assert.ok(opened.present<opened.counts.OPEN)
  await a.page.getByRole('status').filter({hasText:`${totalVisits} lượt · ${opened.patients} bệnh nhân · ${opened.present} lượt đang có mặt`}).waitFor()
  await a.page.getByText('Tạm vắng',{exact:true}).waitFor()
  await checkTodayFilters(a.page)
  assert.equal(await a.page.getByText(/WEB-LARGE-0028/).count(),0)
  await a.page.getByRole('button',{name:/^Tất cả /}).click()
  await a.page.getByText(/WEB-LARGE-0027/).first().waitFor()
  assert.equal(await a.page.getByText(/WEB-LARGE-0027/).count(),2)
  await picture(a.page,'benh-nhan-luot-hom-nay')
  await a.page.getByRole('tab',{name:'Danh sách bệnh nhân'}).click()
  await queryBox.fill('Mẫu danh sách dài')
  await a.page.getByRole('button',{name:'Mở hồ sơ WEB-LARGE-0001'}).waitFor()
  await picture(a.page,'benh-nhan-danh-sach')
  await queryBox.fill('Không có hồ sơ cho từ khóa thử 731')
  await a.page.getByText('Chưa tìm thấy hồ sơ',{exact:true}).waitFor()
  await queryBox.fill('')
  await a.page.getByRole('tab',{name:'Tiếp nhận',exact:true}).click()
  await a.page.getByRole('button',{name:'Tạo và tiếp nhận',exact:true}).click()
  const recovering=a.page.getByRole('dialog',{name:'Tạo và tiếp nhận'})
  await picture(a.page,'benh-nhan-tao-va-tiep-nhan')
  const draftName='Mẫu giữ nháp khi mất mạng'
  const draftNumber='000000005282'
  await recovering.getByRole('textbox',{name:'Họ và tên'}).fill(draftName)
  await recovering.getByRole('checkbox',{name:'Chưa rõ năm sinh'}).check()
  await recovering.getByLabel('Số căn cước').fill(draftNumber)
  await a.page.context().setOffline(true)
  await a.page.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await a.page.getByText('Chưa thể kiểm tra phiên',{exact:true}).waitFor()
  assert.equal(await a.page.locator('dialog').count(),0)
  assert.equal(await a.page.evaluate(value=>JSON.stringify([sessionStorage,localStorage]).includes(value),draftName),false)
  await a.page.context().setOffline(false)
  await recovering.getByText(/Đã khôi phục nháp/).waitFor()
  assert.equal(await recovering.getByRole('textbox',{name:'Họ và tên'}).inputValue(),draftName)
  assert.equal(await recovering.getByLabel('Số căn cước').inputValue(),'')
  await recovering.getByRole('button',{name:'Hủy',exact:true}).click()
  await a.page.getByRole('alertdialog').getByRole('button',{name:'Bỏ thay đổi'}).click()
  assert.equal((await preview(a,'patients/lookup',{term:draftName},200)).length,0)
  console.info('POS-27-S8 · Chromium ẩn nháp khi mất mạng, khôi phục đúng phiên, bỏ nháp không tạo hồ sơ OK')
  await a.page.getByRole('tab',{name:'Danh sách bệnh nhân'}).click()
  await a.page.getByRole('button',{name:'Tạo hồ sơ',exact:true}).click()
  const many=a.page.getByRole('dialog',{name:'Tạo hồ sơ bệnh nhân'})
  await many.getByRole('textbox',{name:'Họ và tên'}).fill('Mẫu danh sách dài')
  await many.getByRole('spinbutton',{name:'Năm sinh'}).fill('1990')
  await many.getByRole('button',{name:'Kiểm tra và lưu'}).click()
  for(let count=50;count<=1200;count+=50){
    await many.getByRole('status').filter({hasText:`Đã mở ${count.toLocaleString('vi-VN')} hồ sơ`}).waitFor()
    if(count===50){
      await many.getByRole('region',{name:'Đối chiếu hồ sơ nghi trùng'}).waitFor()
      assert.equal(await many.getByRole('button',{name:'Chọn hồ sơ'}).count(),50)
      await picture(a.page,'doi-chieu-danh-sach')
    }
    if(count<1200){
      assert.equal(await many.getByRole('button',{name:'Kiểm tra và lưu'}).isEnabled(),false)
      await many.getByRole('button',{name:'Xem trang tiếp',exact:true}).click()
    }
  }
  await many.getByRole('button',{name:'Lưu hồ sơ',exact:true}).click()
  const confirmPerson=a.page.getByRole('alertdialog',{name:'Xác nhận người bệnh khác'})
  assert.match(await confirmPerson.innerText(),/1\.200 hồ sơ/)
  await confirmPerson.getByRole('button',{name:'Lưu hồ sơ',exact:true}).click()
  await many.waitFor({state:'hidden'})
  const [separatePerson]=await preview(a,'patients/lookup',{term:'Mẫu danh sách dài'},200)
  assert.equal(separatePerson.birthYear,1990)
  assert.match(separatePerson.internalCode,/^BN-/)
  console.info('POS-27-S5/S6 · Chromium đối chiếu 1.200 hồ sơ qua 24 trang và lưu người riêng OK')
  const first=await a.login('doctor','DOCTOR')
  const second=await b.login('doctor2','DOCTOR')
  assert.deepEqual(first.map(r=>r.patientCode),['CF7-01'])
  assert.deepEqual(second.map(r=>r.patientCode),['CF7-02'])
  await outsideAssignment(b,first[0])
  await outsideAssignment(a,second[0])
  const session=await (await a.get('auth/me')).json()
  const board=await (await a.get('worklist')).json()
  const headers={Origin:a.origin,'X-CSRF-Token':session.csrfToken,'Idempotency-Key':randomUUID()}
  const data={confirmed:true,version:first[0].visitVersion,expectedRecoveryEpoch:board.epoch,expectedConfigVersion:board.configVersion}
  const submit=()=>a.request.post(a.origin+'/api/v1/visits/'+first[0].visitId+'/measurement',{headers,data})
  const written=await submit()
  assert.equal(written.status(),200)
  assert.deepEqual(await (await submit()).json(),await written.json())
  assert.equal((await (await a.get('worklist')).json()).items[0].measured,true)
  console.info('Đo đúng lượt, không cần hai số, gửi lại cùng khóa OK')
  assert.equal((await a.post('active-role',{position:'RECORDS'})).status(),403)
  assert.equal((await a.post('active-role',{position:'RECORDS'},session.csrfToken,'https://other.invalid')).status(),403)
  assert.equal((await a.post('active-role',{position:'DISPATCH'},session.csrfToken)).status(),403)
  assert.equal((await a.post('active-role',{position:'RECORDS'},session.csrfToken)).status(),200)
  assert.equal((await a.get('worklist/'+first[0].id)).status(),404)
  assert.equal((await a.get('worklist/'+first[0].id+'/summary')).status(),404)
  assert.deepEqual((await (await a.get('worklist')).json()).items,[])
  assert.equal((await a.post('activity',{},session.csrfToken)).status(),403)
  assert.equal((await a.get('reports/kpis')).status(),404)
  assert.equal((await b.get('worklist/'+second[0].id)).status(),200)
  const guide=await a.login('guide','GUIDE')
  assert.deepEqual(guide.map(r=>r.services),[['Xoa bóp']])
  assert.equal((await (await a.get('auth/me')).json()).mayConfirmForOther,false)
  const records=await b.login('records','RECORDS')
  assert.deepEqual(records.map(r=>r.patientCode),['CF7-05'])
  await outsideAssignment(b,guide[0])
  await noReports(b)
  console.info('Bác sĩ, Hướng dẫn, Hồ sơ · đổi vị trí, giới hạn theo lượt và CSRF OK')
  const desk=await b.login('dispatch','DISPATCH')
  const assignment=desk.find(r=>r.patientCode==='CF7-03')
  const targets=async()=> (await b.get('referrals')).json()
  const directory=await targets()
  const overview=await (await b.get('flow')).json()
  assert.ok(overview.plan.gap)
  assert.ok(overview.plan.gap.slots.every(g=>g.end<=overview.end&&g.end-g.start>=g.requiredMinutes*60000))
  assert.equal((await (await a.get('flow')).json()).plan,undefined)
  assert.equal((await a.get('referrals')).status(),403)
  const choice={visit:assignment.visitId,bed:overview.beds[0].id,employee:null,machine:null,monitor:null,closer:null,mover:null}
  const check={revision:overview.plan.revision,choice}
  await preview(a,'flow/manual-preview',check,403)
  await preview(b,'flow/manual-preview',check,409)
  await preview(b,'patients/lookup',{term:'CF7-01'},403)
  assert.equal((await (await b.get('flow')).json()).visits.find(v=>v.visitId===choice.visit).bed,null)
  const to=directory.targets.find(t=>t.name==='Hướng dẫn B')
  async function change(station,input){
    const {csrfToken}=await (await station.get('auth/me')).json()
    const result=await station.request.post(station.origin+'/api/v1/visits/'+assignment.visitId+'/referrals',{
      headers:{Origin:station.origin,'X-CSRF-Token':csrfToken,'Idempotency-Key':randomUUID()},
      data:{...input,expectedRecoveryEpoch:directory.epoch,expectedConfigVersion:directory.configVersion,
        visitVersion:assignment.visitVersion},
    })
    assert.equal(result.status(),200)
    return (await result.json()).value
  }
  const current=({id,version})=>({id,version})
  const job=await change(b,{action:'ASSIGN_GUIDE',recipientId:to.id,current:current(directory.assignments[0])})
  assert.equal((await a.get('worklist/'+guide[0].id)).status(),404)
  const newJobs=await a.login('guide2','GUIDE')
  assert.equal(newJobs[0].id,job.id)
  const started=await change(a,{action:'START_GUIDE',current:current(job)})
  assert.equal((await targets()).targets.find(t=>t.id===to.id).inProgress,1)
  await change(a,{action:'FINISH_GUIDE',current:current(started)})
  assert.equal((await targets()).targets.find(t=>t.id===to.id).inProgress,0)
  assert.deepEqual((await (await a.get('worklist')).json()).items,[])
  console.info('Bàn giao Hướng dẫn, mất quyền cũ và tải 0 → 1 → 0 OK')
  const assigned=await a.login('tech','TECHNICIAN')
  assert.deepEqual(assigned.map(r=>r.patientCode),['CF7-04'])
  assert.equal(assigned[0].reminder,true)
  assert.deepEqual(await b.login('tech2','TECHNICIAN'),[])
  await outsideAssignment(b,assigned[0])
  assert.equal((await a.get('flow/'+assigned[0].visitId)).status(),200)
  assert.deepEqual((await (await a.get('worklist?reminders=true')).json()).items,assigned)
  assert.deepEqual((await (await b.get('flow')).json()).timers,[])
  assert.deepEqual((await (await b.get('worklist?reminders=true')).json()).items,[])
  await noReports(a)
  await noReports(b)
  console.info('POS-01-S2, POS-06-S3 · Đúng người nhận nhắc việc, chặn chi tiết người khác và JSON/Excel của ba báo cáo')
  const me=await (await a.get('auth/me')).json()
  assert.equal((await a.post('logout',{},me.csrfToken)).status(),204)
  assert.equal((await a.get('worklist')).status(),401)
  assert.equal((await b.get('worklist')).status(),200)
  console.info('Kỹ thuật viên · giới hạn pha, nhắc việc, đăng xuất một trạm OK')

  async function sendClinicalCommand(station,command,status=200) {
    const state=await (await station.get('worklist')).json()
    const auth=await (await station.get('auth/me')).json()
    const route=command.action==='SIGN_ORDER'?'visits/'+command.visitId+'/confirm-order':'flow'
    const response=await station.request.post(station.origin+'/api/v1/'+route,{
      headers:{Origin:station.origin,'X-CSRF-Token':auth.csrfToken,'Idempotency-Key':randomUUID()},
      data:{expectedRecoveryEpoch:state.epoch,expectedConfigVersion:state.configVersion,command},
    })
    const json=await response.json()
    assert.equal(response.status(),status,json.error?.code??command.action)
    return json.value
  }
  await a.login('nurse','RECEPTION')
  let open=await (await a.get('flow')).json()
  const gateDispatcher=await b.login('dispatch','DISPATCH')
  assert.ok(gateDispatcher.length>0)
  await a.page.getByRole('button',{name:'Tạo và tiếp nhận',exact:true}).click()
  const duringGate=a.page.getByRole('dialog',{name:'Tạo và tiếp nhận'})
  const gatedName='Mẫu ca đóng giữ nháp'
  await duringGate.getByRole('textbox',{name:'Họ và tên'}).fill(gatedName)
  await duringGate.getByRole('checkbox',{name:'Chưa rõ năm sinh'}).check()
  await sendClinicalCommand(b,{action:'INTAKE_GATE',windowKey:open.windowKey,gate:'PAUSED'})
  await duringGate.getByRole('button',{name:'Chuyển sang chỉ lưu hồ sơ'}).click()
  const onlyFile=a.page.getByRole('dialog',{name:'Tạo hồ sơ bệnh nhân'})
  assert.equal(await onlyFile.getByRole('textbox',{name:'Họ và tên'}).inputValue(),gatedName)
  await onlyFile.getByRole('button',{name:'Kiểm tra và lưu'}).click()
  await onlyFile.waitFor({state:'hidden'})
  const [gatedRecord]=await preview(a,'patients/lookup',{term:gatedName},200)
  assert.ok(gatedRecord)
  assert.equal((await preview(a,'patients/today',{filter:'ALL'},200)).items.some(v=>v.patientId===gatedRecord.id),false)
  await sendClinicalCommand(b,{action:'INTAKE_GATE',windowKey:open.windowKey,gate:'OPEN'})
  open=await (await a.get('flow')).json()
  assert.equal(open.accepting,true)
  console.info('BN11A · Chromium đổi nháp sang chỉ lưu khi ca đóng, giữ thông tin và không phát sinh lượt OK')
  await a.page.getByRole('tab',{name:'Danh sách bệnh nhân'}).click()
  await a.page.getByRole('button',{name:'Tạo hồ sơ',exact:true}).click()
  let form=a.page.getByRole('dialog',{name:'Tạo hồ sơ bệnh nhân'})
  const savedName='Người mẫu chỉ lưu hồ sơ'
  await form.getByRole('textbox',{name:'Họ và tên'}).fill(savedName)
  await form.getByRole('checkbox',{name:'Chưa rõ năm sinh'}).check()
  await form.getByRole('button',{name:'Kiểm tra và lưu'}).click()
  await form.waitFor({state:'hidden'})
  await a.page.getByText(savedName,{exact:true}).waitFor()
  const savedRows=await preview(a,'patients/lookup',{term:savedName},200)
  assert.equal(savedRows.length,1)
  assert.equal(savedRows[0].needsBirthYear,true)
  assert.equal((await preview(a,'patients/today',{filter:'ALL'},200)).items.some(v=>v.patientId===savedRows[0].id),false)
  await a.page.getByRole('button',{name:'Mở hồ sơ '+savedRows[0].internalCode}).click()
  await a.page.getByRole('tab',{name:'Tiếp nhận',exact:true}).click()
  await a.page.getByRole('searchbox',{name:'Tìm bệnh nhân'}).fill('')
  await a.page.getByRole('button',{name:'Tạo và tiếp nhận',exact:true}).click()
  form=a.page.getByRole('dialog',{name:'Tạo và tiếp nhận'})
  const arrivalName='Người mẫu tạo và nhận'
  await form.getByRole('textbox',{name:'Họ và tên'}).fill(arrivalName)
  await form.getByRole('spinbutton',{name:'Năm sinh'}).fill('1988')
  await a.page.route(a.origin+'/api/v1/flow/intake',async route=>{
    const response=await route.fetch()
    assert.equal(response.status(),200)
    await route.abort('connectionreset')
  },{times:1})
  await form.getByRole('button',{name:'Kiểm tra và lưu'}).click()
  await form.waitFor({state:'hidden'})
  await a.page.getByRole('button',{name:'Đối chiếu kết quả lệnh vừa gửi'}).click()
  const receivedPanel=a.page.getByRole('complementary',{name:'Chi tiết lượt'})
  const receipt=a.page.getByRole('status').filter({hasText:'Vừa tiếp nhận '+arrivalName})
  await receivedPanel.getByRole('heading',{name:arrivalName}).or(receipt).waitFor()
  if(await receivedPanel.isVisible()){
    assert.equal(await a.page.getByRole('button',{name:'Mở lượt vừa nhận'}).count(),0)
    await receivedPanel.getByRole('button',{name:'Đóng lượt'}).click()
  }
  await a.page.getByRole('status').filter({hasText:'Vừa tiếp nhận '+arrivalName}).waitFor()
  const received=await preview(a,'patients/today',{filter:'OPEN'},200)
  assert.equal(received.items.filter(v=>v.displayName===arrivalName).length,1)
  // Defer the synthetic intake through the workspace before testing the next initial examination.
  const newVisit=received.items.find(v=>v.displayName===arrivalName)
  await a.page.getByRole('button',{name:'Mở lượt vừa nhận'}).click()
  await a.page.getByRole('button',{name:'Hẹn ca khác',exact:true}).click()
  await a.page.getByRole('alertdialog').getByRole('button',{name:'Xác nhận hẹn lại'}).click()
  await a.page.getByText('Đã ghi hẹn quay lại.',{exact:true}).waitFor()
  const deferred=await preview(a,'patients/today',{filter:'RETURNING'},200)
  assert.equal(deferred.items.some(v=>v.visitId===newVisit.visitId),true)
  console.info('Bệnh nhân · lưu riêng, tạo rồi nhận và đối chiếu kết quả khi mất phản hồi qua Chromium OK')
  const sameName={action:'CREATE_PATIENT',displayName:'Người bệnh trình duyệt',birthYear:1990}
  const person=await sendClinicalCommand(a,{...sameName,internalCode:'BROWSER-01',phone:'0000000001'})
  const twin=await sendClinicalCommand(a,{...sameName,internalCode:'BROWSER-02',phone:'0000000002'})
  const names=await preview(a,'patients/lookup',{term:sameName.displayName},200)
  assert.equal(names.length,2)
  assert.equal(names.find(row=>row.id===person.id)?.phoneTail,'0001')
  assert.equal(names.find(row=>row.id===twin.id)?.phoneTail,'0002')
  assert.doesNotMatch(JSON.stringify(names),/000000000[12]|"phone"\s*:/)
  const presence={action:'CHECK_IN',patientId:person.id,patientVersion:person.version,courseId:null,courseVersion:null,
    present:true,windowKey:open.windowKey}
  const arrived=await sendClinicalCommand(a,presence)
  assert.equal(arrived.assigned,true)
  const visitId=arrived.visitId
  assert.equal((await sendClinicalCommand(a,presence)).visitId,visitId)
  const lookup=await preview(a,'patients/lookup',{term:'BROWSER-01'},200)
  assert.deepEqual(lookup.map(r=>r.id),[person.id])
  const patientsPage=await preview(a,'patients/directory',{term:sameName.displayName,limit:1},200)
  assert.equal(patientsPage.hasMore,true)
  assert.equal(patientsPage.items[0].id,person.id)
  const secondPage=await preview(a,'patients/directory',{term:sameName.displayName,afterCode:patientsPage.nextCode,limit:1},200)
  assert.equal(secondPage.items[0].id,twin.id)
  assert.equal(secondPage.nextCode,null)
  const [day]=patientsPage.items[0].days
  const range={patientId:person.id,from:day,to:day}
  const activity=await preview(a,'patients/activity',range,200)
  assert.deepEqual(activity.items.map(r=>r.visitId),[visitId])
  const doctorRows=await b.login('doctor','DOCTOR')
  await preview(b,'patients/lookup',{term:'BROWSER-01'},403)
  await preview(b,'patients/directory',{term:sameName.displayName},403)
  await preview(b,'patients/activity',range,403)
  assert.equal((await (await b.get('flow')).json()).plan,undefined)
  assert.ok(doctorRows.find(r=>r.visitId===visitId&&r.patientCode==='BROWSER-01'))
  assert.equal(doctorRows.some(r=>r.patientCode==='BROWSER-02'),false)
  const visit=async station=> (await station.get('flow/'+visitId)).json()
  const waiting=await visit(b)
  const exam={action:'START_EXAM',visitId,visitVersion:waiting.visitVersion,examVersion:waiting.examVersion}
  await sendClinicalCommand(a,exam,403)
  await sendClinicalCommand(b,exam)
  const running=await visit(b)
  const options=running.options
  assert.ok(options.templates.some(t=>t.available))
  assert.equal((await visit(a)).options,undefined)
  const third=await browser.newContext()
  try{
    const login=await third.request.post(demo.origin+'/api/v1/auth/login',{
      headers:{Origin:demo.origin},data:{username:'doctor2',password:demo.password,position:'DOCTOR'},
    })
    assert.equal(login.status(),200)
    const result=await third.request.get(demo.origin+'/api/v1/flow/'+visitId)
    assert.equal(result.status(),404)
    assert.doesNotMatch(await result.text(),/templates|diagnoses|BROWSER-01|procedures|methods/)
  }finally{await third.close()}
  console.info('POS-25/27/28/29 · Tra cứu và mẫu đúng phạm vi, kiểm quyền xem khoảng và chặn giữ giường khi chờ hướng dẫn')
  const selected=options.packages.find(p=>p.code==='PKG_M')
  const order={action:'SIGN_ORDER',visitId,visitVersion:running.visitVersion,examVersion:running.examVersion,
    historyRevision:options.historyRevision,packageId:selected.id,diagnosisId:options.diagnoses[0].id,
    total:5,result:'Đã khám theo kịch bản',source:'Sổ giả lập',procedures:selected.procedureIds}
  await sendClinicalCommand(b,{...order,procedures:[...selected.procedureIds,...selected.procedureIds]},409)
  await sendClinicalCommand(b,order)
  assert.equal((await visit(a)).state,'QUEUED_FOR_BED')
  assert.equal((await visit(a)).measured,false)
  console.info('Hai trạm · tạo hồ sơ, chống trùng, giao khám, bác sĩ ký trực tiếp và quầy nhận lại trạng thái OK')

  // The server commits, but Chromium never receives the response. Reconcile
  // through the read endpoint, not by repeating the write.
  const receiptUrl=a.origin+'/api/v1/flow/intake-result'
  async function receiptFor(body,key,status=200){
    const {csrfToken}=await (await a.get('auth/me')).json()
    const response=await a.request.post(receiptUrl,{headers:{Origin:a.origin,
      'X-CSRF-Token':csrfToken,'Idempotency-Key':key},data:body})
    assert.equal(response.status(),status)
    assert.equal(response.headers()['cache-control'],'no-store')
    if(status!==200)assert.doesNotMatch(await response.text(),/patientId|visitId|internalCode|receipt/i)
    return response.json()
  }
  async function dropConfirmedWrite(command){
    const url=a.origin+'/api/v1/flow'
    const key=randomUUID()
    const {csrfToken}=await (await a.get('auth/me')).json()
    const body={expectedRecoveryEpoch:open.epoch,expectedConfigVersion:open.configVersion,command}
    let committed
    await a.page.route(url,async route=>{
      const response=await route.fetch()
      if(response.status()===200)committed=await response.json()
      await route.abort('connectionreset')
    },{times:1})
    const networkError=await a.page.evaluate(async({url,key,csrfToken,body})=>{
      try{
        await fetch(url,{method:'POST',mode:'same-origin',headers:{'Content-Type':'application/json',
          'X-CSRF-Token':csrfToken,'Idempotency-Key':key},body:JSON.stringify(body)})
        return false
      }catch(error){return error instanceof TypeError}
    },{url,key,csrfToken,body})
    assert.ok(networkError && committed,command.action)
    const result=await receiptFor(body,key)
    assert.deepEqual(result,{status:'RECORDED',receipt:committed})
    return {body,key,value:result.receipt.value}
  }
  const saved=await dropConfirmedWrite({action:'CREATE_PATIENT',displayName:'Hồ sơ thử ngắt mạng',
    identityChecked:true,unknownYear:true})
  assert.match(saved.value.internalCode,/^BN-\d{6,}$/)
  const receivedVisit=await dropConfirmedWrite({...presence,patientId:saved.value.id,patientVersion:saved.value.version})
  const refreshed=await (await a.get('worklist')).json()
  assert.deepEqual(refreshed.items.filter(i=>i.patientCode===saved.value.internalCode).map(i=>i.visitId),
    [receivedVisit.value.visitId])
  console.info('LAN-04-S8 · Chromium mất phản hồi sau lưu người và sau mở lượt, đối chiếu đúng một lượt')
  // Retain the signed visit as the source. Use a fresh, independently opened shift in this specimen.
  async function nextShift(id,version,key){
    await sendClinicalCommand(a,{action:'DEFER',visitId:id,visitVersion:version})
    if(key==='BROWSER-STALE'){
      // Simulate the aggregate brought over from an earlier system in this disposable schema.
      // 3/10 by itself must never be accepted as evidence for a particular order.
      const seeded=await database.pool.query(`UPDATE treatment_courses c SET completed_sessions=3,total_sessions=10,
        version=c.version+1 FROM visits v WHERE c.id=v.course_id AND v.id=$1`,[id])
      assert.equal(seeded.rowCount,1)
    }
    await database.pool.query(`UPDATE clinic_operational_state SET active_window_key=$1::text,
      active_window_snapshot=active_window_snapshot||jsonb_build_object('key',$1::text) WHERE id=1`,[key])
    const state=await (await a.get('flow')).json()
    assert.equal(state.windowKey,key)
    assert.equal(state.accepting,true)
    await a.page.getByRole('button',{name:'Cập nhật',exact:true}).click()
    await a.page.getByRole('tab',{name:'Tiếp nhận',exact:true}).click()
    const field=a.page.getByRole('searchbox',{name:'Tìm bệnh nhân'})
    await field.fill('')
    await field.fill('BROWSER-01')
    const quick=a.page.getByRole('button',{name:'Đối chiếu sổ BROWSER-01',exact:true})
    await quick.waitFor()
    if(key==='BROWSER-RETURN'){
      const fail=route=>route.abort('failed')
      await a.page.route('**/api/v1/patients/book-preview',fail)
      await quick.click()
      const dialog=a.page.getByRole('dialog',{name:'Đối chiếu sổ'})
      await dialog.getByRole('alert').waitFor()
      assert.equal(await dialog.getByRole('button',{name:'Tiếp nhận theo sổ'}).count(),0)
      if(process.env.CLINICFLOW_SHOTS)await capture(a.page,'fig-error')
      await a.page.unroute('**/api/v1/patients/book-preview',fail)
      await dialog.getByRole('button',{name:'Thử lại'}).click()
      await dialog.getByRole('region',{name:'Chỉ định để đối chiếu'}).waitFor()
      await a.page.keyboard.press('Escape')
      await dialog.waitFor({state:'hidden'})
      assert.ok(await quick.evaluate(el=>el===document.activeElement))
      if(process.env.CLINICFLOW_SHOTS)await capture(a.page,'fig-search',quick)
      await a.page.evaluate(()=>{
        window.receptionClicks=[]
        document.addEventListener('click',e=>window.receptionClicks.push(e.target.closest('button')?.innerText),true)
      })
    }
    const [reviewed]=await Promise.all([
      a.page.waitForResponse(r=>r.url()===a.origin+'/api/v1/patients/book-preview'&&r.status()===200),
      quick.click()
    ])
    const region=a.page.getByRole('region',{name:'Chỉ định để đối chiếu'})
    await region.waitFor()
    const book=await reviewed.json()
    assert.deepEqual(await region.getByRole('listitem').allTextContents(),book.services)
    assert.ok((await region.innerText()).includes(book.completed+'/'+book.total))
    assert.ok((await a.page.getByRole('dialog').innerText()).includes('BROWSER-01'))
    assert.equal(await a.page.locator('dialog[open]').count(),1)
    return book
  }
  const signedVisit=await visit(a)
  await nextShift(visitId,signedVisit.visitVersion,'BROWSER-RETURN')
  if(process.env.CLINICFLOW_SHOTS)await capture(a.page,'fig-book')
  const acceptBook=a.page.getByRole('dialog',{name:'Đối chiếu sổ'}).getByRole('button',{name:'Tiếp nhận theo sổ'})
  await acceptBook.click()
  await receivedPanel.getByText('Chờ giường',{exact:true}).waitFor()
  await receivedPanel.getByText(/Chưa xác nhận đo/).waitFor()
  assert.deepEqual(await a.page.evaluate(()=>window.receptionClicks),['Đối chiếu sổ','Tiếp nhận theo sổ'])
  assert.equal(await a.page.getByRole('button',{name:'Mở lượt vừa nhận'}).count(),0)
  if(process.env.CLINICFLOW_SHOTS)await capture(a.page,'fig-measure',a.page.getByRole('complementary',{name:'Chi tiết lượt'}))
  await progressButton.click()
  await timeline.waitFor()
  assert.equal(await timeline.getByText('Bàn khám').count(),0)
  await capture(a.page,'ps-book',receivedPanel)
  await progressButton.click()
  console.info('Tiếp nhận theo sổ · 2 lần bấm, không chuyển trang, chưa xác nhận đo')
  const clinicalRows=await preview(a,'patients/today',{filter:'OPEN'},200)
  const returned=clinicalRows.items.find(row=>row.patientId===person.id)
  assert.ok(returned&&returned.visitId!==visitId&&!returned.measured)
  const source=await nextShift(returned.visitId,returned.version,'BROWSER-STALE')
  assert.equal(source.completed,3)
  assert.equal(source.total,10)
  if(process.env.CLINICFLOW_SHOTS)await capture(a.page,'93-book-source')
  const bumped=await database.pool.query('UPDATE treatment_orders SET version=version+1 WHERE id=$1',[source.sourceOrderId])
  assert.equal(bumped.rowCount,1)
  const [staleOrder]=await Promise.all([
    a.page.waitForResponse(r=>r.url()===a.origin+'/api/v1/flow/intake'),
    acceptBook.click()
  ])
  assert.equal(staleOrder.status(),200)
  const staleReceipt=await staleOrder.json()
  assert.deepEqual(staleReceipt.second,{status:'NOT_APPLIED',code:'RECHECK_REQUIRED'})
  await a.page.getByRole('alert').filter({hasText:'Chỉ định cần được kiểm lại'}).waitFor()
  assert.equal(await a.page.getByRole('button',{name:'Mở lượt vừa nhận'}).count(),0)
  await a.page.getByRole('complementary',{name:'Chi tiết lượt'}).getByText(/Chờ chỉ định/).waitFor()
  const pending=(await preview(a,'patients/today',{filter:'OPEN'},200)).items.filter(row=>row.patientId===person.id)
  assert.equal(pending.length,1)
  const openId=pending[0].visitId
  const linked=await database.pool.query(`SELECT c.completed_sessions,c.total_sessions,
    NOT EXISTS(SELECT FROM treatment_orders o WHERE o.visit_id=v.id) AS no_order,
    NOT EXISTS(SELECT FROM treatment_sessions s WHERE s.visit_id=v.id) AS no_session
    FROM visits v JOIN treatment_courses c ON c.id=v.course_id WHERE v.id=$1`,[openId])
  assert.deepEqual(linked.rows,[{completed_sessions:3,total_sessions:10,no_order:true,no_session:true}])
  if(process.env.CLINICFLOW_SHOTS)await capture(a.page,'fig-stale')
  await a.page.getByRole('button',{name:'Dùng chỉ định theo sổ',exact:true}).click()
  await a.page.getByRole('alertdialog').getByRole('button',{name:'Dùng chỉ định theo sổ'}).click()
  await receivedPanel.getByText('Chờ giường',{exact:true}).waitFor()
  await receivedPanel.getByText(/Chưa xác nhận đo/).waitFor()
  const retried=(await preview(a,'patients/today',{filter:'OPEN'},200)).items.filter(row=>row.patientId===person.id)
  assert.equal(retried.length,1)
  assert.equal(retried[0].visitId,openId)
  assert.equal(retried[0].measured,false)
  console.info('POS-02-S2/S3/S7 · Chromium đối chiếu sổ, nguồn vừa đổi, giữ đúng lượt và vẫn chờ đo OK')
  // POS-01-S5/S6 · same-origin management uses a real desk JWT and the restricted PostgreSQL role.
  const management=await browser.newContext()
  async function loginManager(username){
    const result=await management.request.post(demo.origin+'/api/v1/auth/login',{
      headers:{Origin:demo.origin},data:{username,password:demo.password}})
    assert.equal(result.status(),200)
    return (await result.json()).csrfToken
  }
  const url=demo.origin+'/api/v1/role-templates'
  await loginManager('leader')
  assert.equal((await management.request.get(url)).status(),403)
  const csrf=await loginManager('admin')
  async function manage(method,path,data,expected){
    const result=await management.request.fetch(url+path,{method,headers:{Origin:demo.origin,'X-CSRF-Token':csrf},data})
    const body=await result.json()
    assert.equal(result.status(),expected,method+' '+path+' '+(body.error?.code??''))
    return body
  }
  const members=async()=> (await manage('GET','',undefined,200)).members
  const member=async()=> (await members()).find(m=>m.username==='nurse')
  const peer=await browser.newContext({baseURL:demo.origin})
  const peerLogin=await peer.request.post('/api/v1/auth/login',{headers:{Origin:demo.origin},data:{
    username:'reception',password:demo.password,position:'RECEPTION'}})
  assert.equal(peerLogin.status(),200)
  const raceId='000000007508'
  const register=async request=>{
    const session=await (await request.get(demo.origin+'/api/v1/auth/me')).json()
    const state=await (await request.get(demo.origin+'/api/v1/worklist')).json()
    const result=await request.post(demo.origin+'/api/v1/flow',{headers:{Origin:demo.origin,
      'X-CSRF-Token':session.csrfToken,'Idempotency-Key':randomUUID()},data:{
        expectedRecoveryEpoch:state.epoch,expectedConfigVersion:state.configVersion,
        command:{action:'CREATE_PATIENT',displayName:'Bệnh nhân thử đồng thời',identityChecked:true,birthYear:1984,nationalId:raceId}}})
    return result.status()
  }
  const race=await Promise.all([register(a.request),register(peer.request)])
  assert.equal(race.filter(code=>code===200).length,1,JSON.stringify(race))
  assert.ok(race.some(code=>code===409||code===422))
  assert.equal((await preview(a,'patients/lookup',{term:raceId},200)).length,1)
  await peer.close()
  console.info('Hai tài khoản cùng nhập một số căn cước · chỉ tạo một hồ sơ')
  const oldNumber='000000007509',newNumber='000000007510'
  const correctionPatient=await sendClinicalCommand(a,{action:'CREATE_PATIENT',displayName:'Mẫu sửa căn cước trên web',
    identityChecked:true,birthYear:1984,nationalId:oldNumber})
  const correctionTemplate=await manage('POST','',{position:'RECEPTION',name:'Quầy thử đính chính',
    actions:['LOOKUP','READ_DETAIL','CREATE_PATIENT','CORRECT_PATIENT_NUMBER']},201)
  const originalNurse=await member()
  await manage('POST','/'+correctionTemplate.id+'/assign',{userId:originalNurse.userId,
    expectedVersion:1,expectedUserVersion:originalNurse.version},200)
  await a.login('nurse','RECEPTION')
  await a.page.getByRole('searchbox',{name:'Tìm bệnh nhân'}).fill(correctionPatient.internalCode)
  await a.page.getByRole('button',{name:'Mở hồ sơ '+correctionPatient.internalCode}).click()
  await a.page.getByRole('button',{name:'Đính chính căn cước'}).click()
  const correction=a.page.getByRole('dialog',{name:'Đính chính số căn cước'})
  assert.equal(await correction.getByRole('button',{name:'Lưu đính chính'}).isEnabled(),false)
  assert.doesNotMatch(await correction.innerText(),new RegExp(oldNumber))
  await correction.getByLabel('Số đúng trên giấy tờ').fill(newNumber)
  await correction.getByLabel('Lý do').selectOption('ENTRY_ERROR')
  await correction.getByRole('checkbox',{name:'Đã đối chiếu người bệnh và giấy tờ'}).check()
  await correction.getByRole('button',{name:'Lưu đính chính'}).click()
  await correction.waitFor({state:'hidden'})
  assert.equal((await preview(a,'patients/lookup',{term:oldNumber},200)).length,0)
  const [corrected]=await preview(a,'patients/lookup',{term:newNumber},200)
  assert.equal(corrected.id,correctionPatient.id)
  assert.doesNotMatch(JSON.stringify(corrected),new RegExp(newNumber))
  console.info('POS-17-S2 · Chromium đính chính số sau khi cấp quyền rõ, kết quả không trả số OK')
  await a.page.getByRole('tab',{name:'Danh sách bệnh nhân'}).click()
  await a.page.getByRole('searchbox',{name:'Tìm bệnh nhân'}).fill('')
  await a.page.getByRole('button',{name:'Tạo hồ sơ',exact:true}).click()
  const aboutToRevoke=a.page.getByRole('dialog',{name:/Tạo hồ sơ bệnh nhân|Đối chiếu bệnh nhân/})
  const ids=aboutToRevoke.getByLabel('Số căn cước')
  await aboutToRevoke.getByRole('textbox',{name:'Họ và tên'}).fill('Mẫu khác thông tin')
  await aboutToRevoke.getByRole('spinbutton',{name:'Năm sinh'}).fill('1991')
  await ids.fill(newNumber)
  await ids.press('Enter')
  const matches=aboutToRevoke.getByRole('region',{name:'Đối chiếu hồ sơ nghi trùng'})
  await matches.getByText('Trùng số căn cước',{exact:true}).waitFor()
  assert.equal(await matches.locator('tr[data-different=true]').count(),2)
  await aboutToRevoke.getByRole('button',{name:'Kiểm tra hồ sơ đã có'}).click()
  await a.page.getByRole('alertdialog',{name:'Xác minh đúng người bệnh?'}).waitFor()
  await a.page.keyboard.press('Escape')
  await a.page.getByRole('alertdialog').waitFor({state:'hidden'})
  assert.equal(await aboutToRevoke.locator('button[type=submit]').isEnabled(),false)
  assert.doesNotMatch(await matches.innerText(),new RegExp(newNumber))
  assert.equal(await aboutToRevoke.locator('img,object,embed,iframe,input[type=file]').count(),0)
  assert.equal(await a.page.evaluate(n=>JSON.stringify([localStorage,sessionStorage,location.href]).includes(n)),false)
  assert.equal(await ids.isVisible(),false)
  await picture(a.page,'doi-chieu-can-cuoc')
  await aboutToRevoke.getByRole('button',{name:'Sửa thông tin vừa nhập'}).click()
  assert.equal(await ids.inputValue(),newNumber)
  assert.equal(await matches.getByRole('button',{name:'Chọn hồ sơ'}).count(),0)
  await aboutToRevoke.getByRole('spinbutton',{name:'Năm sinh'}).fill('1984')
  await ids.press('Enter')
  await matches.getByText('Trùng số căn cước',{exact:true}).waitFor()
  assert.equal(await matches.locator('tr[data-different=true]').count(),1)
  assert.equal(await aboutToRevoke.locator('button[type=submit]').isEnabled(),false)
  await aboutToRevoke.getByRole('button',{name:'Kiểm tra hồ sơ đã có'}).click()
  await a.page.getByRole('alertdialog').getByRole('button',{name:'Đã xác minh, mở hồ sơ'}).click()
  await a.page.getByRole('button',{name:'Mở hồ sơ '+correctionPatient.internalCode}).click()
  const detail=a.page.getByRole('complementary',{name:'Hồ sơ bệnh nhân'}).or(a.page.getByRole('region',{name:'Hồ sơ bệnh nhân'}))
  await detail.waitFor()
  assert.doesNotMatch(await detail.innerText(),new RegExp(newNumber))
  assert.equal(await detail.locator('img,object,embed,iframe,input[type=file]').count(),0)
  assert.equal((await preview(a,'patients/lookup',{term:newNumber},200)).length,1)
  await picture(a.page,'doi-chieu-ho-so')
  console.info('POS-17-S3 · Trùng số, khác năm sinh, không tạo mới, mở hồ sơ cũ không lộ số hoặc hiện ảnh')
  await a.page.getByRole('searchbox',{name:'Tìm bệnh nhân'}).fill('')
  await a.page.getByRole('button',{name:'Tạo hồ sơ',exact:true}).click()
  await aboutToRevoke.getByRole('textbox',{name:'Họ và tên'}).fill('Nháp thử thu quyền khi đang nhập')
  const nurse=await member()
  const basic={position:'RECEPTION',name:'Quầy thử',actions:['MEASURE','CREATE_PATIENT']}
  await manage('POST','',{...basic,actions:['OWNER']},403)
  await manage('POST','',{...basic,position:'GUIDE',actions:['SIGN_ORDER']},403)
  const template=await manage('POST','',basic,201)
  const target='/'+template.id
  const assign={userId:nurse.userId,expectedVersion:1,expectedUserVersion:nurse.version}
  const admin=await (await management.request.get(demo.origin+'/api/v1/auth/me')).json()
  await manage('POST',target+'/assign',{...assign,userId:admin.id},403)
  await manage('POST',target+'/assign',assign,200)
  await manage('POST',target+'/assign',assign,409)
  assert.equal((await a.get('auth/me')).status(),401)
  await a.page.evaluate(()=>window.dispatchEvent(new Event('clinicflow-check-session')))
  await aboutToRevoke.waitFor({state:'detached'})
  await a.login('nurse','RECEPTION')
  assert.equal(await aboutToRevoke.count(),0)
  const prior=await (await a.get('auth/me')).json()
  assert.equal(prior.canMeasure,true)
  await receiptFor(receivedVisit.body,receivedVisit.key,403)
  const oldCookies=await a.page.context().cookies(demo.origin)
  const stream=await fetch(demo.origin+'/api/v1/auth/events',{
    headers:{Origin:demo.origin,Cookie:oldCookies.map(c=>c.name+'='+c.value).join('; ')},signal:AbortSignal.timeout(7000)})
  assert.equal(stream.status,200)
  const reader=stream.body.getReader()
  await reader.read()
  const update={expectedVersion:1,name:basic.name,actions:[]}
  await manage('PATCH',target,{...update,actions:['DISCHARGE']},403)
  assert.equal((await a.get('auth/me')).status(),200)
  const results=await Promise.all([0,1].map(()=>management.request.patch(url+target,{
    headers:{Origin:demo.origin,'X-CSRF-Token':csrf},data:update})))
  assert.deepEqual(results.map(r=>r.status()).sort(),[200,409])
  assert.equal((await reader.read()).done,true)
  assert.equal((await a.get('worklist')).status(),401)
  assert.equal((await a.post('refresh',{},prior.csrfToken)).status(),401)
  assert.equal((await b.get('worklist')).status(),200)
  await a.login('nurse','RECEPTION')
  assert.equal((await (await a.get('auth/me')).json()).canMeasure,false)
  assert.equal((await a.get('flow')).status(),403)
  await sendClinicalCommand(a,{action:'CREATE_PATIENT',internalCode:'BLOCKED',displayName:'Kiểm tra giới hạn'},403)
  await manage('DELETE',target,{expectedVersion:2},200)
  assert.equal((await a.get('auth/me')).status(),401)
  assert.ok([401,403].includes((await a.post('login',{username:'nurse',password:demo.password})).status()))
  await loginManager('owner')
  assert.equal((await management.request.get(url)).status(),200)
  const query=new URLSearchParams({from:new Date(Date.now()-3600000).toISOString(),to:new Date(Date.now()+60000).toISOString(),entityType:'position_template'})
  const audit=await management.request.get(demo.origin+'/api/v1/audit-logs?'+query)
  assert.equal(audit.status(),200)
  const items=(await audit.json()).items.filter(row=>row.reference===template.id)
  assert.equal(items.length,4)
  const updateLog=items.find(r=>r.action==='ROLE_TEMPLATE_UPDATED')
  assert.equal(updateLog.actor,admin.id)
  assert.deepEqual(updateLog.before.actions,basic.actions)
  assert.deepEqual(updateLog.after.actions,[])
  assert.equal(items.find(r=>r.action==='ROLE_TEMPLATE_ASSIGNED').after.userId,nurse.userId)
  await management.close()
  console.info('Mẫu vị trí · quyền quản trị, gán, ngừng, bản cũ, quyền riêng, thu hồi JWT, refresh và SSE OK')

  await b.login('doctor','DOCTOR')
  await b.page.getByRole('button',{name:/Menu tài khoản/}).click()
  await b.page.getByRole('menuitem',{name:'Chuyển sang Hồ sơ'}).click()
  await b.page.getByRole('heading',{name:'Hồ sơ',exact:true}).waitFor()
  const before=await b.page.context().cookies(demo.origin)
  await b.page.context().clearCookies({name:'clinicflow-access'})
  await b.page.reload()
  await b.page.getByRole('heading',{name:'Hồ sơ',exact:true}).waitFor()
  const after=await b.page.context().cookies(demo.origin)
  for(const name of ['clinicflow-access','clinicflow-refresh']){
    const c=after.find(v=>v.name===name)
    assert.ok(c?.httpOnly&&c.sameSite==='Strict'&&c.value!==before.find(v=>v.name===name)?.value)
  }
  assert.equal(b.page.url(),demo.origin+'/worklist')
  console.info('Đổi vị trí bằng giao diện, F5 không còn JWT và xoay hai cookie OK')
} finally {
  try { await browser?.close() } finally { await demo.close() }
}
