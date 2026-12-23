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
const demo = await startLocalWeb({port:Number(process.env.CLINICFLOW_SMOKE_PORT??0)})
let browser
const failures=[]
const origin=demo.origin
const headers={Origin:origin}

try{
  browser=await chromium.launch({executablePath,headless:true})
  async function screen(width=1440,height=900){
    const context=await browser.newContext({baseURL:origin,viewport:{width,height}})
    const page=await context.newPage()
    page.setDefaultTimeout(6500)
    page.on('pageerror',e=>failures.push(e.message))
    page.on('response',r=>{if(r.status()>=500)failures.push(r.status()+' '+new URL(r.url()).pathname)})
    return page
  }
  async function login(page,name,password=demo.password,path='/login'){
    await page.goto(path)
    await page.locator('[name=username]').fill(name)
    await page.locator('[name=password]').fill(password)
    await page.getByRole('button',{name:'Đăng nhập',exact:true}).click()
  }
  const page=await screen(390,844)
  const url='/api/v1/system/client'
  await page.goto('/login')
  await page.locator('[name=username]').waitFor()
  const dataset=await page.locator('meta[name=clinicflow-dataset]').getAttribute('content')
  const protocol={'X-ClinicFlow-Protocol':'1','X-ClinicFlow-Dataset':dataset}
  for(const [key,value,status] of [['X-ClinicFlow-Protocol','0',409],['X-ClinicFlow-Dataset','invalid',403]]){
    const bad={...headers,...protocol,[key]:value}
    assert.equal((await page.request.get(url,{headers:bad})).status(),status)
    assert.equal((await page.request.post('/api/v1/auth/login',{headers:bad,data:{}})).status(),status)
  }
  for(const [code,label] of [['INCOMPATIBLE_PROTOCOL','Phiên bản giao diện đã cũ'],['WRONG_CLINIC','Địa chỉ hoặc cơ sở chưa khớp'],['STATION_NOT_AUTHORIZED','Thiết bị chưa được cấp quyền']]){
    await page.route('**'+url,r=>r.fulfill({status:403,json:{error:{code}}}),{times:1})
    await page.reload()
    await page.getByRole('alert').filter({hasText:label}).waitFor()
    assert.equal(await page.locator('[name=username]').count(),0)
  }
  await page.getByRole('button',{name:'Kiểm tra lại'}).click()
  await page.locator('[name=username]').waitFor()
  console.info('Destination, version and device preflight OK')
  await page.setViewportSize({width:1024,height:768})
  const hit=name=>page.getByRole('button',{name,exact:true}).click()
  const dialog=page.getByRole('dialog')
  const nameField=dialog.getByLabel('Tên mẫu')
  const templateName='Hướng dẫn tuyến đầu'
  let writes=0
  page.on('request',r=>{if(r.method()!=='GET'&&r.url().includes('/role-templates'))writes++})
  await login(page,'owner',demo.password,'/role-templates')
  await hit('Tạo mẫu mới')
  await nameField.fill(templateName)
  await dialog.getByRole('combobox',{name:'Vị trí',exact:true}).selectOption('GUIDE')
  await dialog.getByLabel('Xem chi tiết được giao').check()
  async function suspend(){
    await page.context().setOffline(true)
    await page.getByText('Chưa thể kiểm tra phiên').waitFor()
    assert.equal(await page.locator('dialog,table').count(),0)
    assert.equal(await page.evaluate(()=>JSON.stringify([sessionStorage,localStorage]).includes('tuyến đầu')),false)
  }
  await suspend()
  await page.context().setOffline(false)
  await dialog.getByText(/Đã khôi phục nháp/).waitFor()
  assert.equal(await nameField.inputValue(),templateName)
  assert.ok(await dialog.getByLabel('Xem chi tiết được giao').isChecked())
  assert.equal(writes,0)
  await hit('Tạo mẫu')
  await page.getByText('Đã tạo mẫu phân quyền.').waitFor()
  await page.getByRole('row').filter({hasText:templateName}).getByRole('button').click()
  await hit('Chỉnh sửa')
  await nameField.fill('Bản nháp đang sửa')
  await suspend()
  const other=await screen()
  await login(other,'admin',demo.password,'/role-templates')
  await other.getByRole('row').filter({hasText:templateName}).waitFor()
  const get=async path=>(await other.request.get('/api/v1/'+path)).json()
  const template=(await get('role-templates')).templates.find(t=>t.name===templateName)
  const token=(await get('auth/me')).csrfToken
  assert.equal((await other.request.patch('/api/v1/role-templates/'+template.id,{headers:{...headers,'X-CSRF-Token':token},
    data:{name:'Mẫu đã cập nhật',actions:['READ_DETAIL'],expectedVersion:template.version}})).status(),200)
  await page.context().setOffline(false)
  await dialog.getByText(/Mẫu đã đổi.*Mẫu đã cập nhật/).waitFor()
  assert.equal(await nameField.inputValue(),'Bản nháp đang sửa')
  assert.ok(await dialog.getByRole('button',{name:'Lưu thay đổi'}).isDisabled())
  assert.equal(writes,1)
  console.info('Offline privacy, reconnect draft, remote change, no automatic write OK')
  await suspend()
  await page.context().clearCookies()
  await page.context().setOffline(false)
  await page.locator('[name=username]').waitFor()
  await login(page,'admin',demo.password,'/role-templates')
  await page.getByRole('row').filter({hasText:'Mẫu đã cập nhật'}).waitFor()
  assert.equal(await page.locator('dialog').count(),0)
  await hit('Tạo mẫu mới')
  assert.equal(await nameField.inputValue(),'')
  assert.equal(writes,1)
  await page.route('**/api/v1/auth/me',r=>r.fulfill({status:403,json:{error:{code:'STATION_NOT_AUTHORIZED'}}}),{times:1})
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await page.getByRole('alert').filter({hasText:'Thiết bị chưa được cấp quyền'}).waitFor()
  assert.equal(await page.locator('dialog,table,[name=username]').count(),0)
  console.info('Revocation hides active form and blocks login OK')
  assert.deepEqual(failures,[])
  console.info('New session never receives draft OK')
}finally{
  await browser?.close()
  await demo.close()
}
