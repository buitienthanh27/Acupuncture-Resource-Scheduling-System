// Exercise a new server identity without installing a root or trusting insecure HTTPS.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {request} from 'node:https'
import {call,hostConfig} from '../../tests/web-certificates.ts'
import {composeWebAccess} from '../../dist/backend/bootstrap/web-access.js'
import {startWebHost} from '../../dist/backend/bootstrap/web-host.js'
import {PgUnitOfWork} from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'

export async function openStream(port,peer,datasetId,Cookie,fingerprint){
  const signal=AbortSignal.timeout(6000)
  const req=request({hostname:'127.0.0.1',servername:'clinic.test',port,agent:false,
    cert:peer.cert,key:peer.key,ca:peer.ca,path:'/api/v1/auth/events?dataset='+datasetId+'&protocol=1',
    headers:{Cookie,Host:'clinic.test',Origin:hostConfig.origin,Accept:'text/event-stream'}})
  try{
    const connected=once(req,'response',{signal})
    req.end()
    const [res]=await connected
    assert.equal(res.statusCode,200)
    assert.equal(res.socket.authorized,true)
    assert.equal(res.socket.getPeerX509Certificate().fingerprint256.replaceAll(':','').toLowerCase(),fingerprint)
    const [chunk]=await once(res,'data',{signal})
    assert.match(String(chunk),/"type":"ready"/)
    return res
  }catch(error){req.destroy();throw error}
}

export async function rehearseRenewal(runtime,datasetId,tls,password){
  const config={...hostConfig,datasetId}
  const web=composeWebAccess(new PgUnitOfWork(runtime),config,{failureLimit:5,cooldownMs:60000,attemptsPerMinute:20})
  const base={'X-ClinicFlow-Dataset':datasetId,'X-ClinicFlow-Protocol':'1'}
  let host,session,stream
  try{
    await web.serveClient('dist/web')
    const replacement=await tls.issue('clinic.test')
    assert.notEqual(tls.server.fingerprint,replacement.fingerprint)
    for(const server of [tls.server,replacement]){
      host=await startWebHost(config,server,web.app)
      const get=(path,headers,body)=>call(host.port,tls.a,path,{...base,...headers},body)
      const html=await get('/login')
      assert.equal(html.status,200)
      assert.ok(html.text.includes('name="clinicflow-origin" content="'+config.origin+'"'))
      const asset=html.text.match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
      assert.ok(asset)
      const script=await get(asset)
      assert.equal(script.status,200)
      assert.match(script.headers['content-type'],/javascript/)
      if(!session){
        const login=await get('/api/v1/auth/login',{}, {username:'guide',password,position:'GUIDE'})
        assert.equal(login.status,200)
        const cookie=login.headers['set-cookie'][0]
        assert.match(cookie,/Secure/)
        assert.match(cookie,/HttpOnly/)
        session={Cookie:cookie.split(';')[0],'X-CSRF-Token':JSON.parse(login.text).csrfToken}
      }
      const tasks=await get('/api/v1/worklist',session)
      assert.equal(tasks.status,200)
      assert.equal(tasks.headers['cache-control'],'no-store')
      assert.equal(JSON.parse(tasks.text).position,'GUIDE')
      stream=await openStream(host.port,tls.a,datasetId,session.Cookie,server.fingerprint)
      if(server===replacement){
        assert.equal((await get('/api/v1/auth/logout',session,{})).status,204)
        assert.equal((await get('/api/v1/worklist',session)).status,401)
      }else{
        // The listener deliberately terminates the old connection without an SSE trailer.
        const closed=once(stream,'close',{signal:AbortSignal.timeout(6000)}).catch(error=>{
          if(error.code!=='ECONNRESET')throw error
        })
        await Promise.all([host.close(),closed])
        assert.equal(stream.destroyed,true)
      }
    }
    console.info('8.21 · clinic.test · new TLS identity, same origin, assets, authenticated API, SSE reconnect and logout OK')
  }finally{
    stream?.destroy()
    web.events.close()
    await host?.close()
  }
}
