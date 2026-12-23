// Runs a generated release in three fresh directories. Never registers a task, service or startup shortcut.
import {join,relative,isAbsolute,sep} from 'node:path'
import {tmpdir} from 'node:os'
import {cp,readFile,mkdir,writeFile,access,rename,readdir,unlink,mkdtemp,realpath} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {fork,execFile} from 'node:child_process'
import {setTimeout as pause} from 'node:timers/promises'
import {once} from 'node:events'
import {promisify} from 'node:util'
import {Pool} from 'pg'
import {createServer} from 'node:net'
import {generateKeyPairSync,randomUUID,randomBytes} from 'node:crypto'
import {request} from 'node:https'
import assert from 'node:assert/strict'
const provider=process.argv[2]
if(process.argv.length>3||provider&&!['--cloud-loopback','--cloud-live'].includes(provider))throw Error('Usage: test:release [--cloud-loopback|--cloud-live]')
const cloudDrill=provider?await import('./pitr-cloud-drill.mjs'):null
const credentials=provider==='--cloud-live'?await cloudDrill.readLiveCloudCredential():null
const {target:original,digest}=JSON.parse(await readFile('tmp/release9.json','utf8'))
assert.ok(original.startsWith(join(process.cwd(),'tmp','win64-')))
const outside=await realpath(tmpdir())
const location=relative(await realpath(process.cwd()),outside)
assert.ok(isAbsolute(location)||location==='..'||location.startsWith('..'+sep),'Windows TEMP must be outside the repository')
const scratch=await mkdtemp(join(outside,'clinicflow-release-'))
const target=join(scratch,'program')
await cp(original,target,{recursive:true,errorOnExist:true,force:false})
const app=join(target,'resources','app')
const load=name=>import(pathToFileURL(join(app,'scripts','windows',name+'.mjs')).href)
const {verifyRelease,inspectExisting}=await load('maintenance')
const {control,preflight}=await load('provision')
const {loadStation,read,pin,protect,atomic,system,executable,matchesSource}=await load('station')
const node=join(app,'runtime','node','node.exe')
const task=async(mode)=>promisify(execFile)(node,[join(app,'scripts','windows','daily-task.mjs'),mode,'--once'],
  {windowsHide:true,timeout:150000,cwd:target,env:{SystemRoot:process.env.SystemRoot,TEMP:process.env.TEMP,TMP:process.env.TMP,APPDATA:process.env.APPDATA,USERPROFILE:process.env.USERPROFILE,LOCALAPPDATA:process.env.LOCALAPPDATA}})
