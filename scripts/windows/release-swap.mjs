// Adapted from Smart Weighbridge 4b2c2e4, maintenance/index.mjs.
// The journal stays outside the program. Only program directories are moved.
import {randomUUID} from 'node:crypto'
import {basename,dirname,join} from 'node:path'
import {lstat,rename,unlink,writeFile} from 'node:fs/promises'
import {folderId,separate} from './paths.mjs'
import {read} from './station.mjs'

export const present=async path=>{
  try{await lstat(path);return true}
  catch(error){if(error.code==='ENOENT')return false;throw error}
}
const journal=profile=>join(profile,'program-change.json')
export function siblings(program,id=randomUUID()){
  if(!/^[a-f0-9-]{36}$/.test(id))throw Error('INVALID_OPERATION')
  const parent=dirname(program), name=basename(program)
  return {id,staged:join(parent,name+'.staged-'+id),previous:join(parent,name+'.previous-'+id),
    rejected:join(parent,name+'.rejected-'+id)}
}

export async function swapProgram(cfg,program,operation,stagedKey,commit,checkpoint=()=>{},priorRelease){
  const {directory:profile,datasetId}=cfg
  const paths=siblings(program,operation.id)
  if(operation.staged!==paths.staged||folderId(paths.staged)!==stagedKey)throw Error('WRONG_STAGE')
  for(const dir of [profile,cfg.data,cfg.target])separate(dir,program)
  const file=journal(profile)
  const old=await present(program)?folderId(program):null
  if(await present(paths.previous)||await present(paths.rejected))throw Error('DESTINATION_EXISTS')
  // Publish the full recovery record before the first rename.
  await writeFile(file,JSON.stringify({id:paths.id,datasetId,program,old,stagedKey,priorRelease}),{flag:'wx',flush:true})
  await checkpoint('journal')
  if(old)await rename(program,paths.previous)
  await checkpoint('previous-preserved')
  await rename(paths.staged,program)
  await checkpoint('candidate-in-slot')
  await commit()
  await checkpoint('candidate-verified')
  await unlink(file)
  return {previous:old?paths.previous:null}
}

export async function recoverProgram(cfg,program,commit){
  const file=journal(cfg.directory)
  const record=await read(file)
  if(record.program!==program||record.datasetId!==cfg.datasetId)throw Error('WRONG_JOURNAL')
  const {previous,rejected}=siblings(program,record.id)
  const current=await present(program)?folderId(program):null
  const saved=await present(previous)?folderId(previous):null
  // Directory identity includes its current path. Compare the device, inode and
  // creation data stored by the transaction after normalizing to the original slot.
  const currentId=current?folderId(program,program):null
  const savedId=saved?folderId(previous,program):null
  const candidate=current?folderId(program,siblings(program,record.id).staged):null
  if(current&&currentId!==record.old&&candidate!==record.stagedKey)throw Error('UNRECOGNIZED_PROGRAM')
  if(saved&&savedId!==record.old)throw Error('UNRECOGNIZED_PREVIOUS')
  if(record.old&&!saved&&currentId!==record.old)throw Error('PREVIOUS_MISSING')
  if(current&&candidate===record.stagedKey){
    if(await present(rejected))throw Error('DESTINATION_EXISTS')
    await rename(program,rejected)
  }
  if(saved)await rename(previous,program)
  await commit(Boolean(record.old))
  await unlink(file)
}

export async function parkProgram(cfg,program,commit,priorRelease){
  const path=journal(cfg.directory)
  const parked=siblings(program)
  const old=folderId(program)
  for(const dir of [cfg.directory,cfg.data,cfg.target])separate(dir,program)
  await writeFile(path,JSON.stringify({id:parked.id,datasetId:cfg.datasetId,program,old,stagedKey:null,priorRelease}),{flag:'wx',flush:true})
  await rename(program,parked.previous)
  await commit(parked.previous,old)
  await unlink(path)
  return parked.previous
}
