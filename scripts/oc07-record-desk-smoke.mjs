import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {launchBrowser,showStation} from './demo/browser.mjs'
import {sandbox} from './demo/database.mjs'
import {capture} from './demo/workspace-readiness.mjs'
import {startLocalWeb} from './web.mjs'

let fixture,browser
const demo=await startLocalWeb({port:0,team:true,createDb:async()=>{fixture=await sandbox();return fixture}})
const errors=[]
const button=(page,name)=>page.getByRole('button',{name,exact:true})
const backlog=page=>page.getByRole('button',{name:/Tồn cuối ngày/})
async function checkBacklog(page){
  const toggle=backlog(page)
  assert.equal(await toggle.getAttribute('aria-pressed'),'true')
  for(const hover of [false,true]){
    if(hover)await toggle.hover()
    else await page.mouse.move(0,0)
    const ratio=await toggle.evaluate(async node=>{
      await Promise.allSettled(node.getAnimations().map(animation=>animation.finished))
      const luminance=rgb=>rgb.match(/[\d.]+/g).reduce((y,n,i)=>{
        const c=Number(n)/255
        return y+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
      },0)
      const style=getComputedStyle(node)
      const a=luminance(style.color),b=luminance(style.backgroundColor)
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
    })
    assert.ok(ratio>=4.5,'Tồn cuối ngày contrast '+ratio)
    console.info('7.46 · Backlog contrast '+(hover?'hover ':'pressed ')+ratio.toFixed(2))
  }
}
async function visit(username,check){
  const ctx=await browser.newContext({baseURL:demo.origin,hasTouch:true,viewport:{width:1440,height:900}})
  const page=await ctx.newPage()
  try{
    page.setDefaultTimeout(8000)
    page.on('pageerror',error=>errors.push(error.message))
    page.on('response',r=>{if(r.status()>=400&&!r.url().includes('auth/'))console.info(r.url().split('/api/v1/')[1]?.split('/')[0],r.status())})
    await showStation(page)
    await page.goto(username==='owner'?'/settings':'/login')
    await page.locator('[name=username]').fill(username)
    await page.locator('[name=password]').fill(demo.password)
    await button(page,'Đăng nhập').click()
    if(username==='doctor')await button(page,'Chọn Bàn khám').click()
    await check(page)
    console.info(username+' OK')
  }catch(e){
    console.info((await page.locator('body').innerText()).slice(-750))
    throw e
  }finally{await ctx.close()}
}
const grant=()=>fixture.pool.query(`UPDATE user_positions SET permissions=array_append(permissions,'COMPLETE_RECORD')
  WHERE position='DOCTOR' AND user_id=(SELECT id FROM users WHERE username='doctor')`)
