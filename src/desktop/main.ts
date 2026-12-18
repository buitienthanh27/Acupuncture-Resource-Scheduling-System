import { app, Menu } from 'electron'
import { launch, takeLock, guardExit } from './lifecycle.js'

if (takeLock()) {
  app.on('window-all-closed', () => {})
  launch().then(runtime => {
    let leaving = false
    const stop = async () => {
      if (leaving) return
      leaving = true
      try { await runtime.stop(); app.exit(0) }
      catch { console.error('ClinicFlow could not close cleanly.'); app.exit(1) }
    }
    const exit=guardExit(runtime.window,stop)
    const confirm=Menu.buildFromTemplate([
      {label:'Tự gán và nhắc việc tại quầy sẽ dừng',enabled:false},
      {label:'Các phiên đang làm vẫn được giữ',enabled:false},
      {type:'separator'},
      {label:'Hủy',click:()=>{void exit(false)}},
      {label:'Xác nhận thoát ClinicFlow',click:()=>{void exit(true)}},
    ])
    const requestExit=()=>{
      if(leaving||runtime.window.isDestroyed())return
      if(runtime.window.isMinimized())runtime.window.restore()
      runtime.window.focus()
      confirm.popup({window:runtime.window})
    }
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      {label:'ClinicFlow',submenu:[
        {label:'Thu nhỏ',click:()=>runtime.window.minimize()},
        {label:'Thoát ClinicFlow…',accelerator:'CmdOrCtrl+Q',click:requestExit},
      ]},
      {role:'editMenu'},
    ]))
    app.on('before-quit', event => { event.preventDefault(); requestExit() })
    runtime.host.child.once('exit', () => { if (!leaving) app.exit(1) })
    runtime.window.once('closed', () => { if(!leaving)app.exit(1) })
    runtime.window.show()
  }).catch(() => {
    console.error('ClinicFlow could not open the local service.')
    app.exit(1)
  })
}
