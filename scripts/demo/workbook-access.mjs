import assert from 'node:assert/strict'
import {importAccess} from './import-access.mjs'

export async function workbookAccess(browser,local){
  const {admin,login,manage,assign,denied,request}=await importAccess(browser,local)
  const {options}=await manage('GET')
  const all=options.DOCTOR.filter(a=>a.startsWith('HISTORY_'))
  assert.equal(all.length,6)
  for(const position of ['RECEPTION','RECORDS']){
    assert.deepEqual(options[position].filter(a=>a.startsWith('HISTORY_')),all.filter(a=>a!=='HISTORY_VERIFY'))
    await manage('POST','',{name:'Sai vị trí '+position,position,actions:['HISTORY_VERIFY']},403)
  }
  for(const p of ['TECHNICIAN','DISPATCH','GUIDE'])assert.ok(!options[p].some(a=>a.startsWith('HISTORY_')))
  for(const username of ['leader','owner','admin']){
    const ctx=await browser.newContext({baseURL:local.origin})
    const csrf=await login(ctx,username)
    for(const op of ['template','preview','verify','confirm','errors'])await denied(request(ctx,csrf,op))
    await ctx.close()
  }
  const writer=await browser.newContext({baseURL:local.origin})
  const old=await login(writer,'reception','RECEPTION')
  await denied(request(writer,old,'template'))
  await denied(request(writer,old,'preview',{}))
  await assign('reception','RECEPTION',['HISTORY_UPLOAD','HISTORY_PREVIEW','HISTORY_CONFIRM'])
  const writerToken=await login(writer,'reception','RECEPTION')
  const other=(op,body)=>request(writer,writerToken,op,body)
  for(const op of ['template','verify','errors'])await denied(other(op))
  const revoke=await assign('doctor','DOCTOR',all)
  const editor=await admin.newPage()
  await editor.goto('/users')
  await editor.getByRole('button',{name:'Chi tiết doctor',exact:true}).click()
  await editor.getByRole('dialog').getByRole('button',{name:'Chỉnh sửa',exact:true}).click()
  const visible=editor.getByRole('checkbox',{name:/Lịch sử · Xác minh chuyên môn/})
  assert.ok(await visible.isChecked())
  for(const [width,height] of [[1440,900],[1024,768],[390,844],[320,680]]){
    await editor.setViewportSize({width,height})
    await visible.evaluate(e=>e.scrollIntoView({block:'center'}))
    assert.ok(await editor.locator('dialog[open]').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
    if(process.env.CLINICFLOW_SHOTS&&[390,1440].includes(width))
      await editor.screenshot({path:process.env.CLINICFLOW_SHOTS+'/quyen-lich-su'+width+'.png',animations:'disabled'})
  }
  await editor.close()
  const multi=await browser.newContext({baseURL:local.origin})
  const asDoctor=await login(multi,'doctor','DOCTOR')
  const roles=await (await multi.request.get('/api/v1/auth/me')).json()
  const role=roles.positions.find(p=>p!=='DOCTOR')
  assert.ok(role)
  const changed=await multi.request.post('/api/v1/auth/active-role',{headers:{Origin:local.origin,'X-CSRF-Token':asDoctor},data:{position:role}})
  assert.equal(changed.status(),200)
  const asOther=(await changed.json()).csrfToken
  await denied(request(multi,asOther,'template'))
  await denied(request(multi,asOther,'verify',{}))
  await multi.close()
  const records=await browser.newContext({baseURL:local.origin})
  await assign('records','RECORDS',['HISTORY_TEMPLATE'])
  const r=await login(records,'records','RECORDS')
  const template=await request(records,r,'template')
  assert.equal(template.status(),200)
  assert.match(template.headers()['cache-control'],/no-store/)
  for(const op of ['preview','verify','confirm','errors'])await denied(request(records,r,op))
  await records.close()
  async function reviewAudit(){
    const log=await admin.newPage()
    await log.goto('/audit')
    const row=log.getByRole('row').filter({hasText:'Nhập lịch sử'}).first()
    await row.getByRole('button').click()
    const drawer=log.getByRole('dialog',{name:'Chi tiết nhật ký'})
    await drawer.getByText('Mã tệp',{exact:true}).waitFor()
    await drawer.getByText('Người xác minh',{exact:true}).waitFor()
    assert.doesNotMatch(await drawer.innerText(),/XL725|Người bệnh mẫu|Du-lieu-thu/)
    for(const [width,height] of [[1440,900],[1024,768],[390,844],[320,680]]){
      await log.setViewportSize({width,height})
      assert.ok(await drawer.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
      if(process.env.CLINICFLOW_SHOTS&&[390,1440].includes(width))
        await log.screenshot({path:process.env.CLINICFLOW_SHOTS+'/nhat-ky-lich-su'+width+'.png',animations:'disabled'})
    }
    await log.close()
  }
  return {other,revoke,denied,request,reviewAudit}
}
