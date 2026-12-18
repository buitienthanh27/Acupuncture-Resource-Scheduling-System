// Fixture only. Everything passed to tar / pg_ctl runs inside a disposable networkless PG18 container.
import {Readable} from 'node:stream'
import {sealArchive,openDrillArchive} from '../../dist/backend/infrastructure/repositories/identity/archive.js'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'

export async function drill({run,sql,dir,pub,key,dataset,epoch,inventory}){
  const pg=(...args)=>run(args,undefined,true)
  const save=async(folder,kind)=>{
    const bytes=run(['tar','czf','-','-C',folder,'.'])
    try{return await sealArchive(Readable.from([bytes]),Promise.resolve(),dir,pub,dataset,epoch,kind)}
    finally{bytes.fill(0)}
  }
  const restore=async(file,dest,kind)=>{
    const data=await openDrillArchive(file,dataset,key,kind)
    try{
      run(['install','-d','-o','postgres','-m','700',dest])
      run(['tar',kind===base?'xf':'xzf','-','-C',dest],data)
      run(['chown','-R','postgres:postgres',dest])
    }finally{data.fill(0)}
  }
  const base='CLINICFLOW-BASE-1',wal='CLINICFLOW-WAL-1'
  const snapshot=pg('pg_basebackup','-U','postgres','-D','-','-Ft','-X','fetch','--checkpoint=fast')
  const file=await sealArchive(Readable.from([snapshot]),Promise.resolve(),dir,pub,dataset,epoch,base)
  snapshot.fill(0)
  const insert=n=>sql('synthetic',`INSERT INTO beds(id,code,display_name,station_kind)
    VALUES(gen_random_uuid(),'TEST${n}','Synthetic','TREATMENT_BED');`)
  insert(1)
  const expected=sql('synthetic',inventory)
  sql('synthetic',"SELECT pg_create_restore_point('clinicflow_checked');")
  insert(2)
  const segment=sql('synthetic','SELECT pg_walfile_name(pg_current_wal_lsn());')
  assert.match(segment,/^[0-9A-F]{24}$/)
  sql('synthetic','SELECT pg_switch_wal();')
  for(let i=0;i<40;i++){
    if(sql('synthetic',`SELECT count(*) FROM pg_ls_dir('/tmp/wal') f WHERE f='${segment}';`)==='1')break
    await wait(250)
  }
  run(['test','-s','/tmp/wal/'+segment])
  const chain=await save('/tmp/wal',wal)
  const start=Date.now()
  await assert.rejects(openDrillArchive(file,dataset,Buffer.alloc(0),base))
  await assert.rejects(openDrillArchive(chain,dataset,key,base))
  await restore(chain,'/tmp/replay',wal)
  async function load(name,source){
    const data='/tmp/'+name
    await restore(file,data,base)
    pg('pg_verifybackup',data)
    pg('touch',data+'/recovery.signal')
    run(['sh','-c','cat >> '+data+'/postgresql.auto.conf'],`
port=5542
listen_addresses=''
archive_mode=off
restore_command='cp /tmp/${source}/%f %p'
recovery_target_name='clinicflow_checked'
recovery_target_action='promote'
`,true)
    pg('pg_ctl','-D',data,'-l',data+'/drill.log','-w','-t','12','start')
  }
  await assert.rejects(load('missing','absent'))
  assert.match(run(['cat','/tmp/missing/drill.log']).toString(),/recovery ended before configured recovery target was reached/i)
  await load('restored','replay')
  try{
    const actual=run(['psql','-U','postgres','-p','5542','-Atq','-v','ON_ERROR_STOP=1','-d','synthetic'],inventory).toString().trim()
    assert.equal(actual,expected)
    assert.equal(actual.split('\n')[0],'26')
    assert.equal(actual.split('\n').at(-1),'1')
    console.log('PASS isolated PG18 PITR, encrypted base and WAL, wrong key/type, missing WAL blocked, selected target 1/2. Technical recovery ms:',Date.now()-start)
    console.log('Production RPO/RTO: Not Run')
  }finally{pg('pg_ctl','-D','/tmp/restored','-m','fast','stop')}
}