const openDesk=page=>button(page,'Đổi nơi nhận').press('Enter')
// Large preview for UI only. Never submit the synthetic list to the real handover endpoint.
async function bulkPreview(page,preview){
  const pending=Array.from({length:100},(_,i)=>({...preview.pending[0],id:crypto.randomUUID(),
    visitId:crypto.randomUUID(),code:'HS-'+String(i+1).padStart(3,'0')}))
  const targets=[...preview.targets,{id:crypto.randomUUID(),name:'Bác sĩ thử nhóm'}]
  const path='**/api/v1/system/record-desk'
  await page.route(path,async route=>{
    assert.equal(route.request().method(),'GET')
    await route.fulfill({json:{...preview,pending,targets}})
  },{times:1})
  await openDesk(page)
  const submit=button(page,'Chuyển nơi nhận')
  await button(page,'Phân công riêng · 100').click()
  const lookup=page.getByRole('searchbox',{name:'Tìm theo mã bệnh nhân'})
  await lookup.fill('hs-01')
  await button(page,'Chọn 10 việc').click()
  await page.getByLabel('Người nhận nhóm đã chọn').selectOption({label:'Bác sĩ thử nhóm'})
  await button(page,'Áp dụng cho 10 việc').click()
  assert.ok(await submit.isDisabled())
  await lookup.clear()
  await button(page,'Chưa chọn người nhận').click()
  await button(page,'Chọn 90 việc').click()
  await page.getByLabel('Người nhận nhóm đã chọn').selectOption({label:targets[0].name})
  await capture(page,'bulk',button(page,'Áp dụng cho 90 việc'))
  await button(page,'Áp dụng cho 90 việc').click()
  assert.ok(await submit.isEnabled())
  await submit.click()
  const modal=page.getByRole('alertdialog')
  await modal.getByText('Bác sĩ thử nhóm · 10 việc',{exact:true}).waitFor()
  await modal.getByText(targets[0].name+' · 90 việc',{exact:true}).waitFor()
  await capture(page,'bulk-confirm',modal)
  await button(modal,'Quay lại').click()
  await modal.waitFor({state:'detached'})
  await page.keyboard.press('Escape')
  await button(page.getByRole('alertdialog'),'Bỏ thay đổi').click()
  await submit.waitFor({state:'detached'})
  console.info('7.46 · Previewed 100 synthetic assignments in two groups, 10 + 90, cancelled without writing')
}
async function transfer(page,name,shot){
  await openDesk(page)
  const all=page.getByLabel('Giao tất cả cho')
  const submit=button(page,'Chuyển nơi nhận')
  await all.waitFor()
  assert.ok(await submit.isDisabled())
  await all.selectOption({label:name})
  assert.ok(await submit.isEnabled())
  await capture(page,shot,all)
  await submit.click()
  const confirm=button(page,'Xác nhận chuyển')
  await confirm.waitFor()
  await page.getByRole('alertdialog').getByText(name+' · 4 việc',{exact:true}).waitFor()
  if(shot==='assign')await capture(page,'confirm',confirm)
  const [response]=await Promise.all([page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/system/record-desk')),confirm.click()])
  assert.equal(response.status(),200,await response.text())
  const post=response.request()
  const headers=post.headers()
  const replay=await page.request.post(post.url(),{headers:{origin:demo.origin,'X-CSRF-Token':headers['x-csrf-token'],
    'Idempotency-Key':headers['idempotency-key']},data:post.postDataJSON()})
  assert.equal(replay.status(),200)
  assert.deepEqual(await replay.json(),await response.json())
  await button(page,'Đổi nơi nhận').waitFor()
}
try{
  await fixture.pool.query(await readFile('tests/integration/fixtures/oc07-ready-records.sql','utf8'))
  const activeStep=async()=> (await fixture.pool.query(`SELECT s.id,s.status,s.actual_started_at,s.effective_segments
    FROM treatment_session_steps s JOIN treatment_sessions t ON t.id=s.session_id JOIN visits v ON v.id=t.visit_id
    JOIN patients p ON p.id=v.patient_id WHERE p.internal_code='CF7-04' ORDER BY s.id`)).rows
  const before=await activeStep()
  assert.equal(before.length,1)
  assert.equal(before[0].status,'IN_PROGRESS')
  browser=await launchBrowser()
  await visit('owner',async page=>{
    await openDesk(page)
    const message=page.getByRole('alert').filter({hasText:'Chưa có bác sĩ'})
    await message.waitFor()
    assert.ok(await button(page,'Chuyển nơi nhận').isDisabled())
    await capture(page,'blocked',message)
    await page.keyboard.press('Escape')
    await message.waitFor({state:'hidden'})
    await grant()
    const path='/api/v1/system/record-desk'
    const preview=await (await page.request.get(path)).json()
    const data={dedicated:false,expectedRecoveryEpoch:preview.epoch,expectedConfigVersion:preview.version,confirmed:[]}
    const headers={origin:demo.origin,'Idempotency-Key':crypto.randomUUID()}
    assert.equal((await page.request.post(path,{headers,data})).status(),403)
    headers['X-CSRF-Token']=(await (await page.request.get('/api/v1/auth/me')).json()).csrfToken
    const missing=await page.request.post(path,{headers,data})
    assert.equal(missing.status(),409)
    assert.equal((await missing.json()).error.code,'RECORD_RECIPIENT_REQUIRED')
    assert.deepEqual((await (await page.request.get(path)).json()).pending,preview.pending)
    await bulkPreview(page,preview)
    assert.deepEqual((await (await page.request.get(path)).json()).pending,preview.pending)
    await transfer(page,'Bác sĩ mẫu A','assign')
    await page.getByText('Bác sĩ kiêm nhiệm',{exact:true}).waitFor()
  })
  await visit('records',async page=>{
    await page.getByText('Chưa có hồ sơ được giao').waitFor()
    assert.equal(await page.getByText(/POS15-/).count(),0)
  })
  await visit('doctor',async page=>{
    await backlog(page).tap()
    assert.equal((await page.request.get('/api/v1/system/record-desk')).status(),403)
    assert.equal(await page.locator('[data-open-result]').count(),3)
    assert.equal(await page.getByText('CF7-05').count(),0)
    await checkBacklog(page)
    await capture(page,'doctor',backlog(page))
    for(const width of [1024,1440,320]){
      await page.setViewportSize({width,height:768})
      const sizes=await page.locator('[data-open-result] strong').evaluateAll(names=>names.map(el=>el.clientWidth))
      assert.ok(sizes.length===3&&sizes.every(size=>size>=140),'patient name widths '+width+' '+sizes)
    }
    await page.setViewportSize({width:1440,height:900})
    await page.getByRole('button',{name:/POS15-CHECK/}).click()
    const complete=button(page,'Hoàn thiện hồ sơ')
    await complete.waitFor()
    assert.equal(await page.getByRole('progressbar',{name:'Tiến độ liệu trình'}).count(),0)
    assert.equal(await page.getByRole('button',{name:/ghi ra viện/i}).count(),0)
    await capture(page,'check',complete)
    await complete.click()
    await button(page,'Xác nhận hoàn thiện').click()
    await page.locator('[data-open-result]').getByText('Chờ ghi ra viện',{exact:true}).waitFor()
    await page.getByText('Hồ sơ đã hoàn thiện. Chờ người có quyền ghi ra viện.',{exact:true}).waitFor()
    assert.equal(await page.getByRole('progressbar',{name:'Tiến độ liệu trình'}).count(),0)
    assert.equal(await page.getByRole('button',{name:/ghi nhận ra viện/i}).count(),0)
    await capture(page,'waiting')
  })
  await visit('tech',async page=>{
    await backlog(page).tap()
    await page.getByText('G01 · Đến hạn kiểm tra', { exact: true }).waitFor()
    assert.equal(await page.getByText('Chưa xác nhận', { exact: true }).count(), 0)
    assert.equal(await page.locator('[data-open-result]').count(),1)
    await checkBacklog(page)
    const check=page.getByRole('button',{name:/G01 · Đến hạn kiểm tra.*Xoa bóp.*Kiểm tra thủ thuật/})
    await check.waitFor()
    await capture(page,'due',backlog(page))
    await check.tap()
    await page.getByRole('progressbar').first().waitFor()
  })
  // Simulate a lost permission at the receiving position. Keep the new desk until a manager acts.
  await fixture.pool.query(`UPDATE user_positions SET permissions=CASE WHEN u.username='doctor' THEN
    array_remove(permissions,'COMPLETE_RECORD') ELSE array_append(permissions,'COMPLETE_RECORD') END
    FROM users u WHERE u.id=user_id AND u.username IN ('doctor','doctor2') AND position='DOCTOR'`)
  await visit('owner',async page=>{
    await openDesk(page)
    await button(page,'Giao lại tại chỗ').click()
    await page.getByLabel('Giao tất cả cho').selectOption({label:'Bác sĩ mẫu B'})
    await capture(page,'replace')
    await button(page,'Giao lại').click()
    const [moved]=await Promise.all([
      page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/system/record-desk')),
      button(page,'Xác nhận chuyển').click()
    ])
    assert.equal(moved.status(),200,await moved.text())
    await page.getByLabel('Giao tất cả cho').waitFor({state:'detached'})
    await page.getByText('Bác sĩ kiêm nhiệm',{exact:true}).waitFor()
    await transfer(page,'Hồ sơ','restore')
  })
  await visit('records',async page=>{
    await backlog(page).tap()
    await checkBacklog(page)
    await page.locator('[data-open-result]').getByText('Chờ ghi ra viện',{exact:true}).waitFor()
    assert.equal(await page.locator('[data-open-result]').count(),3)
    assert.equal(await page.getByText('CF7-05').count(),0)
    await capture(page,'records')
  })
  const {rows:[result]}=await fixture.pool.query(`SELECT count(c.record_completed_at) done,count(c.discharge_recorded_at) discharged
    FROM treatment_courses c JOIN patients p ON p.id=c.patient_id WHERE p.internal_code LIKE 'POS15-%'`)
  assert.deepEqual(result,{done:'1',discharged:'0'})
  assert.deepEqual(await activeStep(),before)
  assert.deepEqual(errors,[])
}finally{
  try{await browser?.close()}finally{await demo.close()}
}
