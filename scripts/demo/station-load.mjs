// NFR-05 local probe on the throwaway restore drill only. No real station or patient data.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {cpus,totalmem,platform,release} from 'node:os'
import {setTimeout as delay} from 'node:timers/promises'
import {Pool} from 'pg'
import {call,certificates,hostConfig} from '../../tests/web-certificates.ts'
import {composeWebAccess} from '../../dist/backend/bootstrap/web-access.js'
import {startWebHost} from '../../dist/backend/bootstrap/web-host.js'
import {secrets} from '../../dist/backend/infrastructure/security/argon.js'
import {PgUnitOfWork} from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import {openStream} from './renew-station.mjs'

const positions=[['reception','RECEPTION'],['dispatch','DISPATCH'],['doctor','DOCTOR'],
  ['guide','GUIDE'],['tech','TECHNICIAN'],['records','RECORDS']]

export async function stationLoad(db,password,backup,record){
  const {datasetId}=db
  const tls=await certificates()
  const runtime=new Pool(db.restricted.db)
  const web=composeWebAccess(new PgUnitOfWork(runtime),{...hostConfig,datasetId},
    {failureLimit:5,cooldownMs:60000,attemptsPerMinute:20})
  const stations=[]
  const base={'X-ClinicFlow-Dataset':datasetId,'X-ClinicFlow-Protocol':'1'}
  const host=await startWebHost(hostConfig,tls.server,web.app)
  const admin=secrets.digest(randomUUID())
  const api=(s,path,body)=>call(host.port,s.peer,'/api/v1/'+path,{...base,...s.headers},body)
  try{
    await db.pool.query(`INSERT INTO user_sessions(id,recovery_epoch,user_id,token_sha256,expires_at)
      SELECT uuidv4(),$1,id,$2,clock_timestamp()+interval '1 hour' FROM users WHERE username='owner'`,[db.epoch,admin])
    for(let i=0;i<20;i++){
      const [username,position]=positions[i%positions.length]
      const peer=await tls.issue('station-'+i+'.test')
      await web.administration.register.execute(admin,peer.fingerprint,Date.now()+3600000)
      const login=await api({peer},'auth/login',{username,password,position})
      assert.equal(login.status,200)
      const Cookie=login.headers['set-cookie'][0].split(';')[0]
      const stream=await openStream(host.port,peer,datasetId,Cookie,tls.server.fingerprint)
      stream.resume()
      stations.push({peer,position,stream,headers:{Cookie,'X-CSRF-Token':JSON.parse(login.text).csrfToken}})
    }
    assert.equal(new Set(stations.map(s=>s.headers.Cookie)).size,20)
    console.info('8.11/12 · 20 HTTPS sessions + SSE, six positions',platform(),release(),cpus()[0].model,
      cpus().length,'threads',Math.round(totalmem()/2**30),'GiB',process.version)
    async function batch(label,repeat){
      const ms=[]
      let errors=0,peak=0,round=0
      do{
        const values=await Promise.allSettled(stations.map(async s=>{
          const before=performance.now()
          const work=await api(s,'worklist')
          assert.equal(work.status,200)
          assert.equal(JSON.parse(work.text).position,s.position)
          assert.equal(work.headers['cache-control'],'no-store')
          assert.equal(s.stream.destroyed,false)
          ms.push(performance.now()-before)
        }))
        errors+=values.filter(v=>v.status==='rejected').length
        peak=Math.max(peak,process.memoryUsage.rss())
        round++
        if(errors||!repeat(round))break
        await delay(100)
      }while(true)
      ms.sort((a,b)=>a-b)
      record?.('station/'+(label==='backup job'?'backup':label)+'/worklist',ms)
      const percentile=q=>Math.round(ms[Math.ceil(q*ms.length)-1])
      console.info('8.12',label,{ok:ms.length,errors,p50ms:percentile(.5),p95ms:percentile(.95),nodeRssMiB:Math.ceil(peak/2**20)})
      assert.equal(errors,0)
      assert.equal(ms.length,stations.length*round)
    }
    await batch('first',()=>false)
    await batch('repeat',n=>n<6)
    let pending=true
    const both=await Promise.allSettled([
      backup().finally(()=>{pending=false}),
      batch('backup job',n=>pending&&n<30)
    ])
    for(const value of both)if(value.status==='rejected')throw value.reason
    assert.equal(both[0].value.status,'CREATED')
    const [first,...others]=stations
    const ended=once(first.stream,'end',{signal:AbortSignal.timeout(6000)})
    const before=performance.now()
    await Promise.all([web.administration.revoke.execute(admin,first.peer.fingerprint),ended])
    const elapsed=performance.now()-before
    record?.('station/revoke/stream',[elapsed])
    const blocked=await api(first,'worklist')
    assert.equal(blocked.status,403)
    assert.doesNotMatch(blocked.text,/CF7-/)
    for(const s of others){
      const result=await api(s,'worklist')
      assert.equal(result.status,200)
      assert.equal(JSON.parse(result.text).position,s.position)
      assert.equal(s.stream.destroyed,false)
      assert.equal((await api(s,'auth/logout',{})).status,204)
    }
    console.info('8.11 · one revoked, 19 still authorized, stream termination including transaction, ms',Math.round(elapsed))
  }finally{
    for(const s of stations)s.stream.destroy()
    web.events.close()
    await host.close()
    await runtime.end()
  }
}
