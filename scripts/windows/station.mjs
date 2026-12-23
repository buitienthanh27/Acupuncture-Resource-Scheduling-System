import {execFile,execFileSync} from 'node:child_process'
import {readFile,writeFile,realpath,stat,readdir,access,rename} from 'node:fs/promises'
import {folderId,separate} from './paths.mjs'
import {join,dirname,resolve} from 'node:path'
import {release} from 'node:os'
import {fileURLToPath} from 'node:url'
import {randomUUID,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {createPool} from '../../dist/backend/infrastructure/database/pg-pool.js'
import {z} from 'zod'
import {pendingRestore} from '../../dist/backend/infrastructure/repositories/identity/recovery.js'

const run=promisify(execFile)
export const root=fileURLToPath(new URL('../../',import.meta.url))
export const pin=join(root,'station.ref')
export const pgBin=join(root,'runtime','postgresql','18','bin')
export const executable=name=>join(pgBin,name+'.exe')
export const system=name=>join(process.env.SystemRoot,'System32',name)
export function requireWindows11(){
  const build=Number(release().split('.')[2])
  if(process.platform!=='win32'||process.arch!=='x64'||!Number.isInteger(build)||build<22000)throw Error('PLATFORM')
}
const drive=z.string().regex(/^[a-z]:\\/i)
const location=z.strictObject({directory:drive,datasetId:z.uuid(),systemIdentifier:z.string().regex(/^\d+$/)})
const binding=location.extend({data:drive,target:drive,port:z.int().min(1024).max(65535),targetKey:z.string().length(64),secret:z.base64(),handoverUntil:z.int().positive(),
  failureLimit:z.int().positive(),cooldownMs:z.int().positive(),attemptsPerMinute:z.int().positive()})
export const read=async file=>JSON.parse(await readFile(file,'utf8'))
export async function atomic(file,data){
  const tmp=file+'.'+randomUUID()+'.partial'
  await writeFile(tmp,JSON.stringify(data),{flag:'wx',mode:0o600})
  await rename(tmp,file)
}
export function protect(input,unseal=false,machine=false){
  const command=`$ErrorActionPreference='Stop'
  Add-Type -AssemblyName System.Security
  $data=[Convert]::FromBase64String([Console]::In.ReadToEnd())
  $out=[System.Security.Cryptography.ProtectedData]::${unseal?'Unprotect':'Protect'}($data,$null,[System.Security.Cryptography.DataProtectionScope]::${machine?'LocalMachine':'CurrentUser'})
  [Console]::Out.Write([Convert]::ToBase64String($out))`
  const raw=execFileSync(system('WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-Command',command],
    {input:Buffer.from(input,unseal?'base64':'utf8').toString('base64'),windowsHide:true,encoding:'utf8',timeout:15000,stdio:['pipe','pipe','ignore']})
  return unseal?Buffer.from(raw,'base64').toString():raw
}
export async function local(p){
  folderId(p.replaceAll('/','\\'))
  const path=drive.parse(await realpath(p))
  if(dirname(path)===path||!(await stat(path)).isDirectory())throw Error('INVALID_DIRECTORY')
  return path
}
export function distinct(dirs){
  for(let i=0;i<dirs.length;i++)for(let j=0;j<i;j++)separate(dirs[i],dirs[j])
}
export async function validateBinding(directory){
  return binding.parse(await read(join(directory,'desk.json')))
}
export async function loadStation(){
  const ref=location.parse(await read(pin))
  const cfg=await validateBinding(ref.directory)
  if(cfg.datasetId!==ref.datasetId||cfg.systemIdentifier!==ref.systemIdentifier||cfg.directory!==ref.directory||
    (await readFile(join(cfg.directory,'dataset.id'),'utf8')).trim()!==cfg.datasetId)throw Error('WRONG_INSTALLATION')
  if((await readFile(join(cfg.directory,'enabled'),'utf8')).trim()!==cfg.datasetId)throw Error('STATION_DISABLED')
  return cfg
}
export function database(cfg){
  return {user:'clinic_runtime',database:'clinicflow',port:cfg.port,host:'127.0.0.1',password:protect(cfg.secret,true)}
}
export async function matchesSource(cfg,state){
  if(!state||state.dataset_id!==cfg.datasetId||state.cluster!==cfg.systemIdentifier||
    state.listeners!=='127.0.0.1'||state.major!==18)return false
  // Compare the expected postmaster PID to the Windows listener on the configured port.
  // PostgreSQL writes its pid file and SQL startup timestamps at different points.
  try{
    const pid=await readFile(join(cfg.data,'postmaster.pid'),'utf8')
    const [processId,directory,,port]=pid.split(/\r?\n/)
    if(!/^[1-9]\d*$/.test(processId)||Number(port)!==cfg.port||
      (await local(directory)).toLowerCase()!==cfg.data.toLowerCase())return false
    const {stdout}=await run(system('netstat.exe'),['-a','-n','-o','-p','tcp'],{windowsHide:true,timeout:1500})
    const endpoint='127.0.0.1:'+cfg.port
    return stdout.split(/\r?\n/).some(line=>{
      const [protocol,address,remote,,owner]=line.trim().split(/\s+/)
      return protocol==='TCP'&&address===endpoint&&remote==='0.0.0.0:0'&&owner===processId
    })
  }catch{return false}
}

export async function station(launch){
  const cfg=await loadStation()
  for(const marker of ['program-change.json','maintenance.active']){
    try{await access(join(cfg.directory,marker));throw Error('MAINTENANCE_REQUIRED')}
    catch(error){if(error.code!=='ENOENT')throw error}
  }
  const install=await read(join(cfg.directory,'installation.json'))
  if(install.program!==await local(resolve(root,'../..'))||install.datasetId!==cfg.datasetId)throw Error('WRONG_PROGRAM')
  const db=database(cfg)
  const pool=createPool(db,()=>{})
  const readSource=async()=>{
    const {rows:[state]}=await pool.query({text:`SELECT dataset_id,recovery_epoch,auto_resume_required,
      (SELECT count(*)::int FROM users) AS accounts, (SELECT system_identifier::text FROM pg_control_system()) AS cluster,
      current_setting('listen_addresses') AS listeners, current_setting('server_version_num')::int /10000 AS major,
      (SELECT count(*)::int FROM pg_tables WHERE schemaname='public') AS tables FROM clinic_operational_state WHERE id=1`,query_timeout:2800})
    if(!await matchesSource(cfg,state)||state.tables!==26)throw Error('STATION_MISMATCH')
    return state
  }
  const inspect=async signal=>{
    const state=await readSource()
    if(signal.aborted)throw Error('STATION_MISMATCH')
    return {binding:state.accounts?'established':Date.now()<cfg.handoverUntil?'handover':'invalid',recovery:false,autoResumeRequired:state.auto_resume_required}
  }
  return {config:{mode:'production',port:0,spaOrigin:'https://127.0.0.1',db,opsDirectory:cfg.directory},
    verified:{installation:{inspect,async requireAutoConfirmation(){},enableAutoEvaluation(){}},
      bindings:{datasetId:cfg.datasetId,attemptsPerMinute:cfg.attemptsPerMinute,failureLimit:cfg.failureLimit,cooldownMs:cfg.cooldownMs,
        async handover(req){
          const proof=Buffer.from(req.get('X-ClinicFlow-Launch')??'')
          const expected=Buffer.from(launch.key)
          return expected.length===64&&proof.length===64&&timingSafeEqual(expected,proof)&&Date.now()<cfg.handoverUntil?cfg.datasetId:null
        },publish(){},revokeStreams(){},notifyFailure(){console.error('Local desk update failed')}}},
    async commitRestoreBinding(){
      const marker=await pendingRestore(cfg.directory)
      if(!marker)return
      const source=await readSource()
      if(marker.datasetId!==cfg.datasetId||source.recovery_epoch!==marker.epoch)throw Error('RESTORE_NOT_COMMITTED')
      const file=join(cfg.directory,'monitor.json')
      const monitor=await read(file)
      if(monitor.datasetId!==cfg.datasetId||monitor.systemIdentifier!==cfg.systemIdentifier||monitor.target!==cfg.target){
        throw Error('WRONG_MONITOR')
      }
      if(monitor.epoch!==marker.epoch)await atomic(file,{...monitor,epoch:marker.epoch})
    },
    close:()=>pool.end()}
}
export async function empty(dir){
  if((await readdir(dir)).length)throw Error('DIRECTORY_NOT_EMPTY')
}