const fixture=join(scratch,'station')
const socket=createServer()
await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve))
const port=socket.address().port
await new Promise(resolve=>socket.close(resolve))
const dirs=['profile','data','archive'].map(d=>join(fixture,d))
for(const dir of dirs)await mkdir(dir,{recursive:true})
const [directory,data,backup]=dirs
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:3072})
const publicPem=publicKey.export({type:'spki',format:'pem'}).toString()
const input={directory,data,target:backup,port,publicPem,expected:[{start:0,end:1440}]}
let running=false,host,origin,fingerprint,cookie='',csrf=''
const key=randomBytes(32).toString('hex')
async function open(unclean){
  host=fork(join(app,'scripts','windows','host.mjs'),[],{cwd:target,execPath:node,execArgv:[],windowsHide:true,
    stdio:['ignore','ignore','inherit','ipc'],env:{SystemRoot:process.env.SystemRoot,TEMP:process.env.TEMP,TMP:process.env.TMP,USERPROFILE:process.env.USERPROFILE,APPDATA:process.env.APPDATA,LOCALAPPDATA:process.env.LOCALAPPDATA,
    CLINICFLOW_LAUNCH_KEY:key,CLINICFLOW_UNCLEAN:unclean?'1':'0'}})
  const [ready]=await Promise.race([once(host,'message'),once(host,'exit').then(()=>{throw Error('Host failed')})])
  origin='https://127.0.0.1:'+ready.port
  fingerprint=ready.fingerprint
}
async function stop(){
  if(host?.connected){
    const exited=once(host,'exit')
    host.send('stop')
    await exited
  }
  host=null
}
function call(url,body,proof=key){
  return new Promise((resolve,reject)=>{
    const r=request(origin+url,{agent:false,rejectUnauthorized:false,method:body?'POST':'GET',headers:{Origin:origin,'X-ClinicFlow-Launch':proof,Cookie:cookie,'X-CSRF-Token':csrf,'Content-Type':'application/json'}},res=>{
      if(res.socket.getPeerCertificate().fingerprint256!==fingerprint){reject(Error('CERT'));res.destroy();return}
      if(res.headers['set-cookie'])cookie=res.headers['set-cookie'][0].split(';')[0]
      let text=''
      res.on('data',p=>text+=p)
      res.on('end',()=>resolve({status:res.statusCode,body:JSON.parse(text)}))
    })
    r.on('error',reject)
    r.end(body?JSON.stringify(body):undefined)
  })
}
try{
  const {historyTemplate,readHistoryWorkbook}=await import(pathToFileURL(join(app,'dist/backend/infrastructure/excel/history-workbook.js')))
  assert.deepEqual(await readHistoryWorkbook(await historyTemplate()),[])
  await access(join(app,'node_modules','fflate','package.json'))
  console.log('PASS runtime dependency and Excel template from a payload outside the repository',digest)
  await assert.rejects(verifyRelease(target,'0'.repeat(64)),/MANIFEST/)
  await assert.rejects(preflight({...input,target:data}),/OVERLAPPING/)
  await assert.rejects(preflight({...input,target:join(fixture,'disconnected')}),/ENOENT/)
  await assert.rejects(preflight({...input,requiredBytes:Number.MAX_SAFE_INTEGER}),/INSUFFICIENT/)
  await writeFile(join(data,'existing'),'x')
  await assert.rejects(preflight(input),/NOT_EMPTY/)
  await rename(join(data,'existing'),join(fixture,'existing'))
  console.log('PASS release checksums, overlap, insufficient space and existing paths')
  const publicKeyFile=join(fixture,'public.pem')
  const file=join(fixture,'setup.json')
  await writeFile(publicKeyFile,publicPem)
  await writeFile(file,JSON.stringify({...input,publicPem:undefined,publicKeyFile,requiredBytes:600000000,
    attemptsPerMinute:30,failureLimit:5,cooldownMs:60000}))
  const scripts=join(app,'scripts','windows')
  const ps=system('WindowsPowerShell/v1.0/powershell.exe')
  const unsupported=join(fixture,'unsupported-windows.mjs')
  await writeFile(unsupported,"import os from 'node:os'\nimport {syncBuiltinESMExports} from 'node:module'\nos.release=()=> '10.0.19045'\nsyncBuiltinESMExports()\n")
  const programOnUnsupported=join(fixture,'unsupported-program')
  await assert.rejects(promisify(execFile)(node,['--import',pathToFileURL(unsupported).href,join(scripts,'fresh.mjs'),
    'stage',programOnUnsupported,file,digest],{windowsHide:true,timeout:90000}),
  error=>error?.code===1&&/\bPLATFORM\b/.test(error.stderr??''))
  await assert.rejects(access(programOnUnsupported),{code:'ENOENT'})
  assert.deepEqual(await readdir(data),[])
  console.log('PASS simulated unsupported Windows is refused before the first install write')
  await promisify(execFile)(ps,['-NoProfile','-NonInteractive','-File',join(scripts,'setup.ps1'),'-Action','Check',
    '-ProfileFile',file,'-ManifestHash',digest],{windowsHide:true,timeout:240000})
  assert.equal(await access(join(data,'PG_VERSION')).then(()=>true,()=>false),false)
  const lock=join(target,'provision.lock')
  await writeFile(lock,'fixture',{flag:'wx'})
  try{
    await assert.rejects(promisify(execFile)(node,[join(app,'scripts/windows/install.mjs'),'initialize',file,digest],{windowsHide:true}))
    assert.equal(await readFile(lock,'utf8'),'fixture')
  }finally{await unlink(lock)}
  const denied=join(fixture,'denied')
  await mkdir(denied)
  const who=(await promisify(execFile)(system('whoami.exe'),['/user','/fo','csv','/nh'],{windowsHide:true})).stdout.match(/S-1-5-[0-9-]+/)[0]
  const acl=(...args)=>promisify(execFile)(system('icacls.exe'),[denied,...args],{windowsHide:true})
  await acl('/deny','*'+who+':(OI)(CI)W')
  try{await assert.rejects(preflight({...input,target:denied}),/EACCES|EPERM/)}
  finally{await acl('/remove:d','*'+who)}
  console.log('PASS offline setup Check creates no data, duplicate setup blocked, missing and write-denied paths rejected')
  await promisify(execFile)(node,[join(app,'scripts/windows/install.mjs'),'initialize',file,digest],{windowsHide:true,timeout:240000})
  const cfg=await loadStation()
  const installed=await read(join(directory,'installation.json'))
  assert.deepEqual(installed,{program:target,release:digest,datasetId:cfg.datasetId})
  await assert.rejects(preflight(input),/STATION_EXISTS/)
  await inspectExisting()
  const moved=join(fixture,'replaced')
  await rename(backup,moved)
  await mkdir(backup)
  await writeFile(join(backup,'dataset.id'),cfg.datasetId)
  await assert.rejects(inspectExisting(),/BACKUP_DESTINATION/)
  await rename(backup,join(fixture,'incorrect'))
  await rename(moved,backup)
  await inspectExisting()
  console.log('PASS physical folder identity even with matching dataset marker')
  console.log('PASS provision private Windows PG18, extensions, migrations and binding')
  await promisify(execFile)(system('WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-File',
    join(app,'scripts','windows','integrate.ps1')],{windowsHide:true})
  await control(data,'start',join(directory,'running.log'));running=true
  await open(false)
  const startup='/api/v1/system/startup'
  assert.equal((await call(startup)).body.status,'SETUP_REQUIRED')
  const owner={username:'owner_test',displayName:'Test',password:randomUUID()}
  const endpoint='/api/v1/auth/owner/initialize'
  assert.equal((await call(endpoint,owner,'')).status,403)
  const init=await call(endpoint,owner)
  assert.equal(init.status,200)
  assert.ok(init.body.recoveryCode)
  assert.equal((await call(endpoint,owner)).status,403)
  await stop()
  await open(true)
  assert.equal((await call(startup)).body.status,'READY')
  assert.equal((await call('/health/ready')).status,200)
  assert.equal((await call('/api/v1/auth/login',{username:owner.username,password:owner.password})).status,200)
  console.log('PASS handover requires launch proof, exactly once, lost-response retry, restart, sign-in and health')
  const identity={dataset_id:cfg.datasetId,cluster:cfg.systemIdentifier,listeners:'127.0.0.1',major:18}
  assert.equal(await matchesSource(cfg,identity),true)
  const copiedLock=join(fixture,'wrong-listener')
  await mkdir(copiedLock)
  const [pid,,startSeconds]= (await readFile(join(data,'postmaster.pid'),'utf8')).split(/\r?\n/)
  await writeFile(join(copiedLock,'postmaster.pid'),[String(Number(pid)+1),copiedLock,startSeconds,cfg.port].join('\n'))
  assert.equal(await matchesSource({...cfg,data:copiedLock},identity),false)
  console.log('PASS the loopback listener PID matches the bound directory, a different PID is rejected')
  await assert.rejects(task('before-update'))
  await stop()
  await control(data,'stop');running=false
  const delayed=task('daily').then(()=>null,error=>error)
  const backupStart=join(directory,'backup-start.json')
  let waiting=false
  for(let attempt=0;attempt<50;attempt++){
    const snapshot=await read(backupStart).catch(()=>null)
    if(snapshot?.status==='WAITING'){waiting=true;break}
    await pause(150)
  }
  assert.ok(waiting,'The backup must wait while PostgreSQL is down')
  assert.equal(await presentArchive(),false)
  await control(data,'start',join(directory,'running.log'));running=true
  const delayedError=await delayed
  if(delayedError)throw delayedError
  await task('daily')
  async function presentArchive(){return access(join(directory,'archive.json')).then(()=>true,()=>false)}
  assert.equal((await read(join(directory,'archive.json'))).generations.length,1)
  await task('before-update')
  assert.deepEqual(Object.keys(await read(join(directory,'private','task.json'))),['secret'])
  const maintenance=await read(join(directory,'private','admin','maintenance.json'))
  const connection={user:'cf_provision',password:protect(maintenance.maintenance,true,true),host:'127.0.0.1',database:'clinicflow',port}
  const admin=new Pool(connection)
  let targetTime
  try{
    assert.equal((await admin.query("SELECT auto_resume_required FROM clinic_operational_state")).rows[0].auto_resume_required,true)
    await admin.query("INSERT INTO beds(id,code,display_name,station_kind) VALUES (gen_random_uuid(),'FIRST','Test','TREATMENT_BED')")
    const actor=(await admin.query('SELECT id FROM users LIMIT 1')).rows[0].id
    const now=Date.now(), shift='2026-12-18/TEST'
    await admin.query("UPDATE clinic_operational_state SET board_revision=50,intake_gate_status='OPEN',active_window_key=$1,active_window_snapshot=$2",
      [shift,{key:shift,start:now-60000,end:now+3600000,cutoff:now+2400000,calendarVersion:1,openedAt:now-1000,openedBy:actor}])
    await admin.query('SELECT pg_sleep(0.02)')
    targetTime=(await admin.query('SELECT clock_timestamp() AS t')).rows[0].t
    await admin.query('SELECT pg_sleep(0.2)')
    await admin.query("INSERT INTO beds(id,code,display_name,station_kind) VALUES (gen_random_uuid(),'SECOND','Test','TREATMENT_BED')")
    await admin.query("UPDATE clinic_operational_state SET board_revision=900")
    await admin.query('SELECT pg_switch_wal()')
    for(let attempt=0;attempt<60;attempt++){
      if((await admin.query("SELECT count(*)::int AS n FROM pg_ls_dir('pg_wal/archive_status') f WHERE f LIKE '%.ready'")).rows[0].n===0)break
      await pause(500)
    }
  }finally{await admin.end()}
  const inventory=await read(join(directory,'archive.json'))
  assert.equal(inventory.generations.length,2)
  const names=(await readdir(backup)).filter(f=>f.endsWith('.json'))
  const entries=await Promise.all(names.map(f=>read(join(backup,f))))
  assert.ok(entries.some(m=>m.source&&m.format==='CLINICFLOW-WAL-1'))
  await task('watch')
  const sample=await read(join(directory,'status.json'))
  assert.equal(sample.postgres,'UP')
  assert.equal(sample.disk.missing,false)
  console.log('PASS nightly generation, same-day replay, disk and independent monitor with Electron closed')
  await atomic(join(directory,'desk.json'),{...cfg,data:join(fixture,'incorrect')})
  try{
    await open(false)
    assert.equal((await call('/health/ready')).status,503)
    await stop()
    await assert.rejects(task('daily'))
    assert.equal((await read(join(directory,'backup-start.json'))).status,'FAILED')
    assert.deepEqual(await read(join(directory,'archive.json')),inventory)
  }finally{
    await stop()
    await atomic(join(directory,'desk.json'),cfg)
  }
  console.log('PASS bound dataset and system identifier still reject the wrong physical data directory')
  await control(data,'stop');running=false
  if(process.env.CLINICFLOW_TEST_MAINTENANCE==='1'){
    await verifyProgramLifecycle(cfg,entryProof(entries),owner)
  }
  if(cloudDrill){
    const run=await cloudDrill.verifyCloudPitrTransport({load,cfg,entries,fixture,credentials})
    const results=await restoreDrill({cfg,connection,targetTime,entries,owner,archiveDir:run.downloaded,
      began:run.proof.downloadStartedAt})
    await atomic(run.evidence,{...run.proof,...results,phase:'READY_AFTER_RECONCILIATION',packageManifestSha256:digest})
    console.log('PASS Cloudinary transfer and isolated PostgreSQL PITR',run.proof.provider,'proof',run.evidence)
  }else if(process.env.CLINICFLOW_TEST_RESTORE==='1')await restoreDrill({cfg,connection,targetTime,entries,owner})
  const marker=await read(pin)
  await writeFile(pin,JSON.stringify({...marker,datasetId:randomUUID()}))
  await assert.rejects(loadStation(),/WRONG_INSTALLATION/)
  await writeFile(pin,JSON.stringify(marker))
  await access(join(data,'PG_VERSION'))
  const desk=join(directory,'desk.json'),missing=join(directory,'desk.unavailable')
  await rename(desk,missing)
  try{await assert.rejects(loadStation(),/ENOENT/)}finally{await rename(missing,desk)}
  console.log('PASS wrong dataset and missing configuration blocked without writing')
}finally{
  await stop()
  if(running)await control(data,'stop')
}

