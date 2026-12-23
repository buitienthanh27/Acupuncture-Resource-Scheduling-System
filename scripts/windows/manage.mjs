// Invoked from manage.ps1 in a separate, verified package. Never executes from the slot it moves.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {cp,readFile,writeFile,unlink} from 'node:fs/promises'
import {dirname,join,resolve} from 'node:path'
import {z} from 'zod'
import {root,local,distinct,atomic,read,database,system,executable,matchesSource,requireWindows11} from './station.mjs'
import {verifyRelease,inspectBinding} from './maintenance.mjs'
import {folderId} from './paths.mjs'
import {present,swapProgram,recoverProgram,parkProgram,siblings} from './release-swap.mjs'
import {createPool} from '../../dist/backend/infrastructure/database/pg-pool.js'
import {inspectArchive} from '../../dist/backend/infrastructure/repositories/identity/archive.js'
import {securePrivate} from './private-access.mjs'

const call=promisify(execFile)
const powershell=system('WindowsPowerShell/v1.0/powershell.exe')
const source=resolve(root,'../..')
const run=(program,args,timeout=120000)=>call(program,args,{windowsHide:true,timeout})
const input=z.tuple([z.enum(['upgrade','uninstall','reattach','repair']),z.string(),z.string(),z.string().regex(/^[a-f0-9]{64}$/)])

function schemaManifest(m){
  return Object.entries(m.files).filter(([file])=>file.startsWith('resources/app/src/backend/infrastructure/database/migrations/'))
    .sort(([a],[b])=>a.localeCompare(b))
}
async function state(cfg,allowClosed=true){
  const pool=createPool(database(cfg),()=>{})
  try{
    const {rows:[s]}=await pool.query(`SELECT dataset_id,recovery_epoch,board_revision,config_version,intake_gate_status,
      recovery_review_required, active_window_snapshot->>'end' AS window_end, (SELECT system_identifier::text FROM pg_control_system()) cluster,
      current_setting('listen_addresses') listeners,
      current_setting('server_version_num')::int / 10000 major,
      (SELECT count(*)::int FROM pg_tables WHERE schemaname='public') tables,
      (SELECT count(*)::int FROM resource_reservations WHERE reservation_phase='ACTUAL' AND status='ACTIVE') holds,
      (SELECT count(*)::int FROM users) accounts
      FROM clinic_operational_state WHERE id=1`)
    if(!await matchesSource(cfg,s)||s.tables!==26||s.accounts<1)throw Error('WRONG_DATABASE')
    if(allowClosed&&(s.intake_gate_status!=='PAUSED'||s.recovery_review_required||s.holds||Number(s.window_end)>Date.now()))throw Error('CLOSE_WORK_FIRST')
    return s
  }finally{await pool.end()}
}

