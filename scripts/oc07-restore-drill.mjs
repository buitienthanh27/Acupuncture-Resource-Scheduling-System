// Local rehearsal only. Never connect to the configured clinic or an existing PGDATA.
import assert from 'node:assert/strict'
import {createHash,generateKeyPairSync,randomUUID} from 'node:crypto'
import {execFile,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import { createReadStream } from 'node:fs'
import {createServer} from 'node:net'
import {cp,copyFile,readFile,mkdir,mkdtemp,mkdtempDisposable,realpath,stat,statfs,readdir,writeFile,rm,unlink} from 'node:fs/promises'
import {join,dirname,basename} from 'node:path'
import {Client} from 'pg'
import {eligible,fenceWriters,reviewRestored} from './demo/restore-review.mjs'
import {seedHiddenValues} from './demo/restore-values.mjs'
import {seedRestorableImage,checkBackupImage} from './demo/identity-images.mjs'
import {physicalTables} from './web-migrations.mjs'
import { verifyImagesDisabled } from './web/uat.mjs'
import {baseline,reconcile,rehearseUpgrade,verify,snapshotSql} from './demo/schema-manifest.mjs'
import {sandbox} from './demo/database.mjs'
import {demoFixture} from './demo/seed.mjs'
import {seedPositions} from './demo/positions.mjs'
import {webDaily} from '../dist/backend/infrastructure/repositories/identity/web-daily.js'
import {createPhysicalBase} from './web/physical-base.mjs'
import {clinicDate} from '../dist/backend/domain/shared/clinic-date.js'
import {decryptArchiveToFile,verifyArchive} from '../dist/backend/infrastructure/repositories/identity/archive.js'

const pitr=process.argv.includes('--pitr')
const mirror=process.argv.includes('--onedrive')
if(mirror&&!pitr)throw Error('PITR_REQUIRED')
const rollbackOnly=process.argv.includes('--rollback')
const writesOnly=process.argv.includes('--writes')
const samples = process.argv.includes('--samples')
if (samples && !process.argv.includes('--load')) throw Error('SAMPLES_REQUIRE_LOAD')
if([pitr,rollbackOnly,writesOnly,process.argv.includes('--load')].filter(Boolean).length>1)throw Error('SEPARATE_DRILLS')
const windows=process.platform==='win32'
const bin=await realpath(process.env.CLINICFLOW_DRILL_BIN||'tmp/pgsql/bin')
const tool=name=>join(bin,name+(windows?'.exe':''))
const tar=windows?join(process.env.SystemRoot,'System32','tar.exe'):'/usr/bin/tar'
const root=await realpath('tmp')
const loadProbe = samples ? await (await import('./web/nfr.mjs')).localProbe() : null
const dir=await mkdtemp(join(root,'cf-restore-'))
const user='clinicflow_dev',database='clinicflow_test',password=randomUUID()
const env={...process.env,PGCONNECT_TIMEOUT:'6',PGPASSWORD:password}
for(const key of Object.keys(env))if(key.startsWith('PG')&&!['PGPASSWORD','PGCONNECT_TIMEOUT'].includes(key))delete env[key]
const run=(name,args)=>promisify(execFile)(name,args,{env,windowsHide:true,timeout:90000})
const status=await run(tool('pg_ctl'),['--version'])
assert.match(status.stdout,/PostgreSQL\) 18\./)
const serverEnv={...env}
delete serverEnv.PGPASSWORD
const active=new Set()
async function launch(data,reviewOnly=false,requestedPort=0){
  const probe=createServer()
  await new Promise((ok,fail)=>probe.once('error',fail).listen(requestedPort,'127.0.0.1',ok))
  const port=probe.address().port
  await new Promise(ok=>probe.close(ok))
  assert.equal(dirname(await realpath(data)),dir)
  // Windows postgres inherits pipe handles. Wait for pg_ctl exit with no pipes.
  const archiving=pitr&&data===join(dir,'source')
  const starter=spawn(tool('pg_ctl'),['start','-D',data,'-l',data+'.log','-o','-p '+port+' -h 127.0.0.1 -c archive_mode='+(archiving?'on':'off')+' -c autovacuum=off'+(reviewOnly?' -c default_transaction_read_only=on':''),'-w','-t','30'],
    {env:serverEnv,windowsHide:true,stdio:'ignore'})
  await new Promise((ok,fail)=>{starter.once('error',fail);starter.once('exit',code=>code===0?ok():fail(Error('START_FAILED')))})
  active.add(data)
  // pg_ctl can report a consistent replica while WAL replay is still in progress.
  if(reviewOnly)for(let retry=0;;retry++){
    try{
      const [ready]=await query(port,'postgres',`SELECT pg_is_in_recovery() AS replay,
        current_setting('transaction_read_only') AS locked`)
      assert.equal(ready.locked,'on')
      if(!ready.replay)break
    }catch(error){if(error.code!=='57P03')throw error}
    if(retry>=200)throw Error('RECOVERY_NOT_FINISHED')
    await new Promise(resolve=>setTimeout(resolve,150))
  }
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
// Sample the volume as well as counting this drill's own files at checkpoints.
// Concurrent processes may also consume or release space on the volume.
const resources = { stages: {}, copies: [] }
async function measureVolume(label,operation){
  const available=async()=>{
    const {bavail,bsize}=await statfs(dir)
    return bavail*bsize
  }
  const start=performance.now(),before=await available()
  let peakDelta=0,samples=0,stopped=false
  let nodeRssBytes = process.memoryUsage.rss()
  const sampler=(async()=>{
    do{
      const remaining=await available()
      peakDelta=Math.max(peakDelta,before-remaining)
      nodeRssBytes = Math.max(nodeRssBytes, process.memoryUsage.rss())
      samples++
      if(!stopped)await new Promise(resolve=>setTimeout(resolve,100))
    }while(!stopped)
  })()
  // A measurement failure should fail the rehearsal after closing the current operation.
  void sampler.catch(()=>{})
  try{return await operation()}
  finally{
    const elapsedMs=Math.round(performance.now()-start)
    stopped=true
    await sampler
    peakDelta=Math.max(peakDelta,before-await available())
    if (loadProbe) {
      assert.ok(!Object.hasOwn(resources.stages, label))
      resources.stages[label] = {
        elapsedMs, samples: samples + 1, volumeDeltaBytes: peakDelta,
        nodeRssBytes: Math.max(nodeRssBytes, process.memoryUsage.rss())
      }
    }
    console.info('8.24 · sampled volume delta',label,{samples:samples+1,peakDelta,elapsedMs})
  }
}
let db,secret,peak=0,backupPeak=0
const now=Date.now
async function drill(){
  const data=join(dir,'source')
  const initFile=join(dir,'init-only')
  await writeFile(initFile,password+'\n',{mode:0o600,flag:'wx'})
  try{
    await run(tool('initdb'),['-D',data,'-U',user,'--auth=scram-sha-256','--pwfile='+initFile,'--locale=C','--encoding=UTF8'])
  }finally{await unlink(initFile)}
  const port=await launch(data)
  await query(port,'postgres','CREATE DATABASE clinicflow_test')
  await query(port,database,'CREATE EXTENSION btree_gist')
  await query(port,database,'CREATE EXTENSION pg_trgm')
  Object.assign(process.env,{NODE_ENV:'test',CLINICFLOW_DB_NAME:database,CLINICFLOW_TEST_DB:database,
    CLINICFLOW_DB_USER:user,CLINICFLOW_DB_PASSWORD:password,CLINICFLOW_DB_PORT:String(port)})
  if (writesOnly) {
    const { writeLoad } = await import('./demo/write-load.mjs')
    return writeLoad()
  }
  db=await sandbox()
  const loginPassword=randomUUID()
  await demoFixture(db).seed(loginPassword,{keepLegacySessions:true})
  const binding={role:db.role,datasetId:db.datasetId,epoch:db.epoch}
  const before=await baseline(db.pool,binding)
  assert.ok(before.active.length&&before.data.treatment_session_steps.count)
  // An independent checkpoint for rollback, never one of the two daily web generations.
  const original=join(dir,'pre-web')
  await run(tool('pg_basebackup'),['-h','127.0.0.1','-p',String(port),'-U',user,'--no-password',
    '-D',original,'--wal-method=stream','--checkpoint=fast','--manifest-checksums=SHA256'])
  await run(tool('pg_verifybackup'),[original])
  if(rollbackOnly){
    const {rollbackBeforeWrites}=await import('./demo/rollback-rehearsal.mjs')
    return rollbackBeforeWrites({original,dir,binding,before,pool:db.pool,active,launch,stop,
      options:{host:'127.0.0.1',user,password,database},
      freeze:async()=>{await db.pool.end();db=undefined;await stop(data)},
      verifyDir:folder=>run(tool('pg_verifybackup'),[folder])})
  }
  await seedPositions(db)
  await verify(db.pool,binding,'web')
  assert.equal((await db.pool.query('SELECT count(*)::int AS n FROM user_sessions WHERE revoked_at IS NULL')).rows[0].n,0)
  const runtime=db.restricted.db
  await db.pool.query(await readFile('tests/integration/fixtures/oc07-restore-review.sql','utf8'))
  const hiddenValues = await seedHiddenValues(db.pool)
  const eraseImage = await seedRestorableImage(db.pool, db.epoch)
  const schema=(await db.pool.query('SELECT current_schema() AS name')).rows[0].name
  assert.match(schema,/^cf_demo_[0-9a-f]{32}$/)
  // Only seed a grant on the dual-position doctor's RECORDS desk in this disposable cluster.
  const grant = await db.pool.query(
    `UPDATE user_positions SET permissions=permissions || ARRAY['ENTRY_TIME_READ','PERIOD_LIST','PERIOD_DOWNLOAD']
     WHERE position='RECORDS' AND user_id=(SELECT id FROM users WHERE username='doctor')
       AND NOT (permissions && ARRAY['ENTRY_TIME_READ','PERIOD_LIST','PERIOD_DOWNLOAD'])`
  )
  assert.equal(grant.rowCount, 1)
  const connectCopy=async server=>{
    const client=new Client({host:'127.0.0.1',port:server,user,password,database,options:'-c search_path='+schema+',public'})
    await client.connect()
    return client
  }
  const checkpoint=`SELECT dataset_id,recovery_epoch,config_version,board_revision,
    (SELECT count(*) FROM ${schema}.patients) AS patients,(SELECT count(*) FROM ${schema}.visits) AS visits,
    (SELECT count(*) FROM ${schema}.treatment_orders) AS orders,(SELECT count(*) FROM ${schema}.audit_logs) AS logs,
    (SELECT count(*) FROM ${schema}.user_positions) AS positions,
    (SELECT jsonb_build_array(last_value,is_called) FROM ${schema}.patient_number) AS numbering,
    (SELECT count(*) FROM pg_tables WHERE schemaname='${schema}') AS tables
    FROM ${schema}.clinic_operational_state WHERE id=1`
  async function checkpointAt(server){
    const names=await query(server,database,`SELECT tablename FROM pg_tables WHERE schemaname='${schema}' ORDER BY tablename`)
    const rows=await query(server,database,snapshotSql(names.map(t=>t.tablename),schema))
    return {summary:await query(server,database,checkpoint),rows}
  }
  // Fixture only. Each retained base contains the same synthetic file. The receipt
  // is new work that would be lost if the older copy were blindly promoted.
  const payload=Buffer.from('OC07-RESTORE-DRILL-'+randomUUID())
  const hash=createHash('sha256').update(payload).digest('hex')
  const {rows:[fixture]}=await db.pool.query(`INSERT INTO record_period_files
    (id,patient_id,course_id,recovery_epoch,actor_id,session_id,request_id,start_day,end_day,
     status,policy_version,board_revision,content_id,sha256,payload)
    SELECT uuidv4(),c.patient_id,c.id,s.recovery_epoch,u.id,uuidv4(),uuidv4(),
      (c.started_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,(c.started_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date+6,
      'DUE',s.record_period_version,s.board_revision,$1,$1,$2
    FROM treatment_courses c JOIN patients p ON c.patient_id=p.id CROSS JOIN users u CROSS JOIN clinic_operational_state s
    WHERE u.username='records' AND p.internal_code='CF7-05' AND s.id=1 RETURNING id`,[hash,payload])
  assert.ok(fixture)
  const target=join(dir,'copies')
  await mkdir(target,{mode:0o700})
  await writeFile(join(target,'dataset.id'),db.datasetId,{flag:'wx'})
  const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:3072})
  const pem=publicKey.export({type:'spki',format:'pem'}).toString()
  secret=Buffer.from(privateKey.export({type:'pkcs8',format:'pem'}))
  const scratch=join(dir,'scratch'),publicKeyFile=join(dir,'owner.pub'),passfile=join(dir,'worker.pgpass')
  const verifier=join(dir,'verification-fixture.mjs'),configFile=join(dir,'daily.json')
  const writePrivate=(file,content)=>writeFile(file,content,{flag:'wx',mode:0o600})
  await mkdir(scratch,{mode:0o700})
  const worker='cf_drill_backup',temporary=randomUUID()
  await db.pool.query(`CREATE ROLE cf_drill_backup WITH LOGIN REPLICATION NOSUPERUSER PASSWORD '${temporary}';
    GRANT USAGE ON SCHEMA ${schema} TO cf_drill_backup;
    GRANT SELECT(id,dataset_id,recovery_epoch,recovery_review_required) ON clinic_operational_state TO cf_drill_backup`)
  await writePrivate(passfile,'127.0.0.1:'+port+':*:'+worker+':'+temporary+'\n')
  await writePrivate(publicKeyFile,pem)
  // Only this throwaway drill has a local verifier. Its key belongs to the synthetic cluster.
  const keyFile=join(dir,'fixture-only.key')
  await writePrivate(keyFile,secret)
  await writePrivate(verifier,`import {readFile} from 'node:fs/promises'
    import {verifyArchive} from '${new URL('../dist/backend/infrastructure/repositories/identity/archive.js',import.meta.url).href}'
    if(process.env.PGPASSWORD||process.env.PGPASSFILE)throw Error('Unexpected database credentials')
    const key=await readFile(new URL('./fixture-only.key',import.meta.url))
    try{console.log(JSON.stringify(await verifyArchive(process.argv[2],process.argv[3],key)))}
    finally{key.fill(0)}`)
  const cfg={datasetId:db.datasetId,epoch:db.epoch,port,user:worker,database,schema,bin,target,scratch,verifier,
    publicKey:publicKeyFile,passfile,requiredBytes:3*await size(data),timeoutMs:90000}
  await writePrivate(configFile,JSON.stringify(cfg))
  async function runCron(mode){
    const {stdout}=await promisify(execFile)(process.execPath,['scripts/web/backup.mjs',configFile,mode],
      {env:{...env,TZ:'UTC',PGPASSWORD:'must-not-use-ambient'},windowsHide:true,timeout:120000})
    return JSON.parse(stdout)
  }
  // A separate first-day target keeps the two earlier recovery checkpoints intact.
  const probe = await mkdtempDisposable(join(dir, 'first-day-'))
  try {
    await writePrivate(join(probe.path, 'dataset.id'), db.datasetId)
    await writeFile(configFile, JSON.stringify({ ...cfg, target: probe.path }))
    for (const [mode, status] of [['--daily', 'CREATED'], ['--catch-up', 'CURRENT']]) {
      assert.deepEqual(await runCron(mode), {
        status, date: clinicDate(now()), generations: 1, warning: 'SECOND_COPY_PENDING'
      })
    }
  } finally {
    await probe.remove()
    await writeFile(configFile, JSON.stringify(cfg))
  }
  console.info('8.22 · daily and catch-up in UTC, one verified base warns SECOND_COPY_PENDING on create and retry')
  let created=0
  const job={target,epoch:db.epoch,datasetId:db.datasetId,requiredBytes:cfg.requiredBytes,
    verify:file=>verifyArchive(file,db.datasetId,secret),
    async createVerifiedBase(stage){
      await createPhysicalBase(cfg,stage,{...serverEnv,PGPASSFILE:passfile},async()=>{
        backupPeak=Math.max(backupPeak,await size(dir))
      })
      created++
    }}
  const chain=pitr?await (await import('./demo/wal-rehearsal.mjs')).prepareWal({cfg,dir,data,pem,pool:db.pool}):null
  const expected=new Map()
  // Only the scheduler clock is simulated. PostgreSQL uses real timestamps.
  const day=offset=>{const instant=now()-offset*86400000;Date.now=()=>instant}
  day(2)
  const first=await webDaily(db.pool,job)
  assert.equal(first.insufficient,true)
  assert.equal((await webDaily(db.pool,job)).status,'CURRENT')
  for(const offset of [1,0]){
    const midnight = pitr && offset === 1
    day(midnight ? 2 : offset)
    await db.pool.query('UPDATE clinic_operational_state SET board_revision=board_revision+1 WHERE id=1')
    if(!offset){
      await eraseImage()
      await db.pool.query('INSERT INTO record_period_saves(file_id) VALUES ($1)',[fixture.id])
      await assert.rejects(webDaily(db.pool,{...job,requiredBytes:Number.MAX_SAFE_INTEGER}),/SPACE/)
      await assert.rejects(webDaily(db.pool,{...job,createVerifiedBase:async()=>{throw Error('PG_FAILED')}}),/PG_FAILED/)
      assert.equal(created,2)
    }
    if (midnight) {
      // While catch-up checks the current base, a second worker arrives at midnight.
      // The base it would have missed must be one of the two we restore and replay below.
      let crossed = false
      const result = await webDaily(db.pool, {
        ...job,
        retryAtMidnight: true,
        async verify(file) {
          const proof = await job.verify(file)
          if (!crossed) {
            crossed = true
            day(1)
            assert.deepEqual(await runCron('--daily'), { status: 'BUSY' })
          }
          return proof
        }
      })
      assert.ok(crossed)
      assert.equal(result.status, 'CREATED')
      assert.deepEqual(result.keep.map(g => g.date), [clinicDate(now() - 2 * 86400000), clinicDate(now() - 86400000)])
      assert.equal(created, 2)
      console.info('8.22 · midnight during verification, cron BUSY, catch-up published one new physical base')
    } else if(offset)await webDaily(db.pool,job)
    else{
      Date.now=now
      const held = join(target, 'daily-' + db.epoch)
      const retained = (await readdir(held)).sort()
      assert.deepEqual(retained, [clinicDate(now() - 2 * 86400000), clinicDate(now() - 86400000)])
      const hashes = async () => {
        const snapshot = {}
        for (const date of (await readdir(held)).sort()) {
          for (const file of (await readdir(join(held, date))).sort()) {
            const hash = createHash('sha256')
            for await (const chunk of createReadStream(join(held, date, file))) hash.update(chunk)
            snapshot[date + '/' + file] = hash.digest('hex')
          }
        }
        return snapshot
      }
      const prior = await hashes()
      assert.equal(Object.keys(prior).length, 4)
      // Request more capacity than available. Never fill the disk for this test.
      await writeFile(configFile, JSON.stringify({ ...cfg, requiredBytes: Number.MAX_SAFE_INTEGER }))
      try {
        for (const mode of ['--daily', '--catch-up']) {
          await assert.rejects(runCron(mode), (error) =>
            error.code === 1 && !error.stdout && error.stderr.trim() === JSON.stringify({ status: 'FAILED', code: 'SPACE' })
          )
          assert.deepEqual(await hashes(), prior)
        }
      } finally {
        await writeFile(configFile, JSON.stringify(cfg))
      }
      console.info('8.23 · daily and catch-up refused with SPACE, both encrypted bases and manifests unchanged')
      for(const invalid of [{scratch:target},{scratch:data},{target:join(data,'base')}]){
        await writeFile(configFile,JSON.stringify({...cfg,...invalid}))
        await assert.rejects(runCron('--daily'),error=>error.code===1&&
          error.stderr.trim()===JSON.stringify({status:'FAILED',code:'UNSAFE_DIRECTORY'})&&!error.stdout)
      }
      await writeFile(configFile,JSON.stringify(cfg))
      await writeFile(passfile,'127.0.0.1:'+port+':*:other_account:unusable\n')
      await assert.rejects(runCron('--daily'),error=>error.code===1&&
        error.stderr.trim()===JSON.stringify({status:'FAILED',code:'PASSFILE_UNAVAILABLE'})&&!error.stdout)
      await writeFile(passfile,'127.0.0.1:'+port+':*:'+worker+':'+temporary+'\n')
      console.info('8.23 · overlapping directories, PGDATA and wrong passfile refused OK')
      // The failed verifier may not leak its error, publish a generation or retire either good one.
      await unlink(keyFile)
      await assert.rejects(runCron('--daily'),error=>error.code===1&&
        error.stderr.trim()===JSON.stringify({status:'FAILED',code:'VERIFICATION_FAILED'})&&!error.stdout)
      await writePrivate(keyFile,secret)
      assert.deepEqual(await hashes(), prior)
      // Damage only our disposable, unpublished payload while checking yesterday's base.
      let staged
      let damaged = false
      await assert.rejects(
        webDaily(db.pool, {
          ...job,
          createVerifiedBase: (stage) => createPhysicalBase(cfg, stage, { ...serverEnv, PGPASSFILE: passfile }),
          async verify(file) {
            const proof = await job.verify(file)
            const folder = dirname(file)
            if (basename(folder).startsWith('.partial-')) {
              assert.equal(dirname(folder), held)
              staged = join(folder, proof.id + '.enc')
            } else if (staged && basename(folder) === retained[1]) {
              await writeFile(staged, Buffer.of(0), { flag: 'a' })
              damaged = true
            }
            return proof
          }
        }),
        /GENERATION_CHANGED/
      )
      assert.equal(damaged, true)
      assert.deepEqual(await hashes(), prior)
      console.info('8.23 · changed staging payload rejected before publication, both prior bases retained')
      const workers=await measureVolume('rotate',()=>Promise.all([runCron('--daily'),runCron('--catch-up')]))
      assert.deepEqual(workers.map(w=>w.status).sort(),['BUSY','CREATED'])
      const published=workers.find(w=>w.status==='CREATED')
      const pair = { date: clinicDate(now()), generations: 2 }
      assert.deepEqual(published, { status: 'CREATED', ...pair })
      assert.deepEqual(await runCron('--catch-up'), { status: 'CURRENT', ...pair })
      assert.deepEqual((await readdir(held)).sort(), [retained[1], pair.date])
      const after = await hashes()
      for (const [key, digest] of Object.entries(prior)) {
        if (key.startsWith(retained[1] + '/')) assert.equal(after[key], digest)
      }
      console.info('8.23 · only days 02 and 03 kept, day 02 byte-identical, no stale warning')
      assert.deepEqual(await readdir(scratch),[])
      assert.equal((await readdir(held)).length,2)
      console.info('8.22 · UTC process, dedicated replication role, daily + catch-up, no duplicate on restart OK')
      created++
    }
    const generations=(await webDaily(db.pool,job)).keep
    assert.equal(generations.length,2)
    expected.set(generations.at(-1).id,await checkpointAt(port))
  }
  Date.now=now
  const last=await webDaily(db.pool,job)
  assert.equal(created,3)
  assert.equal(last.insufficient,false)
  assert.deepEqual(last.keep.map(k=>k.id),[...expected.keys()])
  console.info('8.22/23 · 3 bases, 2 retained, duplicate scheduling, low space, failed run and catch-up OK')
  const recoverLatest=mirror?await (await import('./demo/onedrive-fixture.mjs')).startMirror(dir):null
  const restorePoint=chain?await chain.mark(db.pool,()=>checkpointAt(port),mirror):null
  if(process.argv.includes('--load')){
    const record = loadProbe?.record
    // The load sample is separate from the two retained restore checkpoints.
    const {stationLoad}=await import('./demo/station-load.mjs')
    const {deskLoad}=await import('./demo/desk-load.mjs')
    const { writeLoad } = await import('./demo/write-load.mjs')
    // This extra checkpoint preserves the concurrent writers' committed data.
    // A backup already in flight is not guaranteed to contain the last write.
    async function verifyCommitted(pool) {
      const {
        rows: [{ name }]
      } = await pool.query('SELECT current_schema() AS name')
      assert.match(name, /^cf_demo_[0-9a-f]{32}$/)
      assert.notEqual(name, schema)
      const { rows: names } = await pool.query(
        'SELECT tablename FROM pg_tables WHERE schemaname=current_schema() ORDER BY tablename'
      )
      assert.equal(names.length, physicalTables)
      const sql = snapshotSql(
        names.map((t) => t.tablename),
        name
      )
      const snapshot = (await pool.query(sql)).rows
      const saved = join(dir, 'committed')
      await mkdir(saved, { mode: 0o700 })
      await writePrivate(join(saved, 'dataset.id'), cfg.datasetId)
      await writeFile(configFile, JSON.stringify({ ...cfg, target: saved }))
      const result = await measureVolume('committed-base', () => runCron('--daily'))
      assert.equal(result.status, 'CREATED')
      const inventory = await webDaily(db.pool, {
        ...job,
        target: saved,
        createVerifiedBase: () => assert.fail('Missing committed base')
      })
      assert.equal(inventory.keep.length, 1)
      const to = join(dir, 'committed-restore')
      await measureVolume('committed-restore', async () => {
        const file = join(dir, 'committed.tar')
        await decryptArchiveToFile(inventory.keep[0].file, cfg.datasetId, secret, file)
        await mkdir(to, { mode: 0o700 })
        await run(tar, ['-xf', file, '-C', to])
        await run(tool('pg_verifybackup'), [to])
        const copy = await launch(to, true)
        try {
          const actual = await query(copy, database, sql)
          assert.ok(JSON.stringify(actual) === JSON.stringify(snapshot), 'WRITER_SNAPSHOT_MISMATCH')
          // Re-check effective ACLs as the restored web role, not as the backup operator.
          const web = new Client({ host: '127.0.0.1', port: copy, user, password, database })
          await web.connect()
          try {
            await web.query('SET ROLE runtime_' + name)
            await web.query('SET search_path TO ' + name + ', public')
            await verifyImagesDisabled(web)
            console.info('5.14A · restored web role has no image or image history grants')
          } finally {
            await web.end()
          }
        } finally {
          await stop(to)
        }
      })
      console.info('8.12 · committed writer schema restored, all 62 table counts and digests match')
    }
    for (const [name, exercise] of [
      ['station', (run) => stationLoad(db, loginPassword, run, record)],
      ['portal', (run) => deskLoad(run, { record })],
      ['reports', (run) => deskLoad(run, { reports: true, record })],
      ['writes', (run) => writeLoad(run, verifyCommitted, { record })]
    ]) {
      const measurement = join(dir, 'measurement-' + name)
      await mkdir(measurement, { mode: 0o700 })
      await writePrivate(join(measurement, 'dataset.id'), cfg.datasetId)
      await writeFile(configFile, JSON.stringify({ ...cfg, target: measurement }))
      try {
        const backup = () => measureVolume('load-' + name, () => runCron('--daily'))
        await exercise(backup)
      } finally {
        await writeFile(configFile, JSON.stringify(cfg))
      }
    }
  }
  await db.pool.end()
  const datasetId=db.datasetId
  db=undefined
  const beforeFence=await checkpointAt(port)
  await fenceWriters(runtime,()=>stop(data))
  const interrupted=join(target,'daily-'+cfg.epoch,'.retired-interrupted')
  await mkdir(interrupted)
  await writePrivate(join(interrupted,'marker'),'keep')
  // A scheduled job and a missed-midnight retry may both start before PG accepts clients.
  const [daily, catchUp] = await Promise.all([runCron('--daily'), runCron('--catch-up'), (async () => {
    await new Promise(resolve => setTimeout(resolve, 1800))
    await launch(data, false, port)
  })()])
  const afterRestart = [daily, catchUp].find((run) => run.status === 'CURRENT')
  assert.ok(afterRestart)
  for (const run of [daily, catchUp]) {
    if (run.status !== 'BUSY') assert.deepEqual(run, afterRestart)
  }
  assert.equal(afterRestart.generations,2)
  assert.equal(afterRestart.maintenance,'CHECK_UNPUBLISHED_FILES')
  assert.deepEqual(await readdir(interrupted),['marker'])
  const source=await checkpointAt(port)
  eligible(beforeFence,source)
  await stop(data)
  console.info('8.5 · two in-flight writes rolled back at shutdown, committed source preserved')
  await unlink(keyFile)
  await unlink(passfile)
  console.info('8.7/8.22 · both jobs before PostgreSQL, no duplicate or lost generation', daily.status, catchUp.status)
  // Keep the backup intact. A one-byte change in an expendable copy must prevent startup.
  assert.equal(active.size,0)
  const rollback=join(dir,'rollback')
  await cp(original,rollback,{recursive:true,errorOnExist:true,force:false})
  const control=join(rollback,'global','pg_control')
  const damaged=await readFile(control)
  damaged[0]^=1
  await writeFile(control,damaged)
  await assert.rejects(run(tool('pg_verifybackup'),[rollback]),e=>e.code===1&&e.stderr.includes('pg_control'))
  await copyFile(join(original,'global','pg_control'),control)
  await run(tool('pg_verifybackup'),[rollback])
  const priorPort=await launch(rollback,true)
  const recovered=await connectCopy(priorPort)
  try{
    await assert.rejects(recovered.query('DELETE FROM patients WHERE false'),{code:'25006'})
    await verify(recovered,binding,'legacy')
    await reconcile(recovered,before,false)
    // Exclusive rehearsal only, no application listener. Only this transaction can write.
    await recovered.query('BEGIN READ WRITE')
    try{
      await rehearseUpgrade(recovered,binding,before)
      await recovered.query('COMMIT')
    }catch(error){await recovered.query('ROLLBACK');throw error}
    await verify(recovered,binding,'web')
    await reconcile(recovered,before,true)
  }finally{await recovered.end();await stop(rollback)}
  await run(tool('pg_verifybackup'),[original])
  console.info('5.3 · corrupted copy rejected, original intact, 26 tables restored and upgraded again to 62')
  const received=recoverLatest?await recoverLatest(restorePoint.segment,restorePoint.latest.segment):null
  let prior,selected
  for(const [i,g] of last.keep.entries()){
    const started=performance.now()
    const to=join(dir,'restored-'+i)
    const archive=to+'.tar'
    const manifest=await measureVolume('restore-'+(i+1),async()=>{
      const file=received?join(received,'daily-'+cfg.epoch,g.date,g.id+'.json'):g.file
      const proof=await decryptArchiveToFile(file,datasetId,secret,archive)
      await mkdir(to,{mode:0o700})
      await run(tar,['-xf',archive,'-C',to])
      await run(tool('pg_verifybackup'),[to])
      return proof
    })
    assert.equal(active.size,0)
    const restoredPort=await launch(to,true)
    await assert.rejects(query(restoredPort,database,`DELETE FROM ${schema}.record_period_saves WHERE false`),{code:'25006'})
    const restored=await connectCopy(restoredPort)
    try{await verify(restored,binding,'web'); await checkBackupImage(restored,i===1)}finally{await restored.end()}
    const actual=await checkpointAt(restoredPort)
    const rows=actual.summary
    // Never print the row payload, even on failure.
    assert.ok(JSON.stringify(actual)===JSON.stringify(expected.get(g.id)),'RESTORED_ROWS_DIFFER')
    assert.equal(actual.rows.length,physicalTables)
    assert.equal(actual.rows.find(t=>t.name==='record_period_files').n,1)
    assert.equal(actual.rows.find(t=>t.name==='record_period_saves').n,i)
    if(prior){
      const delta=actual.rows.filter((table,n)=>JSON.stringify(table)!==JSON.stringify(prior[n])).map(t=>t.name)
      assert.deepEqual(delta.sort(),['clinic_operational_state','patient_identity_images','patient_image_events','record_period_saves'])
      // Compare an otherwise current manifest with just the obsolete pre-deletion image table.
      const oldImage = prior.find(t=>t.name==='patient_identity_images')
      assert.throws(()=>eligible(actual,{...actual,rows:actual.rows.map(t=>t.name===oldImage.name?oldImage:t)}),/UNRECONCILED_SOURCE/)
      if(pitr||process.argv.includes('--load'))assert.throws(()=>eligible(source,actual),/UNRECONCILED_SOURCE/)
      else{
        eligible(source,actual)
        selected = { to, point: manifest.at, started }
      }
      console.info('8.5 · erased image, new receipt and board revision detected, stale candidate excluded')
    }else{
      assert.throws(()=>eligible(source,actual),/UNRECONCILED_SOURCE/)
    }
    prior=actual.rows
    peak=Math.max(peak,await size(dir))
    await stop(to)
    const {tables,patients,visits,orders,positions,logs}=rows[0]
    const elapsedMs=Math.round(performance.now()-started)
    const archiveBytes=(await stat(archive)).size,clusterBytes=await size(to)
    assert.ok(archiveBytes>0&&clusterBytes>0)
    resources.copies.push({ ordinal: i + 1, elapsedMs, archiveBytes, clusterBytes })
    console.info('8.24',i+1,{tables,patients,visits,orders,positions,logs,elapsedMs,archiveBytes,clusterBytes})
  }
  // PITR and load mode both have new writes after the latest base.
  if(chain){
    assert.equal(active.size,0)
    selected=await measureVolume(mirror?'pitr-pair-and-final':'pitr-pair',()=>chain.replay({received,restorePoint,secret,source,eligible,launch,stop,checkpointAt,run,tar,size,
      verifyDir:folder=>run(tool('pg_verifybackup'),[folder])}))
    assert.equal(active.size,0)
    if(mirror)assert.ok(selected)
  }
  if(selected){
    assert.equal(active.size,0)
    const reviewedPort=await launch(selected.to)
    try{
      assert.equal(active.size,1)
      eligible(source,await checkpointAt(reviewedPort))
      await reviewRestored({
        hiddenValues,
        options: { ...runtime, port: reviewedPort },
        datasetId,
        epoch: cfg.epoch,
        loginPassword,
        point: selected.point,
        async changeGrant(position, account, permission) {
          // Inject drift only in the fenced fixture during OPS-05, never on the source cluster.
          assert.ok(active.size === 1 && active.has(selected.to))
          const copy = await connectCopy(reviewedPort)
          try {
            const result = await copy.query(
              `UPDATE user_positions SET permissions = array_remove(permissions, $3)
               WHERE position = $4 AND user_id = (SELECT id FROM users WHERE username = $5)
                 AND $3 = ANY(permissions)
                 AND EXISTS (SELECT FROM clinic_operational_state
                   WHERE id = 1 AND dataset_id = $1 AND recovery_epoch <> $2 AND recovery_review_required)`,
              [datasetId, cfg.epoch, permission, position, account]
            )
            assert.equal(result.rowCount, 1)
          } finally {
            await copy.end()
          }
        }
      })
      console.info(
        mirror?'8.10 · final PITR through OPS-05 and station re-enrolment (ms)':'8.10 · selected base through automated OPS-05 and station re-enrolment (ms)',
        Math.round(performance.now() - selected.started)
      )
    }finally{await stop(selected.to)}
  }else if(!chain){
    assert.ok(process.argv.includes('--load'))
    console.info('8.5 · workload after backup, no candidate released')
  }
  resources.workspace = {
    source: await size(data), retainedPair: await size(target), firstTwoBaseRuns: backupPeak, twoRestoreWorkspace: peak
  }
  console.info('8.24 · sampled bytes, not continuous high-water marks', resources.workspace)
}
async function cleanup() {
  Date.now = now
  secret?.fill(0)
  if (db) await db.pool.end()
  for (const data of active) await stop(data)
  const dirs = await readdir(dir, { withFileTypes: true })
  for (const item of dirs)
    if (item.isDirectory() && (await readdir(join(dir, item.name))).includes('postmaster.pid'))
      throw Error('CLUSTER_STILL_RUNNING')
  if (!active.size && dirname(await realpath(dir)) === root && /^cf-restore-[a-zA-Z0-9]{6}$/.test(basename(dir)))
    await rm(dir, { recursive: true })
}
try {
  await drill()
} finally {
  await cleanup()
}
if (loadProbe) console.info('1.6A · local observations', await loadProbe.save(root, resources))
