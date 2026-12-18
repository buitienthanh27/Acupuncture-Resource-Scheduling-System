import {Menu,Tray,nativeImage,dialog,type BrowserWindow} from 'electron'
import type {Host} from './host.js'
import {guardExit} from './lifecycle.js'

// A local, high-contrast plus at notification-area size. No remote resources.
function icon(){
  const pixels=Buffer.alloc(32*32*4)
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const dx=Math.abs(x-15.5),dy=Math.abs(y-15.5)
    if(dx*dx+dy*dy<252)pixels.writeUInt32LE(Math.max(dx,dy)<10&&Math.min(dx,dy)<3?0xffffffff:0xff005951,(y*32+x)*4)
  }
  return nativeImage.createFromBitmap(pixels,{width:32,height:32})
}
export const reminderText='Có việc đến hạn. Mở ClinicFlow để kiểm tra.'
export function stationTray(window:BrowserWindow,host:Host,stop:()=>Promise<void>,demo=false){
  const tray=new Tray(icon())
  const exit=guardExit(window,stop,()=>window.hide())
  let restoring=false,confirming=false
  async function restore(){
    if(restoring||window.isDestroyed())return
    restoring=true
    try{
      if(!window.isVisible()){
        // Re-enter the guarded React route in a fresh document before making it visible.
        // Loading the route never counts as user activity or renews the session.
        const url=URL.parse(window.webContents.getURL())
        const path=url?.origin===host.origin?url.pathname:'/'
        await window.loadURL(host.origin+path)
        if(!window.isDestroyed())window.show()
      }
      if(!window.isDestroyed()){
        if(window.isMinimized())window.restore()
        window.focus()
      }
    }catch{if(!window.isDestroyed())tray.setToolTip('Không mở được ClinicFlow. Hãy thử lại.')}
    finally{restoring=false}
  }
  async function quit(){
    if(confirming||window.isDestroyed())return
    confirming=true
    try{
      const options={
        type:'question' as const,title:'ClinicFlow',message:demo?'Thoát bản demo?':'Thoát ClinicFlow?',
        detail:demo?'Dữ liệu giả của lần chạy này sẽ được xóa.':'Nhắc việc và tự động phân công sẽ dừng. Các buổi đang làm vẫn được giữ.',
        buttons:['Hủy','Thoát'],defaultId:0,cancelId:0,noLink:true,
      }
      const result=window.isVisible()?await dialog.showMessageBox(window,options):await dialog.showMessageBox(options)
      await exit(result.response===1)
    }finally{confirming=false}
  }
  function remind(message:unknown){
    if(message!=='station-reminder'||window.isDestroyed())return
    tray.displayBalloon({title:'ClinicFlow',content:reminderText,noSound:true,respectQuietTime:true})
  }
  tray.setToolTip('ClinicFlow · Mở bảng điều phối')
  tray.setContextMenu(Menu.buildFromTemplate([
    {label:'Mở ClinicFlow',click:()=>void restore()},{type:'separator'},
    {label:'Thoát…',click:()=>void quit()},
  ]))
  tray.on('click',()=>void restore())
  tray.on('balloon-click',()=>void restore())
  host.child.on('message',remind)
  window.once('closed',()=>{host.child.off('message',remind);tray.destroy()})
  return {exit,restore,quit}
}
