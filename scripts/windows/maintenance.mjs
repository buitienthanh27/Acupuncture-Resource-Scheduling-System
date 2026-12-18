import {readFile,readdir} from 'node:fs/promises'
import {join,resolve,sep,relative} from 'node:path'
import {createHash} from 'node:crypto'
import {guard,digest,stamp} from './paths.mjs'
import {loadStation,read,validateBinding} from './station.mjs'

export async function verifyRelease(target,expected,{installed=false,provisioning=false}={}){
  const contents=await readFile(join(target,'release.json'),'utf8')
  if(createHash('sha256').update(contents).digest('hex')!==expected)throw Error('MANIFEST')
  const manifest=JSON.parse(contents)
  const extra=new Set(['release.json',...(installed?['resources/app/station.ref']:[]),...(provisioning?['provision.lock']:[])])
  for(const entry of await readdir(target,{recursive:true,withFileTypes:true})){
    const name=relative(target,join(entry.parentPath,entry.name)).split(sep).join('/')
    if(entry.isSymbolicLink()||(!entry.isDirectory()&&!Object.hasOwn(manifest.files,name)&&!extra.has(name)))throw Error('UNLISTED_RELEASE_FILE')
  }
  const entries=Object.entries(manifest.files)
  async function verify(){
    while(entries.length){
    const [name,checksum]=entries.pop()
    const file=resolve(target,name)
    if(!file.startsWith(resolve(target)+sep))throw Error('PATH')
    const before=stamp(file)
    if(await digest(file)!==checksum||stamp(file)!==before)throw Error('MODIFIED_RELEASE')
    }
  }
  await Promise.all(Array.from({length:6},verify))
  return manifest
}
export async function inspectExisting(){
  const cfg=await loadStation()
  return inspectBinding(cfg.directory,cfg.datasetId)
}
export async function inspectBinding(directory,datasetId){
  const cfg=await validateBinding(directory)
  if(cfg.datasetId!==datasetId)throw Error('DATASET')
  guard({path:cfg.target,key:cfg.targetKey})
  for(const dir of [cfg.directory,cfg.data,cfg.target])if((await readFile(join(dir,'dataset.id'),'utf8')).trim()!==cfg.datasetId)throw Error('DATASET')
  if((await readFile(join(cfg.data,'PG_VERSION'),'utf8')).trim()!=='18')throw Error('MAJOR')
  const monitor=await read(join(cfg.directory,'monitor.json'))
  if(monitor.datasetId!==cfg.datasetId||monitor.systemIdentifier!==cfg.systemIdentifier||monitor.target!==cfg.target)throw Error('MISMATCH')
  return cfg
}
