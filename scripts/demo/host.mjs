import {startHost} from '../../dist/backend/bootstrap/startup.js'
import {sandbox} from './database.mjs'
import {demoFixture} from './seed.mjs'

const key=process.env.CLINICFLOW_LAUNCH_KEY
if(!process.send||!key||!process.env.CLINICFLOW_NODE_BINARY)throw new Error('Run npm run demo:desktop')
const db=await sandbox()
const {restricted,pool}=db
const {installation,bindings,seed}=demoFixture(db)

let host,closing
function stop(){
  return closing??=(async()=>{
    await host?.close()
    await db.close()
    if(process.connected)process.disconnect()
  })()
}
try{
  const sessions=await seed()
  if(process.env.CLINICFLOW_STATION_CHECK==='1'){
    const {stationFixture}=await import('./station-fixture.mjs')
    stationFixture(pool)
  }
  host=await startHost(restricted,{key,unclean:false},{installation,bindings})
  process.once('disconnect',stop)
  process.once('SIGTERM',stop)
  process.on('message',message=>{
    if(message==='stop')void stop()
    if(message==='demo-sessions'&&sessions.length)process.send({sessions:sessions.splice(0)})
  })
  if(process.connected)process.send({port:host.port,fingerprint:host.fingerprint})
  else await stop()
}catch(err){
  console.error('Demo setup failed',err.code??err.message)
  await stop()
  process.exitCode=1
}
