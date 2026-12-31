// Disposable local PG18 only. Neither source nor restored copies expose an application port.
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {createHash,createPublicKey,randomUUID} from 'node:crypto'
import {appendFile,copyFile,mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {restoreWal} from '../web/wal.mjs'

const pgPath=file=>{
  const path=file.replaceAll('\\','/')
  if(!/^[\w .:/-]+$/.test(path))throw Error('UNSAFE_DRILL_PATH')
  return '"'+path+'"'
}
const targetName='cf_'+randomUUID().replaceAll('-','')
const hexadecimal=n=>n.toString(16).toUpperCase().padStart(8,'0')
function required(manifest,point){
  const ranges=manifest['WAL-Ranges']
  assert.equal(ranges.length,1)
  const [hi,lo]=ranges[0]['End-LSN'].split('/').map(v=>Number.parseInt(v,16))
  const timeline=hexadecimal(ranges[0].Timeline)
  assert.equal(timeline,point.segment.slice(0,8))
  const perId=2**32/point.bytes
  const start=hi*perId+Math.floor(lo/point.bytes)
  const end=parseInt(point.segment.slice(8,16),16)*perId+parseInt(point.segment.slice(16),16)
  assert.ok(end>=start&&end-start<128)
  return Array.from({length:end-start+1},(_,i)=>timeline+hexadecimal(Math.floor((start+i)/perId))+hexadecimal((start+i)%perId))
}
// A disposable copy of the control file lets the CLI re-read a known segment
// without ever changing a running server or reintroducing a recycled WAL file.
async function checkRetry(dir,settings,segment,folder,root){
  const data=join(dir,'writer-retry')
  await mkdir(data,{mode:0o700})
  for(const child of ['global','pg_wal'])await mkdir(join(data,child),{mode:0o700})
  for(const file of ['PG_VERSION','global/pg_control'])await copyFile(join(settings.data,file),join(data,file))
  const cfg=join(dir,'retry-config.json')
  const wal=join('pg_wal',segment)
  await copyFile(join(folder,segment),join(data,wal))
  const cli=async overrides=>{
    await writeFile(cfg,JSON.stringify({...settings,data,...overrides}),{mode:0o600})
    return promisify(execFile)(process.execPath,[resolve('scripts/web/wal.mjs'),cfg,wal,segment],
      {cwd:data,windowsHide:true,timeout:30000})
  }
  const refused=code=>error=>error.code===1&&error.stderr.trim()===code&&!error.stdout
  const receipt=()=>readFile(join(root,segment,'receipt.json'),'utf8')
  const original=await receipt()
  await cli({})
  await assert.rejects(cli({keyRef:'0'.repeat(64)}),refused('KEY_MISMATCH'))
  await assert.rejects(cli({systemId:'0'}),refused('CLUSTER_MISMATCH'))
  await writeFile(join(data,wal),'conflicting retry')
  await assert.rejects(cli({}),refused('WAL_CONFLICT'))
  assert.equal(await receipt(),original)
  console.info('8.23 · same WAL retry accepted unchanged, conflicting content, key and cluster refused')
}
export async function prepareWal({cfg,dir,data,pem,pool}){
  const {datasetId,epoch,bin,publicKey,target}=cfg
  const {rows:[{system,bytes}]}=await pool.query(`SELECT system_identifier::text AS system,
    pg_size_bytes(current_setting('wal_segment_size'))::integer AS bytes FROM pg_control_system()`)
  const keyRef=createHash('sha256').update(createPublicKey(pem).export({type:'spki',format:'der'})).digest('hex')
  const settings={datasetId,epoch,bin,publicKey,target,data,systemId:system,keyRef}
  const file=join(dir,'wal-config.json')
  await writeFile(file,JSON.stringify(settings),{mode:0o600,flag:'wx'})
  const writer=pgPath(resolve('scripts/web/wal.mjs'))
  const archiver=`${pgPath(process.execPath)} ${writer} ${pgPath(file)} "%p" "%f"`
  await appendFile(join(data,'postgresql.conf'),`\narchive_command = '${archiver}'\n`)
  await pool.query('SELECT pg_reload_conf()')
  const root=join(target,'wal-'+system+'-'+epoch)
  const seen=async segment=>{
    for(let i=0;i<200;i++){
      const {rows:[info]}=await pool.query('SELECT last_archived_wal,failed_count::int FROM pg_stat_archiver')
      if(info.failed_count>0)throw Error('ARCHIVER_FAILED')
      if(info.last_archived_wal&&(!segment||info.last_archived_wal>=segment)){
        const names=await readdir(root)
        if(!segment||names.includes(segment))return names
      }
      await wait(150)
    }
    throw Error('ARCHIVER_TIMEOUT')
  }
  await pool.query('SELECT pg_switch_wal()')
  await seen()
  const {stdout}=await promisify(execFile)(process.execPath,[resolve('scripts/web/wal-status.mjs'),file,'60'],
    {windowsHide:true,timeout:30000})
  const observed=JSON.parse(stdout)
  assert.equal(observed.status,'OBSERVED')
  assert.equal(observed.disk.segmentBytes,bytes)
  assert.ok(observed.published>0)
  assert.ok(!stdout.includes(data)&&!stdout.includes(datasetId)&&!stdout.includes(keyRef))
  console.info('8.23 · WAL status on PG18', {published:observed.published,waiting:observed.waiting.count,
    pending:observed.pending.count,shared:observed.disk.shared,bytes})
  console.info('8.23 · PG18 archive_command active, encrypted WAL outside PGDATA')
  return {
    async mark(pool,snapshot,includeLatest=false){
      // Create two distinct durable changes in this segment. Only the first may be replayed.
      const change=()=>pool.query(`WITH state AS (
        UPDATE clinic_operational_state SET board_revision=board_revision+1 WHERE id=1 RETURNING board_revision)
        INSERT INTO audit_logs(id,actor_kind,action_code,entity_type,entity_id,after_state)
        SELECT uuidv4(),'SYSTEM','LOCAL_PITR_PROBE','DRILL','TEST',jsonb_build_object('revision',board_revision) FROM state`)
      await appendFile(join(data,'postgresql.conf'),'archive_timeout = 5s\n')
      await pool.query('SELECT pg_reload_conf()')
      for(let i=0;;i++){
        if((await pool.query('SHOW archive_timeout')).rows[0].archive_timeout==='5s')break
        assert.ok(i<50)
        await wait(100)
      }
      await pool.query('SELECT pg_switch_wal()')
      const start=performance.now()
      await change()
      const expected=await snapshot()
      const {rows:[{segment}]}=await pool.query('SELECT pg_walfile_name(pg_create_restore_point($1)) AS segment',[targetName])
      await change()
      // A second named point includes the final committed write. The earlier point stays ineligible.
      let latest
      if(includeLatest){
        const name=targetName+'_final'
        const {rows:[end]}=await pool.query(
          'SELECT pg_walfile_name(pg_create_restore_point($1)) AS segment, clock_timestamp() AS at',[name])
        latest={segment:end.segment,point:end.at.getTime(),name,bytes}
      }
      const saved=await seen(latest?.segment??segment)
      const elapsedMs=Math.round(performance.now()-start)
      assert.ok(saved.some(n=>n.endsWith('.backup')))
      console.info('8.10 · archive_timeout 5s, first write to archived target (ms)',elapsedMs)
      return {segment,bytes,expected,latest}
    },
    async replay({received,restorePoint,secret,source,eligible,launch,stop,checkpointAt,run,tar,size,verifyDir}){
      const {expected,segment}=restorePoint
      assert.throws(()=>eligible(source,expected),/UNRECONCILED_SOURCE/)
      const folder=join(dir,'wal-verified')
      await mkdir(folder,{mode:0o700})
      // Negative rehearsals use only throwaway copies. Never edit a valid archive.
      const missing=join(dir,'missing')
      await mkdir(missing,{mode:0o700})
      await copyFile(join(target,'dataset.id'),join(missing,'dataset.id'))
      const copy=join(missing,'wal-'+system+'-'+epoch)
      await mkdir(copy,{mode:0o700})
      const wrong={...settings,target:missing}
      await assert.rejects(restoreWal(wrong,segment,secret,folder),{code:'ENOENT'})
      await assert.rejects(restoreWal({...settings,epoch:randomUUID()},segment,secret,folder),{code:'ENOENT'})
      await assert.rejects(restoreWal({...settings,datasetId:randomUUID()},segment,secret,folder),/DATASET_MISMATCH/)
      await assert.rejects(restoreWal(settings,segment,Buffer.alloc(0),folder))
      await assert.rejects(restoreWal(settings,'../'+segment,secret,folder))
      const bad=join(copy,segment)
      await mkdir(bad,{mode:0o700})
      for(const f of await readdir(join(root,segment)))await copyFile(join(root,segment,f),join(bad,f))
      const encrypted=join(bad,(await readdir(bad)).find(n=>n.endsWith('.enc')))
      const corrupt=await readFile(encrypted)
      corrupt[0]^=1
      await writeFile(encrypted,corrupt)
      await assert.rejects(restoreWal(wrong,segment,secret,folder),/ARCHIVE_DAMAGED/)
      assert.deepEqual(await readdir(folder),[])
      console.info('8.23 · missing, wrong epoch, dataset, private key, unsafe name and damaged WAL refused')
      await restoreWal(settings,segment,secret,folder)
      await assert.rejects(restoreWal(settings,segment,secret,folder),{code:'EEXIST'})
      await assert.rejects(restoreWal(settings,segment,secret,root),/UNSAFE_DIRECTORY/)
      await checkRetry(dir,settings,segment,folder,root)
      const fetch=join(dir,'fetch.cjs')
      await writeFile(fetch,`const fs=require('node:fs'),path=require('node:path')
const [source,name,dest]=process.argv.slice(2)
if(!/^replay-[012]-wal$/.test(source)||!/^[A-F0-9]{24}$/.test(name)||path.resolve(dest)!==path.resolve("pg_wal","RECOVERYXLOG"))process.exit(1)
try{fs.copyFileSync(path.join(__dirname,source,name),dest,fs.constants.COPYFILE_EXCL)}catch{process.exit(1)}`,{flag:'wx'})
      let verifiedBytes=0
      let selected
      const {latest}=restorePoint
      for(const index of latest?[0,1,2]:[0,1]){
        const final=index===2
        const baseIndex=final?1:index
        const walDir='replay-'+index+'-wal'
        const staging=join(dir,walDir)
        await mkdir(staging,{mode:0o700})
        const restore=`${pgPath(process.execPath)} ${pgPath(fetch)} ${walDir} "%f" "%p"`
        const start=performance.now()
        const to=join(dir,'replay-'+index)
        await mkdir(to,{mode:0o700})
        await run(tar,['-xf',join(dir,'restored-'+baseIndex+'.tar'),'-C',to])
        await verifyDir(to)
        const manifest=JSON.parse(await readFile(join(to,'backup_manifest'),'utf8'))
        const needed=required(manifest,final?latest:restorePoint)
        for(const name of needed)await restoreWal(received?{...settings,target:received}:settings,name,secret,staging)
        verifiedBytes+=await size(staging)
        await appendFile(join(to,'postgresql.auto.conf'),`
archive_mode=off
restore_command='${restore}'
recovery_target_name='${final?latest.name:targetName}'
recovery_target_action='promote'
recovery_target_timeline='current'
`)
        await writeFile(join(to,'recovery.signal'),'',{flag:'wx'})
        const server=await launch(to,true)
        try{
          const actual=await checkpointAt(server)
          if(final){
            eligible(source,actual)
            assert.equal(actual.summary[0].logs,source.summary[0].logs)
            selected={to,point:latest.point,started:start}
            console.info('8.9 · final PITR matches fenced source',{tables:actual.rows.length,segments:needed.length})
            continue
          }
          eligible(expected,actual)
          assert.throws(()=>eligible(source,actual),/UNRECONCILED_SOURCE/)
          const logs=actual.summary[0].logs
          assert.equal(Number(logs)+1,Number(source.summary[0].logs))
          console.info('8.10/24 · PITR',index+1,{segments:needed.length,tables:actual.rows.length,logs,elapsedMs:Math.round(performance.now()-start)})
        }finally{await stop(to)}
      }
      console.info('8.10 · both earlier points rejected, later write excluded',{walBytes:await size(root),verifiedBytes})
      return selected
    }
  }
}
