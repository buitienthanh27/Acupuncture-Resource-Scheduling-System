import assert from 'node:assert/strict'
import {inspectSummary} from './demo/visit-summary.mjs'
import {capture} from './demo/workspace-readiness.mjs'
import {showStation} from './demo/browser.mjs'

export async function testGuidance({desk,first,second,get,shot,button,jobs}){
  const directory=async()=> (await desk.get('referrals')).json()
  const workload=async name=>(await directory()).targets.find(t=>t.name===name).inProgress
  const visit=code=>jobs.find(j=>j.patientCode===code).visitId
  const task=(user,code)=>user.page.getByRole('listitem').filter({hasText:code})
  const tap=(user,code,name)=>task(user,code).getByRole('button',{name,exact:true}).tap()
  const confirm=(user,name)=>user.page.getByRole('alertdialog').getByRole('button',{name,exact:true})
  const saved=async(user,click,path='referrals')=>{
    const [r]=await Promise.all([user.page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/'+path)),click()])
    assert.equal(r.status(),200,await r.text())
    return r
  }
  async function details(code,measured,quick=false){
    await showStation(desk.page)
    await button(desk,measured?/^Chờ phân giường/:/^Chờ đo/).click()
    const queue=desk.page.getByRole('region',{name:'Hàng chờ'})
    const row=queue.getByRole('button',{name:new RegExp(code)})
    // A second click on the current row opens its detail sheet directly.
    const current=await row.getAttribute('aria-current')==='true'
    if(!current)await row.click()
    if(measured&&code===a&&process.env.CLINICFLOW_SHOTS){
      const footer=desk.page.locator('footer[data-revision]').filter({hasText:code})
      await footer.getByRole('button',{name:'Giao hướng dẫn',exact:true}).waitFor()
      await capture(desk.page,'fig-placement',footer,/^Sơ đồ ·/)
    }
    if(quick){
      if(process.env.CLINICFLOW_SHOTS)await capture(desk.page,'fig-selected',button(desk,'Giao hướng dẫn'),/^Sơ đồ ·/)
      await desk.page.evaluate(()=>{
        window.guideClicks=[]
        document.addEventListener('click',e=>window.guideClicks.push(e.target.closest('button')?.innerText??e.target.type),true)
      })
    }
    await button(desk,quick?'Giao hướng dẫn':'Xem chi tiết').click()
    await desk.page.getByRole('dialog').getByText(new RegExp(code)).first().waitFor()
  }
  async function assign(code,measured,transfer=false){
    const offline=route=>route.abort('failed')
    if(code===a)await desk.page.route('**/api/v1/referrals',offline)
    const quick=code===b&&!transfer
    await details(code,measured,quick)
    const dlg=desk.page.getByRole('dialog')
    const quickSubmit=dlg.getByRole('button',{name:'Xác nhận giao',exact:true})
    if(quick)assert.equal(await quickSubmit.isEnabled(),false)
    if(code===a){
      const retry=dlg.getByRole('alert').filter({hasText:'Cần cập nhật phân công hướng dẫn'})
      await retry.waitFor()
      assert.equal(await dlg.getByRole('radio').count(),0)
      if(process.env.CLINICFLOW_SHOTS)await capture(desk.page,'741-guide-retry',retry)
      await desk.page.unroute('**/api/v1/referrals',offline)
      await retry.getByRole('button',{name:'Tải lại'}).click()
      const summary=await inspectSummary(desk.page,'ps-dispatch',dlg)
      assert.equal(summary.visitId,visit(code))
      assert.equal(summary.summary.guidance,null)
    }
    const label=transfer?'Bàn giao hướng dẫn':'Giao hướng dẫn'
    await dlg.getByRole('radio',{name:transfer?/^Hướng dẫn B /:/^Hướng dẫn \d/}).check()
    if(quick){
      const chosen=await dlg.locator('label:has(input:checked) span').innerText()
      assert.equal(chosen,'Hướng dẫn')
      assert.equal(await dlg.getByRole('status').locator('strong').innerText(),code+' · '+jobs.find(j=>j.patientCode===code).patientName+' → '+chosen)
      if(process.env.CLINICFLOW_SHOTS)await capture(desk.page,'fig-guide',quickSubmit)
      await saved(desk,()=>quickSubmit.click())
      await dlg.waitFor({state:'hidden'})
      assert.deepEqual(await desk.page.evaluate(()=>window.guideClicks),['Giao hướng dẫn','radio','Xác nhận giao'])
      assert.equal(await desk.page.locator('dialog[open]').count(),0)
      console.info('Giao hướng dẫn · 3 lần bấm từ lượt đã chọn, đủ người nhận và mã')
      return
    }
    if(transfer)await shot(desk,'guide-transfer')
    const submit=dlg.getByRole('button',{name:label,exact:true})
    await submit.click()
    if(!transfer&&measured){
      await confirm(desk,label).press('Escape')
      await desk.page.getByRole('alertdialog').waitFor({state:'detached'})
      assert.ok(await submit.evaluate(node=>document.activeElement===node))
      await submit.press('Enter')
    }
    if(process.env.CLINICFLOW_SHOTS&&(transfer||measured))
      await capture(desk.page,transfer?'handover':'assign',confirm(desk,label))
    await saved(desk,()=>confirm(desk,label).click())
    await dlg.waitFor({state:'hidden'})
    await desk.page.getByRole('alertdialog').waitFor({state:'detached'})
    assert.equal(await desk.page.locator('dialog[open]').count(),0)
  }
  const replay=async(user,request,data=request.postDataJSON())=>{
    const {csrfToken}=await (await user.get('auth/me')).json()
    return user.request.post(request.url(),{headers:{Origin:user.origin,'X-CSRF-Token':csrfToken,
      'Idempotency-Key':user===first?await request.headerValue('idempotency-key'):crypto.randomUUID()},data})
  }
  const a='CF7-07',b='CF7-10'
  await assign(a,true)
  await assign(b,false)
  await showStation(first.page)
  const firstStart=await saved(first,()=>tap(first,a,'Đón người bệnh'))
  assert.equal((await replay(second,firstStart.request())).status(),404)
  const previous=first.page.viewportSize()
  await first.page.setViewportSize({width:390,height:844})
  // The original fixture includes CF7-03 in addition to the two new referrals.
  const waiting=first.page.getByRole('region',{name:'Chờ nhận'})
  await waiting.getByText('CF7-03').waitFor()
  const jump=first.page.getByRole('button',{name:'Chờ nhận · 2'})
  await jump.waitFor()
  if(process.env.CLINICFLOW_SHOTS)await capture(first.page,'ux-guidance',task(first,a))
  await jump.tap()
  assert.equal(await waiting.getByRole('listitem').count(),2)
  assert.ok(await first.page.getByRole('heading',{name:'Chờ nhận 2'}).evaluate(el=>el===document.activeElement))
  assert.equal(await workload('Hướng dẫn'),1)
  await first.page.setViewportSize(previous)
  const secondStart=await saved(first,()=>tap(first,b,'Đón người bệnh'))
  assert.equal(await workload('Hướng dẫn'),2)
  await task(first,b).getByRole('button',{name:'Hoàn tất hướng dẫn'}).waitFor()
  await tap(first,b,'Xác nhận đã đo')
  await saved(first,()=>confirm(first,'Đã đo').tap(),'measurement')
  await task(first,b).getByText('Đã đo huyết áp').waitFor()
  if(process.env.CLINICFLOW_SHOTS)await capture(first.page,'ux-in-progress',task(first,b))
  await shot(first,'guide-phone')
  const summary=await inspectSummary(first.page,'ps-guide',task(first,b))
  assert.equal(summary.visitId,visit(b))
  assert.deepEqual(summary.summary.guidance,{status:'IN_PROGRESS',finishedAt:null})
  if(process.env.CLINICFLOW_SHOTS)await capture(first.page,'two-guides',task(first,a))
  const search=first.page.getByRole('searchbox',{name:'Tìm trong lượt hướng dẫn'})
  await search.fill('nguoi benh mau 10')
  await first.page.getByRole('heading',{name:'Đang hướng dẫn 1 / 2'}).waitFor()
  assert.equal(await task(first,a).count(),0)
  await task(first,b).waitFor()
  if(process.env.CLINICFLOW_SHOTS)await capture(first.page,'741-guide-filter',task(first,b))
  await search.fill('CF7-99')
  assert.equal(await first.page.getByRole('listitem').count(),0)
  assert.equal(await workload('Hướng dẫn'),2)
  await search.fill(a.toLowerCase())
  assert.equal(await task(first,a).count(),1)
  await first.page.getByRole('button',{name:'Xóa lọc'}).tap()
  await task(first,b).waitFor()
  const busy=await get(desk)
  for(const code of [a,b]){
    const v=busy.visits.find(v=>v.visitId===visit(code))
    assert.ok(v.measured&&v.guiding&&!v.guidanceDone)
    assert.equal(v.bed,null)
    assert.ok(![...busy.plan.immediate,...busy.plan.future].some(p=>p.visit===v.visitId))
  }
  await tap(first,a,'Hoàn tất hướng dẫn')
  if(process.env.CLINICFLOW_SHOTS)await capture(first.page,'741-guide-confirm',confirm(first,'Hoàn tất hướng dẫn'))
  const done=await saved(first,()=>confirm(first,'Hoàn tất hướng dẫn').tap())
  assert.deepEqual(await (await replay(first,done.request())).json(),await done.json())
  assert.equal(await workload('Hướng dẫn'),1)
  await task(first,a).waitFor({state:'hidden'})
  if(process.env.CLINICFLOW_SHOTS)await capture(first.page,'one-left',task(first,b))
  await tap(first,b,'Hoàn tất hướng dẫn')
  await confirm(first,'Hoàn tất hướng dẫn').waitFor()
  await assign(b,true,true)
  assert.equal((await first.get('worklist/'+summary.id+'/summary')).status(),404)
  await showStation(second.page)
  await task(first,b).waitFor({state:'hidden'})
  await first.page.getByRole('alertdialog').waitFor({state:'hidden'})
  const stale={...secondStart.request().postDataJSON(),action:'FINISH_GUIDE'}
  const before=(await secondStart.json()).value
  stale.current={id:before.id,version:before.version}
  const {csrfToken}=await (await first.get('auth/me')).json()
  const denied=await first.request.post(secondStart.request().url(),{headers:{Origin:first.origin,
    'X-CSRF-Token':csrfToken,'Idempotency-Key':crypto.randomUUID()},data:stale})
  assert.equal(denied.status(),404)
  assert.equal(await workload('Hướng dẫn'),0)
  assert.equal(await workload('Hướng dẫn B'),0)
  await saved(second,()=>tap(second,b,'Đón người bệnh'))
  assert.equal(await workload('Hướng dẫn B'),1)
  await tap(second,b,'Hoàn tất hướng dẫn')
  await saved(second,()=>confirm(second,'Hoàn tất hướng dẫn').tap())
  assert.equal(await workload('Hướng dẫn B'),0)
  for(const x of [desk,first,second])assert.ok(await x.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await second.page.close()
  const final=await get(desk)
  for(const code of [a,b]){
    const v=final.visits.find(v=>v.visitId===visit(code))
    assert.ok(v.guidanceDone&&!v.guiding)
    assert.equal(v.state,'QUEUED_FOR_BED')
    assert.equal(v.bed,null)
    assert.equal(v.phases.length,0)
  }
  await details(b,true)
  await desk.page.getByText('Đã hoàn tất hướng dẫn.').waitFor()
  assert.equal(await button(desk,'Giao hướng dẫn').count(),0)
  console.info('OK · Hai lượt hướng dẫn, đo, tải 2 → 1 khi gửi lại, bàn giao chặn người cũ, đóng tab không tự phân giường')
}
