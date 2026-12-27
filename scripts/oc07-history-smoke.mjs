import assert from 'node:assert/strict'
import {workbookAccess} from './demo/workbook-access.mjs'
import {readFile} from 'node:fs/promises'
import {startLocalWeb} from './web.mjs'
import {launchBrowser,showStation} from './demo/browser.mjs'
import {sandbox} from './demo/database.mjs'
import {historyLine,workbook} from '../tests/history-fixture.ts'

let db,browser
const local=await startLocalWeb({port:0,createDb:async()=>db=await sandbox()})
try{
  browser=await launchBrowser()
  const ctx=await browser.newContext({baseURL:local.origin,viewport:{width:1440,height:900},hasTouch:true})
  const page=await ctx.newPage()
  await showStation(page)
  page.setDefaultTimeout(18000)
  const failures=[]
  page.on('pageerror',e=>failures.push(e.message))
  const button=name=>page.getByRole('button',{name,exact:true})
  const check=async name=>{
    const original=page.viewportSize()
    for(const [width,height] of [[1440,900],[1024,768],[390,844],[320,680]]){
      await page.setViewportSize({width,height})
      await page.evaluate(()=>document.fonts.ready.then(()=>undefined))
      assert.deepEqual(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('main,fieldset,article,dialog[open]')]
        .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.tagName,e.clientWidth,e.scrollWidth])),[],name+' '+width)
      if(process.env.CLINICFLOW_SHOTS&&[390,1440].includes(width))
        await page.screenshot({path:process.env.CLINICFLOW_SHOTS+'/'+name+width+'.png',animations:'disabled'})
    }
    await page.setViewportSize(original)
  }
  const measure=async()=> (await db.pool.query(`
    SELECT count(distinct p.id)::int people,count(distinct c.id)::int courses,
      count(v.id)::int visits,count(distinct a.id)::int jobs,count(c.discharge_recorded_at)::int discharged,
      count(c.record_completed_at)::int checked,count(c.closure_decision)::int closures
    FROM patients p LEFT JOIN treatment_courses c ON c.patient_id=p.id
    LEFT JOIN visits v ON v.course_id=c.id LEFT JOIN visit_work_assignments a ON a.visit_id=v.id
    WHERE p.internal_code LIKE 'XL725-%'`)).rows[0]
  const resources=async()=> (await db.pool.query('SELECT count(*)::int n FROM resource_reservations')).rows[0].n
  // The isolated fixture already contains a historical patient BN-005.
  const started=(await db.pool.query('SELECT clock_timestamp()::text AS at')).rows[0].at
  const before=await resources()
  const expected=n=>({people:n,courses:n,visits:n,jobs:0,discharged:0,checked:0,closures:0})
  const rows=Array.from({length:100},(_,i)=>{
    const row=historyLine('XL725-'+String(i+1).padStart(3,'0'))
    row[2]='Người bệnh mẫu '+(i+1)
    row[14]='DEMO-01'
    if(i>=95)row[7]=''
    return row
  })
  rows[99][7]='X'.repeat(101)
  const {other,revoke,denied,request,reviewAudit}=await workbookAccess(browser,local)
  await page.goto('/login')
  await page.locator('[name=username]').fill('doctor')
  await page.locator('[name=password]').fill(local.password)
  await button('Đăng nhập').click()
  await button('Chọn Bàn khám').click()
  await page.getByRole('button',{name:/Menu tài khoản/}).click()
  await page.getByRole('menuitem',{name:'Nhập lịch sử'}).click()
  await button('Chọn tệp Excel').waitFor()
  await check('lich-su-chon-tep')
  const clinical=page.getByLabel('Đối chiếu chuyên môn',{exact:true})
  await clinical.check()
  await page.locator('input[type=file]').setInputFiles({name:'Du-lieu-thu.xlsx',
    mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:workbook(rows)})
  await button('Xem trước lịch sử').click()
  const problems=button('Cần sửa 5')
  await problems.waitFor()
  await button('Tất cả 100').waitFor()
  assert.ok(await button('Chọn 0 nhóm đủ điều kiện').isDisabled())
  await check('lich-su-xem-truoc')
  await problems.tap()
  const query=page.getByRole('searchbox',{name:'Lọc hồ sơ nhập'})
  await query.fill('nguoi benh mau 97')
  await page.getByRole('heading',{name:'Người bệnh mẫu 97',exact:true}).waitFor()
  assert.equal(await page.getByRole('button',{name:/XL725-/}).count(),1)
  await query.fill('Không tồn tại')
  await page.getByText('Không có hồ sơ khớp bộ lọc.').waitFor()
  assert.equal(await page.locator('article').count(),0)
  await button('Tất cả 100').click()
  await page.getByText('Đối chiếu chung cho các hồ sơ cùng gói và trạng thái').click()
  await page.getByLabel('Gói đối chiếu chung').press('Enter')
  const combo=page.getByRole('combobox',{name:'Tìm trong danh sách'})
  await combo.fill('xoa bop')
  await combo.press('Enter')
  await page.getByLabel('Trạng thái chung').selectOption('ACTIVE')
  await page.getByLabel('Người đối chiếu chung').selectOption({index:1})
  await button('Áp dụng để rà soát').click()
  async function confirm(verify){
    await button('Chọn 95 nhóm đủ điều kiện').click()
    const submit=button(verify?'Xác minh 95 nhóm':'Ghi lịch sử 95 nhóm')
    assert.ok(await submit.isDisabled())
    await page.getByLabel('Lý do xác nhận').fill('Đã đối chiếu chứng từ thử')
    await page.getByLabel(verify?/Đã kiểm chứng chứng từ/:/Đã đối chiếu số buổi/).check()
    await submit.click()
    if(!verify){
      await page.keyboard.press('Escape')
      await page.getByRole('alertdialog').waitFor({state:'hidden'})
      assert.deepEqual(await measure(),expected(0))
      await submit.click()
      await check('lich-su-xac-nhan')
    }
    await page.getByRole('alertdialog').getByRole('button',{name:verify?'Xác nhận đối chiếu':'Xác nhận ghi'}).click()
  }
  await button('Chọn 95 nhóm đủ điều kiện').click()
  await page.getByLabel('Lý do xác nhận').fill('Không dùng lại lý do khi đổi bộ lọc')
  await query.fill('XL725-001')
  assert.equal(await button('Xác minh 95 nhóm').count(),0)
  await button('Chọn 1 nhóm đủ điều kiện').click()
  assert.equal(await page.getByLabel('Lý do xác nhận').inputValue(),'')
  await query.fill('')
  assert.equal(await button('Xác minh 1 nhóm').count(),0)
  await confirm(true)
  await page.getByText('Đã xác minh 95 / 100 nhóm.').waitFor({timeout:75000})
  assert.deepEqual(await measure(),expected(0))
  await clinical.uncheck()
  await button('Xem trước lịch sử').click()
  await problems.waitFor()
  const attempts=[]
  await page.route('**/api/v1/intake/history/confirm',async route=>{
    const req=route.request()
    attempts.push({key:req.headers()['idempotency-key'],body:req.postData()})
    if(attempts.length!==1)return route.continue()
    const result=await route.fetch({timeout:75000})
    assert.equal(result.status(),200)
    assert.equal((await result.json()).results.filter(x=>x.status==='IMPORTED').length,95)
    await route.abort('failed')
  })
  await confirm(false)
  const retry=button('Gửi lại cùng lệnh')
  await retry.waitFor({timeout:75000})
  assert.ok(await button('Đối chiếu lại').isDisabled())
  assert.deepEqual(await measure(),expected(95))
  await check('lich-su-mat-phan-hoi')
  await retry.click()
  await page.getByText('Đã ghi 95 / 100 nhóm.').waitFor({timeout:75000})
  assert.equal(attempts.length,2)
  assert.ok(attempts[0].key&&attempts[0].key===attempts[1].key&&attempts[0].body===attempts[1].body)
  assert.equal(await problems.getAttribute('aria-pressed'),'true')
  assert.equal(await page.getByRole('button',{name:/XL725-/}).count(),5)
  assert.equal(await button('Ghi lịch sử 95 nhóm').count(),0)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.locator('main').evaluate(e=>e.scrollTop=0)
  await check('lich-su-con-loi')
  await page.setViewportSize({width:390,height:844})
  await page.getByRole('button',{name:/XL725-097/}).tap()
  await page.getByRole('heading',{name:'Người bệnh mẫu 97',exact:true}).scrollIntoViewIfNeeded()
  await page.locator('article').evaluate(e=>e.scrollIntoView({block:'start'}))
  if(process.env.CLINICFLOW_SHOTS)await page.screenshot({path:process.env.CLINICFLOW_SHOTS+'/lich-su-loi-dong390.png',animations:'disabled'})
  await page.setViewportSize({width:1440,height:900})
  await page.locator('main').evaluate(e=>e.scrollTop=0)
  if(process.env.CLINICFLOW_SHOTS)await page.screenshot({path:process.env.CLINICFLOW_SHOTS+'/lich-su-loi-dong1440.png',animations:'disabled'})
  const [file]=await Promise.all([page.waitForEvent('download'),button('Tải danh sách lỗi').click()])
  const csv=await readFile(await file.path(),'utf8')
  assert.equal(new Set(csv.match(/XL725-\d+/g)).size,5)
  assert.doesNotMatch(csv,/Người bệnh mẫu|XL725-095/)
  await button('Đối chiếu lại').click()
  await page.getByRole('button',{name:/XL725-001.*Đã có/}).waitFor()
  assert.equal(await button('Ghi lịch sử 95 nhóm').count(),0)
  await button('Đã xử lý 95').click()
  await check('lich-su-da-co')
  assert.deepEqual(await measure(),expected(95))
  assert.match(csv,/Để trống/)
  assert.match(csv,/101 ký tự, tối đa 100/)
  const session=await (await ctx.request.get('/api/v1/auth/me')).json()
  const call=(op,body)=>request(ctx,session.csrfToken,op,body)
  async function read(response){
    const r=await response
    assert.equal(r.status(),200,(await r.text()).slice(0,140))
    assert.match(r.headers()['cache-control'],/no-store/)
    return r.json()
  }
  const repaired=rows.map(r=>r.map((v,i)=>i===7?'TH01':v))
  const from=lines=>({file:workbook(lines).toString('base64')})
  const command=(file,p,verify)=>({...file,reason:'Đối chiếu dữ liệu thử',expectedRecoveryEpoch:p.epoch,
    expectedConfigVersion:p.configVersion,decisions:p.groups.filter(g=>g.pending&&!g.problems.length).map(g=>({
      token:g.token,group:g.group,acknowledgeOverrun:false,...verify?{mapping:{
        employeeId:session.employeeId,data:g.courses.map(c=>({row:c.row,status:'ACTIVE',
          courseId:c.linked,id:c.packageId??p.packages.find(pkg=>pkg.code==='PKG_M').id})),steps:[]}}:{}}))})
  const complete=from(repaired)
  const preview=await read(call('verify',complete))
  const proposal=command(complete,preview,true)
  assert.equal(proposal.decisions.length,5)
  const unverified=await read(other('confirm',command(complete,preview,false)))
  assert.ok(unverified.results.every(g=>g.status==='VERIFICATION_REQUIRED'))
  const impostor=structuredClone(proposal)
  impostor.decisions[0].mapping.employeeId=crypto.randomUUID()
  await denied(call('verify',impostor))
  const verified=await read(call('verify',proposal))
  assert.ok(verified.results.every(g=>g.status==='VERIFIED'))
  const next=await read(other('preview',complete))
  assert.equal(next.reviewers.length,0)
  assert.equal(next.groups.filter(g=>g.verified).length,5)
  const commit=command(complete,next,false)
  const competition=await Promise.all([read(other('confirm',commit)),read(call('confirm',commit))])
  const states=competition.flatMap(r=>r.results.map(x=>x.status))
  assert.equal(states.filter(s=>s==='IMPORTED').length,5,JSON.stringify(states))
  assert.equal(states.filter(s=>s==='STALE_PREVIEW').length,5)
  assert.deepEqual(await measure(),expected(100))
  await page.locator('input[type=file]').setInputFiles({name:'Da-doi-ten.xlsx',
    mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(complete.file,'base64')})
  await button('Xem trước lịch sử').click()
  await button('Đã xử lý 100').waitFor()
  await check('lich-su-da-sua')
  const extra=historyLine('XL725-001','B02','TEST-1','TH02','MASSAGE',2)
  extra[2]=rows[0][2];extra[14]='DEMO-01'
  const follow=from([extra])
  const pending=await read(call('verify',follow))
  assert.ok(pending.groups[0].courses[0].linked)
  assert.equal(pending.groups[0].courses[0].prior,1)
  assert.equal(pending.groups[0].courses[0].after,2)
  await read(call('verify',command(follow,pending,true)))
  const confirmed=command(follow,await read(call('preview',follow)),false)
  const simultaneous=await Promise.all([read(other('confirm',confirmed)),read(call('confirm',confirmed))])
  assert.deepEqual(simultaneous.map(r=>r.results[0].status).sort(),['IMPORTED','STALE_PREVIEW'])
  assert.deepEqual(await measure(),{...expected(100),visits:101})
  const course=await db.pool.query("SELECT c.status,c.completed_sessions FROM treatment_courses c JOIN patients p ON p.id=c.patient_id WHERE p.internal_code='XL725-001'")
  assert.deepEqual(course.rows,[{status:'ACTIVE',completed_sessions:2}])
  const altered=[...extra];altered[0]='Nguồn khác'
  const conflict=(await read(other('preview',from([altered])))).groups[0]
  assert.ok(conflict.problems.some(p=>p.code==='DUPLICATE_INTERVAL'))
  assert.ok(conflict.problems.some(p=>p.code==='SOURCE_CONFLICT'))
  await db.pool.query("UPDATE patients SET external_ref_code='OLD-725' WHERE internal_code='XL725-001'")
  altered[1]='OLD-725'
  assert.ok((await read(other('preview',from([altered])))).groups[0].problems.some(p=>p.code==='EXTERNAL_CODE_CONFLICT'))
  const logs=(await db.pool.query(`SELECT action_code,actor_user_id,occurred_at,after_state FROM audit_logs
    WHERE occurred_at >= $1 AND action_code IN ('HISTORY_IMPORTED','HISTORY_VERIFIED','WEB_HISTORY_ERRORS')`,[started])).rows
  assert.equal(logs.filter(l=>l.action_code==='HISTORY_IMPORTED').length,101)
  assert.ok(logs.some(l=>l.action_code==='WEB_HISTORY_ERRORS'&&l.after_state.status==='HAS_ERRORS'))
  assert.ok(logs.every(l=>l.actor_user_id&&l.occurred_at&&l.after_state.position&&l.after_state.source))
  assert.ok(logs.filter(l=>l.action_code==='HISTORY_IMPORTED').every(l=>l.after_state.approvedBy===session.id&&l.after_state.examinerId===session.employeeId))
  await reviewAudit()
  // This last group is valid, verified and has never been committed.
  const pendingRow=historyLine('XL725-101')
  pendingRow[14]='DEMO-01'
  const pendingFile=from([pendingRow])
  const last=await read(call('verify',pendingFile))
  assert.equal((await read(call('verify',command(pendingFile,last,true)))).results[0].status,'VERIFIED')
  await page.locator('input[type=file]').setInputFiles({name:'Cho-ghi.xlsx',
    mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(pendingFile.file,'base64')})
  await button('Xem trước lịch sử').click()
  await button('Chọn 1 nhóm đủ điều kiện').click()
  const readyToSave=command(pendingFile,await read(call('preview',pendingFile)),false)
  assert.equal(readyToSave.decisions.length,1)
  await revoke()
  await denied(call('confirm',readyToSave))
  await denied(call('errors',complete))
  await page.getByRole('heading',{name:'Nhập lịch sử điều trị'}).waitFor({state:'hidden'})
  assert.doesNotMatch(await page.locator('body').innerText(),/XL725|Người bệnh mẫu/)
  assert.deepEqual(await measure(),{...expected(100),visits:101})
  console.info('Q74 · Quyền riêng, 95 + 5, đổi tên, hai tài khoản cùng ghi, nối đợt dở, chặn sai nguồn, nhật ký và thu hồi OK')
  assert.equal(await resources(),before)
  assert.deepEqual(failures,[])
  console.info('POS-18-S3 · Cùng tài khoản kiểm và ghi 95/100, mất phản hồi, gửi lại cùng khóa và nội dung, 95 đợt đúng một lần, còn 5 nhóm lỗi. Không giữ chỗ hoặc tạo việc ra viện.')
}finally{
  await browser?.close()
  await local.close()
}