function entryProof(entries){
  return entries.filter(m=>m.format==='CLINICFLOW-BASE-1').map(m=>({id:m.id,sha256:m.sha256}))
}
async function verifyProgramLifecycle(cfg,proof,owner){
  const {parkProgram,swapProgram,recoverProgram,siblings}=await load('release-swap')
  const {folderId,digest:fileDigest}=await load('paths')
  const op=siblings(target)
  await cp(original,op.staged,{recursive:true,errorOnExist:true,force:false})
  await verifyRelease(op.staged,digest)
  const ref=await read(pin)
  await writeFile(join(op.staged,'resources/app/station.ref'),JSON.stringify(ref),{flag:'wx'})
  const before=await fileDigest(join(directory,'desk.json'))
  await assert.rejects(swapProgram(cfg,target,op,folderId(op.staged),()=>{},step=>{
    if(step==='candidate-in-slot')throw Error('POWER_CUT')
  }),/POWER_CUT/)
  await recoverProgram(cfg,target,async old=>{
    assert.ok(old)
    await verifyRelease(target,digest,{installed:true})
  })
  const parked=await parkProgram(cfg,target,()=>{})
  assert.equal(await access(target).then(()=>true,()=>false),false)
  const parkedHost=await import(pathToFileURL(join(parked,'resources/app/scripts/windows/station.mjs')).href)
  await assert.rejects(parkedHost.station({key,unclean:false}),/WRONG_PROGRAM/)
  const reattach=siblings(target)
  await rename(parked,reattach.staged)
  await swapProgram(cfg,target,reattach,folderId(reattach.staged),()=>{})
  assert.equal(await fileDigest(join(directory,'desk.json')),before)
  for(const item of proof)assert.equal(await fileDigest(join(backup,item.id+'.enc')),item.sha256)
  await control(data,'start',join(directory,'reattached.log'));running=true
  try{
    cookie='';csrf=''
    await open(false)
    assert.equal((await call('/api/v1/system/startup')).body.status,'READY')
    assert.equal((await call('/api/v1/auth/login',{username:owner.username,password:owner.password})).status,200)
    assert.equal((await call('/api/v1/auth/owner/initialize',owner)).status,403)
    const saved=await read(join(directory,'private','admin','maintenance.json'))
    const pool=new Pool({host:'127.0.0.1',port,user:'cf_provision',database:'clinicflow',
      password:protect(saved.maintenance,true,true)})
    try{
      const stats=(await pool.query(`SELECT (SELECT count(*)::int FROM audit_logs) AS audit,
        (SELECT count(*)::int FROM beds WHERE code IN ('FIRST','SECOND')) AS retained,
        (SELECT count(*)::int FROM user_roles WHERE role_code='OWNER') AS owners`)).rows[0]
      assert.equal(stats.owners,1)
      assert.equal(stats.retained,2)
      assert.ok(stats.audit>0)
    }finally{await pool.end()}
  }finally{
    await stop()
    await control(data,'stop');running=false
  }
  console.log('PASS installed payload rollback, parked program denied, reattach with original Owner and unchanged encrypted generations')
}

