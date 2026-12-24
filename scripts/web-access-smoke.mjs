import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { startLocalWeb } from './web.mjs'

const executablePath = [
  process.env.CLINICFLOW_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(file => file && existsSync(file))
if (!executablePath) throw new Error('Cần Chrome hoặc Edge, có thể đặt CLINICFLOW_BROWSER')
const demo = await startLocalWeb({port:Number(process.env.CLINICFLOW_SMOKE_PORT??0)})
let browser
try {
  browser = await chromium.launch({executablePath,headless:true})
  console.info('OC-07 · Chromium ' + browser.version())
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
  const rows=await a.login('reception','RECEPTION')
  assert.equal(rows.filter(r=>r.patientCode.startsWith('CF7-')).length,4)
  assert.ok(rows.every(r=>r.kind==='VISIT'&&r.services.length===0))
  assert.equal((await a.get('worklist?reminders=true')).status(),403)
  const dispatch=await b.login('dispatch','DISPATCH')
  assert.equal(dispatch.filter(r=>r.reminder).length,1)
  assert.equal((await (await a.get('auth/me')).json()).position,'RECEPTION')
  console.info('Tiếp nhận, Điều phối · hai phiên độc lập trên cùng nguồn OK')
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
  const open=await (await a.get('flow')).json()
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
  const doctorRows=await b.login('doctor','DOCTOR')
  await preview(b,'patients/lookup',{term:'BROWSER-01'},403)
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
  await a.login('nurse','RECEPTION')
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
  const {items}=await audit.json()
  assert.equal(items.length,4)
  const updateLog=items.find(r=>r.action==='ROLE_TEMPLATE_UPDATED')
  assert.equal(updateLog.actor,admin.id)
  assert.deepEqual(updateLog.before.actions,basic.actions)
  assert.deepEqual(updateLog.after.actions,[])
  assert.equal(items.find(r=>r.action==='ROLE_TEMPLATE_ASSIGNED').after.userId,nurse.userId)
  await management.close()
  console.info('Mẫu vị trí · quyền quản trị, gán, ngừng, bản cũ, quyền riêng, thu hồi JWT, refresh và SSE OK')

  await b.login('doctor','DOCTOR')
  await b.page.getByRole('button',{name:'Chuyển sang Hồ sơ'}).click()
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
