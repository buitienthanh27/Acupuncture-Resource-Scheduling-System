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
const demo = await startLocalWeb({team:true,port:Number(process.env.CLINICFLOW_SMOKE_PORT??0)})
let browser
try {
  browser = await chromium.launch({executablePath,headless:true})
  console.info('OC-07 · Chromium ' + browser.version())
  const [desk,other,first,second] = await Promise.all([0,1,2,3].map(async i=>{
    const origin=demo.origin
    const profile=await browser.newContext(i>=2?{hasTouch:true,reducedMotion:'reduce'}:{})
    const page=await profile.newPage()
    page.setDefaultTimeout(20000)
    await page.setViewportSize(i>=2?{width:390,height:844}:i?{width:1024,height:768}:{width:1440,height:900})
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
  const errors=[]
  for(const x of [desk,other,first,second])x.page.on('pageerror',e=>errors.push(e.message))
  const [jobs,,mine]=await Promise.all([desk.login('dispatch','DISPATCH'),other.login('proxy','DISPATCH'),
    first.login('tech','TECHNICIAN'),second.login('tech2','TECHNICIAN')])
  const button=(x,name)=>x.page.getByRole('button',{name,exact:typeof name==='string'})
  const shot=async(x,name)=>{
    if(process.env.CLINICFLOW_SHOTS)await x.page.screenshot({path:process.env.CLINICFLOW_SHOTS+'/'+name+'.png'})
  }
  const get=async(x,id='')=>{
    const response=await x.get('flow'+(id?'/'+id:''))
    assert.equal(response.status(),200)
    return response.json()
  }
  const write=async(x,state,command,key=crypto.randomUUID())=>{
    const auth=await (await x.get('auth/me')).json()
    return x.request.post(x.origin+'/api/v1/flow',{
      headers:{Origin:x.origin,'X-CSRF-Token':auth.csrfToken,'Idempotency-Key':key},
      data:{expectedRecoveryEpoch:state.epoch,expectedConfigVersion:state.configVersion,command}
    })
  }
  const board=await get(desk)
  const {plan}=board
  console.info('Đề xuất',plan?.immediate.length,'xếp sau',plan?.future.length,plan?.termination)
  if(process.argv.includes('--handoff')){
    const id=mine.find(j=>j.patientCode==='CF7-04').visitId
    const before=await get(first,id)
    const step=before.steps.find(s=>s.status==='IN_PROGRESS')
    const command={action:'COMPLETE_STEP',visitId:id,sessionVersion:before.sessionVersion,stepId:step.id}
    assert.equal((await second.get('flow/'+id)).status(),404)
    assert.equal((await write(second,before,command)).status(),404)
    await button(first,/CF7-04/).first().tap()
    await button(first,'Thêm thao tác').tap()
    await first.page.getByLabel('Tình huống').selectOption('HANDOFF')
    await first.page.getByLabel('Nội dung báo cáo').fill('Bàn giao cuối ca thử')
    await button(first,'Gửi Điều phối').tap()
    await button(desk,/^Cần nhận/).click()
    await desk.page.getByRole('dialog').getByRole('button',{name:/CF7-04/}).click()
    await button(desk,'Nhận xử lý').click()
    await desk.page.getByText('Xử lý lượt điều trị').click()
    const current=await get(first,id)
    const recipient=board.technicians.find(t=>t.name==='Kỹ thuật viên mẫu B')
    const select=desk.page.getByLabel('Người nhận bàn giao')
    await select.selectOption(recipient.id)
    await desk.page.getByLabel('Lý do xử lý').fill('Bàn giao theo ca thử')
    await button(desk,'Bàn giao công đoạn').click()
    await shot(desk,'handoff')
    const changed=desk.page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/flow'))
    await desk.page.getByRole('alertdialog').getByRole('button',{name:'Bàn giao',exact:true}).click()
    const response=await changed
    assert.equal(response.status(),200,(await response.json()).error?.code)
    await button(second,/CF7-04/).first().tap()
    await button(first,'Hoàn tất Trực tiếp').waitFor({state:'detached'})
    await button(second,'Hoàn tất Trực tiếp').waitFor()
    const assigned=await get(second,id)
    assert.equal(assigned.bedCode,before.bedCode)
    assert.deepEqual(assigned.steps.map(s=>[s.id,s.started,s.deadline]),[[step.id,step.started,step.deadline]])
    assert.equal((await first.get('flow/'+id)).status(),404)
    for(const sessionVersion of [current.sessionVersion,assigned.sessionVersion])
      assert.equal((await write(first,current,{...command,sessionVersion})).status(),404)
    const live=(await get(desk)).visits.find(v=>v.visitId===id)
    assert.equal(live.phases[0].employee,recipient.id)
    await shot(second,'received')
    await button(second,'Hoàn tất Trực tiếp').tap()
    await button(second,'Đã rời giường · Bắt đầu vệ sinh').waitFor()
    const after=(await get(desk)).beds.find(b=>b.code===before.bedCode)
    assert.equal(after.state,'CLEANING')
    console.info('OK · Bàn giao trực tiếp A → B giữ mốc thực và giường, chặn A và chỉ B hoàn tất')
  }else{
    assert.equal(plan.immediate.length,3)
    assert.equal(plan.future.length,2)
    const ids=plan.immediate.map(p=>p.visit)
    assert.equal(new Set(plan.immediate.map(p=>p.bed)).size,3)
    assert.equal(new Set(plan.immediate.map(p=>p.parts[0].employee)).size,3)
    for(const x of [desk,other]){
      await x.page.getByRole('region',{name:'Hàng chờ'}).getByRole('button',{name:/CF7-06/}).click()
      await button(x,'Phân 3 lượt').click()
      const dialog=x.page.getByRole('alertdialog')
      await dialog.waitFor()
      for(const id of ids)assert.ok((await dialog.textContent()).includes(jobs.find(j=>j.visitId===id).patientCode))
      assert.equal(await dialog.evaluate(el=>el.scrollWidth>el.clientWidth+1),false)
      await shot(x,x===desk?'group1440':'group1024')
    }
    const confirm=async x=>{
      const response=x.page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/flow'))
      await x.page.getByRole('alertdialog').getByRole('button',{name:'Xác nhận phân giường'}).click()
      return response
    }
    const responses=await Promise.all([confirm(desk),confirm(other)])
    assert.deepEqual(responses.map(r=>r.status()).sort(),[200,409])
    const winner=responses.findIndex(r=>r.status()===200)
    const ok=responses[winner],loser=responses[1-winner]
    assert.equal((await loser.json()).error.code,'STALE_REVISION')
    const payload=await ok.json()
    const again=await write([desk,other][winner],board,ok.request().postDataJSON().command,await ok.request().headerValue('idempotency-key'))
    assert.deepEqual(await again.json(),payload)
    const fresh=await get(desk)
    assert.deepEqual(fresh.visits.filter(v=>v.sessionStatus==='RESERVED').map(v=>v.visitId).sort(),ids.sort())
    for(const item of plan.immediate){
      const v=fresh.visits.find(v=>v.visitId===item.visit)
      assert.equal(v.bed,item.bed)
      assert.equal(v.guiding,false)
      assert.ok(v.phases.every(x=>x.status==='PLANNED'))
    }
    for(const item of plan.future)assert.equal(fresh.visits.find(v=>v.visitId===item.visit).bed,null)
    console.info('OK · Hai phiên duyệt đồng thời, chỉ một nhóm 3 lượt được giữ, gửi lại không nhân đôi, 2 lượt xếp sau không giữ chỗ')
  }
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await demo.close()
}
