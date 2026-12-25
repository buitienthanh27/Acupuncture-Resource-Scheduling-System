import assert from 'node:assert/strict'
import { showStation } from './browser.mjs'

export async function exerciseSharedExit({fixture,station,c,id,click,confirm,patient,read,layout}){
  const other=await station(1)
  await other.login('tech2','TECHNICIAN')
  const step=(await read(c)).steps.find(s=>s.kind==='SETUP_DIRECT')
  assert.equal(step.status,'IN_PROGRESS')
  const load=async()=> (await fixture.pool.query(`
    SELECT p.status,p.actual_ended_at,p.effective_segments,t.bed_id,t.version
    FROM treatment_session_steps p JOIN treatment_sessions t ON t.id=p.session_id WHERE p.id=$1`,
  [step.id])).rows[0]
  const original=await load()
  const loginTitle=c.page.getByRole('heading',{name:'Đăng nhập hệ thống'})
  await click(c,'Đăng xuất')
  await confirm(c,'Đăng xuất')
  await loginTitle.waitFor()
  assert.deepEqual(await load(),original)
  await c.login('tech2','TECHNICIAN')
  await patient(c).tap()
  console.info('POS-14-S1 · Đăng xuất riêng giữ nguyên công đoạn đang chạy')

  const path='**/api/v1/flow/completion-exit/*/confirm'
  let release
  const lost=new Promise(resolve=>{release=resolve})
  await c.page.route(path,async route=>{
    await lost
    await route.abort('connectionreset')
  },{times:1})
  const reason='Công đoạn mẫu thực tế đã hoàn tất'
  await click(c,'Xác nhận và đăng xuất')
  const sheet=c.page.getByRole('dialog',{name:'Xác nhận và đăng xuất'})
  await sheet.getByLabel('Lý do hoàn tất sớm').fill(reason)
  await layout(c,'xac-nhan-va-dang-xuat')
  const auth=await (await c.get('auth/me')).json()
  const cookies=await c.page.context().cookies(c.origin)
  const atCommit=c.page.waitForRequest(request=>request.method()==='POST'&&
    new URL(request.url()).pathname.startsWith('/api/v1/flow/completion-exit/')&&request.url().endsWith('/confirm'))
  await sheet.getByRole('button',{name:'Xác nhận và đăng xuất'}).click()
  let firstUrl
  try{
    firstUrl=(await atCommit).url()
    await c.page.getByText('Đang xác nhận và đăng xuất…',{exact:true}).waitFor()
    assert.equal(await c.page.locator('[data-clinical-workspace]').count(),0)
    assert.equal(await c.page.getByText(reason,{exact:true}).count(),0)
    assert.equal((await c.get('flow/'+id)).status(),401)
    assert.equal((await c.get('auth/csrf')).status(),401)
    assert.equal((await c.post('refresh',{},auth.csrfToken)).status(),401)
    assert.deepEqual(await load(),original)
    assert.equal((await other.get('auth/me')).status(),200)
    const tab=await c.page.context().newPage()
    try{
      await tab.goto(c.origin+'/worklist')
      await tab.getByRole('heading',{name:'Đăng nhập hệ thống'}).waitFor()
      assert.equal(await tab.locator('[data-clinical-workspace]').count(),0)
    }finally{await tab.close()}
  }finally{release()}
  await loginTitle.waitFor()

  const key=new URL(firstUrl).pathname.split('/').at(-2)
  const resultPath='flow/completion-exit/'+key
  async function successor(expectedStatus){
    await c.login('tech','TECHNICIAN')
    assert.equal((await c.get(resultPath)).status(),404)
    const {csrfToken}=await (await c.get('auth/me')).json()
    const denied=await c.request.post(firstUrl,{headers:{Origin:c.origin,'X-CSRF-Token':csrfToken},data:{}})
    assert.equal(denied.status(),404)
    assert.doesNotMatch(await denied.text(),/CF7-01|earlyReason|visitId|stepId/)
    await c.page.reload()
    await c.page.getByRole('heading',{name:'Thực hiện thủ thuật'}).waitFor()
    assert.equal(await patient(c).count(),0)
    assert.equal(await c.page.getByText(/Yêu cầu xác nhận trước khi rời máy|Công đoạn đã được ghi trước khi rời máy/).count(),0)
    const browserState=await c.page.evaluate(()=>JSON.stringify({localStorage,sessionStorage}))
    assert.doesNotMatch(browserState,new RegExp(reason+'|CF7-01|'+step.id+'|'+id))
    await c.login('tech2','TECHNICIAN')
    const status=await c.get(resultPath)
    assert.equal(status.status(),200)
    assert.deepEqual(await status.json(),{status:expectedStatus})
  }
  await successor('PENDING')
  console.info('LAN-03-S4 · Mất kết nối trước khi gửi lệnh ghi. Người sau không đọc hoặc gửi lại được. Tài khoản ban đầu thấy chưa ghi')

  // Fail the last database write of the combined operation in this disposable schema.
  await fixture.pool.query(`
    CREATE FUNCTION test_fail_exit_revoke() RETURNS trigger LANGUAGE plpgsql AS $test$
    BEGIN
      IF OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL AND OLD.user_id =
        (SELECT id FROM users WHERE username='tech2') THEN RAISE EXCEPTION 'synthetic logout failure'; END IF;
      RETURN NEW;
    END;
    $test$;
    CREATE TRIGGER test_fail_exit_revoke BEFORE UPDATE ON user_sessions
      FOR EACH ROW EXECUTE FUNCTION test_fail_exit_revoke()`)
  async function retryExit(){
    await showStation(c.page)
    await click(c,'Gửi lại và đăng xuất')
    await confirm(c,'Gửi lại và đăng xuất')
    await loginTitle.waitFor()
  }
  try{
    const denied=c.page.waitForResponse(r=>r.url()===firstUrl&&r.request().method()==='POST')
    await retryExit()
    assert.equal((await denied).status(),503)
    assert.deepEqual(await load(),original)
    const saved=await fixture.pool.query('SELECT completed_at FROM completion_exits WHERE id=$1',[key])
    assert.equal(saved.rows[0].completed_at,null)
    assert.equal((await fixture.pool.query("SELECT 1 FROM audit_logs WHERE entity_id=$1 AND action_code='WEB_COMPLETE_STEP'",[id])).rowCount,0)
    assert.equal((await fixture.pool.query('SELECT 1 FROM idempotency_keys WHERE key=$1',[key])).rowCount,0)
  }finally{
    await fixture.pool.query('DROP TRIGGER test_fail_exit_revoke ON user_sessions; DROP FUNCTION test_fail_exit_revoke()')
  }
  console.info('LAN-03-S4 · Lỗi thu hồi phiên hoàn tác công đoạn, nhật ký và biên nhận')
  await c.login('tech2','TECHNICIAN')
  const retryCookies=await c.page.context().cookies(c.origin)
  let committed
  await c.page.route(path,async route=>{
    assert.equal(route.request().url(),firstUrl)
    committed=await route.fetch()
    await route.abort('connectionreset')
  },{times:1})
  await retryExit()
  assert.equal(committed?.status(),204)
  const final=await load()
  assert.equal(final.status,'COMPLETED')
  assert.ok(final.actual_ended_at instanceof Date)
  assert.equal(final.bed_id,original.bed_id)
  assert.equal(final.version,original.version+1)
  const stage=(await fixture.pool.query('SELECT command,completed_at FROM completion_exits WHERE id=$1',[key])).rows[0]
  assert.equal(stage.command,null)
  assert.ok(stage.completed_at instanceof Date)
  const audit=(await fixture.pool.query(`
    SELECT action_code FROM audit_logs WHERE entity_id=$1 AND action_code='WEB_COMPLETE_STEP'`,[id])).rows
  assert.equal(audit.length,1)
  for(const previous of [cookies,retryCookies]){
    const old=await c.request.get(c.origin+'/api/v1/flow/'+id,{
      headers:{Cookie:previous.map(item=>item.name+'='+item.value).join('; ')},
    })
    assert.equal(old.status(),401)
  }
  assert.equal((await other.get('auth/me')).status(),200)
  await successor('RECORDED')
  await c.page.getByText('Công đoạn đã được ghi trước khi rời máy.',{exact:true}).waitFor()
  assert.equal(await c.page.getByRole('button',{name:'Gửi lại và đăng xuất'}).count(),0)
  const reopened=await c.page.context().newPage()
  try{
    await reopened.goto(c.origin+'/worklist')
    await reopened.getByText('Công đoạn đã được ghi trước khi rời máy.',{exact:true}).waitFor()
    await reopened.getByRole('button',{name:'Đã xem',exact:true}).click()
  }finally{await reopened.close()}
  assert.deepEqual(await load(),final)
  console.info('LAN-03-S4 · Mất phản hồi sau commit. Chỉ có một công đoạn được ghi, phiên máy khác còn hiệu lực và người ban đầu đối chiếu được biên nhận')
}
