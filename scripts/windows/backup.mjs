// A logical dump is supplementary. Only physical snapshots participate in the daily inventory.
import {spawn,execFile} from 'node:child_process'
import {guard,folderId} from './paths.mjs'
import {loadStation,matchesSource} from './station.mjs'
import {join,dirname} from 'node:path'
import {readFile,realpath,mkdtemp,rm,statfs} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {promisify} from 'node:util'
import {z} from 'zod'
import {settings} from '../../dist/backend/config/settings.js'
import {createPool} from '../../dist/backend/infrastructure/database/pg-pool.js'
import {sealArchive} from '../../dist/backend/infrastructure/repositories/identity/archive.js'
import {dailyBase} from '../../dist/backend/infrastructure/repositories/identity/daily.js'
import {measureTarget} from '../../dist/backend/infrastructure/repositories/identity/monitor.js'

const physical=process.argv.includes('--physical')
async function backup(){
  const {db,opsDirectory:dir}=settings(process.env)
  if(process.platform!=='win32'||!db||!dir)throw Error('PROFILE')
  const cfg=await loadStation()
  if(cfg.directory!==dir||db.host!=='127.0.0.1'||cfg.port!==db.port)throw Error('PROFILE_BINDING')
  const profile=JSON.parse(await readFile(join(dir,'monitor.json'),'utf8'))
  const {datasetId,epoch,target}=z.object({datasetId:z.uuid(),epoch:z.uuid(),target:z.string()}).parse(profile)
  if(target!==cfg.target||profile.systemIdentifier!==cfg.systemIdentifier)throw Error('PROFILE_BINDING')
  guard({path:cfg.target,key:cfg.targetKey})
  const recipient=await readFile(join(dir,'owner-public.pem'),'utf8')
  const program=physical?'pg_basebackup':'pg_dump'
  const dump=fileURLToPath(new URL('../../runtime/postgresql/18/bin/'+program+'.exe',import.meta.url))
  const {stdout}=await promisify(execFile)(dump,['--version'],{windowsHide:true,timeout:5000})
  if(!/PostgreSQL\) 18\./.test(stdout))throw Error('BINARY')
  const pool=createPool(db,()=>{})
  try{
    const client=await pool.connect()
    try{
      const sql=`SELECT dataset_id,recovery_epoch,recovery_review_required,
        pg_database_size(current_database())::text AS bytes,
        (SELECT system_identifier::text FROM pg_control_system()) AS cluster,
        current_setting('listen_addresses') AS listeners,
        current_setting('server_version_num')::int / 10000 AS major
        FROM clinic_operational_state WHERE id=1`
      const state=(await client.query(sql)).rows[0]
      if(!await matchesSource(cfg,state)||datasetId!==cfg.datasetId||state.recovery_epoch!==epoch||state.recovery_review_required)throw Error('BINDING')
      const args=['--no-password','--host=127.0.0.1','--port='+db.port,'--username='+db.user]
      if(physical){
        const lock=await client.query("SELECT pg_try_advisory_lock(hashtextextended($1,0)) AS acquired",[datasetId])
        if(!lock.rows[0].acquired)throw Error('BUSY')
        const estimate=Number((await client.query("SELECT sum(pg_database_size(datname)) AS bytes FROM pg_database")).rows[0].bytes)
        if(!Number.isSafeInteger(estimate)||estimate<=0)throw Error('SIZE')
        // On Windows pg_basebackup -Ft -D - can translate LF bytes. Verify files before sealing.
        const beforeUpdate=process.argv.includes('--before-update')
        if(beforeUpdate&&(await client.query("SELECT 1 FROM pg_stat_activity WHERE datname=current_database() AND usename='clinic_runtime' LIMIT 1")).rowCount)throw Error('ACTIVE_DESK')
        await dailyBase({directory:dir,target,datasetId,epoch,estimate,beforeUpdate},async()=>{
          const work=await realpath(join(dir,'private'))
          const space=await statfs(work)
          if(space.bavail*space.bsize<estimate*2)throw Error('STAGING_SPACE')
          const temp=await mkdtemp(join(work,'physical-'))
          const folder={path:temp,key:folderId(temp)}
          try{
            const env={SystemRoot:process.env.SystemRoot,PGCONNECT_TIMEOUT:'5',PGPASSWORD:db.password}
            await promisify(execFile)(dump,[...args,'--format=plain','--pgdata='+temp,'--wal-method=fetch','--checkpoint=fast'],{windowsHide:true,env})
            await promisify(execFile)(join(dirname(dump),'pg_verifybackup.exe'),[temp],{windowsHide:true})
            guard(folder)
            return await create(temp)
          }finally{
            guard(folder)
            if(dirname(temp)!==work)throw Error('STAGING_DIRECTORY')
            await rm(temp,{recursive:true})
          }
        })
      }else{
        const space=await measureTarget(target,datasetId,Number(state.bytes))
        if(space.missing||space.freeBytes===null||space.freeBytes<Number(state.bytes))throw Error('SPACE')
        args.push('--format=custom','--dbname='+db.database)
        await create()
      }
      async function create(temp){
        const sub=spawn(temp?join(process.env.SystemRoot,'System32','tar.exe'):dump,temp?['-cf','-','-C',temp,'.']:args,
          {stdio:['ignore','pipe','ignore'],windowsHide:true,env:{SystemRoot:process.env.SystemRoot,PGCONNECT_TIMEOUT:'5',PGPASSWORD:db.password}})
        const done=new Promise((resolve,reject)=>{
          sub.once('error',reject)
          sub.once('close',code=>code===0?resolve():reject(Error('DUMP')))
        })
        try{return await sealArchive(sub.stdout,done,target,recipient,datasetId,epoch,physical?'CLINICFLOW-BASE-1':'CLINICFLOW-LOGICAL-1')}
        catch(e){sub.kill();await done.catch(()=>{});throw e}
      }
    }finally{client.release(true)}
  }finally{await pool.end()}
}
backup().then(()=>console.log(physical?'Checked daily physical generation. Offsite recovery unverified.':'Logical archive encrypted. Recovery remains untested.')).catch(()=>{
  console.error('Backup failed. Check the task profile, version, key and available storage.')
  process.exitCode=1
})
