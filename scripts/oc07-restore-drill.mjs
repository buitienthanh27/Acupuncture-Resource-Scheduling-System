// Local rehearsal only. Never connect to the configured clinic or an existing PGDATA.
import assert from 'node:assert/strict'
import {createHash,generateKeyPairSync,randomUUID} from 'node:crypto'
import {execFile,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import {createServer} from 'node:net'
import {mkdir,mkdtemp,realpath,stat,readdir,writeFile,rm,unlink} from 'node:fs/promises'
import {join,resolve,dirname,basename} from 'node:path'
import {Client} from 'pg'
import {physicalTables} from './web-migrations.mjs'
import {sandbox} from './demo/database.mjs'
import {demoFixture} from './demo/seed.mjs'
import {seedPositions} from './demo/positions.mjs'
import {webDaily} from '../dist/backend/infrastructure/repositories/identity/web-daily.js'
import {sealArchive,decryptArchiveToFile,verifyArchive} from '../dist/backend/infrastructure/repositories/identity/archive.js'

const windows=process.platform==='win32'
const bin=await realpath(process.env.CLINICFLOW_DRILL_BIN||'tmp/pgsql/bin')
const tool=name=>join(bin,name+(windows?'.exe':''))
const tar=windows?join(process.env.SystemRoot,'System32','tar.exe'):'/usr/bin/tar'
const root=await realpath('tmp')
const dir=await mkdtemp(join(root,'cf-restore-'))
const user='clinicflow_dev',database='clinicflow_test',password=randomUUID()
const env={...process.env,PGCONNECT_TIMEOUT:'6',PGPASSWORD:password}
for(const key of Object.keys(env))if(key.startsWith('PG')&&!['PGPASSWORD','PGCONNECT_TIMEOUT'].includes(key))delete env[key]
const run=(name,args)=>promisify(execFile)(name,args,{env,windowsHide:true,timeout:90000})
const status=await run(tool('pg_ctl'),['--version'])
assert.match(status.stdout,/PostgreSQL\) 18\./)
const active=new Set()
async function launch(data,reviewOnly=false){
  const probe=createServer()
  await new Promise((ok,fail)=>probe.once('error',fail).listen(0,'127.0.0.1',ok))
  const port=probe.address().port
  await new Promise(ok=>probe.close(ok))
  assert.equal(dirname(await realpath(data)),dir)
  // Windows postgres inherits pipe handles. Wait for pg_ctl exit with no pipes.
  const starter=spawn(tool('pg_ctl'),['start','-D',data,'-l',data+'.log','-o','-p '+port+' -h 127.0.0.1 -c archive_mode=off -c autovacuum=off'+(reviewOnly?' -c default_transaction_read_only=on':''),'-w','-t','30'],
    {env,windowsHide:true,stdio:'ignore'})
  await new Promise((ok,fail)=>{starter.once('error',fail);starter.once('exit',code=>code===0?ok():fail(Error('START_FAILED')))})
  active.add(data)
  return port
}
async function stop(data){
  if(!active.has(data)||dirname(await realpath(data))!==dir)throw Error('UNEXPECTED_CLUSTER')
  await run(tool('pg_ctl'),['stop','-D',data,'-m','fast','-w','-t','30'])
  active.delete(data)
}
async function query(port,db,sql){
  const c=new Client({host:'127.0.0.1',port,user,password,database:db})
  await c.connect()
  try{return (await c.query(sql)).rows}finally{await c.end()}
}
async function size(folder){
  let n=0
  for(const file of await readdir(folder,{withFileTypes:true})){
    const path=join(folder,file.name)
    if(file.isFile())n+=(await stat(path)).size
    else if(file.isDirectory())n+=await size(path)
  }
  return n
}
let db,secret,peak=0
const now=Date.now
try{
  const data=join(dir,'source')
  const passfile=join(dir,'init-only')
  await writeFile(passfile,password+'\n',{mode:0o600,flag:'wx'})
  try{
    await run(tool('initdb'),['-D',data,'-U',user,'--auth=scram-sha-256','--pwfile='+passfile,'--locale=C','--encoding=UTF8'])
  }finally{await unlink(passfile)}
  const port=await launch(data)
  await query(port,'postgres','CREATE DATABASE clinicflow_test')
  await query(port,database,'CREATE EXTENSION btree_gist')
  await query(port,database,'CREATE EXTENSION pg_trgm')
  Object.assign(process.env,{NODE_ENV:'test',CLINICFLOW_DB_NAME:database,CLINICFLOW_TEST_DB:database,
    CLINICFLOW_DB_USER:user,CLINICFLOW_DB_PASSWORD:password,CLINICFLOW_DB_PORT:String(port)})
  db=await sandbox()
  await demoFixture(db).seed(randomUUID())
  await seedPositions(db)
  const schema=(await db.pool.query('SELECT current_schema() AS name')).rows[0].name
  assert.match(schema,/^cf_demo_[0-9a-f]{32}$/)
  const checkpoint=`SELECT dataset_id,recovery_epoch,config_version,board_revision,
    (SELECT count(*) FROM ${schema}.patients) AS patients,(SELECT count(*) FROM ${schema}.visits) AS visits,
    (SELECT count(*) FROM ${schema}.treatment_orders) AS orders,(SELECT count(*) FROM ${schema}.audit_logs) AS logs,
    (SELECT count(*) FROM ${schema}.user_positions) AS positions,
    (SELECT count(*) FROM pg_tables WHERE schemaname='${schema}') AS tables
    FROM ${schema}.clinic_operational_state WHERE id=1`
  async function checkpointAt(server){
    const names=await query(server,database,`SELECT tablename FROM pg_tables WHERE schemaname='${schema}' ORDER BY tablename`)
    assert.ok(names.length&&names.every(t=>/^[a-z_0-9]+$/.test(t.tablename)))
    const all=names.map(({tablename})=>`SELECT '${tablename}' AS name,count(*)::int AS n,
      jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)) AS rows FROM ${schema}."${tablename}" t`).join(' UNION ALL ')
    const rows=await query(server,database,all+' ORDER BY name')
    return {summary:await query(server,database,checkpoint),rows}
  }
  // Fixture only. Each retained base contains the same synthetic file. The receipt
  // is new work that would be lost if the older copy were blindly promoted.
  const payload=Buffer.from('OC07-RESTORE-DRILL-'+randomUUID())
  const hash=createHash('sha256').update(payload).digest('hex')
  const {rows:[fixture]}=await db.pool.query(`INSERT INTO record_period_files
    (id,patient_id,course_id,recovery_epoch,actor_id,session_id,request_id,start_day,end_day,
     status,policy_version,board_revision,content_id,sha256,payload)
    SELECT uuidv4(),c.patient_id,c.id,s.recovery_epoch,u.id,uuidv4(),uuidv4(),'2025-03-06','2025-03-08',
      'FINAL',s.record_period_version,s.board_revision,$1,$1,$2
    FROM treatment_courses c CROSS JOIN users u CROSS JOIN clinic_operational_state s
    WHERE u.username='records' AND s.id=1 ORDER BY c.id LIMIT 1 RETURNING id`,[hash,payload])
  assert.ok(fixture)
  const target=join(dir,'copies')
  await mkdir(target,{mode:0o700})
  await writeFile(join(target,'dataset.id'),db.datasetId,{flag:'wx'})
  const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:3072})
  const pem=publicKey.export({type:'spki',format:'pem'}).toString()
  secret=Buffer.from(privateKey.export({type:'pkcs8',format:'pem'}))
  let created=0
  const job={target,epoch:db.epoch,datasetId:db.datasetId,requiredBytes:3*await size(data),
    verify:file=>verifyArchive(file,db.datasetId,secret),
    async createVerifiedBase(stage){
      const temp=await mkdtemp(join(dir,'base-'))
      await run(tool('pg_basebackup'),['-h','127.0.0.1','-p',String(port),'-U',user,'--no-password','-D',temp,
        '--wal-method=stream','--checkpoint=fast','--manifest-checksums=SHA256'])
      await run(tool('pg_verifybackup'),[temp])
      const stream=spawn(tar,['-cf','-','-C',temp,'.'],{stdio:['ignore','pipe','inherit'],windowsHide:true})
      const done=new Promise((ok,fail)=>{stream.once('error',fail);stream.once('close',code=>code===0?ok():fail(Error('TAR_FAILED')))})
      await sealArchive(stream.stdout,done,stage,pem,db.datasetId,db.epoch,'CLINICFLOW-BASE-1')
      peak=Math.max(peak,await size(dir))
      if(dirname(await realpath(temp))!==dir||!basename(temp).startsWith('base-'))throw Error('WRONG_TEMP')
      await rm(temp,{recursive:true})
      created++
    }}
  const expected=new Map()
  // Only the scheduler clock is simulated. PostgreSQL uses real timestamps.
  const day=offset=>{const instant=now()-offset*86400000;Date.now=()=>instant}
  day(2)
  const first=await webDaily(db.pool,job)
  assert.equal(first.insufficient,true)
  assert.equal((await webDaily(db.pool,job)).status,'CURRENT')
  for(const offset of [1,0]){
    day(offset)
    await db.pool.query('UPDATE clinic_operational_state SET board_revision=board_revision+1 WHERE id=1')
    if(!offset){
      await db.pool.query('INSERT INTO record_period_saves(file_id) VALUES ($1)',[fixture.id])
      await assert.rejects(webDaily(db.pool,{...job,requiredBytes:Number.MAX_SAFE_INTEGER}),/SPACE/)
      await assert.rejects(webDaily(db.pool,{...job,createVerifiedBase:async()=>{throw Error('PG_FAILED')}}),/PG_FAILED/)
      assert.equal(created,2)
    }
    const workers=await Promise.all([webDaily(db.pool,job),webDaily(db.pool,job)])
    assert.deepEqual(workers.map(w=>w.status).sort(),['BUSY','CREATED'])
    const generations=workers.find(w=>w.status==='CREATED').keep
    assert.equal(generations.length,2)
    expected.set(generations.at(-1).id,await checkpointAt(port))
  }
  Date.now=now
  const last=await webDaily(db.pool,job)
  assert.equal(created,3)
  assert.equal(last.insufficient,false)
  assert.deepEqual(last.keep.map(k=>k.id),[...expected.keys()])
  console.info('8.22/23 · 3 bases, 2 retained, duplicate scheduling, low space, failed run and catch-up OK')
  await db.pool.end()
  const datasetId=db.datasetId
  db=undefined
  await stop(data)
  let prior
  for(const [i,g] of last.keep.entries()){
    const started=performance.now()
    const to=join(dir,'restored-'+i)
    const archive=to+'.tar'
    await decryptArchiveToFile(g.file,datasetId,secret,archive)
    await mkdir(to,{mode:0o700})
    await run(tar,['-xf',archive,'-C',to])
    await run(tool('pg_verifybackup'),[to])
    assert.equal(active.size,0)
    const restoredPort=await launch(to,true)
    await assert.rejects(query(restoredPort,database,`DELETE FROM ${schema}.record_period_saves WHERE false`),{code:'25006'})
    const actual=await checkpointAt(restoredPort)
    const rows=actual.summary
    // Never print the row payload, even on failure.
    assert.ok(JSON.stringify(actual)===JSON.stringify(expected.get(g.id)),'RESTORED_ROWS_DIFFER')
    assert.equal(actual.rows.length,physicalTables)
    assert.equal(actual.rows.find(t=>t.name==='record_period_files').n,1)
    assert.equal(actual.rows.find(t=>t.name==='record_period_saves').n,i)
    if(prior){
      const delta=actual.rows.filter((table,n)=>JSON.stringify(table)!==JSON.stringify(prior[n])).map(t=>t.name)
      assert.deepEqual(delta.sort(),['clinic_operational_state','record_period_saves'])
      console.info('8.5 · isolated read-only restores, new receipt and board revision detected, no promotion')
    }
    prior=actual.rows
    peak=Math.max(peak,await size(dir))
    await stop(to)
    const {tables,patients,visits,orders,positions,logs}=rows[0]
    console.info('8.24',i+1,{tables,patients,visits,orders,positions,logs,elapsedMs:Math.round(performance.now()-started)})
  }
  console.info('Measured largest workspace snapshot, bytes',peak)
}finally{
  Date.now=now
  secret?.fill(0)
  if(db)await db.pool.end()
  for(const data of active)await stop(data)
  const dirs=await readdir(dir,{withFileTypes:true})
  for(const item of dirs)if(item.isDirectory()&&(await readdir(join(dir,item.name))).includes('postmaster.pid'))throw Error('CLUSTER_STILL_RUNNING')
  if(!active.size&&dirname(await realpath(dir))===root&&/^cf-restore-[a-zA-Z0-9]{6}$/.test(basename(dir)))await rm(dir,{recursive:true})
}
