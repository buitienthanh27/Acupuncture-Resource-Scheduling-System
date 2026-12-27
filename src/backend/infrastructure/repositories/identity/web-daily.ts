import {randomUUID} from 'node:crypto'
import {lstat,mkdir,mkdtemp,readdir,realpath,rename,rmdir,unlink} from 'node:fs/promises'
import {join} from 'node:path'
import type {Pool} from 'pg'
import {z} from 'zod'
import {clinicDate} from '../../../domain/shared/clinic-date.js'
import {inspectArchive} from './archive.js'
import {measureTarget} from './monitor.js'

type Job={
  target:string; datasetId:string; epoch:string; requiredBytes:number
  createVerifiedBase:(staging:string)=>Promise<void>
  // Must verify authenticated decryption, not just a ciphertext checksum.
  verify:(manifest:string)=>Promise<{id:string;format:string;at:number;size:number}>
}

async function directory(path:string){
  if(!(await lstat(path)).isDirectory())throw Error('UNSAFE_DIRECTORY')
}
async function inspect(folder:string,date:string,job:Job){
  await directory(folder)
  const names=await readdir(folder)
  const manifest=names.find(name=>/^[0-9a-f-]{36}\.json$/.test(name))
  if(!manifest||names.some(name=>![manifest,manifest.slice(0,-5)+'.enc','PIN'].includes(name)))throw Error('INVALID_INVENTORY')
  for(const name of names)if(!(await lstat(join(folder,name))).isFile())throw Error('UNSAFE_FILE')
  const file=join(folder,manifest)
  const {m}=await inspectArchive(file,job.datasetId)
  if(m.epoch!==job.epoch||m.format!=='CLINICFLOW-BASE-1'||clinicDate(m.at)!==date)throw Error('WRONG_GENERATION')
  const proof=await job.verify(file)
  if(proof.id!==m.id||proof.at!==m.at||proof.size!==m.size||proof.format!==m.format)throw Error('INVALID_PROOF')
  return {date,folder,id:m.id,file,pinned:names.includes('PIN')}
}

// Separate namespace from OC-06 backups, upgrades, WAL and offsite storage.
// A service start and cron use the same entry point. No backdating missed days.
export async function webDaily(pool:Pool,job:Job){
  const {datasetId,epoch,requiredBytes}=job
  z.uuid().parse(datasetId)
  z.uuid().parse(epoch)
  if(!Number.isSafeInteger(requiredBytes)||requiredBytes<=0)throw Error('INVALID_SIZE')
  const client=await pool.connect()
  let dropped=false
  const lost=()=>{dropped=true}
  client.on('error',lost)
  try{
    const lock=await client.query('SELECT pg_try_advisory_lock(hashtextextended($1,0)) AS acquired',[datasetId])
    if(!lock.rows[0].acquired)return {status:'BUSY'} as const
    const check=async()=>{
      if(dropped)throw Error('LOCK_LOST')
      const source=await client.query('SELECT 1 FROM clinic_operational_state WHERE id=1 AND dataset_id=$1 AND recovery_epoch=$2 AND NOT recovery_review_required',[datasetId,epoch])
      if(source.rowCount!==1)throw Error('SOURCE_CHANGED')
    }
    await check()
    const target=await realpath(job.target)
    const space=await measureTarget(target,datasetId,requiredBytes)
    if(space.missing||space.freeBytes===null)throw Error('TARGET')
    const root=join(target,'daily-'+epoch)
    await mkdir(root,{recursive:true,mode:0o700})
    await directory(root)
    const date=clinicDate(Date.now())
    const entries=[]
    for(const day of (await readdir(root)).sort()){
      if(!/^\d{4}-\d{2}-\d{2}$/.test(day))continue
      if(day>date)throw Error('CLOCK_ROLLBACK')
      entries.push(await inspect(join(root,day),day,job))
    }
    const current=entries.some(entry=>entry.date===date)
    if(!current){
      if(space.freeBytes<requiredBytes)throw Error('SPACE')
      const stage=await mkdtemp(join(root,'.partial-'))
      await job.createVerifiedBase(stage)
      await inspect(stage,date,job)
      await check()
      const folder=join(root,date)
      await rename(stage,folder)
      entries.push(await inspect(folder,date,job))
    }
    const keep=entries.slice(-2)
    for(const old of entries.slice(0,-2)){
      if(old.pinned)continue
      await check()
      const fresh=await inspect(old.folder,old.date,job)
      if(fresh.pinned||fresh.id!==old.id)continue
      // Withdraw the entire pair first. Interrupted cleanup cannot expose half a generation.
      const retired=join(root,'.retired-'+randomUUID())
      await rename(old.folder,retired)
      await unlink(join(retired,old.id+'.json'))
      await unlink(join(retired,old.id+'.enc'))
      await rmdir(retired)
    }
    return {status:current?'CURRENT':'CREATED',insufficient:keep.length<2,keep} as const
  }finally{
    client.off('error',lost)
    // Dedicated connection, also releases the session lock after any exception.
    client.release(true)
  }
}
