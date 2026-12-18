import {createHash,randomUUID} from 'node:crypto'
import {open,readFile,readdir,mkdir,link,unlink,stat} from 'node:fs/promises'
import {join} from 'node:path'
import {z} from 'zod'
import {atomic,protect,read} from './station.mjs'
import {cloudinary,cloudConfig,sha256} from './cloudinary.mjs'
import {inspectArchive} from '../../dist/backend/infrastructure/repositories/identity/archive.js'

const partLimit=5_000_000
const part=z.strictObject({bytes:z.int().positive().max(partLimit),sha256:z.string().regex(/^[a-f0-9]{64}$/)})
const indexSchema=z.strictObject({id:z.uuid(),datasetId:z.uuid(),epoch:z.uuid(),parts:z.array(part).nonempty(),
  manifestSha:z.string().regex(/^[a-f0-9]{64}$/)})
const baseId=(dataset,epoch,id)=>'cf-'+dataset+'-'+epoch+'-'+id
const partId=(id,partNumber)=>id+'-'+String(partNumber).padStart(6,'0')+'.enc'

async function uploadArchive(cloud,file,manifest,datasetId,epoch){
  const {m,path}=await inspectArchive(manifest,datasetId)
  if(m.epoch!==epoch)throw Error('INVALID_EPOCH')
  const id=baseId(datasetId,epoch,m.id)
  const manifestBytes=await readFile(manifest)
  const index={id:m.id,datasetId,epoch,parts:[],manifestSha:sha256(manifestBytes)}
  const total=createHash('sha256')
  const fd=await open(path,'r')
  try{
    for(let offset=0;offset<m.size;){
      const buffer=Buffer.allocUnsafe(Math.min(m.size-offset,partLimit))
      const {bytesRead}=await fd.read(buffer,0,buffer.length,offset)
      if(bytesRead!==buffer.length)throw Error('ARCHIVE_CHANGED')
      total.update(buffer)
      await cloud.put(partId(id,index.parts.length),buffer)
      index.parts.push({bytes:buffer.length,sha256:sha256(buffer)})
      offset+=buffer.length
    }
  }finally{await fd.close()}
  if(total.digest('hex')!==m.sha256)throw Error('ARCHIVE_CHANGED')
  await cloud.put(id+'.manifest.json',manifestBytes)
  // Publish last. An uploaded part by itself is never a usable generation.
  await cloud.put(id+'.index.json',Buffer.from(JSON.stringify(index)))
  await atomic(file,{provider:'cloudinary',namespace:cloud.namespace,sha256:m.sha256,id:m.id})
}

export async function syncArchive(cfg,epoch,cloud){
  const {target,directory,datasetId}=cfg
  const result={provider:'cloudinary',datasetId,epoch,walAt:null,uploaded:[],failed:true,asOf:Date.now()}
  try{
    if((await readFile(join(target,'dataset.id'),'utf8')).trim()!==datasetId)throw Error('WRONG_TARGET')
    const receipts=join(directory,'cloudinary-receipts',epoch)
    await mkdir(receipts,{recursive:true})
    const list=[]
    for(const name of await readdir(target)){
      if(!/^[a-f0-9-]{36}\.json$/.test(name))continue
      const file=join(target,name)
      if((await stat(file)).size>16384)throw Error('MANIFEST')
      const entry=await read(file)
      if(entry.epoch!==epoch||entry.datasetId!==datasetId)continue
      if(name!==entry.id+'.json'||!z.uuid().safeParse(entry.id).success)throw Error('INVALID_NAME')
      list.push(entry)
    }
    for(const m of list.sort((a,b)=>Number(!a.source)-Number(!b.source)||a.at-b.at)){
      const receipt=join(receipts,m.id+'.json')
      const prior=await read(receipt).catch(e=>{if(e.code==='ENOENT')return null;throw e})
      if(prior?.provider!=='cloudinary'||prior.namespace!==cloud.namespace||prior.sha256!==m.sha256){
        await uploadArchive(cloud,receipt,join(target,m.id+'.json'),datasetId,epoch)
      }
      if(m.format==='CLINICFLOW-BASE-1')result.uploaded.push(m.id)
      if(m.format==='CLINICFLOW-WAL-1'&&/^[A-F0-9]{24}$/.test(m.source)&&Number.isSafeInteger(m.sourceAt)){
        result.walAt=Math.max(result.walAt??0,m.sourceAt)
      }
    }
    result.failed=false
  }finally{
    result.asOf=Date.now()
    await atomic(join(directory,'replication.json'),result)
  }
  return result
}

