import {mkdtemp,readFile,unlink,rmdir} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {unzipSync,strFromU8} from 'fflate'
import {app,Menu,dialog} from 'electron'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {stationTray} from '../../dist/desktop/tray.js'
import {takeLock} from '../../dist/desktop/lifecycle.js'
import {createWindow} from '../../dist/desktop/window.js'
import {startChild} from '../../dist/desktop/host.js'

const verify=process.argv.includes('--verify-demo')
async function verifyNavigation(win){
  const web=win.webContents
  const script=code=>web.executeJavaScript(code)
  const aside='aside[aria-label="Điều hướng chính"]'
  assert.equal(await script(`Boolean(window.demoSidebar=document.querySelector(${JSON.stringify(aside)}))`),true)
  const click=async selector=>{
    for(let n=0;n<30;n++){
      const clicked=await script(`(() => {
        const element=document.querySelector(${JSON.stringify(selector)})
        if(!element)return false
        element.click()
        return true
      })()`)
      if(clicked)return
      await delay(100)
    }
    assert.fail('Missing navigation control '+selector+' at '+new URL(web.getURL()).pathname)
  }
  const count=path=>script(`performance.getEntriesByType('resource').filter(entry=>new URL(entry.name).pathname===${JSON.stringify(path)}).length`)
  const waitForHeading=async(path,heading)=>{
    for(let n=0;n<100;n++){
      if(await script(`location.pathname+location.search===${JSON.stringify(path)}&&
        Array.from(document.querySelectorAll('main h1')).some(h=>h.textContent.startsWith(${JSON.stringify(heading)}))`))return
      await delay(100)
    }
    throw new Error('Missing desktop heading at '+path+': '+heading)
  }
  const sameSidebar=()=>script(`window.demoSidebar===document.querySelector(${JSON.stringify(aside)})`)
  const go=async(path,heading)=>{
    await click(path==='/intake?tab=queue'?'nav[aria-label="Nghiệp vụ quầy"] button[aria-pressed="false"]':
      'a[href='+JSON.stringify(path)+']')
    await waitForHeading(path,heading)
    assert.equal(await sameSidebar(),true,'Sidebar was replaced at '+path)
  }
  const routes=[
    ['/reports/daily','Thực hiện trong ngày'],['/reports/pending','Ngày cần xuất lại'],
    ['/reports/overruns','Liệu trình vượt số buổi'],['/reports/kpis','KPI vận hành'],
    ['/simulation','Mô phỏng công suất'],['/catalog','Thủ thuật'],
    ['/catalog?tab=packages','Gói điều trị'],['/catalog?tab=diagnosis-codes','Mã bệnh'],
    ['/catalog?tab=policies','Chính sách điều trị'],['/catalog?tab=preferences','Tùy chọn điều phối'],
    ['/users','Quản lý tài khoản'],['/audit','Nhật ký thao tác'],
    ['/intake','Tiếp nhận bệnh nhân'],['/intake?tab=queue','Lượt đang hoạt động'],
    ['/intake/history-import','Nhập lịch sử điều trị'],['/intake/print-sheet','Phiếu dự phòng'],
    ['/intake/backfill','Nhập bù từ phiếu giấy'],['/resources','Giường và máy'],
    ['/resources?tab=staff','Nhân viên'],['/resources?tab=calendar','Lịch làm việc'],
    ['/board','Điều phối điều trị'],
  ]
  for(const [path,heading] of routes)await go(path,heading)
  assert.equal(await count('/api/v1/reports/daily-executions/pending'),1)
  assert.equal(await count('/api/v1/catalog'),1)
  await click('summary[aria-label="Tài khoản người trực"]')
  await go('/ops/status','Tình trạng hệ thống')
  assert.equal(await script(`Boolean(document.querySelector('details[open] summary[aria-label="Tài khoản người trực"]'))`),false)
  await go('/ops/backups','Sao lưu và ổ đĩa')

  const [width,height]=win.getSize()
  try{
    win.setSize(1024,768)
    await click('button[aria-label="Mở rộng menu"]')
    assert.equal(await script(`matchMedia('(max-width:1239px)').matches`),true)
    await go('/catalog','Thủ thuật')
    assert.equal(await script(`Boolean(document.querySelector('dialog[aria-label="Điều hướng mở rộng"]'))`),false)
  }finally{win.setSize(width,height)}
  console.info('PASS Sidebar persists across '+(routes.length+2)+' desk routes and compact overlay; report and catalog data fetched once per group')
}

