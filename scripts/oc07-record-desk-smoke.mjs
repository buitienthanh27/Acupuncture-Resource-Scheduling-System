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
    assert.equal(await page.getByRole('button',{name:/ghi ra viện/i}).count(),0)
    await capture(page,'check',complete)
    await complete.click()
    await button(page,'Xác nhận hoàn thiện').click()
    await page.locator('[data-open-result]').getByText('Chờ ghi ra viện',{exact:true}).waitFor()
    assert.equal(await page.getByRole('button',{name:/ghi nhận ra viện/i}).count(),0)
    await capture(page,'waiting')
  })
  await visit('tech',async page=>{
    await backlog(page).tap()
    await page.getByText('Chưa xác nhận',{exact:true}).first().waitFor()
    assert.equal(await page.locator('[data-open-result]').count(),1)
    await capture(page,'due',backlog(page))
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
    await page.getByLabel('Trạng thái hồ sơ').selectOption('pending')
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
