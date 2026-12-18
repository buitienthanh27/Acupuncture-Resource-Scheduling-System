import {station} from './station.mjs'
import {startHost} from '../../dist/backend/bootstrap/startup.js'

async function run(){
  const key=process.env.CLINICFLOW_LAUNCH_KEY
  if(!process.send||!key||!/^[a-f0-9]{64}$/.test(key))throw Error('DESKTOP_ONLY')
  const launch={key,unclean:process.env.CLINICFLOW_UNCLEAN!=='0'}
  const profile=await station(launch)
  const host=await startHost(profile.config,launch,profile.verified).catch(async error=>{await profile.close();throw error})
  try{await profile.commitRestoreBinding()}catch(error){
    await host.close()
    await profile.close()
    throw error
  }
  let stop
  const close=()=>stop??=(async()=>{
    try{await host.close()}finally{await profile.close();if(process.connected)process.disconnect()}
  })()
  process.once('disconnect',close)
  process.on('message',msg=>{if(msg==='stop')void close()})
  if(!process.connected)await close()
  else process.send({port:host.port,fingerprint:host.fingerprint})
}
run().catch(()=>{console.error('ClinicFlow Windows startup failed');process.exitCode=1;if(process.connected)process.disconnect()})
