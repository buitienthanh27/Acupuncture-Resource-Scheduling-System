// Technician console. A separate sandbox from the clinic session, with no DB connection or general-purpose IPC.
import {app,BrowserWindow,dialog,ipcMain,session} from 'electron'
import {randomUUID} from 'node:crypto'
import {join,dirname,basename,relative,isAbsolute} from 'node:path'
import {readFile,stat,statfs,realpath,readdir,access} from 'node:fs/promises'
import {constants} from 'node:fs'
import {release} from 'node:os'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {inspectArchive,verifyArchive} from '../../dist/backend/infrastructure/repositories/identity/archive.js'

const root=fileURLToPath(new URL('../../',import.meta.url))
const url=pathToFileURL(join(root,'dist/tools/tools.html')).href
const smoke=process.argv.includes('--check-tools')
if(smoke)app.setPath('userData',join(root,'tmp','tools-profile-'+randomUUID()))
const chosen=new Map()
const paths=['program','data','backup']
let report=null
async function location(file){
  const path=await realpath(file)
  if(!/^[A-Za-z]:[\\/]/.test(path)||dirname(path)===path)throw Error('LOCAL_ONLY')
  return path
}
async function folder(path){
  await access(path,constants.R_OK|constants.W_OK)
  const stats=await statfs(path)
  const files=await readdir(path)
  return {free:stats.bavail*stats.bsize,empty:!files.length,existing:files.includes('PG_VERSION')||files.includes('dataset.id')||files.includes('postgresql.conf')}
}
function overlaps(a,b){
  const part=relative(a,b)
  return part===''||!isAbsolute(part)&&part!=='..'&&!part.startsWith('..\\')
}
async function check(){
  const windows=process.platform==='win32'&&process.arch==='x64'&&Number(release().split('.')[2])>=22000
  const dirs={}
  for(const kind of paths){
    const name=chosen.get(kind)
    if(name)try{dirs[kind]={...await folder(name),name}}catch{dirs[kind]={name,failed:true}}
  }
  const values=paths.map(k=>chosen.get(k)).filter(Boolean)
  const conflict=values.some((a,i)=>values.some((b,j)=>i!==j&&overlaps(a,b)))
  const sql=join(root,'src/backend/infrastructure/database/migrations')
  const names=['001_extensions','010_resources_catalog','020_identity_audit','030_intake_diagnoses','031_exam_reservations','040_treatment_execution']
  const schemas=await Promise.all(names.map(n=>readFile(join(sql,n+'.sql'),'utf8').catch(()=>'')))
  const tables=new Set(schemas.flatMap(s=>Array.from(s.matchAll(/CREATE TABLE\s+(\w+)/ig),m=>m[1])))
  const pg=join(root,'runtime','postgresql','18','bin')
  const binaries=await Promise.all(['postgres','pg_ctl','pg_dump','pg_restore','pg_basebackup','pg_verifybackup'].map(name=>
    stat(join(pg,name+'.exe')).then(s=>s.isFile()).catch(()=>false)))
  const service=await promisify(execFile)(join(process.env.SystemRoot,'System32','sc.exe'),['query','ClinicFlowPG18'],
    {windowsHide:true,timeout:4000}).then(()=>true).catch(e=>e.code===1060?false:null)
  return {windows,service,dirs,conflict,tables:tables.size,sql:schemas.every(Boolean),postgres:binaries.every(Boolean),
    selection:chosen.has('archive')?basename(chosen.get('archive')):null,verified:report}
}
async function start(){
  await app.whenReady()
  const partition=session.fromPartition('clinic-tools-'+randomUUID(),{cache:false})
  partition.setPermissionRequestHandler((_w,_p,cb)=>cb(false))
  partition.setPermissionCheckHandler(()=>false)
  const win=new BrowserWindow({show:false,width:1440,height:900,minWidth:940,minHeight:680,autoHideMenuBar:true,
    webPreferences:{sandbox:true,contextIsolation:true,webSecurity:true,nodeIntegration:false,session:partition,
      preload:join(root,'dist/desktop/tool-preload.cjs')}})
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate',e=>e.preventDefault())
  let busy=false
  function register(key,work){
    ipcMain.handle('tools:'+key,async(e,arg)=>{
      if(e.sender!==win.webContents||!e.senderFrame||e.senderFrame!==win.webContents.mainFrame||e.senderFrame.url!==url||busy)return {error:true}
      busy=true
      try{return await work(arg)}catch{return {error:true}}finally{busy=false}
    })
  }
  register('check',check)
  register('choose',async kind=>{
    if(![...paths,'archive'].includes(kind))throw Error('UNSUPPORTED')
    const result=await dialog.showOpenDialog(win,kind==='archive'?
      {title:'Chọn tệp kê khai bản sao ClinicFlow',properties:['openFile'],filters:[{name:'Bản kê khai',extensions:['json']}]}:
      {title:'Chọn thư mục tại máy',properties:['openDirectory']})
    if(!result.canceled){
      const path=await location(result.filePaths[0])
      if(kind==='archive'&&(!path.endsWith('.json')||basename(path).length!==41))throw Error('SOURCE')
      chosen.set(kind,path)
      report=null
    }
    return check()
  })
  register('verify',async()=>{
    report=null
    const source=chosen.get('archive')
    if(!source||!chosen.has('data'))throw Error('NO_SELECTION')
    const dataset=(await readFile(join(chosen.get('data'),'dataset.id'),'utf8')).trim()
    await inspectArchive(source,dataset)
    const result=await dialog.showOpenDialog(win,{title:'Chủ phòng khám tự chọn khóa từ thiết bị riêng',
      properties:['openFile'],filters:[{name:'Khóa riêng',extensions:['pem']}]})
    if(result.canceled)return check()
    const file=await location(result.filePaths[0])
    if((await stat(file)).size>16384)throw Error('KEY')
    const privateKey=await readFile(file)
    try{report=await verifyArchive(source,dataset,privateKey)}finally{privateKey.fill(0)}
    return check()
  })
  await win.loadURL(url)
  if(smoke){
    const output=process.env.CLINICFLOW_SCREENSHOTS
    const {mkdir,writeFile}=await import('node:fs/promises')
    const dest=join(root,'tmp','v8-tools-shots')
    if(output)await mkdir(dest,{recursive:true})
    for(const width of [1440,1024]){
      win.setContentSize(width,width===1440?900:768)
      for(let i=0;i<3;i++){
        await win.webContents.executeJavaScript('document.querySelectorAll("nav button")['+i+'].click()')
        await new Promise(r=>setTimeout(r,420))
        const ok=await win.webContents.executeJavaScript('!!document.querySelector("main h1") && !document.querySelector("aside") && document.documentElement.scrollWidth<=innerWidth && !document.querySelector("[role=alert]")')
        if(!ok)throw Error('Layout')
        if(output)await writeFile(join(dest,(73+i)+'-'+width+'.png'),(await win.webContents.capturePage()).toPNG())
      }
    }
    console.log('PASS preflight tools 73–75, read-only and offline')
    app.exit(0)
  }else win.show()
}
app.on('window-all-closed',()=>app.quit())
start().catch(()=>{console.error('Windows tools unavailable. Build and verify the local package first.');app.exit(1)})
