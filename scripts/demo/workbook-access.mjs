import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'

export async function workbookAccess(browser,local){
  const admin=await browser.newContext({baseURL:local.origin})
  async function login(ctx,username,position){
    const response=await ctx.request.post('/api/v1/auth/login',{headers:{Origin:local.origin},
      data:{username,password:local.password,...position?{position}:{}}})
    assert.equal(response.status(),200)
    return (await response.json()).csrfToken
  }
  const token=await login(admin,'admin')
  async function manage(method,path='',data,expected=200){
    const result=await admin.request.fetch('/api/v1/role-templates'+path,{
      method,headers:{Origin:local.origin,'X-CSRF-Token':token},data})
    assert.equal(result.status(),expected,await result.text())
    return result.json()
  }
  async function assign(username,position,grants){
    const {options,members}=await manage('GET')
    const actions=options[position].filter(a=>!a.startsWith('HISTORY_'))
    const template=await manage('POST','',{name:username+' · '+position,position,actions:[...actions,...grants]},201)
    const member=members.find(m=>m.username===username&&m.position===position)
    assert.ok(member)
    await manage('POST','/'+template.id+'/assign',{userId:member.userId,expectedVersion:template.version,expectedUserVersion:member.version})
    // The template is a ceiling. It must never grant workbook access by itself.
    const tmp=await browser.newContext({baseURL:local.origin})
    const afterTemplate=await login(tmp,username,position)
    await denied(request(tmp,afterTemplate,'template'))
    await denied(request(tmp,afterTemplate,'preview',{}))
    await tmp.close()
    const url='/api/v1/system/accounts'
    const response=await admin.request.get(url)
    const {accounts}=await response.json()
    const subject=accounts.find(a=>a.username===username)
    const {id,displayName,employeeId,version,active}=subject
    const saved=await admin.request.patch(url+'/'+id,{headers:{Origin:local.origin,'X-CSRF-Token':token},data:{
      username,displayName,employeeId,expectedVersion:version,active,roles:[],
      grants:subject.grants.map(g=>g.position!==position?g:{...g,permissions:[...new Set([...g.permissions,...grants])]})
    }})
    assert.equal(saved.status(),200,await saved.text())
    return ()=>manage('PATCH','/'+template.id,{expectedVersion:template.version,name:template.name,actions})
  }
  const request=(ctx,token,op,data,key=randomUUID())=>ctx.request.fetch('/api/v1/intake/history/'+op,{
    method:op==='template'?'GET':'POST',headers:{Origin:local.origin,'X-CSRF-Token':token,'Idempotency-Key':key},data,timeout:90000})
  async function denied(promise){
    const response=await promise
    assert.ok([401,403].includes(response.status()),String(response.status()))
    assert.match(response.headers()['cache-control']??'',/no-store/)
    assert.doesNotMatch(await response.text(),/groups|reviewers|packages|XL725-|Người bệnh/)
  }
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
