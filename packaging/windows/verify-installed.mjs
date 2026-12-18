// Exercises the installed fixture via the authenticated packaged local host. The script refuses non-lab paths.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {fork} from 'node:child_process'
import {readFile,writeFile,rename,access} from 'node:fs/promises'
import {dirname,join,resolve,basename} from 'node:path'
import {createHash,randomBytes,randomUUID} from 'node:crypto'
import {request} from 'node:https'
import {pathToFileURL} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'

const planPath=resolve(process.argv[2])
const mode=process.argv[3]??'smoke'
assert.ok(['smoke','threshold','disk-fixture'].includes(mode))
const plan=JSON.parse(await readFile(planPath,'utf8'))
assert.equal(plan.root,dirname(planPath))
assert.match(basename(plan.root),/^pc-acceptance-[A-Za-z0-9]{6}$/)
assert.equal(plan.purpose,'ClinicFlow disposable acceptance on a designated Windows PC')
assert.equal(plan.program,join(plan.root,'program'))
const app=join(plan.program,'resources/app')
const {loadStation,protect,atomic}=await import(pathToFileURL(join(app,'scripts/windows/station.mjs')).href)
const cfg=await loadStation()
assert.equal(cfg.directory,join(plan.root,'profile'))
assert.equal(cfg.data,join(plan.root,'data'))
assert.equal(cfg.target,join(plan.root,'archive'))
const binding=JSON.parse(await readFile(join(cfg.directory,'installation.json'),'utf8'))
assert.equal(binding.program,plan.program)
assert.equal(binding.datasetId,cfg.datasetId)
const manifest=createHash('sha256').update(await readFile(join(plan.program,'release.json'))).digest('hex')
assert.equal(manifest,binding.release)
const secretFile=join(plan.root,'fixture-owner.dpapi')
const key=randomBytes(32).toString('hex')
const child=fork(join(app,'scripts/windows/host.mjs'),[],{execPath:join(app,'runtime/node/node.exe'),execArgv:[],
  cwd:plan.program,windowsHide:true,env:{SystemRoot:process.env.SystemRoot,TEMP:process.env.TEMP,TMP:process.env.TMP,
    APPDATA:process.env.APPDATA,LOCALAPPDATA:process.env.LOCALAPPDATA,USERPROFILE:process.env.USERPROFILE,
    CLINICFLOW_LAUNCH_KEY:key,CLINICFLOW_UNCLEAN:'0'},stdio:['ignore','ignore','ignore','ipc']})
