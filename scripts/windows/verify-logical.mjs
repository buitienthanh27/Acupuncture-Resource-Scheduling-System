// Purely synthetic round-trip. No host database connection, network, mounts, or supplied input.
import {generateKeyPairSync,randomUUID} from 'node:crypto'
import {Readable} from 'node:stream'
import {mkdtemp,readFile,readdir,unlink,rmdir} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {sealArchive,openDrillArchive} from '../../dist/backend/infrastructure/repositories/identity/archive.js'

function docker(args,input){
  const r=spawnSync('docker',args,{input,windowsHide:true,timeout:60000,maxBuffer:134217728})
  if(r.status!==0)throw Error('Drill failed: '+(r.stderr?.toString()??'Docker unavailable').slice(-500))
  return r.stdout
}
const physical=process.argv.includes('--physical')
const name='clinic-drill-'+randomUUID()
const image=(await readFile('docker-compose.yml','utf8')).match(/image: (postgres:18-alpine@sha256:[a-f0-9]{64})/)[1]
const dir=await mkdtemp(join(tmpdir(),'clinic-drill-'))
const dataset=randomUUID(),epoch=randomUUID()
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:3072})
const key=Buffer.from(privateKey.export({type:'pkcs8',format:'pem'}))
const pub=publicKey.export({type:'spki',format:'pem'}).toString()
let started=false
function run(args,input,postgres=false){return docker(['exec','-i',...(postgres?['-u','postgres']:[]),name,...args],input)}
function sql(db,body){
  return run(['psql','-U','postgres','-d',db,'-Atq','-v','ON_ERROR_STOP=1'],body).toString().trim()
}
try{
  docker(['run','--rm','-d','--network','none','--pull=never','--name',name,'--tmpfs','/var/lib/postgresql',
    '-e','POSTGRES_PASSWORD='+randomUUID(),image,...(physical?['-c','archive_mode=on','-c','archive_timeout=60',
      '-c','archive_command=test -f /tmp/wal/%f || cp %p /tmp/wal/%f']:[])])
  started=true
  for(let i=0;i<30;i++){
    try{run(['pg_isready','-h','127.0.0.1','-U','postgres']);break}catch{await wait(500)}
  }
  if(physical)run(['install','-d','-o','postgres','-m','700','/tmp/wal'])
  sql('postgres','CREATE ROLE desk_runtime NOLOGIN; CREATE DATABASE synthetic;')
  const folder='src/backend/infrastructure/database/migrations'
  const files=(await readdir(folder)).filter(f=>f.endsWith('.sql')).sort()
  assert.equal(files.length,6)
  const [extensions,...scripts]=await Promise.all(files.map(f=>readFile(join(folder,f),'utf8')))
  sql('synthetic',extensions)
  sql('synthetic',`BEGIN;
    SET LOCAL clinicflow.dataset_id='${dataset}';
    SET LOCAL clinicflow.recovery_epoch='${epoch}';
    SET LOCAL clinicflow.runtime_role='desk_runtime';
    ${scripts.join('\n')}
    COMMIT;`)
  const inventory=`SELECT count(*) FROM pg_tables WHERE schemaname='public';
    SELECT dataset_id,recovery_epoch FROM clinic_operational_state;
    SELECT count(*) FROM pg_constraint WHERE contype='x' AND convalidated;
    SELECT count(*) FROM audit_logs; SELECT count(*) FROM beds;`
  if(physical){
    const {drill}=await import('./physical-drill.mjs')
    await drill({run,sql,dir,pub,key,dataset,epoch,inventory})
  }else{
  const generations=[]
  for(let n=1;n<=2;n++){
    sql('synthetic',`INSERT INTO beds (id,code,display_name,station_kind) VALUES (gen_random_uuid(),'TEST${n}','Synthetic','TREATMENT_BED');`)
    const dump=run(['pg_dump','-U','postgres','-Fc','synthetic'])
    const path=await sealArchive(Readable.from([dump]),Promise.resolve(),dir,pub,dataset,epoch)
    dump.fill(0)
    const expected=sql('synthetic',inventory)
    assert.equal(expected.split('\n')[0],'26')
    assert.ok(Number(expected.split('\n')[2])>0)
    generations.push({path,expected,db:'fresh'+n})
  }
  for(const {path,expected,db} of generations){
    sql('postgres','CREATE DATABASE '+db)
    const plain=await openDrillArchive(path,dataset,key)
    try{run(['pg_restore','-U','postgres','-d',db,'--exit-on-error','--single-transaction'],plain)}
    finally{plain.fill(0)}
    assert.equal(sql(db,inventory),expected)
  }
  console.log('PASS encrypted logical recovery, two generations, PG18, 26 tables, dataset, epoch, constraints, row counts. Physical PITR not tested.')
  }
}finally{
  key.fill(0)
  if(started)docker(['stop','-t','5',name])
  for(const f of await readdir(dir))await unlink(join(dir,f))
  await rmdir(dir)
}
