import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { startLocalWeb } from './web.mjs'
import { sandbox } from './demo/database.mjs'

const executablePath = [
  process.env.CLINICFLOW_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(file => file && existsSync(file))
if (!executablePath) throw new Error('Cần Chrome hoặc Edge, có thể đặt CLINICFLOW_BROWSER')
const draftHandoff=process.argv.includes('--draft-handoff')
let fixture
const demo = await startLocalWeb({port:Number(process.env.CLINICFLOW_SMOKE_PORT??0),
  ...(draftHandoff?{createDb:async()=>{fixture=await sandbox();return fixture}}:{})})
let browser
try {
  browser = await chromium.launch({executablePath,headless:true})
  console.info('OC-07 · Chromium ' + browser.version())
  const station=async i=>{
    const origin=demo.origin
    const profile=await browser.newContext(i===2?{hasTouch:true,reducedMotion:'reduce'}:{})
    const page=await profile.newPage()
    page.setDefaultTimeout(12000)
    await page.setViewportSize(i?{width:1024,height:768}:{width:1440,height:900})
    const request=profile.request
    const get=path=>request.get(origin+'/api/v1/'+path)
    const post=(path,data,csrfToken='',from=origin)=>request.post(origin+'/api/v1/auth/'+path,{
      headers:{Origin:from,'X-CSRF-Token':csrfToken},data,
    })
    async function login(username,position) {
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
  }
  const [originalDoctor,b,c] = await Promise.all([0,1,2].map(station))
  let a=originalDoctor
  const sequential=process.argv.includes('--sequential')
  const recovery=draftHandoff||process.argv.includes('--recovery')
  const errors=[]
  for(const {page} of [a,b,c]){
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
    page.on('response',async r=>{
      if(r.status()>=400&&r.request().method()==='POST'){
        const err=await r.json().catch(()=>({}))
        if(sequential&&err.error?.code==='STALE_REVISION')return
        if(draftHandoff&&err.error?.code==='WORK_NOT_FOUND')return
        console.error('Lỗi khi ghi',r.status(),new URL(r.url()).pathname,err.code??err.error?.code)
      }
    })
  }
  const button=(x,name)=>x.page.getByRole('button',{name,exact:typeof name==='string'})
  const click=(x,name)=>button(x,name).click()
  const confirm=(x,name)=>x.page.getByRole('alertdialog').getByRole('button',{name,exact:true}).click()
  async function layout(x,file){
    if(process.env.CLINICFLOW_SHOTS)await x.page.locator('[data-toast-stack]').waitFor({state:'hidden'})
    const previous=x.page.viewportSize()
    for(const [width,height] of [[1440,900],[1024,768],[390,844],[320,680]]){
      await x.page.setViewportSize({width,height})
      await x.page.evaluate(()=>document.fonts.ready.then(()=>undefined))
      assert.deepEqual(await x.page.evaluate(()=>[document.documentElement,...document.querySelectorAll('main,main section')].filter(
        e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.tagName,e.clientWidth,e.scrollWidth])),[],file+' '+width)
      if(process.env.CLINICFLOW_SHOTS&&[1440,390].includes(width))await x.page.screenshot({path:process.env.CLINICFLOW_SHOTS+'/'+file+width+'.png'})
    }
    await x.page.setViewportSize(previous)
  }
  const [jobs]=await Promise.all([a.login('doctor','DOCTOR'),b.login('dispatch','DISPATCH'),c.login('tech2','TECHNICIAN')])
  const id=jobs.find(j=>j.patientCode==='CF7-01').visitId
  const write=async(x,state,command)=>{
    const auth=await (await x.get('auth/me')).json()
    return x.request.post(x.origin+'/api/v1/flow',{
      headers:{Origin:x.origin,'X-CSRF-Token':auth.csrfToken,'Idempotency-Key':crypto.randomUUID()},
      data:{expectedRecoveryEpoch:state.epoch,expectedConfigVersion:state.configVersion,command}
    })
  }
  const board=async()=>await(await b.get('flow')).json()
  const read=async x=>await(await x.get('flow/'+id)).json()
  assert.equal(await button(b,/^Chờ phân giường/).getAttribute('aria-pressed'),'true')
  for(const group of [/^Chờ xác minh/,/^Chờ đo/,/^Đã phân/,/^Chờ khám/])await click(b,group)
  const patient=x=>x.page.getByRole('region').getByRole('button',{name:/CF7-01/}).first()
  await patient(b).click()
  await patient(a).click()
  await click(b,'Giao khám')
  await button(a,'Bắt đầu khám').waitFor()
  if(sequential){
    const stale=await read(a)
    const original=(await board()).visits.find(v=>v.visitId===id).doctor
    const assign=async value=>{
      await b.page.getByLabel('Bác sĩ khám').selectOption(value)
      await click(b,'Đổi phân công')
      await confirm(b,'Đổi phân công')
    }
    await assign({label:'Bác sĩ mẫu B'})
    await patient(a).waitFor({state:'hidden'})
    const denied=await write(a,stale,{action:'START_EXAM',visitId:id,visitVersion:stale.visitVersion,examVersion:stale.examVersion})
    assert.ok([403,404,409,422].includes(denied.status()))
    assert.notEqual((await board()).visits.find(v=>v.visitId===id).doctor,original)
    await assign(original)
    await patient(a).waitFor()
    if(!await button(a,'Xác nhận đã đo').isVisible())await patient(a).click()
    console.info('OK · Đổi người trước khám, ẩn lượt cũ và từ chối bản cũ')
  }
  await click(a,'Xác nhận đã đo')
  await confirm(a,'Đã đo')
  await a.page.getByText('Đã xác nhận đo huyết áp',{exact:false}).first().waitFor()
  await click(a,'Bắt đầu khám')
  await a.page.getByLabel('Nhận định của bác sĩ').fill('Khám thử tại bàn')
  if(recovery){
    await click(a,'Lưu kết quả và trả bàn')
    await confirm(a,'Trả bàn')
    await a.page.getByLabel('Nhận định của bác sĩ').waitFor({state:'hidden'})
    assert.equal((await read(a)).state,'PENDING_ORDER_DETAILS')
    assert.equal((await board()).visits.find(v=>v.visitId===id).bed,null)
    console.info('OK · Trả bàn khám, chờ bổ sung, chưa giữ giường')
  }
  const {options}=await read(a)
  const group=a.page.getByLabel('Nhóm bệnh chính')
  await group.selectOption({label:'Vai gáy'})
  await a.page.getByLabel('Mã bệnh').selectOption({index:1})
  await a.page.getByLabel('Căn cứ chỉ định').fill('Sổ thử nghiệm')
  await click(a,'Áp dụng mẫu')
  await a.page.getByText(/Đã áp dụng mẫu Vai gáy/).waitFor()
  assert.equal(await a.page.getByLabel('Gói điều trị').count(),0)
  const pair=a.page.getByLabel('Cho phép chồng thủ thuật')
  assert.equal(await pair.isChecked(),false)
  await pair.check()
  await group.selectOption('')
  assert.equal(await pair.count(),0)
  await group.selectOption({label:'Vai gáy'})
  assert.equal(await pair.isChecked(),false)
  await pair.check()
  const otherGroup=options.primaryGroups.find(g=>g.name==='Cổ')
  assert.ok(otherGroup)
  await group.selectOption(otherGroup.id)
  assert.equal(await pair.count(),0)
  await group.selectOption({label:'Vai gáy'})
  await pair.check()
  await click(a,'Điều chỉnh liệu trình')
  assert.equal(await a.page.getByLabel('Gói điều trị').inputValue(),options.packages.find(p=>p.code==='PKG_EC').id)
  await click(a,'Bỏ Cứu')
  assert.equal(await pair.count(),0)
  await a.page.getByLabel('Thêm thủ thuật').selectOption({label:'Cứu'})
  assert.equal(await pair.isChecked(),false)
  await click(a,'Xong')
  await pair.check()
  if(sequential){
    await a.page.context().setOffline(true)
    await a.page.getByText('Chưa thể kiểm tra phiên').waitFor()
    assert.equal(await a.page.locator('textarea,dialog').count(),0)
    assert.equal(await a.page.evaluate(()=>JSON.stringify([sessionStorage,localStorage]).includes('Sổ thử nghiệm')),false)
    await a.page.context().setOffline(false)
    await a.page.getByText(/Đã khôi phục nháp/).waitFor()
    assert.equal(await a.page.getByLabel('Căn cứ chỉ định').inputValue(),'Sổ thử nghiệm')
    assert.equal(await pair.isChecked(),false)
    await pair.check()
    console.info('OK · Mất kết nối ẩn hồ sơ, đúng phiên lấy lại nháp và phải chọn lại cặp')
  }
  await click(a,'Ký chỉ định kết hợp')
  await a.page.getByRole('alertdialog').waitFor()
  await a.page.keyboard.press('Escape')
  assert.equal(await pair.isChecked(),true)
  assert.equal((await board()).visits.find(v=>v.visitId===id).signedPair,false)
  await layout(a,'doctor')
  if(sequential)await pair.uncheck()
  if(draftHandoff){
    // Keep the old signed request in transit. Change just the assignment in this disposable schema,
    // matching the PG assignment test. There is no production reassignment of an exam in progress.
    const path=a.origin+'/api/v1/visits/'+id+'/confirm-order'
    const sent=a.page.waitForRequest(r=>r.method()==='POST'&&r.url()===path)
    let release
    const wait=new Promise(resolve=>{release=resolve})
    await a.page.route(path,async route=>{await wait;await route.continue()},{times:1})
    await click(a,'Ký chỉ định kết hợp')
    await confirm(a,'Ký chỉ định')
    const stale=await sent
    const response=a.page.waitForResponse(r=>r.request()===stale)
    try{
      const changed=await fixture.pool.query(`UPDATE initial_examinations e SET examiner_employee_id=u.employee_id,
        version=e.version+1 FROM users u WHERE e.visit_id=$1 AND u.username='doctor2' AND e.status='COMPLETED'
        AND e.version=$2 AND e.examiner_employee_id=(SELECT employee_id FROM users WHERE username='doctor')
        AND EXISTS(SELECT FROM visits v WHERE v.id=e.visit_id AND v.status='PENDING_ORDER_DETAILS')`,
        [id,stale.postDataJSON().command.examVersion])
      assert.equal(changed.rowCount,1)
      a=await station(1)
      a.page.on('pageerror',e=>errors.push(e.message))
      await a.login('doctor2','DOCTOR')
      await patient(a).click()
      const input=a.page.getByLabel('Căn cứ chỉ định')
      assert.equal(await input.inputValue(),'')
      await a.page.getByLabel('Nhóm bệnh chính').selectOption({label:'Vai gáy'})
      await a.page.getByLabel('Mã bệnh').selectOption({index:1})
      await input.fill('Căn cứ mới của B')
      await click(a,'Áp dụng mẫu')
      await a.page.getByLabel('Cho phép chồng thủ thuật').check()
      await click(a,'Ký chỉ định kết hợp')
      const written=a.page.waitForResponse(r=>r.url()===path&&r.request().method()==='POST')
      await confirm(a,'Ký chỉ định')
      assert.equal((await written).status(),200)
    }finally{release()}
    const denied=await response
    assert.equal(denied.status(),404)
    assert.equal((await denied.json()).error.code,'WORK_NOT_FOUND')
    await patient(originalDoctor).waitFor({state:'detached'})
    await originalDoctor.page.getByLabel('Căn cứ chỉ định').waitFor({state:'detached'})
    assert.equal((await originalDoctor.get('flow/'+id)).status(),404)
    const orders=await fixture.pool.query(`SELECT u.username FROM treatment_orders o
      JOIN users u ON u.id=o.confirmed_by_user_id WHERE o.visit_id=$1`,[id])
    assert.deepEqual(orders.rows,[{username:'doctor2'}])
    console.info('OK · B nhận đúng lượt, nháp A không truyền sang, lệnh A đến muộn bị từ chối và chỉ còn một chỉ định B')
  }else{
    await click(a,sequential?'Ký chỉ định':'Ký chỉ định kết hợp')
    await confirm(a,'Ký chỉ định')
  }
  await button(b,/^Phân giường G/).waitFor()
  const {plan,visits}=await board()
  assert.equal(visits.find(v=>v.visitId===id).signedPair,!sequential)
  const allocation=plan.immediate.find(p=>p.visit===id)
  const machine=allocation.parts.find(p=>p.kind==='MACHINE_RUN')
  const direct=allocation.parts.find(p=>p.kind==='DIRECT')
  if(sequential)assert.ok(machine.end<=direct.start)
  else assert.ok(machine.start<=direct.start&&direct.end<=machine.end)
  assert.equal(new Set(allocation.parts.map(p=>p.employee)).size,1)
  await click(b,/^Chờ phân giường/)
  await patient(b).click()
  await layout(b,'dispatch')
  const zone=(await board()).beds.find(bed=>bed.id===allocation.bed).zone
  await b.page.getByLabel('Lọc phòng').selectOption(zone)
  await click(b,'Lịch tài nguyên')
  await b.page.getByRole('region',{name:'Lịch trong ca'}).getByRole('button',{name:/CF7-04.*Quá dự kiến/}).waitFor()
  await click(b,'Xem công đoạn')
  for(const axis of ['staff','machine','bed']){
    await b.page.getByLabel('Trục thời gian').selectOption(axis)
    await b.page.getByLabel('Lịch trong ca').getByRole('button',{name:/CF7-01.*Chạy máy/}).first().waitFor()
  }
  await click(b,'5 phút')
  await click(b,'30 phút')
  await click(b,'15 phút')
  await click(b,/^Khoảng trống/)
  await b.page.getByRole('heading',{name:'Khoảng có thể xếp'}).waitFor()
  await click(b,'Đóng chi tiết')
  assert.ok(plan.gap)
  // T1 is still treating the overdue patient. A sequential plan can leave too little
  // continuous time for even the shortest approved package on the remaining T2.
  if(sequential&&!plan.gap.slots.length){
    assert.equal(plan.gap.slot,null)
    assert.equal(plan.gap.durationMinutes,0)
    await click(b,/^Khoảng trống/)
    await b.page.getByText('Chưa xác định được khoảng đủ nguồn lực.').waitFor()
    await click(b,'Đóng chi tiết')
    console.info('OK · Không dùng giờ dự kiến đã qua của G01 để báo khe trống')
  }else{
    assert.ok(plan.gap.slots.length)
    assert.ok(plan.gap.slots.every(s=>s.end-s.start>=s.requiredMinutes*60000))
  }
  await layout(b,'timeline')
  await click(b,'Phòng thủ thuật')
  await click(b,'Bảng điều phối')
  assert.equal(await b.page.getByLabel('Lọc phòng').inputValue(),zone)
  await click(b,'Xem chi tiết')
  await click(b,'Đóng chi tiết')
  assert.equal((await board()).visits.find(v=>v.visitId===id).bed,null)
  await click(b,'Phòng thủ thuật')
  await click(b,/^Phân giường G/)
  if(sequential){
    const current=await board()
    const done=await write(b,current,{action:'ALLOCATE',revision:current.plan.revision,proposal:current.plan.proposal})
    assert.equal(done.status(),200)
    const response=b.page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/flow'))
    await confirm(b,'Xác nhận phân giường')
    const conflict=await response
    assert.ok([409,422].includes(conflict.status()))
    assert.equal((await conflict.json()).error.code,'STALE_REVISION')
    await b.page.getByRole('alert').filter({hasText:'Dữ liệu đã thay đổi'}).first().waitFor()
    assert.equal((await board()).visits.filter(v=>v.visitId===id&&v.bed).length,1)
    assert.deepEqual(errors,[])
    console.info('OK · Không ký kết hợp thì xếp tuần tự, phương án quá hạn bị từ chối')
  }else{
    await confirm(b,'Xác nhận phân giường')
    await c.page.setViewportSize({width:390,height:844})
    await patient(c).tap()
    console.info('OK · Giao khám, đo, ký, lịch ba trục, phân giường cho một nhân viên')
    const step=async name=>{
      await button(c,name).tap({timeout:155000})
      if(!name.startsWith('Hoàn tất'))return
      const submit=button(c,'Xác nhận hoàn tất')
      await submit.waitFor()
      assert.ok(await submit.isDisabled())
      await c.page.getByLabel('Lý do hoàn tất sớm').fill('Rút ngắn bước trên dữ liệu thử')
      await submit.tap()
      await submit.waitFor({state:'detached'})
    }
    await button(c,'Bắt đầu Thiết lập').waitFor()
    assert.ok(await button(c,'Bắt đầu Thiết lập').evaluate(element=>
      getComputedStyle(element).transitionDuration.split(',').every(value=>parseFloat(value)===0)))
    await layout(c,'steps')
    assert.equal(await button(c,'Bắt đầu Trực tiếp').count(),0)
    await step('Bắt đầu Thiết lập')
    await step('Hoàn tất Thiết lập')
    await step('Bắt đầu Chạy máy')
    if(recovery){
      await c.page.getByRole('timer').waitFor()
      const before=(await board()).visits.find(v=>v.visitId===id)
      await click(c,'Thêm thao tác')
      await c.page.getByLabel('Nội dung báo cáo').fill('Máy thử cần kiểm tra')
      await click(c,'Gửi Điều phối')
      await click(b,/^Cần nhận/)
      await b.page.getByRole('dialog').getByRole('button',{name:/CF7-01/}).click()
      await b.page.getByText('Máy thử cần kiểm tra').waitFor()
      const reported=(await board()).visits.find(v=>v.visitId===id)
      assert.deepEqual(reported.phases,before.phases)
      assert.equal(reported.bed,before.bed)
      const denied=async command=>{
        const result=await write(c,await read(c),command)
        assert.ok([403,404,409,422].includes(result.status()),'Unexpected status '+result.status())
      }
      const report={action:'REPORT_ISSUE',category:'DEVICE',reason:'Báo thử trùng',visitId:id,
        stepId:reported.issues[0].stepId,sessionVersion:reported.sessionVersion}
      await denied(report)
      const another=(await board()).visits.find(v=>v.visitId!==id&&v.phases.some(p=>p.status==='IN_PROGRESS'))
      await denied({...report,visitId:another.visitId,sessionVersion:another.sessionVersion,
        stepId:another.phases.find(p=>p.status==='IN_PROGRESS').id})
      await denied({action:'INTERRUPT',decision:'PRESERVE',visitId:id,reason:'Không có quyền',sessionVersion:reported.sessionVersion})
      await denied({action:'HANDOFF',recipientId:another.phases[0].employee,visitId:id,reason:'Không có quyền',
        stepId:report.stepId,sessionVersion:reported.sessionVersion})
      const ack={action:'ACK_ISSUE',issueId:reported.issues[0].id,visitId:id,sessionVersion:reported.sessionVersion}
      assert.ok([403,404].includes((await write(c,await read(c),ack)).status()))
      await click(b,'Nhận xử lý')
      await c.page.getByText(/Điều phối đã nhận lúc/).waitFor()
      const after=(await board()).visits.find(v=>v.visitId===id)
      assert.deepEqual(after.phases,before.phases)
      assert.equal(after.bed,before.bed)
      assert.equal(after.sessionStatus,'IN_PROGRESS')
      assert.equal(after.issues.length,1)
      assert.ok(after.issues[0].ackAt)
      assert.ok([404,409,422].includes((await write(b,await board(),ack)).status()))
      console.info('OK · Báo và nhận giữ nguyên giường, người và pha. Chặn báo trùng, khác người, sai quyền và nhận lặp')
      await click(b,'Đóng chi tiết')
      await click(c,'Thêm thao tác')
      await click(c,'Dừng máy')
      await confirm(c,'Tạm dừng')
      await patient(a).click()
      await a.page.getByLabel('Căn cứ cho phép chạy lại').fill('Đối chiếu thử khi máy dừng')
      await click(a,'Duyệt chạy lại máy')
      await confirm(a,'Duyệt chạy lại')
      await button(c,'Chạy lại máy').waitFor()
      assert.equal(await button(c,'Chạy lại máy').evaluate(button=>{
        const box=button.getBoundingClientRect()
        return button.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2))
      }),true)
      await click(c,'Chạy lại máy')
      await c.page.getByRole('timer').waitFor()
      assert.equal(await button(c,'Bắt đầu Trực tiếp').count(),0)
      assert.ok(!(await read(c)).steps.find(s=>s.kind==='DIRECT').canStart)
      assert.deepEqual(errors,[])
      console.info('OK · Máy dừng, bác sĩ duyệt, nhân viên chạy lại, không tái sử dụng khoảng chèn cũ')
    }else{
      await step('Bắt đầu Trực tiếp')
      await button(c,'Hoàn tất Trực tiếp').waitFor()
      assert.ok(await button(c,'Hoàn tất Chạy máy').isDisabled())
      const running=async()=> (await read(c)).steps.filter(s=>s.status==='IN_PROGRESS').map(s=>[s.id,s.started,s.deadline])
      const clocks=await running()
      assert.equal(clocks.length,2)
      await c.page.reload()
      await patient(c).tap()
      await c.page.getByRole('timer').nth(1).waitFor()
      assert.deepEqual(await running(),clocks)
      await layout(c,'parallel')
      await click(c,'Thêm thao tác')
      await c.page.getByLabel('Tình huống').selectOption('TIME')
      await c.page.getByLabel('Nội dung báo cáo').fill('Thời gian thử khác dự kiến')
      await click(c,'Gửi Điều phối')
      await click(c,'Thêm thao tác')
      await c.page.getByLabel('Tình huống').selectOption('TIME')
      await c.page.getByText(/Đã gửi tình huống/).waitFor()
      await click(c,'Đóng chi tiết')
      const live=(await board()).visits.find(v=>v.visitId===id)
      assert.equal(live.bed,allocation.bed)
      assert.equal(live.phases.filter(p=>p.status==='IN_PROGRESS').length,2)
      for(const [stepId,start,deadline] of clocks){
        const phase=live.phases.find(s=>s.id===stepId)
        assert.equal(phase.actualStart,start)
        assert.equal(phase.end,deadline)
        assert.equal(phase.actualEnd,null)
        assert.equal(phase.plannedEnd-phase.plannedStart,deadline-start)
      }
      const setup=live.phases.find(s=>s.kind==='SETUP_DIRECT')
      assert.ok(setup.actualEnd-setup.actualStart<setup.plannedEnd-setup.plannedStart)
      assert.ok(live.phases.find(s=>s.kind==='MACHINE_RUN').actualStart<setup.plannedEnd)
      const bedButton=b.page.getByRole('button',{name:/CF7-01.*Còn/}).first()
      await bedButton.click()
      await b.page.getByText(/Hoàn tất sớm/).first().waitFor()
      await click(b,'Đóng chi tiết')
      console.info('OK · Hai pha thực tế trên cùng giường, chặn kết thúc máy sớm')
      await step('Hoàn tất Trực tiếp')
      await step('Hoàn tất Chạy máy')
      await step('Bắt đầu Thu máy')
      await step('Hoàn tất Thu máy')
      await click(c,'Đã rời giường · Bắt đầu vệ sinh')
      await button(c,'Xác nhận sạch').waitFor()
      assert.ok(await button(c,'Xác nhận sạch').isDisabled())
      // On a narrow viewport the list is already hidden while a step is selected.
      // Read the board only after the actual CLEAN transaction has committed.
      const [clean]=await Promise.all([
        c.page.waitForResponse(r=>r.url()===c.origin+'/api/v1/flow'&&r.request().method()==='POST'&&
          r.request().postDataJSON()?.command?.action==='CLEAN',{timeout:165000}),
        step('Xác nhận sạch')
      ])
      assert.equal(clean.status(),200)
      await button(c,'Xác nhận sạch').waitFor({state:'detached'})
      await patient(c).waitFor({state:'detached'})
      assert.equal((await board()).beds.find(d=>d.id===allocation.bed).state,'READY')
      await click(b,/^Cần nhận/)
      await b.page.getByText('Thời gian thử khác dự kiến').waitFor()
      await click(b,'Nhận xử lý')
      await b.page.getByText('Đã nhận hết báo cáo.').waitFor()
      assert.equal((await board()).beds.find(d=>d.id===allocation.bed).state,'READY')
      assert.deepEqual(errors,[])
      console.info('OK · Thu máy, rời giường, đợi đủ thời gian vệ sinh, giường sẵn sàng')
      const {reviewRecords}=await import('./demo/records.mjs')
      await reviewRecords({station,doctor:a,tech:c,id,click,button,confirm,layout,errors})
      assert.equal((await board()).beds.find(d=>d.id===allocation.bed).state,'READY')
      assert.deepEqual(errors,[])
    }
  }
}finally{
  await browser?.close()
  await demo.close()
}
