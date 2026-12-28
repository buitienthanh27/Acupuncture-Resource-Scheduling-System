import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { capture } from './demo/workspace-readiness.mjs'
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

try {
  browser=await chromium.launch({executablePath,headless:!process.argv.includes('--headed')})
  const page=await browser.newPage({baseURL:origin,viewport:{width:1440,height:900}})
  page.setDefaultTimeout(7000)
  page.on('pageerror',e=>failures.push(e.message))
  page.on('response',r=>{if(r.status()>=500)failures.push(r.status()+' '+new URL(r.url()).pathname)})
  const button=(name,within=page)=>within.getByRole('button',{name,exact:true})
  const modal=page.getByRole('dialog')
  async function checkDialogWidths(){
    for(const [width,height] of [[1440,900],[1024,768],[390,844],[320,700]]){
      await page.setViewportSize({width,height})
      assert.ok(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth && el.clientWidth<=innerWidth &&
        [...el.querySelectorAll('select,input,textarea,button')].every(c=>c.getBoundingClientRect().width<=innerWidth)),
        'dialog overflows at '+width)
    }
    await page.setViewportSize({width:1440,height:900})
  }
  const click=(name,within)=>button(name,within).click()
  const selectTab=name=>page.getByRole('tab',{name,exact:true}).click()
  const groupMenu=async name=>{
    await click('Thao tác nhóm')
    await page.getByRole('menuitem',{name,exact:true}).click()
  }
  const login=async (name,path)=>{
    await page.goto(path)
    await page.locator('[name=username]').fill(name)
    await page.locator('[name=password]').fill(demo.password)
    await click('Đăng nhập')
  }
  await login('owner','/resources')
  await page.getByRole('button',{name:/^Máy/}).click()
  await click('Thêm máy')
  await modal.locator('#code').fill('TST01')
  await modal.locator('#name').fill('Thiết bị mẫu')
  await modal.locator('#device').fill('TEST')
  await click('Thêm máy',modal)
  await click('Đóng thông báo')
  await click('Sửa máy TST01')
  await modal.locator('#name').fill('Thiết bị sửa')
  await click('Lưu thay đổi',modal)
  const unit=page.getByRole('row').filter({hasText:'TST01'})
  await unit.getByText('Thiết bị sửa').waitFor()
  await click('Ngừng dùng TST01')
  await modal.locator('#reason').fill('Đối chiếu dữ liệu thử')
  await click('Ngừng dùng TST01',modal)
  await click('Xác nhận ngừng dùng')
  await unit.getByText('Đã ngừng dùng').waitFor()
  assert.equal(await button('Sửa máy TST01').count(),0)
  console.info('Machine create, read, update and retire OK')
  await page.goto('/catalog/conditions')
  await click('Thêm nhóm bệnh')
  await modal.getByLabel('Mã nhóm').fill('CO')
  await modal.getByLabel('Tên nhóm').fill('Cổ thử')
  await click('Thêm nhóm bệnh',modal)
  await page.getByRole('heading',{name:'Cổ thử',exact:true}).waitFor()
  const toast=page.getByRole('status').filter({hasText:'Đã lưu thay đổi.'})
  await toast.waitFor()
  assert.equal(await toast.count(),1)
  assert.ok(await button('Thêm nhóm bệnh').evaluate(b=>{
    const r=b.getBoundingClientRect()
    return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }),'toast obscured the primary action')
  await click('Đóng thông báo',toast)
  const endpoint='/api/v1/catalog/conditions'
  const read=async()=> (await (await page.request.get(endpoint)).json()).value
  const post=async(caller,data,before,key=crypto.randomUUID())=>{
    const {csrfToken}=await (await caller.request.get('/api/v1/auth/me')).json()
    return caller.request.post(endpoint,{headers:{Origin:origin,'X-CSRF-Token':csrfToken,'Idempotency-Key':key},
      data:{reason:'Kiểm danh mục',expectedConfigVersion:before.configVersion,expectedRecoveryEpoch:before.recoveryEpoch,data}})
  }
  const initial=await read()
  const group=initial.groups.find(g=>g.code==='CO')
  const stale={kind:'update',version:group.version,id:group.id,name:'Cổ cũ',active:true,notes:''}
  await groupMenu('Sửa nhóm')
  await modal.getByLabel('Ghi chú',{exact:true}).fill('Kiểm tra liên kết')
  await click('Lưu thay đổi',modal)
  await page.getByText('Kiểm tra liên kết',{exact:true}).waitFor()
  assert.equal((await post(page,stale,initial)).status(),409)
  const latest=await read()
  assert.equal((await post(page,{kind:'group',code:'CO',name:'Trùng',notes:''},latest)).status(),422)
  const t={kind:'publish',id:group.id,version:latest.groups.find(g=>g.id===group.id).version,
    template:{fields:[],notes:'',sessions:5,procedures:[crypto.randomUUID()],diagnoses:[]}}
  assert.equal((await post(page,t,latest)).status(),422)
  await page.getByRole('tab',{name:'Bệnh chi tiết'}).focus()
  await page.keyboard.press('ArrowRight')
  await page.getByRole('tab',{name:'Mẫu liệu trình',selected:true}).waitFor()
  assert.equal(await button('Thêm bệnh chi tiết').count(),0)
  await click('Tạo mẫu')
  await modal.getByLabel('Thủ thuật theo thứ tự').selectOption({index:1})
  await modal.getByLabel('Số buổi dự kiến').fill('10')
  await click('Lưu phiên bản',modal)
  await page.getByText('10 buổi dự kiến',{exact:true}).waitFor()
  await click('Sửa mẫu')
  await modal.getByLabel('Số buổi dự kiến').fill('12')
  await click('Lưu phiên bản',modal)
  await page.getByText('12 buổi dự kiến',{exact:true}).waitFor()
  await click('Lịch sử mẫu')
  await modal.getByText('10 → 12 buổi',{exact:true}).waitFor()
  await modal.getByText('Đang áp dụng',{exact:true}).waitFor()
  await modal.locator('summary').filter({hasText:'Phiên bản 2'}).click()
  await modal.getByText('Thay đổi so với bản trước',{exact:true}).waitFor()
  await modal.getByRole('button',{name:'Đóng',exact:true}).click()
  const versions=(await read()).templates.filter(row=>row.groupId===group.id)
  assert.deepEqual(versions.map(v=>[v.version,v.sessions,!!v.endedAt]),[[2,12,false],[1,10,true]])
  const leader=await browser.newPage({baseURL:origin})
  await loginAsLeader()
  async function loginAsLeader(){
    await leader.goto('/catalog/conditions')
    await leader.locator('[name=username]').fill('leader')
    await leader.locator('[name=password]').fill(demo.password)
    await leader.getByRole('button',{name:'Đăng nhập',exact:true}).click()
    await leader.getByRole('button',{name:/^Cổ thử/}).click()
    await leader.getByRole('heading',{name:'Cổ thử',exact:true}).waitFor({timeout:7500})
    assert.equal(await button('Thêm nhóm bệnh',leader).count(),0)
    assert.equal((await post(leader,stale,await read())).status(),403)
  }
  for(const [width,height] of [[1440,900],[1024,768],[390,844],[320,700]]){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>document.fonts.ready)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width)
    assert.ok(await page.evaluate(()=>document.querySelector('main h1').parentElement.getBoundingClientRect().bottom<=
      document.querySelector('main section').getBoundingClientRect().top),'header overlap '+width)
    await page.waitForFunction(()=>{
      const row=document.querySelector('main section button[aria-pressed=true]')
      const r=row?.getBoundingClientRect(),pane=row?.parentElement.getBoundingClientRect()
      return r&&pane&&r.bottom<=pane.bottom+1&&r.top>=pane.top-1
    })
    if(width<=390){
      assert.ok(await page.evaluate(()=>{
        const box=document.querySelector('[data-toast-stack]')?.getBoundingClientRect()
        return !box || box.top>=document.querySelector('main').getBoundingClientRect().bottom
      }),'mobile toast overlaps controls at '+width)
    }
    if(process.env.CLINICFLOW_SCREEN_DIR)await page.screenshot({path:process.env.CLINICFLOW_SCREEN_DIR+'/catalog-'+width+'.png',animations:'disabled'})
    await click('Sửa mẫu')
    assert.ok(await modal.evaluate(d=>d.scrollWidth<=d.clientWidth&&d.querySelector('fieldset').scrollWidth<=d.clientWidth),'drawer overflow '+width)
    await modal.getByRole('button',{name:'Hủy',exact:true}).click()
  }
  if(process.env.CLINICFLOW_SHOTS){
    await page.bringToFront()
    await page.mouse.move(0,0)
    if(await button('Đóng thông báo').isVisible())await click('Đóng thông báo')
    await capture(page,'741-template-v2',button('Lịch sử mẫu'))
  }
  await click('Ngừng mẫu')
  await click('Ngừng áp dụng mẫu',modal)
  await click('Ngừng áp dụng mẫu',page.getByRole('alertdialog'))
  await page.getByText('Chưa có mẫu đang áp dụng.').waitFor()
  await page.emulateMedia({reducedMotion:'reduce'})
  await click('Đóng thông báo')
  await groupMenu('Sửa nhóm')
  assert.equal(await modal.evaluate(d=>getComputedStyle(d).animationDuration),'0s')
  await page.keyboard.press('Escape')
  await modal.waitFor({state:'hidden'})
  assert.ok(await button('Thao tác nhóm').evaluate(b=>document.activeElement===b),'return focus on Escape')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await capture(page,'3523-mau-ngung',button('Lịch sử mẫu'))
  await click('Lịch sử mẫu')
  await modal.getByText('Đã ngừng sử dụng',{exact:true}).waitFor()
  await modal.getByText('Đã hết hiệu lực',{exact:true}).waitFor()
  await modal.locator('summary').filter({hasText:'Phiên bản 2'}).click()
  await capture(page,'3523-lich-su-mau',modal.getByRole('heading',{name:'Lịch sử mẫu'}))
  await click('Đóng',modal)
  const retired=(await read()).templates.filter(row=>row.groupId===group.id)
  assert.deepEqual(retired.map(v=>[v.version,v.sessions,!!v.endedAt]),[[2,12,true],[1,10,true]])
  console.info('POS-25-S1 · Sau ngừng áp dụng, lịch sử vẫn đủ hai phiên bản')
  const baseline=await read()
  const once={kind:'group',code:'VAI',name:'Vai gáy thử',notes:''}
  const key=crypto.randomUUID()
  const saved=await post(page,once,baseline,key)
  assert.equal(saved.status(),200)
  assert.deepEqual(await (await post(page,once,baseline,key)).json(),await saved.json())
  assert.equal((await read()).groups.filter(g=>g.code==='VAI').length,1)
  console.info('Condition groups, template versions, RBAC, conflict, replay and 4 widths OK')
  await page.setViewportSize({width:1024,height:768})
  await page.goto('/catalog/conditions')
  const find=page.getByPlaceholder('Tìm nhóm hoặc bệnh')
  await find.fill('nhom-khong-ton-tai')
  await page.getByText('Không có nhóm phù hợp.').waitFor()
  await click('Xóa bộ lọc')
  await find.fill('moi co')
  await page.getByRole('heading',{name:'Cổ',exact:true}).waitFor()
  await page.getByText('Đau cổ',{exact:true}).waitFor()
  await page.getByText('Mỏi cổ',{exact:true}).waitFor()
  await click('Thao tác nhóm')
  assert.equal(await page.getByRole('menuitem',{name:'Xóa nhóm Cổ'}).getAttribute('aria-disabled'),'true')
  await page.keyboard.press('Escape')
  await page.getByRole('menu').waitFor({state:'hidden'})
  await find.clear()
  await page.getByRole('button',{name:/^Vai gáy thử/}).click()
  const current=await read()
  assert.equal(current.disposable,true)
  const parent=current.groups.find(g=>g.code==='VAI')
  const action=async(data,status=200,caller=page)=>{
    const result=await post(caller,data,await read())
    assert.equal(result.status(),status,data.kind+' '+(data.entity??'')+' response '+result.status())
  }
  const remove=(entity,r)=>({kind:'remove',entity,id:r.id,version:r.version})
  await action(remove('group',current.groups.find(g=>g.code==='CO')),422)
  const child={kind:'detail',code:'D01',name:'Đau thử',groupId:parent.id,notes:''}
  await action({...child,groupId:crypto.randomUUID()},404)
  await action(child,403,leader)
  await click('Thêm bệnh chi tiết')
  await modal.getByLabel('Mã bệnh chi tiết').fill(child.code)
  await modal.getByLabel('Tên bệnh chi tiết').fill(child.name)
  await click('Thêm bệnh chi tiết',modal)
  await click('Sửa bệnh Đau thử')
  await modal.getByLabel('Tên bệnh chi tiết').fill('Bệnh thử sửa')
  await click('Lưu thay đổi',modal)
  await button('Xóa bệnh Bệnh thử sửa').waitFor()
  const detail=(await read()).details.find(d=>d.code==='D01')
  assert.equal(detail.groupId,parent.id)
  await action({...child,code:'D02',name:'bệnh thử sửa'},422)
  await action(remove('group',parent),422)
  await action(remove('detail',detail),403,leader)
  const erase=async name=>{
    if(name.startsWith('nhóm '))await groupMenu('Xóa '+name)
    else await click('Xóa '+name)
    if(name==='bệnh Bệnh thử sửa'){
      await page.keyboard.press('Escape')
      await page.getByRole('alertdialog').waitFor({state:'hidden'})
      await click('Xóa '+name)
    }
    await click('Xóa dữ liệu thử',page.getByRole('alertdialog'))
    if(name.startsWith('nhóm '))await page.getByRole('heading',{name:name.slice(5),exact:true}).waitFor({state:'detached'})
    else await button('Xóa '+name).waitFor({state:'detached'})
  }
  await erase('bệnh Bệnh thử sửa')
  assert.ok(!(await read()).details.some(d=>d.id===detail.id))
  await erase('nhóm Vai gáy thử')
  await action(once)
  assert.notEqual((await read()).groups.find(g=>g.code==='VAI').id,parent.id)
  console.info('Group and detail search, CRUD, missing parent, unique constraints, reference and RBAC checks OK')

  await page.goto('/resources/rooms')
  await click('Thêm phòng')
  await modal.getByLabel('Mã phòng').fill('P01')
  await modal.getByLabel('Tên phòng').fill('Phòng thử')
  await click('Thêm phòng',modal)
  await click('Sửa phòng Phòng thử')
  await modal.getByLabel('Tên phòng').fill('Phòng đổi')
  await click('Lưu thay đổi',modal)
  await button('Xóa phòng Phòng đổi').waitFor()
  for(const [width,height] of [[1440,900],[1024,768],[390,844],[320,700]]){
    await page.setViewportSize({width,height})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
      [...document.querySelectorAll('main section')].every(e=>e.scrollWidth<=e.clientWidth)),'room width '+width)
  }
  await erase('phòng Phòng đổi')
  const room={kind:'room',code:'P01',name:'Phòng mới',notes:''}
  await action(room,403,leader)
  await action(room)
  await page.setViewportSize({width:1440,height:900})
  await page.goto('/resources')
  await click('Thêm trạm')
  await modal.locator('#code').fill('TR01')
  await modal.locator('#name').fill('Giường thử')
  const roomField=modal.getByLabel('Phòng')
  await roomField.press('Enter')
  const roomPicker=page.getByRole('dialog',{name:'Phòng',exact:true})
  const searchRoom=roomPicker.getByRole('combobox')
  await searchRoom.fill('phong moi')
  await searchRoom.press('Escape')
  await roomPicker.waitFor({state:'detached'})
  assert.equal(await modal.locator('#code').inputValue(),'TR01')
  assert.ok(await roomField.evaluate(el=>el===document.activeElement))
  await roomField.press('p')
  await searchRoom.fill('p01')
  if(process.env.CLINICFLOW_SCREEN_DIR){
    for(const [width,height] of [[1440,900],[390,844]]){
      await page.setViewportSize({width,height})
      await page.screenshot({animations:'disabled',path:process.env.CLINICFLOW_SCREEN_DIR+'/chon-phong'+width+'.png'})
    }
    await page.setViewportSize({width:1440,height:900})
  }
  await searchRoom.press('Enter')
  assert.equal(await roomField.inputValue(),'P01')
  await click('Thêm trạm',modal)
  await modal.waitFor({state:'hidden'})
  const linked=(await read()).rooms.find(r=>r.code==='P01')
  assert.equal(linked.stations,1)
  await action(remove('room',linked),422)
  await action({kind:'editRoom',id:linked.id,version:linked.version,name:'Phòng sau đổi',notes:''})
  await page.reload()
  await page.getByText('Phòng sau đổi',{exact:false}).filter({visible:true}).first().waitFor()
  await page.getByLabel('Khu vực',{exact:true}).selectOption('P01')
  await page.getByText('TR01',{exact:true}).first().waitFor()
  assert.equal((await read()).rooms.find(r=>r.id===linked.id).stations,1)
  console.info('Room CRUD, 4 widths, station assignment, rename and restricted delete OK')
  await page.goto('/catalog/conditions')
  await page.getByPlaceholder('Tìm nhóm hoặc bệnh').fill('moi co')
  const primary=current.groups.find(g=>g.code==='NHOM_CO')
  const machine=current.procedures.find(p=>p.code==='ELECTRO_ACUPUNCTURE'&&p.status==='ACTIVE')
  const hands=current.procedures.find(p=>p.code==='MOXIBUSTION'&&p.status==='ACTIVE')
  const config={kind:'approvePair',groupId:primary.id,machineVersionId:machine.id,directVersionId:hands.id,
    allowSameEmployee:true,previousId:null}
  await action(config,403,leader)
  await action({...config,machineVersionId:hands.id,directVersionId:machine.id},422)
  await selectTab('Quy tắc kết hợp')
  await click('Thêm cặp chồng pha')
  await modal.getByLabel('Thủ thuật chạy máy').selectOption(machine.id)
  await modal.getByRole('combobox',{name:/Thủ thuật chèn/}).selectOption(hands.id)
  await modal.getByRole('checkbox').check()
  await modal.getByLabel('Lý do').fill('Duyệt cấu hình thử')
  await checkDialogWidths()
  await click('Duyệt cặp',modal)
  await page.getByText(/Cho phép kiêm nhiệm · Bản 1/).waitFor()
  await action(config,409)
  await page.getByRole('button',{name:/^Sửa cặp /}).click()
  await modal.getByRole('checkbox').uncheck()
  await modal.getByLabel('Lý do').fill('Cần tách người giám sát')
  await click('Duyệt phiên bản mới',modal)
  await page.getByText(/Hai người · Bản 2/).waitFor()
  await page.getByRole('button',{name:/^Ngừng cặp /}).click()
  await modal.getByLabel('Lý do').fill('Kết thúc thử')
  await click('Ngừng áp dụng',modal)
  await click('Ngừng áp dụng',page.getByRole('alertdialog'))
  await page.getByText('Chưa cho phép chồng pha.').waitFor()
  const rules=(await read()).rules.filter(p=>p.groupId===primary.id)
  assert.deepEqual(rules.map(p=>[p.version,p.allowSameEmployee,!!p.endedAt]),[[2,false,true],[1,true,true]])
  console.info('Phase rule direction, versions, permissions and withdrawal OK')

  await page.goto('/resources/staff')
  const openSkill=async()=>{
    await page.getByRole('button',{name:/Kỹ thuật viên mẫu A/}).click()
    await click('Năng lực chuyên môn',modal)
    await modal.getByLabel('Thủ thuật đã duyệt').selectOption(machine.procedureId)
    await modal.getByText('Đang hiệu lực',{exact:true}).waitFor()
  }
  await openSkill()
  await click('Sửa kỹ năng',modal)
  await modal.getByLabel('Thiết lập',{exact:true}).check()
  await checkDialogWidths()
  await modal.getByLabel('Lý do').fill('Điều chỉnh thử')
  await click('Duyệt thay đổi',modal)
  await modal.waitFor({state:'hidden'})
  await openSkill()
  await modal.getByText(/Thiết lập/).filter({hasNot:page.locator('input')}).first().waitFor()
  await click('Thu hồi',modal)
  await modal.getByLabel('Lý do').fill('Ngừng thử')
  await click('Thu hồi năng lực',modal)
  await click('Thu hồi năng lực',page.getByRole('alertdialog'))
  await modal.waitFor({state:'hidden'})
  const members=(await (await page.request.get('/api/v1/resources/staffing')).json()).value
  const employee=members.employees.find(e=>e.code==='CF7-T1')
  const terms=(await (await page.request.get('/api/v1/resources/employees/'+employee.id+'/qualifications?procedureId='+machine.procedureId)).json()).value
  assert.equal(terms.length,2)
  assert.equal(terms[0].end,terms[1].start)
  assert.ok(terms.every(t=>t.end!==null))
  console.info('Qualification change and withdrawal preserve consecutive history OK')

  const skillUrl='/api/v1/resources/employees/'+employee.id+'/qualifications'
  const future=new Date(Date.now()+86400000)
  async function editTerm(method,data,status=200,caller=page){
    const {csrfToken}=await (await caller.request.get('/api/v1/auth/me')).json()
    const roster=(await (await page.request.get('/api/v1/resources/staffing')).json()).value
    const expectedVersion=roster.employees.find(e=>e.id===employee.id).version
    const result=await caller.request.fetch(skillUrl,{method,headers:{
      Origin:origin,'X-CSRF-Token':csrfToken,'Idempotency-Key':crypto.randomUUID()},
      data:{reason:'Kiểm thời hạn thử',expectedConfigVersion:roster.configVersion,expectedRecoveryEpoch:roster.recoveryEpoch,
        data:{expectedVersion,procedureId:machine.procedureId,...data}}})
    assert.equal(result.status(),status,'qualification '+method+' '+JSON.stringify(await result.json()))
  }
  const period={start:future.toISOString(),skills:['MACHINE_RUN'],end:null}
  const revoke={targetStart:+future,replacement:null}
  await editTerm('POST',period)
  await editTerm('PATCH',revoke,403,leader)
  await editTerm('PATCH',{...revoke,replacement:{skills:['CLOSEOUT'],end:null}})
  await editTerm('PATCH',revoke)
  const history=async()=> (await (await page.request.get(skillUrl+'?procedureId='+machine.procedureId)).json()).value
  assert.deepEqual((await history()).filter(t=>t.start===+future).map(t=>[t.skills,t.end]),[[['CLOSEOUT'],+future]])
  await editTerm('POST',period)
  assert.equal((await history()).filter(t=>t.start===+future && t.end===null).length,1)
  console.info('Future skill edit, restricted withdrawal, replacement and modal widths OK')
  if(process.argv.includes('--order-limits')){
    await page.goto('/catalog?tab=policies')
    const activePolicy=page.getByRole('row').filter({hasText:'Đang áp dụng'})
    await click('Sửa',activePolicy)
    const limit=modal.getByLabel('Số mục thủ thuật tối đa')
    await limit.fill('1')
    await modal.getByLabel('Người duyệt chuyên môn').fill('Người duyệt mẫu')
    await modal.getByLabel('Lý do',{exact:true}).fill('Kiểm giới hạn số mục')
    await capture(page,'225436-chinh-sach',modal.getByText(/Vệ sinh tính riêng sau thủ thuật cuối/))
    await page.setViewportSize({width:320,height:680})
    await modal.getByText(/Vệ sinh tính riêng sau thủ thuật cuối/).waitFor()
    const draftAction=await modal.getByRole('button',{name:'Lưu bản nháp'}).boundingBox()
    const applyAction=await modal.getByRole('button',{name:'Lưu và áp dụng'}).boundingBox()
    assert.equal(draftAction.y,applyAction.y,'policy actions stay on one row at 320')
    await page.setViewportSize({width:1440,height:900})
    await click('Lưu và áp dụng',modal)
    await click('Lưu và áp dụng',page.getByRole('alertdialog'))
    await modal.waitFor({state:'hidden'})
    const after=await read()
    assert.equal(after.policy.data.maxOrderProcedures,1)
    const target=after.groups.find(row=>row.id===group.id)
    const procedures=after.procedures.filter(row=>row.status==='ACTIVE').slice(0,2).map(row=>row.id)
    const rejected=await post(page,{kind:'publish',id:target.id,version:target.version,
      template:{fields:[],sessions:10,notes:'Kiểm chính sách',procedures,diagnoses:[]}},after)
    assert.equal((await rejected.json()).error.code,'ORDER_PROCEDURE_LIMIT')
    assert.deepEqual((await read()).templates.filter(row=>row.groupId===group.id),retired)
    console.info('POS-25 · Lưu giới hạn qua chính sách, từ chối phát hành mẫu vượt số mục, giữ lịch sử')
  }
  assert.deepEqual(failures,[])
} finally {
  await browser?.close()
  await demo.close()
}