const closed=once(child,'exit')
let fingerprint,origin,cookie='',csrf=''
const api=(route,body,method=body?'POST':'GET')=>new Promise((done,reject)=>{
  const r=request(origin+route,{agent:false,rejectUnauthorized:false,method,headers:{
    Origin:origin,'X-ClinicFlow-Launch':key,Cookie:cookie,'X-CSRF-Token':csrf,'Content-Type':'application/json',
    'Idempotency-Key':randomUUID()
  }},res=>{
    if(res.socket.getPeerCertificate().fingerprint256!==fingerprint){reject(Error('Wrong HTTPS fingerprint'));res.destroy();return}
    const values=res.headers['set-cookie']
    if(values?.length)cookie=values[0].split(';')[0]
    let text=''
    res.on('data',chunk=>text+=chunk)
    res.on('end',()=>{
      try{done({status:res.statusCode,body:text?JSON.parse(text):null})}catch{reject(Error('Unexpected fixture API response'))}
    })
  })
  r.setTimeout(10000,()=>r.destroy(Error('Fixture request timed out')))
  r.on('error',reject)
  r.end(body?JSON.stringify(body):undefined)
})
const evidence={mode,manifest,at:new Date().toISOString(),isolatedFixture:true}
let newVersion
try{
  const [message]=await Promise.race([once(child,'message',{signal:AbortSignal.timeout(35000)}),closed.then(()=>{throw Error('Installed host failed')})])
  fingerprint=message.fingerprint
  origin='https://127.0.0.1:'+message.port
  const startup=async()=> (await api('/api/v1/system/startup')).body.status
  let state=await startup()
  for(let i=0;i<15&&state==='STARTING';i++){await wait(500);state=await startup()}
  const handover='/api/v1/auth/owner/initialize'
  let owner
  if(state==='SETUP_REQUIRED'){
    owner={username:'qa_owner',displayName:'ClinicFlow lab owner',password:randomBytes(28).toString('hex')}
    const init=await api(handover,owner)
    assert.equal(init.status,200)
    assert.ok(init.body.recoveryCode)
    await writeFile(secretFile,protect(JSON.stringify(owner)),{flag:'wx'})
    evidence.firstHandover=true
  }else{
    assert.equal(state,'READY')
    owner=JSON.parse(protect(await readFile(secretFile,'utf8'),true))
  }
  assert.equal((await api(handover,owner)).status,403)
  const login=await api('/api/v1/auth/login',{username:owner.username,password:owner.password})
  assert.equal(login.status,200)
  csrf=login.body.csrfToken
  assert.equal((await api('/health/ready')).status,200)
  evidence.readyAuthenticated=true
  evidence.reinitializeRefused=true
  if(mode==='threshold'){
    const status=async()=>{const reply=await api('/api/v1/ops/status');assert.equal(reply.status,200);return reply.body}
    const patch=(s,minimumFreeGB)=>api('/api/v1/ops/backup-space-threshold',{
      minimumFreeGB,expectedBackupConfigVersion:s.version,epoch:s.epoch,reason:'Isolated installation disk threshold proof'
    },'PATCH')
    const before=await status()
    assert.ok(before.disk?.freeBytes>0&&!before.disk.missing)
    const least=Math.floor(before.disk.freeBytes/1e9)+5
    const updated=await patch(before,least)
    assert.equal(updated.status,200)
    newVersion=updated.body.version
    try{
      assert.equal(newVersion,before.version+1)
      assert.equal((await patch(before,least+1)).status,409)
      let current=await status()
      for(let i=0;i<25&&(!current.incidents.disk||current.observedAt<=before.observedAt);i++){
        await wait(1500)
        current=await status()
      }
      assert.equal(current.version,newVersion)
      assert.equal(current.space,'LOW')
      assert.ok(current.incidents.disk)
      assert.ok(current.observedAt>before.observedAt)
      evidence.schedulerDisk={startVersion:before.version,observedVersion:newVersion,space:current.space,
        actualFreeBytes:current.disk.freeBytes,requiredBytes:current.disk.requiredBytes,observedAt:current.observedAt}
    }finally{
      const current=await status()
      assert.equal((await patch(current,before.minimumFreeGB??1)).status,200)
    }
  }
  if(mode==='disk-fixture'){
    const status=async()=>{
      const reply=await api('/api/v1/ops/status')
      assert.equal(reply.status,200)
      return reply.body
    }
    const until=async predicate=>{
      for(let i=0;i<38;i++){
        const current=await status()
        if(predicate(current))return current
        await wait(1500)
      }
      throw Error('Illustrative disk condition was not sampled by the installed watcher')
    }
    const initial=await until(s=>s.disk?.freeBytes>0&&!s.disk.missing)
    assert.ok(initial.disk.freeBytes>(initial.minimumFreeGB??0)*1e9)
    const file=join(cfg.directory,'archive.json')
    const before=JSON.parse(await readFile(file,'utf8'))
    assert.equal(before.datasetId,cfg.datasetId)
    assert.equal(before.failed,false)
    const extra=initial.disk.freeBytes+20_000_000_000
    const temporary={...before,requiredBytes:extra}
    await atomic(file,temporary)
    let shortfall
    try{
      shortfall=await until(s=>s.observedAt>initial.observedAt&&s.disk?.requiredBytes===extra&&s.space==='NO_SPACE')
      assert.ok(shortfall.disk.freeBytes>(shortfall.minimumFreeGB??0)*1e9)
    }finally{
      if(JSON.stringify(JSON.parse(await readFile(file,'utf8')))===JSON.stringify(temporary))await atomic(file,before)
      else throw Error('The archive inventory was changed by another task during the fixture check')
    }
    const parked=join(plan.root,'temporarily-offline-'+randomUUID())
    await rename(cfg.target,parked)
    let lost
    try{
      lost=await until(s=>s.observedAt>shortfall.observedAt&&s.disk?.missing===true&&s.backup==='DOWN')
      await assert.rejects(access(cfg.target),{code:'ENOENT'})
    }finally{await rename(parked,cfg.target)}
    const available=await until(s=>s.observedAt>lost.observedAt&&!s.disk?.missing)
    assert.equal(available.disk.requiredBytes,before.requiredBytes)
    evidence.schedulerDiskFixture={observedFreeBytes:shortfall.disk.freeBytes,syntheticRequiredBytes:extra,
      aboveThreshold:true,insufficient:shortfall.space,missing:lost.disk.missing,returned:!available.disk.missing}
  }
  console.log(JSON.stringify(evidence))
  await writeFile(join(plan.root,'evidence-installed-'+mode+'-'+randomUUID()+'.json'),JSON.stringify(evidence,null,2),{flag:'wx'})
}finally{
  if(child.connected)child.send('stop')
  await closed
}