async function manage(){
  requireWindows11()
  const [action,requestedProgram,requestedProfile,digest]=input.parse(process.argv.slice(2))
  const directory=await local(requestedProfile)
  const program=join(await local(dirname(requestedProgram)),z.string().regex(/^[^<>:"/\\|?*]+$/).parse(requestedProgram.split(/[\\/]/).at(-1)))
  const location=join(directory,'installation.json')
  const record=z.strictObject({program:z.string(),release:z.string().regex(/^[a-f0-9]{64}$/),datasetId:z.uuid()}).parse(await read(location))
  if(record.program!==program)throw Error('WRONG_PROGRAM')
  const cfg=await inspectBinding(directory,record.datasetId)
  distinct([source,program,directory,cfg.data,cfg.target])
  const cluster=await call(executable('pg_controldata'),[cfg.data],{
    windowsHide:true,timeout:8000,env:{SystemRoot:process.env.SystemRoot,LC_ALL:'C'}
  })
  const actual=cluster.stdout.match(/^Database system identifier:\s*(\d+)\s*$/m)?.[1]
  if(actual!==cfg.systemIdentifier)throw Error('WRONG_DATA_DIRECTORY')
  const ref={directory,datasetId:cfg.datasetId,systemIdentifier:cfg.systemIdentifier}
  const lock=join(directory,'maintenance.active')
  const journal=join(directory,'program-change.json')
  const status=(slot,kind)=>run(powershell,['-NoProfile','-NonInteractive','-File',join(root,'scripts/windows/registration.ps1'),
    '-Program',slot,'-Profile',directory,'-Action',kind])
  const register=()=>run(powershell,['-NoProfile','-NonInteractive','-File',join(program,'resources/app/scripts/windows/integrate.ps1'),'-Register'])
  const statusAt=async p=>JSON.parse((await status(p,'inspect')).stdout)
  const keepProgram=async ()=>{
    const os=await statusAt(program)
    if(!os.service&&os.tasks===0&&!os.startup)await register()
    else await status(program,'resume')
  }
  const installedRef=join(program,'resources/app/station.ref')
  if(action==='repair'){
    const active=await read(lock)
    if(!['upgrade','uninstall','reattach'].includes(active.action)||!Number.isSafeInteger(active.at)){
      throw Error('INVALID_MAINTENANCE_MARKER')
    }
    if(!await present(journal)){
      // The process can stop before the first rename, for example while staging a new package.
      // Confirm the old slot and restore its registration instead of requiring a swap journal.
      if(await present(program)){
        await verifyRelease(program,record.release,{installed:true})
        await keepProgram()
        await state(cfg,false)
      }else if(active.action==='upgrade'){
        throw Error('PROGRAM_MISSING')
      }
      await unlink(lock)
      return
    }
    const change=await read(journal)
    // An interrupted transaction may leave the current slot empty.
    if(await present(program))await status(program,'suspend')
    await recoverProgram(cfg,program,async old=>{
      if(old){
        await verifyRelease(program,change.priorRelease??record.release,{installed:true})
        await keepProgram()
        await state(cfg)
        if(change.priorRelease)await atomic(location,{...record,release:change.priorRelease})
      }
    })
    if(await present(lock))await unlink(lock)
    return
  }

  const newManifest=await verifyRelease(source,digest)
  if(await present(journal))throw Error('REPAIR_REQUIRED')
  const exists=await present(program)
  if(exists===(action==='reattach'))throw Error('WRONG_LIFECYCLE_STATE')
  if(exists){
    const os=await statusAt(program)
    if(os.appRunning||!os.service||os.tasks<2||!os.startup)throw Error('STATION_BUSY_OR_INCOMPLETE')
    if(JSON.stringify(await read(installedRef))!==JSON.stringify(ref))throw Error('WRONG_STATION_REF')
    const current=await verifyRelease(program,record.release,{installed:true})
    if(action==='upgrade'&&JSON.stringify(schemaManifest(current))!==JSON.stringify(schemaManifest(newManifest))){
      throw Error('NO_APPROVED_MIGRATION_PATH')
    }
  }else if(digest!==record.release)throw Error('REATTACH_SAME_RELEASE_FIRST')

  await writeFile(lock,JSON.stringify({action,at:Date.now()}),{flag:'wx',flush:true})
  let paused=false
  try{
    if(exists){
      const current=await state(cfg)
      const from=Date.now()
      const app=join(program,'resources/app')
      await run(join(app,'runtime/node/node.exe'),[join(app,'scripts/windows/daily-task.mjs'),'before-update'],240000)
      const inventory=await read(join(directory,'archive.json'))
      const backup=inventory.generations.find(g=>g.completedAt>=from&&g.verifiedAt>=from)
      if(inventory.failed||!backup)throw Error('BACKUP_RECEIPT_MISSING')
      const {m}=await inspectArchive(join(cfg.target,backup.id+'.json'),cfg.datasetId)
      if(m.epoch!==current.recovery_epoch||m.format!=='CLINICFLOW-BASE-1')throw Error('BACKUP_RECEIPT_MISMATCH')
      const again=await state(cfg)
      if(JSON.stringify(again)!==JSON.stringify(current)||(await statusAt(program)).appRunning||
        (await inspectBinding(directory,record.datasetId)).targetKey!==cfg.targetKey)throw Error('SOURCE_CHANGED')
      // Receipt from this execution only. The staged copy never writes or migrates PostgreSQL.
      await atomic(join(directory,'maintenance-proof.json'),{release:record.release,datasetId:cfg.datasetId,
        cutoff:from,epoch:m.epoch,manifest:m.id,sha256:m.sha256})
      paused=true
      await status(program,action==='uninstall'?'remove':'suspend')
    }
    if(action==='uninstall'){
      await parkProgram(cfg,program,()=>{},record.release)
      return
    }
    await securePrivate(directory,{migrate:true})
    const op=siblings(program)
    await cp(source,op.staged,{recursive:true,errorOnExist:true,force:false})
    await verifyRelease(op.staged,digest)
    await writeFile(join(op.staged,'resources/app/station.ref'),JSON.stringify(ref),{flag:'wx',flush:true})
    const {stdout}=await run(system('icacls.exe'),[op.staged,'/grant','*S-1-5-19:(OI)(CI)RX'])
    if(!stdout)throw Error('PROGRAM_ACCESS')
    await swapProgram(cfg,program,op,folderId(op.staged),async()=>{
      await keepProgram()
      await state(cfg)
      await atomic(location,{...record,release:digest})
    },undefined,record.release)
    paused=false
  }catch(error){
    // If a window could be launched against the interrupted slot, keep the disk marker active.
    if(paused&&!await present(journal)&&await present(program))await keepProgram().catch(()=>{})
    throw error
  }finally{
    if(!await present(journal))await unlink(lock)
  }
}
manage().then(()=>console.log('Station maintenance completed. Data and backups retained.')).catch(error=>{
  console.error('Station maintenance stopped.',/^[A-Z_]+$/.test(error.message)?error.message:'Check the station, backup receipt and Windows registration.')
  process.exitCode=1
})
