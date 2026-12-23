// Run by the technician from a verified offline release. No passwords or recovery keys on the command line.
import {pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
import {open,readFile,unlink} from 'node:fs/promises'
import {z} from 'zod'
import {root,read,atomic,requireWindows11} from './station.mjs'
import {preflight,provision} from './provision.mjs'
import {verifyRelease} from './maintenance.mjs'
import {folderId,stamp} from './paths.mjs'

const profile=z.strictObject({
  directory:z.string(),data:z.string(),target:z.string(),publicKeyFile:z.string(),
  port:z.int().min(1024).max(65535),requiredBytes:z.int().positive(),
  attemptsPerMinute:z.int().positive(),failureLimit:z.int().positive(),cooldownMs:z.int().positive(),
  expected:z.array(z.strictObject({start:z.int().min(0).max(1439),end:z.int().min(1).max(1440)})
    .refine(x=>x.start<x.end)).nonempty()
})
export async function readProfile(file){
  const p=profile.parse(await read(file))
  return {...p,publicPem:await readFile(p.publicKeyFile,'utf8')}
}
async function install(){
  requireWindows11()
  const [action,file,digest,...extra]=process.argv.slice(2)
  if(!['check','initialize','initialize-station'].includes(action)||extra.length||!/^[a-f0-9]{64}$/.test(digest))throw Error('USAGE')
  const program=resolve(root,'../..')
  folderId(program)
  const input=await readProfile(file)
  // Same exclusive preflight for both paths, adapted from standalone-installer.nsh customInit.
  const path=join(program,'provision.lock')
  const lock=await open(path,'wx')
  const before=stamp(path)
  try{
    await verifyRelease(program,digest,{provisioning:true})
    await preflight(input)
    if(action!=='check'){
      const setup=await provision(input,{station:action==='initialize-station'})
      await atomic(join(setup.directory,'installation.json'),{program,release:digest,datasetId:setup.datasetId})
      console.log('Station provisioned. Registration and handover are separate.')
    }else console.log('Preflight passed. No cluster created.')
  }finally{
    await lock.close()
    if(stamp(path)===before)await unlink(path)
  }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)install().catch(e=>{
  console.error('Station setup stopped.',/^[A-Z_]+$/.test(e.message)?e.message:'Check the release, lock, paths, profile and rights.')
  process.exitCode=1
})