async function restoreDrill({cfg,connection,targetTime,entries,owner,archiveDir=backup,began=Date.now()}){
  const dir=join(fixture,'restore-stage')
  const later=join(fixture,'later')
  const rejected=join(fixture,'bad-key')
  await mkdir(dir);await mkdir(later);await mkdir(rejected)
  const {prepareRestore}=await load('restore-stage')
  const {digest}=await load('paths')
  const bases=entries.filter(m=>m.format==='CLINICFLOW-BASE-1').sort((a,b)=>a.at-b.at)
  assert.equal(bases.length,2)
  const base=bases[0]
  const file=m=>join(archiveDir,m.id+'.json')
  assert.ok(base)
  const entry=async meta=>({manifest:file(meta),sha256:await digest(file(meta))})
  const expected=await entry(base)
  await assert.rejects(prepareRestore({destination:rejected,datasetId:cfg.datasetId,base:expected,wal:[]},Buffer.alloc(0)))
  await assert.rejects(access(join(rejected,'staged.json')))
  const waitStart=Date.now()
  await pause(250) // The acceptance fixture supplies a synthetic key after a simulated wait.
  const simulatedOwnerKeyWaitMs=Date.now()-waitStart
  const keyBytes=Buffer.from(privateKey.export({type:'pkcs8',format:'pem'}))
  let started=false
  let restoredPath
  try{
    assert.equal(bases[0].keyRef,bases[1].keyRef)
    assert.equal(bases[0].keyRef.length,64)
    await prepareRestore({destination:later,datasetId:cfg.datasetId,base:await entry(bases[1]),wal:[]},keyBytes)
    const parts=await Promise.all(entries.filter(x=>x.source).map(entry))
    parts.push(parts[0]) // The same WAL may be archived again after an interrupted publication.
    const {data:restored,wal}=await prepareRestore({destination:dir,datasetId:cfg.datasetId,base:expected,wal:parts},keyBytes)
    restoredPath=restored
    keyBytes.fill(0)
    const restore=join(restored,'postgresql.auto.conf')
    const source=wal.replaceAll('\\','\\\\')
    await writeFile(restore,`listen_addresses='127.0.0.1'
port=${port}
archive_mode=off
hot_standby=off
restore_command='copy /B /Y "${source}\\\\%f" "%p" >NUL'
recovery_target_time='${targetTime.toISOString().replace('T',' ').replace('Z','+00')}'
recovery_target_action='promote'
`)
    await writeFile(join(restored,'recovery.signal'),'')
    await control(restored,'start',join(directory,'restore.log'));started=true
    const challenge=new Pool({...connection,user:'clinic_runtime',password:randomUUID()})
    let promoted=false
    try{
      for(let n=0;n<80;n++){
        try{await challenge.query('SELECT 1');throw Error('Recovery accepted invalid credentials')}
        catch(error){
          // hot_standby=off, so SCRAM rejection proves the isolated server has left recovery.
          if(error.code==='28P01'){promoted=true;break}
          if(!['57P03','ECONNREFUSED'].includes(error.code))throw error
        }
        await pause(250)
      }
    }finally{await challenge.end()}
    assert.ok(promoted,'Recovery did not promote to the selected point')
    const {rekeyStagedRecovery}=await load('rekey-staged')
    const binding={stage:dir,datasetId:cfg.datasetId,systemIdentifier:cfg.systemIdentifier}
    await assert.rejects(rekeyStagedRecovery(binding),/STOP_RECOVERY_CLUSTER_FIRST/)
    await control(restored,'stop');started=false
    const rebound=await rekeyStagedRecovery(binding)
    await control(restored,'start',join(directory,'restore.log'));started=true
    const oldCredential=new Pool(connection)
    try{await assert.rejects(oldCredential.query('SELECT 1'),{code:'28P01'})}
    finally{await oldCredential.end()}
    const restoredPool=new Pool({...connection,password:rebound.maintenance})
    try{
      const q=async sql=>(await restoredPool.query(sql)).rows[0]
      assert.equal((await q("SELECT count(*)::int n FROM pg_tables WHERE schemaname='public'")).n,26)
      assert.deepEqual((await restoredPool.query("SELECT code FROM beds ORDER BY code")).rows,[{code:'FIRST'}])
      assert.ok((await q("SELECT count(*)::int n FROM audit_logs")).n>0)
      assert.ok((await q("SELECT count(*)::int n FROM pg_constraint WHERE contype='x' AND convalidated")).n>0)
      const oldState=await q("SELECT board_revision,intake_gate_status FROM clinic_operational_state")
      assert.equal(Number(oldState.board_revision),50)
      assert.equal(oldState.intake_gate_status,'OPEN')
      assert.equal((await q('SELECT pg_is_in_recovery() AS r')).r,false)
    }finally{await restoredPool.end()}
    const restoreEpoch=randomUUID()
    await atomic(join(directory,'restore.json'),{datasetId:cfg.datasetId,epoch:restoreEpoch,startedAt:began,point:targetTime.valueOf()})
    await atomic(join(directory,'desk.json'),{...cfg,data:restored,secret:protect(rebound.runtime)})
    await atomic(join(directory,'private','task.json'),{secret:protect(rebound.backup,false,true)})
    await atomic(join(directory,'private','admin','maintenance.json'),{maintenance:protect(rebound.maintenance,false,true)})
    await open(true)
    const startup='/api/v1/system/startup'
    assert.equal((await call(startup)).body.status,'RECOVERY_REQUIRED')
    assert.equal((await call('/health/ready')).status,503)
    assert.equal((await call('/api/v1/auth/me')).status,401)
    const login=await call('/api/v1/auth/login',{username:owner.username,password:owner.password})
    assert.equal(login.body.recovery,true)
    csrf=login.body.csrfToken
    const review='/api/v1/ops/recovery'
    const current=async()=> (await call(review)).body
    const proof=v=>({version:v.version,epoch:restoreEpoch,reason:'Test recovery'})
    const before=await current()
    assert.equal((await call(review+'/release',proof(before))).status,409)
    for(const row of before.rows){
      const resp=await call(review+'/reconcile',{...proof(await current()),item:{key:row.key,match:true,evidence:'Fixture compared'}})
      assert.equal(resp.status,200)
    }
    const release=await call(review+'/release',proof(await current()))
    assert.equal(release.status,200)
    assert.equal((await call('/health/ready')).status,200)
    assert.equal((await call(startup)).body.status,'READY')
    const readyAt=Date.now()
    assert.equal((await read(join(directory,'monitor.json'))).epoch,restoreEpoch)
    await stop()
    await task('daily')
    const recoveredArchive=await read(join(directory,'archive.json'))
    assert.equal(recoveredArchive.epoch,restoreEpoch)
    assert.equal(recoveredArchive.failed,false)
    assert.equal(recoveredArchive.generations.length,1)
    const result={selectedPoint:targetTime.valueOf(),selectedPointAgeMs:began-targetTime.valueOf(),
      simulatedOwnerKeyWaitMs,readyAfterReviewMs:readyAt-began,oldPostgresCredentialRejected:true,newEpochBackupMs:Date.now()-readyAt,verifiedTables:26}
    console.log('PASS Windows isolated PITR 26 tables, constraints, audit, revision rollback, 503, session revoke, review and readiness',result)
    return result
  }finally{
    keyBytes.fill(0)
    await stop()
    if(started)await control(restoredPath,'stop')
  }
}
