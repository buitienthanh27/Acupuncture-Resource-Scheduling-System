// Independent local process. Only the provisioned task account can write to the operations directory.
import {guard} from './paths.mjs'
import {loadStation,matchesSource} from './station.mjs'
import {readFile} from 'node:fs/promises'
import {join,win32} from 'node:path'
import {get} from 'node:https'
import {execFile} from 'node:child_process'
import {setTimeout as sleep} from 'node:timers/promises'
import {promisify} from 'node:util'
import {z} from 'zod'
import {settings} from '../../dist/backend/config/settings.js'
import {createPool} from '../../dist/backend/infrastructure/database/pg-pool.js'
import {observe,measureBackups} from '../../dist/backend/infrastructure/repositories/identity/monitor.js'
import {cadence} from '../../dist/backend/domain/identity/operations.js'

const cfg=await loadStation()
const config=settings(process.env)
const dir=config.opsDirectory
if(!dir||!config.db||process.platform!=='win32'||!local(dir))throw Error('Requires a bound Windows task profile')
function local(p){return /^[A-Za-z]:[\\/]/.test(p)&&win32.isAbsolute(p)}
const profile=z.strictObject({systemIdentifier:z.string().regex(/^\d+$/),datasetId:z.uuid(),epoch:z.uuid(),target:z.string().refine(local),
  expected:z.array(z.strictObject({start:z.int().min(0).max(1439),end:z.int().min(1).max(1440)}).refine(v=>v.start<v.end)).nonempty(),
  maintenance:z.strictObject({start:z.int().positive(),end:z.int().positive()}).refine(v=>v.start<v.end).nullable()})
const pool=createPool(config.db,()=>{})
const file=async name=>JSON.parse(await readFile(join(dir,name),'utf8'))
async function app(expected){
  if(!expected)return 'UNKNOWN'
  try{
    const {port,fingerprint}=z.object({port:z.int().min(1).max(65535),fingerprint:z.string().length(95)}).parse(await file('listener.json'))
    return await new Promise(resolve=>{
      // Ephemeral self-signed local certificate. Pin the fingerprint published by the bound host.
      const req=get({host:'127.0.0.1',port,path:'/health/live',rejectUnauthorized:false,agent:false,signal:AbortSignal.timeout(3000)},res=>{
        const ok=res.socket.getPeerCertificate().fingerprint256===fingerprint&&res.statusCode===200
        res.resume()
        resolve(ok?'UP':'DOWN')
      })
      req.on('error',()=>resolve('DOWN'))
    })
  }catch{return 'DOWN'}
}
async function notify(alert){
  // Details are fixed enumerations, no clinic data enters command arguments.
  await promisify(execFile)(join(process.env.SystemRoot,'System32','eventcreate.exe'),
    ['/L','APPLICATION','/T','WARNING','/ID','301','/SO','ClinicFlow','/D',alert.recipient+' · '+alert.title+' · '+alert.body],
    {windowsHide:true,timeout:5000}).catch(()=>console.error('Windows event unavailable. See local alert ledger.'))
}
async function poll(){
  const p=profile.parse(await file('monitor.json'))
  const {datasetId,epoch,maintenance}=p
  const clock=new Date(Date.now()+7*3600000)
  const t=clock.getUTCHours()*60+clock.getUTCMinutes()
  const result=await pool.query({text:'SELECT (SELECT system_identifier::text FROM pg_control_system()) AS cluster, dataset_id, recovery_epoch, backup_min_free_gb, current_setting(\'listen_addresses\') AS listeners, current_setting(\'server_version_num\')::int / 10000 AS major FROM clinic_operational_state WHERE id=1',query_timeout:3000}).catch(()=>null)
  const state=result?.rows[0]
  const bound=(await matchesSource(cfg,state))&&p.systemIdentifier===cfg.systemIdentifier&&datasetId===cfg.datasetId&&state.recovery_epoch===epoch
  const postgres=bound?'UP':'DOWN'
  const ack=async(channel,since)=>bound&&!!(await pool.query({text:`SELECT 1 FROM audit_logs WHERE action_code='OPS_ACKNOWLEDGED'
    AND after_state->>'epoch'=$1 AND after_state->>'code'=$2 AND after_state->>'start'=$3 LIMIT 1`,
    values:[epoch,channel,String(since)],query_timeout:2500}).catch(()=>null))?.rowCount
  const service=await app(p.expected.some(w=>t>=w.start&&t<w.end))
  const asOf=Date.now()
  const archive=await measureBackups(dir,p.target,datasetId,epoch,asOf)
  try{guard({path:p.target,key:cfg.targetKey})}catch{
    archive.disk={missing:true,freeBytes:null,requiredBytes:archive.disk.requiredBytes}
    archive.backup='DOWN'
  }
  await observe(dir,{datasetId,epoch,asOf,maintenance,app:service,postgres,...archive},
    bound?state.backup_min_free_gb:null,ack,notify)
}
try{
  do {
    const start=Date.now()
    try{await poll()}catch{console.error('Monitoring interrupted. Check task profile and storage permissions.');process.exitCode=1;break}
    if(process.argv.includes('--once'))break
    await sleep(Math.max(0,cadence-(Date.now()-start)))
  }while(true)
}finally{await pool.end()}
