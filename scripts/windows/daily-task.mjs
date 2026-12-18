import {access} from 'node:fs/promises'
import {guard} from './paths.mjs'
import {join} from 'node:path'
import {loadStation,read,protect,atomic,matchesSource} from './station.mjs'
const cfg=await loadStation()
const p=await read(join(cfg.directory,'private','task.json'))
const mode=process.argv[2]
if(!['daily','before-update','logical','watch','replicate'].includes(mode))throw Error('Unknown task')
Object.assign(process.env,{NODE_ENV:'production',CLINICFLOW_OPS_DIRECTORY:cfg.directory,
  CLINICFLOW_DB_PORT:String(cfg.port),CLINICFLOW_DB_USER:'clinic_backup',CLINICFLOW_DB_NAME:'clinicflow',
  CLINICFLOW_DB_PASSWORD:protect(p.secret,true,true)})
if(mode==='daily'){
  const {waitForBackupSource}=await import('./backup-wait.mjs')
  const {settings}=await import('../../dist/backend/config/settings.js')
  const {createPool}=await import('../../dist/backend/infrastructure/database/pg-pool.js')
  const cfgDb=settings(process.env).db
  const pool=createPool(cfgDb,()=>{})
  const marker=join(cfg.directory,'backup-start.json')
  const report=(status,attempt)=>atomic(marker,{datasetId:cfg.datasetId,status,attempt,at:Date.now()})
  try{
    await waitForBackupSource(async()=>{
      const {rows:[s]}=await pool.query({text:`SELECT
        (SELECT system_identifier::text FROM pg_control_system()) AS cluster,
        dataset_id,recovery_epoch,recovery_review_required,
        current_setting('listen_addresses') AS listeners,
        current_setting('server_version_num')::int / 10000 AS major
        FROM clinic_operational_state WHERE id=1`,query_timeout:2800})
      const profile=await read(join(cfg.directory,'monitor.json'))
      return (await matchesSource(cfg,s))&&s.recovery_epoch===profile.epoch&&
        !s.recovery_review_required?'READY':'MISMATCH'
    },attempt=>report('WAITING',attempt))
    await report('BOUND',null)
  }catch(error){await report('FAILED',null);throw error}
  finally{await pool.end()}
}
if(mode!=='watch')guard({path:cfg.target,key:cfg.targetKey})
if(mode==='watch')await import('./watch.mjs')
else if(mode==='replicate'){
  const enabled=await access(join(cfg.directory,'private','cloudinary.json')).then(()=>true,error=>{
    if(error.code==='ENOENT')return false
    throw error
  })
  if(enabled){
    const {replicate}=await import('./replicate.mjs')
    await replicate(cfg)
  }
}else{
  if(mode==='daily'||mode==='before-update')process.argv.push('--physical')
  if(mode==='before-update')process.argv.push('--before-update')
  await import('./backup.mjs')
}
