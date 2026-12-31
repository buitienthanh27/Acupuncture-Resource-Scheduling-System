// PostgreSQL archive_command. No database login or Owner private key on the writer.
import {execFile} from 'node:child_process'
import {createHash,createPublicKey} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {link,lstat,mkdir,mkdtemp,open,readFile,realpath,rename,rmdir,statfs,unlink,writeFile} from 'node:fs/promises'
import {isAbsolute,join} from 'node:path'
import {promisify} from 'node:util'
import {z} from 'zod'
import {decryptArchiveToFile,inspectArchive,sealArchive} from '../../dist/backend/infrastructure/repositories/identity/archive.js'
import {isolatedDirectory,regular,within} from './backup-paths.mjs'

const path=z.string().refine(isAbsolute)
const config=z.strictObject({
  datasetId:z.uuid(),epoch:z.uuid(),systemId:z.string().regex(/^[0-9]{1,20}$/),
  data:path,bin:path,target:path,publicKey:path,keyRef:z.string().regex(/^[a-f0-9]{64}$/)
})
export const walName=z.string().regex(/^(?:[A-F0-9]{24}(?:\.[A-F0-9]{8}\.backup)?|[A-F0-9]{8}\.history)$/)
const format='CLINICFLOW-WAL-1'
const digest=async file=>{
  const hash=createHash('sha256')
  for await(const chunk of createReadStream(file))hash.update(chunk)
  return hash.digest('hex')
}
async function sync(file,directory=false){
  if(directory&&process.platform==='win32')return
  const handle=await open(file,directory?'r':'r+')
  try{await handle.sync()}finally{await handle.close()}
}
async function exists(path){
  try{await lstat(path);return true}catch(error){if(error.code!=='ENOENT')throw error;return false}
}
export async function readSegment(dir,cfg,name){
  await isolatedDirectory(dir)
  const file=join(dir,'receipt.json')
  await regular(file)
  if((await lstat(file)).size>1024)throw Error('WAL_MISMATCH')
  const receipt=z.strictObject({id:z.uuid(),input:z.hash('sha256'),manifest:z.hash('sha256')}).parse(JSON.parse(await readFile(file,'utf8')))
  const manifest=join(dir,receipt.id+'.json')
  await regular(manifest)
  await regular(join(dir,receipt.id+'.enc'))
  const {m}=await inspectArchive(manifest,cfg.datasetId)
  if(m.format!==format||m.epoch!==cfg.epoch||m.source!==name||m.keyRef!==cfg.keyRef||
    receipt.manifest!==await digest(manifest))throw Error('WAL_MISMATCH')
  return {manifest,receipt,m}
}
async function storage(cfg){
  const target=await isolatedDirectory(cfg.target)
  const binding=join(target,'dataset.id')
  await regular(binding)
  if((await readFile(binding,'utf8')).trim()!==cfg.datasetId)throw Error('DATASET_MISMATCH')
  return join(target,'wal-'+cfg.systemId+'-'+cfg.epoch)
}

export const walOverhead=65536n

export async function walSource(settings,validateInput){
  await regular(path.parse(settings))
  const cfg=config.parse(JSON.parse(await readFile(settings,'utf8')))
  const root=await storage(cfg)
  const data=await realpath(cfg.data)
  await regular(cfg.publicKey)
  const target=await realpath(cfg.target)
  for(const file of [settings,cfg.publicKey]){
    const resolved=await realpath(file)
    if(within(target,resolved)||within(data,resolved))throw Error('UNSAFE_DIRECTORY')
  }
  await validateInput?.(data)
  const control=join(cfg.bin,process.platform==='win32'?'pg_controldata.exe':'pg_controldata')
  const {stdout}=await promisify(execFile)(control,[data],{windowsHide:true,timeout:10000,env:{...process.env,LC_ALL:'C',LANGUAGE:'C'}})
  if(/^Database system identifier:\s+([0-9]+)\s*$/m.exec(stdout)?.[1]!==cfg.systemId)throw Error('CLUSTER_MISMATCH')
  const key=await readFile(cfg.publicKey,'utf8')
  const publicDer=createPublicKey(key).export({format:'der',type:'spki'})
  if(createHash('sha256').update(publicDer).digest('hex')!==cfg.keyRef)throw Error('KEY_MISMATCH')
  return {cfg,root,data,key,control:stdout}
}

