import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { startLocalWeb } from './web.mjs'

const executablePath = [
  process.env.CLINICFLOW_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(file => file && existsSync(file))
if (!executablePath) throw new Error('Cần Chrome hoặc Edge, có thể đặt CLINICFLOW_BROWSER')
const demo = await startLocalWeb({dispatch:true,port:Number(process.env.CLINICFLOW_SMOKE_PORT??0)})
let browser
const failures=[]
const origin=demo.origin
try{
  browser=await chromium.launch({executablePath,headless:true})
  async function screen(width=1440,height=900){
    const context=await browser.newContext({baseURL:origin,viewport:{width,height}})
    const page=await context.newPage()
    page.setDefaultTimeout(6500)
    page.on('pageerror',e=>failures.push(e.message))
    page.on('response',r=>{if(r.status()>=500)failures.push(r.status()+' '+new URL(r.url()).pathname)})
    return page
  }
  async function login(page,name,password=demo.password,path='/login'){
    await page.goto(path)
    await page.locator('[name=username]').fill(name)
    await page.locator('[name=password]').fill(password)
    await page.getByRole('button',{name:'Đăng nhập',exact:true}).click()
  }
  const page=await screen(1366,768)
  const shot=async name=>{
    if(process.env.CLINICFLOW_SHOTS)await page.screenshot({animations:'disabled',path:process.env.CLINICFLOW_SHOTS+'/'+name+'.png'})
  }
  await login(page,'owner')
  await page.waitForURL(url=>!url.pathname.endsWith('login'))
  await page.goto('/board')
  await page.locator('[data-bed]').first().waitFor()
  await page.evaluate(()=>document.fonts.ready)
  const response=await page.request.get(origin+'/api/v1/dispatch/board')
  const {value:snapshot}=await response.json()
  console.info('real',snapshot.beds.length,snapshot.visits.length,snapshot.active.length,snapshot.active.map(a=>a.status))
  const btn=name=>page.getByRole('button',{name,exact:typeof name==='string'})
  const grid=page.locator('[data-grid]')
  const card=code=>page.locator('[data-bed="'+code+'"]')
  async function check(width,height,full){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>document.fonts.ready)
    const bounds=await grid.evaluate(el=>{
      const cards=Array.from(el.querySelectorAll('button'))
      const rects=cards.map(c=>c.getBoundingClientRect())
      const inside=rects.every(r=>r.bottom<=innerHeight+.5&&r.top>=0&&r.left>=0&&r.right<=innerWidth+.5&&
        el.contains(document.elementFromPoint(r.left+r.width/2,r.bottom-4)))
      return {n:cards.length,inside,columns:new Set(rects.map(r=>r.x)).size,rows:new Set(rects.map(r=>r.y)).size,
        dx:Math.max(document.documentElement.scrollWidth-innerWidth,el.scrollWidth-el.clientWidth),
        dy:el.scrollHeight-el.clientHeight,clipped:cards.filter(c=>c.scrollHeight>c.clientHeight+1||c.scrollWidth>c.clientWidth+1).map(c=>c.dataset.bed)}
    })
    const test=width+' × '+height+(full?' occupied':' demo')
    console.info(test,JSON.stringify(bounds))
    await shot('board-'+(full?'busy':'demo')+width)
    assert.equal(bounds.n,9)
    assert.ok(bounds.dx<=1,test)
    assert.deepEqual(bounds.clipped,[],test)
    if(width>=1366)assert.deepEqual([bounds.columns,bounds.rows,bounds.inside,bounds.dy],[3,3,true,0],test)
  }
  await page.getByLabel('Dự báo cuối ca').getByRole('button',{name:/Chi tiết|Xem cảnh báo/}).waitFor()
  await page.getByRole('region',{name:'Hàng chờ'}).getByRole('button',{name:/CF7-06/}).click()
  await check(1366,768,false)
  await card('G01').getByText(/Quá /).waitFor()
  await page.locator('[data-tone=suggested]').first().waitFor()
  await card('G09').getByText('Đã giữ').waitFor()
  const tab=page.getByRole('tab',{name:/Chờ giường/})
  await tab.focus()
  await page.keyboard.press('ArrowRight')
  await page.locator('[role=tab][aria-selected=true]').filter({hasText:'Chờ khám'}).waitFor()
  assert.equal(await btn('Xếp tay').count(),0)
  await tab.click()
  await page.getByLabel('Tìm trong hàng chờ').fill('CF7-03')
  assert.equal(await btn('Xếp tay').count(),0)
  await page.getByLabel('Tìm trong hàng chờ').fill('')
  await page.getByLabel('Lọc trạng thái giường').selectOption('DESK')
  assert.equal(await grid.locator('button').count(),1)
  await page.getByLabel('Lọc trạng thái giường').selectOption('ALL')
  await btn('Danh sách').click()
  assert.equal(await grid.getAttribute('data-list'),'true')
  await btn('Sơ đồ').click()
  await card('G01').click()
  const panel=page.getByRole('dialog')
  await panel.getByText(/Tiến độ và nhật ký/).click()
  await shot('bed-detail')
  await page.keyboard.press('Escape')
  await panel.waitFor({state:'detached'})
  assert.equal(await card('G01').evaluate(b=>b===document.activeElement),true)
  // The dense board is a read-only browser fixture. Keep the real API surface and never submit fixture identifiers.
  const beds=snapshot.beds.filter(b=>b.kind==='TREATMENT_BED')
  const run=snapshot.active.find(x=>x.status==='IN_PROGRESS')
  const sample=snapshot.visits.find(x=>x.id===run.visit)
  const now=snapshot.asOf
  snapshot.cutoff=now-60000
  snapshot.accepting=false
  snapshot.active=beds.map((bed,i)=>{
    const a=structuredClone(run)
    const use=a.beds.find(b=>!b.confirmed)
    const step=a.steps.find(x=>x.status==='IN_PROGRESS')
    a.id='session-'+i
    a.visit='visit-'+i
    a.bed=bed.id
    a.review=false
    use.bed=bed.id
    a.beds=[use]
    step.name=i===0?'Điện châm':'Xoa bóp'
    const technician={...snapshot.employees.find(e=>e.id===step.employee),id:'tech-'+i,name:'Kỹ thuật viên '+(i+1)}
    snapshot.employees.push(technician)
    a.primary=step.employee=technician.id
    step.start=now-(i===0||i===2?18:3+i)*60000
    step.due=step.planned+15*60000
    step.kind=i===0?'MACHINE_RUN':'DIRECT'
    step.recipients=[snapshot.employees.find(e=>e.canTreat&&e.id!==step.employee).id]
    bed.state='IN_TREATMENT'
    if(i===0){
      step.machine=snapshot.machines[0].id
      a.incidents=[{id:'incident',resource:step.machine,kind:'MACHINE',at:now}]
    }
    if(i===1){
      bed.state='CLEANING'
      a.status='AWAITING_CLEANUP'
      use.vacated=use.cleaning=now-30000
      use.minimum=2
      use.cleaner=step.employee
      step.status='COMPLETED'
      step.end=use.vacated
    }
    snapshot.visits.push({...sample,id:a.visit,code:'DEMO-'+(i+1),name:'Người bệnh thử '+(i+1)})
    return a
  })
  const stamp={epoch:snapshot.recoveryEpoch,revision:snapshot.revision,configVersion:snapshot.configVersion,windowKey:snapshot.windowKey,asOf:now}
  const mock=(url,value)=>page.route('**/api/v1/'+url,r=>r.fulfill({json:{value}}))
  await mock('dispatch/board',snapshot)
  await mock('dispatch/evaluate',{...stamp,schedule:[],skipped:[],termination:'BEST_FOUND'})
  await mock('dispatch/shift-capacity/evaluate',{...stamp,details:[],waiting:9,feasible:0,unserved:3,unknown:6})
  await page.reload()
  await card('G01').getByText('Máy hỏng',{exact:true}).waitFor()
  await card('G03').getByText('Quá giờ').waitFor()
  await card('G02').getByText('Đang vệ sinh',{exact:true}).waitFor()
  await page.getByText('Đã hết giờ nhận',{exact:true}).waitFor()
  await page.getByRole('region',{name:'Hàng chờ'}).getByRole('button',{name:/CF7-06/}).click()
  for(const [w,h] of [[1366,768],[1440,900],[1920,1080],[1024,768],[768,1024],[390,844],[320,680]])await check(w,h,true)
  await page.emulateMedia({reducedMotion:'reduce'})
  assert.match(await grid.evaluate(node=>getComputedStyle(node).getPropertyValue('--motion-tab').trim()),/^0(ms|s)$/)
  await page.setViewportSize({width:390,height:844})
  await card('G01').click()
  await panel.getByText('Bàn giao giám sát').click()
  const receiver=panel.getByLabel('Người nhận')
  await receiver.selectOption({index:1})
  await btn('Xác nhận bàn giao').click()
  const modal=page.getByRole('alertdialog')
  await modal.getByLabel(/Lý do/).fill('Dữ liệu thử')
  await modal.getByLabel('Ghi muộn').check()
  assert.equal(await modal.getByRole('button',{name:'Xác nhận bàn giao'}).isEnabled(),false)
  await modal.getByLabel(/Lý do/).focus()
  await page.keyboard.press('Tab')
  assert.equal(await modal.getByRole('button',{name:'Hủy'}).evaluate(node=>node===document.activeElement),true)
  await shot('bed-handoff')
  await page.keyboard.press('Escape')
  await modal.waitFor({state:'detached'})
  assert.ok(await panel.isVisible())
  await panel.getByText('Sự cố giường',{exact:true}).click()
  await btn('Báo hỏng giường').click()
  assert.equal(await modal.getByLabel(/Lý do/).inputValue(),'')
  await page.keyboard.press('Escape')
  await panel.getByText('Dừng buổi điều trị').click()
  await panel.getByLabel(/Bảo lưu, không/).check()
  await btn('Dừng buổi').click()
  await modal.getByText(/Giữ các phần đã làm/).waitFor()
  await page.keyboard.press('Escape')
  await panel.locator('footer').getByRole('button',{name:'Hoàn tất bước'}).waitFor()
  assert.ok(await panel.evaluate(d=>d.scrollWidth<=d.clientWidth&&d.querySelector('footer').getBoundingClientRect().bottom<=innerHeight+1))
  assert.equal(await panel.locator('footer>button').evaluate(node=>node.getBoundingClientRect().height<=50),true)
  await shot('bed-phone')
  assert.deepEqual(failures,[])
  console.info('OK · Grid, queue, exam desk, actual versus planned, incident, end of intake, phone dialogs and focus')
}finally{
  await browser?.close()
  await demo.close()
}
