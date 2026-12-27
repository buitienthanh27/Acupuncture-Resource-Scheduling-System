import assert from 'node:assert/strict'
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
  async function details(code,measured){
    await showStation(desk.page)
    await button(desk,measured?/^Chờ phân giường/:/^Chờ đo/).click()
    const queue=desk.page.getByRole('region',{name:'Hàng chờ'})
    await queue.getByRole('button',{name:new RegExp(code)}).click()
    await button(desk,'Xem chi tiết').click()
    await desk.page.getByRole('dialog').getByText(new RegExp(code)).first().waitFor()
  }
  async function assign(code,measured,transfer=false){
    await details(code,measured)
    const dlg=desk.page.getByRole('dialog')
    const label=transfer?'Bàn giao hướng dẫn':'Giao hướng dẫn'
    await dlg.getByRole('radio',{name:transfer?/^Hướng dẫn B /:/^Hướng dẫn \d/}).check()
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
  const secondStart=await saved(first,()=>tap(first,b,'Đón người bệnh'))
  assert.equal(await workload('Hướng dẫn'),2)
  await tap(first,b,'Xác nhận đã đo')
  await saved(first,()=>confirm(first,'Đã đo').tap(),'measurement')
  await task(first,b).getByText('Đã đo huyết áp').waitFor()
  await shot(first,'guide-phone')
  if(process.env.CLINICFLOW_SHOTS)await capture(first.page,'two-guides',task(first,a))
  const busy=await get(desk)
  for(const code of [a,b]){
    const v=busy.visits.find(v=>v.visitId===visit(code))
    assert.ok(v.measured&&v.guiding&&!v.guidanceDone)
    assert.equal(v.bed,null)
    assert.ok(![...busy.plan.immediate,...busy.plan.future].some(p=>p.visit===v.visitId))
  }
  await tap(first,a,'Hoàn tất hướng dẫn')
  const done=await saved(first,()=>confirm(first,'Hoàn tất hướng dẫn').tap())
  assert.deepEqual(await (await replay(first,done.request())).json(),await done.json())
  assert.equal(await workload('Hướng dẫn'),1)
  await task(first,a).waitFor({state:'hidden'})
  if(process.env.CLINICFLOW_SHOTS)await capture(first.page,'one-left',task(first,b))
  await tap(first,b,'Hoàn tất hướng dẫn')
  await confirm(first,'Hoàn tất hướng dẫn').waitFor()
  await assign(b,true,true)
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
