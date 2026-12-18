import {setTimeout as sleep} from 'node:timers/promises'

// Task Scheduler may start the job before PostgreSQL. Wrong bindings fail immediately.
export async function waitForBackupSource(probe,report,{attempts=6,pause=()=>sleep(5000)}={}){
  for(let number=1;number<=attempts;number++){
    let status
    try{status=await probe()}catch(error){
      if(!['ECONNREFUSED','ETIMEDOUT','57P03','57P01'].includes(error.code)&&
        !['timeout expired','Connection terminated due to connection timeout','Query read timeout'].includes(error.message))throw error
      status='WAITING'
    }
    if(status==='READY')return
    if(status!=='WAITING')throw Error('WRONG_BACKUP_SOURCE')
    await report(number)
    if(number<attempts)await pause()
  }
  throw Error('DATABASE_NOT_READY')
}