export async function archiveWal(settings,input,segment){
  const name=walName.parse(segment)
  const {cfg,root,key}=await walSource(settings,async data=>{
    await regular(input)
    if(await realpath('.')!==data||await realpath(input)!==join(data,'pg_wal',name))throw Error('SOURCE_MISMATCH')
  })
  if(!await exists(root))await mkdir(root,{mode:0o700})
  await isolatedDirectory(root)
  const final=join(root,name)
  const sha=await digest(input)
  if(await exists(final)){
    // A repeated call after a crash may only acknowledge the identical input.
    const {receipt}=await readSegment(final,cfg,name)
    if(receipt.input!==sha)throw Error('WAL_CONFLICT')
  }else{
    const info=await lstat(input,{bigint:true})
    const space=await statfs(root,{bigint:true})
    if(space.bavail*space.bsize<info.size+walOverhead)throw Error('SPACE')
    // A failed write stays unpublished for inspection. Never replace a prior segment.
    const stage=await mkdtemp(join(root,'.pending-'))
    const manifest=await sealArchive(createReadStream(input),Promise.resolve(),stage,key,cfg.datasetId,cfg.epoch,format,name)
    const {m,path:encrypted}=await inspectArchive(manifest,cfg.datasetId)
    if(BigInt(m.size)!==info.size||await digest(input)!==sha)throw Error('WAL_CHANGED')
    const receipt=join(stage,'receipt.json')
    await writeFile(receipt,JSON.stringify({id:m.id,input:sha,manifest:await digest(manifest)}),{mode:0o600,flag:'wx'})
    for(const file of [encrypted,manifest,receipt])await sync(file)
    await sync(stage,true)
    await rename(stage,final)
  }
  await sync(root,true)
  await sync(await realpath(cfg.target),true)
}

// Called only by the isolated recovery operator. The destination must be new.
export async function restoreWal(settings,segment,key,staging){
  const cfg=config.parse(settings)
  const name=walName.parse(segment)
  const destination=await isolatedDirectory(staging)
  const root=await storage(cfg)
  await isolatedDirectory(root)
  const target=await realpath(cfg.target)
  if(within(target,destination)||within(destination,target))throw Error('UNSAFE_DIRECTORY')
  const {manifest,receipt}=await readSegment(join(root,name),cfg,name)
  const temp=await mkdtemp(join(destination,'.decrypt-'))
  const plain=join(temp,name)
  try{
    const m=await decryptArchiveToFile(manifest,cfg.datasetId,key,plain)
    if(m.format!==format||m.epoch!==cfg.epoch||m.source!==name||m.keyRef!==cfg.keyRef||
      m.id!==receipt.id||await digest(plain)!==receipt.input)throw Error('WAL_MISMATCH')
    await link(plain,join(destination,name))
  }finally{
    if(await exists(plain))await unlink(plain)
    await rmdir(temp)
  }
}

// Fail closed on runtimes that cannot distinguish a CLI from a module import.
if(typeof import.meta.main!=='boolean')throw Error('UNSUPPORTED_NODE')
if(import.meta.main){
  archiveWal(...process.argv.slice(2)).catch(error=>{
    const known=['WAL_MISMATCH','WAL_CONFLICT','WAL_CHANGED','SPACE','UNSAFE_DIRECTORY','UNSAFE_FILE',
      'DATASET_MISMATCH','CLUSTER_MISMATCH','KEY_MISMATCH','SOURCE_MISMATCH','ARCHIVE_DAMAGED']
    console.error(known.includes(error.message)?error.message:'WAL_ARCHIVE_FAILED')
    process.exitCode=1
  })
}