async function run(){
  await app.whenReady()
  const host=await startChild(false,fileURLToPath(new URL('host.mjs',import.meta.url)))
  let win,closing=false,switching=false
  const stop=async(code=0)=>{
    if(closing)return
    closing=true
    if(win&&!win.isDestroyed())win.destroy()
    try{await host.stop()}catch{code=1}
    app.exit(code)
  }
  host.child.once('exit',()=>{if(!closing)app.exit(1)})
  try{
    const response=once(host.child,'message',{signal:AbortSignal.timeout(5000)})
    host.child.send('demo-sessions')
    const [{sessions}]=await response
    assert.equal(sessions.length,3)
    win=createWindow(host)
    const web=win.webContents
    const {exit,quit,restore}=stationTray(win,host,()=>stop(),true)
    async function open(index,path='/board'){
      if(closing||switching)return
      switching=true
      try{
        // Never change identity underneath a previously rendered patient record.
        await win.loadURL(host.origin+'/health/live')
        const account=sessions[index]
        await web.session.cookies.set({url:host.origin,name:'__Host-clinicflow',value:account.cookie,
          secure:true,httpOnly:true,path:'/',sameSite:'lax'})
        await win.loadURL(host.origin+path)
        win.setTitle('ClinicFlow DEMO · '+account.label+' · 3 vai trò · Chỉ dùng dữ liệu giả')
      }finally{switching=false}
    }
    win.on('page-title-updated',event=>event.preventDefault())
    app.on('before-quit',e=>{e.preventDefault();if(!closing)void quit()})
    app.on('second-instance',()=>void restore())
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      {label:'Demo · Đổi vai trò',submenu:sessions.map(({label},i)=>({label,accelerator:'CmdOrCtrl+'+(i+1),
        click:()=>void open(i,i===2?'/catalog':'/board').catch(()=>stop(1))}))},
      {label:'Cửa sổ',submenu:[{role:'reload',label:'Tải lại trang'},{click:()=>win.hide(),label:'Thu nhỏ'},
        {label:'Thoát demo…',accelerator:'CmdOrCtrl+Q',click:quit}]},{role:'editMenu',label:'Chỉnh sửa'}
    ]))
    win.setAutoHideMenuBar(false)
    win.setMenuBarVisibility(true)
    await win.loadURL(host.origin+'/')
    const startup=await web.executeJavaScript("fetch('/api/v1/system/startup').then(r=>r.json())")
    assert.equal(startup.status,'READY')
    await open(1)
    async function waitForText(label){
      for(let n=0;n<100;n++){
        if(await web.executeJavaScript('document.body.innerText.includes('+JSON.stringify(label)+')'))return
        await delay(100)
      }
      throw new Error('Missing demo content: '+label)
    }
    await waitForText('An Mẫu')
    await waitForText('Xem và duyệt')
    if(verify&&app.isPackaged&&process.env.CLINICFLOW_STATION_CHECK==='1'){
      const {verifyStation}=await import('./station-check.mjs')
      await verifyStation({win,host,exit,restore,open,waitForText})
      return await exit(true)
    }
    if(verify){
      const paths=['/resources','/board','/catalog']
      const labels=['Giường và máy','An Mẫu','Thủ thuật']
      for(const [i,user] of sessions.entries()){
        await open(i,paths[i])
        const roles=await web.executeJavaScript("fetch('/api/v1/auth/me').then(r=>r.json()).then(s=>s.roles)")
        assert.deepEqual(roles,[user.role])
        await waitForText(labels[i])
        console.info('PASS',user.role,paths[i])
      }
      await open(0,'/board')
      await waitForText('An Mẫu')
      await verifyNavigation(win)
      await open(1,'/intake')
      await waitForText('Dũng Mẫu')
      await waitForText('BN-005')
      await web.executeJavaScript("document.querySelector('button[aria-label*=\"BN-005\"]').click()")
      await waitForText('Minh Mẫu · TEST-1')
      await waitForText('Tiếp nhận bệnh nhân')
      console.info('PASS returning patient and prior employee')
      await open(1,'/simulation')
      await waitForText('Chạy mô phỏng')
      console.info('PASS demo roles and reports')
      const dir=await mkdtemp(join(tmpdir(),'clinicflow-report-'))
      const path=join(dir,'fixture.xlsx')
      const original=dialog.showSaveDialog
      try{
        const save=()=>web.executeJavaScript("window.clinicReports.save({date:'2025-12-01'})")
        assert.equal(await save(),'denied')
        await open(1,'/reports/daily?date=2025-12-01')
        await waitForText('BN-005')
        assert.equal(await web.executeJavaScript("window.clinicReports.save({date:'2025-12-01',path:'no'})"),'invalid')
        dialog.showSaveDialog=async()=>({canceled:true})
        assert.equal(await save(),'cancelled')
        dialog.showSaveDialog=async()=>({canceled:false,filePath:path})
        const clickButton=label=>web.executeJavaScript("Array.from(document.querySelectorAll('button')).find(el=>el.innerText==="+JSON.stringify(label)+").click()")
        await clickButton('Lưu Excel')
        await waitForText('Chọn nơi lưu')
        await clickButton('Chọn nơi lưu')
        await waitForText('Đã lưu đủ ngày')
        assert.equal(await save(),'exists')
        const xml=strFromU8(unzipSync(await readFile(path))['xl/worksheets/sheet1.xml'])
        assert.ok(xml.includes('procedureExecutionId')&&xml.includes('BN-005'))
        console.info('PASS daily Excel saved and acknowledged by Electron Main')
        const kpi=join(dir,'ClinicFlow-KPI.xlsx')
        try{
          const saveKpi=()=>web.executeJavaScript("window.clinicReports.save({kind:'kpi',from:'2025-12-01T00:00:00+07:00',to:'2025-12-02T00:00:00+07:00'})")
          assert.equal(await saveKpi(),'denied')
          await open(1,'/reports/kpis')
          await waitForText('Xuất tổng hợp')
          assert.equal(await save(),'denied')
          dialog.showSaveDialog=async()=>({canceled:false,filePath:kpi})
          assert.equal(await saveKpi(),'saved')
          const aggregate=strFromU8(unzipSync(await readFile(kpi))['xl/worksheets/sheet1.xml'])
          assert.ok(aggregate.includes('Hoàn tất bình thường')&&!aggregate.includes('BN-005'))
          assert.equal(await saveKpi(),'exists')
          console.info('PASS KPI Excel, route binding and overwrite protection')
        }finally{await unlink(kpi).catch(error=>{if(error.code!=='ENOENT')throw error})}
      }finally{
        dialog.showSaveDialog=original
        await unlink(path).catch(error=>{if(error.code!=='ENOENT')throw error})
        await rmdir(dir)
      }
      await open(1,'/intake?tab=patients')
      await waitForText('Thêm bệnh nhân')
      const field='document.querySelector(\'input[name="internalCode"]\')'
      for(let attempt=0;attempt<30&&!await web.executeJavaScript(`Boolean(${field})`);attempt++){
        await web.executeJavaScript(`Array.from(document.querySelectorAll('button')).find(el=>!el.disabled&&el.textContent.trim()==='Thêm bệnh nhân')?.click()`)
        await delay(100)
      }
      assert.ok(await web.executeJavaScript(`Boolean(${field})`))
      await web.executeJavaScript(`${field}.value='BAN-NHAP-MAU'; ${field}.dispatchEvent(new Event('input',{bubbles:true}))`)
      win.show()
      const draftHidden=once(win,'hide',{signal:AbortSignal.timeout(5000)})
      win.close()
      await draftHidden
      await restore()
      assert.equal(new URL(web.getURL()).search,'?tab=patients')
      assert.equal(await web.executeJavaScript(`${field}?.value`),'BAN-NHAP-MAU')
      console.info('PASS tray preserves the existing patient draft and query for a valid session')
      await open(1,'/simulation')
      await waitForText('Chạy mô phỏng')
      win.show()
      const hidden=once(win,'hide',{signal:AbortSignal.timeout(5000)})
      win.close()
      await hidden
      assert.equal(win.isVisible(),false)
      await exit(false)
      assert.equal(host.child.exitCode,null)
      await restore()
      await waitForText('Chạy mô phỏng')
      assert.equal(win.isVisible(),true)
      console.info('PASS tray reopens verified route and preserves login')
      win.hide()
      await web.session.cookies.remove(host.origin,'__Host-clinicflow')
      await restore()
      await waitForText('Cần đăng nhập lại')
      assert.equal(await web.executeJavaScript("document.body.innerText.includes('Chạy mô phỏng')"),false)
      console.info('PASS tray hides workstation content after the session is revoked')
      return await exit(true)
    }
    win.show()
    win.focus()
    console.info('DEMO_READY · ClinicFlow · Ctrl+1…3 · Ctrl+Q')
  }catch(error){
    console.error('Demo check failed',error.message)
    await stop(1)
  }
}
if(takeLock()){
  app.on('window-all-closed',()=>{})
  run().catch(error=>{console.error(error.message);app.exit(1)})
}
