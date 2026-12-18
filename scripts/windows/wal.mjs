// PostgreSQL invokes this process on archive completion. Returning nonzero leaves the original WAL for retry.
import {createReadStream} from 'node:fs'
import {readFile,realpath,stat} from 'node:fs/promises'
import {guard} from './paths.mjs'
import {join,resolve} from 'node:path'
import {loadStation,read} from './station.mjs'
import {pendingRestore} from '../../dist/backend/infrastructure/repositories/identity/recovery.js'
import {sealArchive} from '../../dist/backend/infrastructure/repositories/identity/archive.js'
import {measureTarget} from '../../dist/backend/infrastructure/repositories/identity/monitor.js'
async function archive(){
  const cfg=await loadStation()
  const {datasetId,systemIdentifier,epoch}=await read(join(cfg.directory,'monitor.json'))
  const marker=await pendingRestore(cfg.directory)
  if(marker&&(marker.datasetId!==datasetId||marker.epoch!==epoch))throw Error('PENDING_EPOCH_CHANGE')
  const [file,name]=process.argv.slice(2)
  if(!/^(?:[A-F0-9]{24}(?:\.[A-F0-9]{8}\.backup)?|[A-F0-9]{8}\.history)$/.test(name))throw Error('NAME')
  const source=await realpath(file)
  if(cfg.datasetId!==datasetId||cfg.systemIdentifier!==systemIdentifier||
    source.toLowerCase()!==resolve(cfg.data,'pg_wal',name).toLowerCase())throw Error('MISMATCH')
  guard({path:cfg.target,key:cfg.targetKey})
  const info=await stat(source)
  const bytes=info.size
  const disk=await measureTarget(cfg.target,datasetId,bytes)
  if(disk.missing||disk.freeBytes===null||disk.freeBytes<bytes)throw Error('SPACE')
  const pem=await readFile(join(cfg.directory,'owner-public.pem'),'utf8')
  await sealArchive(createReadStream(source),Promise.resolve(),cfg.target,pem,datasetId,epoch,'CLINICFLOW-WAL-1',name,Math.floor(info.mtimeMs))
}
archive().catch(()=>{console.error('ClinicFlow WAL archive unavailable');process.exitCode=1})
