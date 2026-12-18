import {app,Menu} from 'electron'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {takeLock,guardExit} from '../../dist/desktop/lifecycle.js'
import {createWindow} from '../../dist/desktop/window.js'
import {startChild} from '../../dist/desktop/host.js'

const verify=process.argv.includes('--verify-demo')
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
    const exit=guardExit(win,()=>stop())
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
    const confirm=Menu.buildFromTemplate([{label:'Hủy',click:()=>void exit(false)},
      {label:'Thoát và xóa dữ liệu của lần demo này',click:()=>void exit(true)}])
    function quit(){
      if(closing)return
      if(win.isMinimized())win.restore()
      confirm.popup({window:win})
    }
    app.on('before-quit',e=>{e.preventDefault();quit()})
    app.on('second-instance',()=>{if(win.isMinimized())win.restore();win.focus()})
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      {label:'Demo · Đổi vai trò',submenu:sessions.map(({label},i)=>({label,accelerator:'CmdOrCtrl+'+(i+1),
        click:()=>void open(i,i===2?'/catalog':'/board').catch(()=>stop(1))}))},
      {label:'Cửa sổ',submenu:[{role:'reload',label:'Tải lại trang'},{role:'minimize',label:'Thu nhỏ'},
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
      await open(1,'/intake')
      await waitForText('Dũng Mẫu')
      await waitForText('BN-005')
      await web.executeJavaScript("document.querySelector('button[aria-label*=\"BN-005\"]').click()")
      await waitForText('Minh Mẫu · TEST-1')
      await waitForText('Tiếp nhận bệnh nhân')
      console.info('PASS returning patient and prior employee')
      await open(1,'/reports')
      await waitForText('Chạy mô phỏng')
      console.info('PASS demo roles and reports')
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
