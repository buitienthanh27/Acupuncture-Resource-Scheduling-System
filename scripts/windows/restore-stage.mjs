// Prepare an isolated restore. No service registration, launch, activation or mutation of the source.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdir,readFile,stat,unlink,writeFile} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {z} from 'zod'
import {empty,executable,local,root,system,distinct,read} from './station.mjs'
import {digest,folderId,guard,stamp} from './paths.mjs'
import {decryptArchiveToFile} from '../../dist/backend/infrastructure/repositories/identity/archive.js'

const entry=z.strictObject({manifest:z.string(),sha256:z.string().regex(/^[a-f0-9]{64}$/)})
const input=z.strictObject({destination:z.string(),datasetId:z.uuid(),base:entry,wal:z.array(entry),keyFile:z.string()})
const run=(file,args)=>promisify(execFile)(file,args,{windowsHide:true,timeout:120000,maxBuffer:32*1024*1024})
const authFile=async(e,datasetId,key,target)=>{
  const before=stamp(e.manifest)
  if(await digest(e.manifest)!==e.sha256)throw Error('WRONG_MANIFEST')
  const m=await decryptArchiveToFile(e.manifest,datasetId,key,target)
  if(before!==stamp(e.manifest)){await unlink(target);throw Error('CHANGED_MANIFEST')}
  return m
}

export async function prepareRestore({destination,datasetId,base,wal},key){
  const dir=await local(destination)
  const sources=await Promise.all([base,...wal].map(e=>local(dirname(e.manifest))))
  distinct([await local(root),dir,...new Set(sources)])
  await empty(dir)
  const sid=(await run(system('whoami.exe'),['/user','/fo','csv','/nh'])).stdout.match(/S-1-5-[0-9-]+/)?.[0]
  if(!sid)throw Error('ACCOUNT')
  await run(system('icacls.exe'),[dir,'/inheritance:r','/grant:r','*'+sid+':(OI)(CI)F','*S-1-5-18:(OI)(CI)F','*S-1-5-32-544:(OI)(CI)F'])
  const folder={path:dir,key:folderId(dir)}
  const tar=join(dir,'archive.tar')
  const bin=system('tar.exe')
  const detached=join(dir,'data'),log=join(dir,'wal')
  let written=false
  try{
    const m=await authFile(base,datasetId,key,tar)
    written=true
    if(m.format!=='CLINICFLOW-BASE-1')throw Error('WRONG_BASE')
    const verbose=(await run(bin,['-tvf',tar])).stdout.trim().split(/\r?\n/)
    const names=(await run(bin,['-tf',tar])).stdout.trim().split(/\r?\n/)
    if(!names.length||verbose.length!==names.length||verbose.some(line=>!/^[-d]/.test(line)))throw Error('UNSAFE_ARCHIVE')
    for(const name of names){
      if(!/^[.A-Za-z0-9_+/-]+$/.test(name)||name.startsWith('/')||
        name.split('/').some(part=>part==='..'||/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(part)))throw Error('UNSAFE_ARCHIVE_PATH')
    }
    guard(folder)
    await mkdir(detached)
    await mkdir(log)
    await run(bin,['-xf',tar,'-C',detached])
    if((await readFile(join(detached,'PG_VERSION'),'utf8')).trim()!=='18')throw Error('WRONG_POSTGRES')
    await run(executable('pg_verifybackup'),[detached])
    const verified=new Map()
    for(const [index,file] of wal.entries()){
      const info=await read(file.manifest)
      if(info.epoch!==m.epoch||info.datasetId!==datasetId||
        !/^(?:[A-F0-9]{24}(?:\.[A-F0-9]{8}\.backup)?|[A-F0-9]{8}\.history)$/.test(info.source))throw Error('WRONG_WAL')
      const original=verified.get(info.source)
      const path=join(log,original?'check-'+index+'.partial':info.source)
      const part=await authFile(file,datasetId,key,path)
      try{
        if(part.format!=='CLINICFLOW-WAL-1'||part.source!==info.source||part.epoch!==m.epoch)throw Error('WRONG_WAL')
        if(original&&await digest(path)!==original)throw Error('WAL_CONFLICT')
        if(!original)verified.set(info.source,await digest(path))
      }finally{if(original)await unlink(path)}
      guard(folder)
    }
    await writeFile(join(dir,'staged.json'),JSON.stringify({datasetId,epoch:m.epoch,base:m.id,walCount:verified.size}),{flag:'wx',flush:true})
    return {data:detached,wal:log}
  }finally{
    guard(folder)
    if(written)await unlink(tar)
  }
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const opts=input.parse(await read(process.argv[2]))
    if((await stat(opts.keyFile)).size>16384)throw Error('INVALID_OWNER_KEY')
    const key=await readFile(opts.keyFile)
    try{await prepareRestore(opts,key)}finally{key.fill(0)}
    console.log('Verified stage ready for isolated PostgreSQL. No production cutover performed.')
  }catch{
    console.error('Recovery preparation stopped. Inspect the protected staging folder and verify the manifest, source and Owner key.')
    process.exitCode=1
  }
}
