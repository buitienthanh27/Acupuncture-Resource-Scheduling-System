// Exercise a pending duty change and two overlapping UI writes on the demo schema.
import assert from 'node:assert/strict'
import {capture} from './workspace-readiness.mjs'

export async function requestLeave(browser,demo,fixture){
  const page=await browser.newPage({viewport:{width:1440,height:900},locale:'vi-VN'})
  page.setDefaultTimeout(15000)
  await page.goto(demo.origin+'/resources/staff')
  await page.locator('[name=username]').fill('owner')
  await page.locator('[name=password]').fill(demo.password)
  const button=name=>page.getByRole('button',{name,exact:true})
  await button('Đăng nhập').click()
  await button('CF7-T1 · Nghỉ').click()
  const submit=button('Yêu cầu nghỉ')
  assert.ok(await submit.isDisabled())
  await page.getByLabel('Lý do',{exact:true}).fill('KTV A nghỉ đột xuất trong ca thử')
  await capture(page,'leave-request',submit)
  const [response]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/duty')&&r.request().method()==='PATCH'),submit.click()])
  assert.equal(response.status(),202)
  assert.equal((await response.json()).pending,true)
  const duty=async()=> (await fixture.pool.query("SELECT duty_status,pending_duty_status FROM employees WHERE code='CF7-T1'")).rows[0]
  assert.deepEqual(await duty(),{duty_status:'ON_DUTY',pending_duty_status:'OFF_DUTY'})
  const row=page.getByRole('row').filter({hasText:'CF7-T1'})
  await row.getByText('Đang bàn giao',{exact:true}).waitFor()
  await capture(page,'leave-pending',row)
  console.info('OK · Yêu cầu nghỉ giữ việc đang làm')
  return async()=>{
    assert.deepEqual(await duty(),{duty_status:'OFF_DUTY',pending_duty_status:null})
    await page.reload()
    await button('CF7-T1 · Nghỉ').waitFor()
    assert.equal(await button('CF7-T1 · Nghỉ').getAttribute('aria-pressed'),'true')
    await capture(page,'leave-done',row)
    await page.close()
    console.info('OK · KTV A chuyển Nghỉ sau bàn giao')
  }
}

export async function overlapCompletion(first,button){
  // A has already clicked complete when Dispatch hands the task to B.
  // Simulate a slow upstream connection. Deliver A's original request after the handoff.
  const {page,origin}=first
  const endpoint=origin+'/api/v1/flow'
  const arrived=Promise.withResolvers(),gate=Promise.withResolvers()
  const delay=async route=>{
    if(route.request().method()==='POST'&&route.request().postDataJSON()?.command?.action==='COMPLETE_STEP'){
      arrived.resolve()
      await gate.promise
    }
    await route.continue()
  }
  await page.route(endpoint,delay)
  const safety=setTimeout(()=>{
    arrived.reject(new Error('No delayed completion request'))
    gate.resolve()
  },12000)
  const response=page.waitForResponse(r=>r.url()===endpoint&&r.request().method()==='POST')
  await button(first,'Hoàn tất Trực tiếp').tap()
  await Promise.race([arrived.promise,response.then(()=>{throw new Error('Missing in-flight confirmation')})])
  return async()=>{
    gate.resolve()
    clearTimeout(safety)
    const r=await response
    await page.unroute(endpoint,delay)
    assert.equal(r.status(),404)
    console.info('OK · Lệnh hoàn tất của người cũ đến sau bàn giao bị chặn',r.status())
  }
}