export async function recoverCloudArchive(cloud,{datasetId,epoch,id},directory){
  z.tuple([z.uuid(),z.uuid(),z.uuid()]).parse([datasetId,epoch,id])
  const name=baseId(datasetId,epoch,id)
  const index=indexSchema.parse(JSON.parse(await cloud.get(name+'.index.json',5_000_000)))
  if(index.id!==id||index.datasetId!==datasetId||index.epoch!==epoch)throw Error('WRONG_ARCHIVE_INDEX')
  const bytes=await cloud.get(name+'.manifest.json',16_384)
  if(sha256(bytes)!==index.manifestSha)throw Error('MANIFEST_CHECKSUM')
  const manifest=JSON.parse(bytes)
  if(manifest.id!==id||manifest.datasetId!==datasetId||manifest.epoch!==epoch)throw Error('WRONG_ARCHIVE_MANIFEST')
  const temporary=join(directory,id+'.'+randomUUID()+'.partial')
  const metaTemp=temporary+'.json'
  const binary=join(directory,id+'.enc')
  const path=join(directory,id+'.json')
  const fd=await open(temporary,'wx')
  let linked=false,published=false,metaOwned=false
  try{
    const hash=createHash('sha256')
    let offset=0
    for(const [i,expected] of index.parts.entries()){
      const part=await cloud.get(partId(name,i),expected.bytes)
      if(part.length!==expected.bytes||sha256(part)!==expected.sha256)throw Error('PART_CHECKSUM')
      if((await fd.write(part,0,part.length,offset)).bytesWritten!==part.length)throw Error('DISK_WRITE')
      offset+=part.length
      hash.update(part)
    }
    if(manifest.size!==offset||manifest.sha256!==hash.digest('hex'))throw Error('ARCHIVE_CHECKSUM')
    await fd.sync()
    await link(temporary,binary);linked=true
    const meta=await open(metaTemp,'wx')
    metaOwned=true
    try{await meta.writeFile(bytes);await meta.sync()}finally{await meta.close()}
    await link(metaTemp,path);published=true
    await inspectArchive(path,datasetId)
    return path
  }catch(error){
    if(published)await unlink(path)
    if(linked)await unlink(binary)
    throw error
  }finally{
    await fd.close();await unlink(temporary)
    if(metaOwned)await unlink(metaTemp)
  }
}

export function parseCredential(value){
  const {folderRole,config}=z.strictObject({
    folderRole:z.literal('Contributor'),config:cloudConfig
  }).parse(value)
  return {folderRole,config}
}
export async function loadCloud(cfg){
  const {secret}=z.strictObject({secret:z.base64()}).parse(await read(join(cfg.directory,'private','cloudinary.json')))
  return cloudinary(parseCredential(JSON.parse(protect(secret,true,true))).config)
}
export async function replicate(cfg){
  const monitor=await read(join(cfg.directory,'monitor.json'))
  if(cfg.systemIdentifier!==monitor.systemIdentifier||cfg.datasetId!==monitor.datasetId||monitor.target!==cfg.target)throw Error('WRONG_PROFILE')
  await syncArchive(cfg,z.uuid().parse(monitor.epoch),await loadCloud(cfg))
}
