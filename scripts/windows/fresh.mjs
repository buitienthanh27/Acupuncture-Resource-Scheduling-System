// Entry point used by the offline NSIS payload before it writes in the selected program directory.
import {basename,dirname,join,resolve} from 'node:path'
import {mkdir,cp,readdir} from 'node:fs/promises'
import {root,local,distinct,empty,requireWindows11} from './station.mjs'
import {present} from './release-swap.mjs'
import {folderId,guard} from './paths.mjs'
import {preflight} from './provision.mjs'
import {verifyRelease} from './maintenance.mjs'
import {readProfile} from './install.mjs'

async function stage(){
  requireWindows11()
  const [mode,requested,profile,hash,...rest]=process.argv.slice(2)
  if(rest.length||!['check','stage'].includes(mode)||!/^[a-f0-9]{64}$/.test(hash))throw Error('USAGE')
  const source=resolve(root,'../..')
  const parsed=resolve(requested)
  const parent=await local(dirname(parsed))
  const program=join(parent,basename(parsed))
  if(!/^[A-Za-z]:\\/.test(program))throw Error('INVALID_PROGRAM')
  const input=await readProfile(profile)
  const dirs=await Promise.all([input.directory,input.data,input.target].map(local))
  distinct([source,program,...dirs])
  if(await present(program)){
    await local(program)
    await empty(program)
  }
  await verifyRelease(source,hash)
  await preflight(input)
  if(mode==='check')return
  if(!await present(program))await mkdir(program)
  await local(program)
  await empty(program)
  const destination={path:program,key:folderId(program)}
  // Windows cp may report EEXIST for the destination root even after a successful empty check.
  // Copy top-level entries exclusively into the existing, verified empty directory.
  for(const name of await readdir(source)){
    guard(destination)
    await cp(join(source,name),join(program,name),{recursive:true,errorOnExist:true,force:false})
  }
  guard(destination)
  await verifyRelease(program,hash)
}
stage().catch(error=>{
  console.error('Setup stopped.',/^[A-Z0-9_]+$/.test(error.code??error.message)?error.code??error.message:'Check the program directory and supplied profile.')
  process.exitCode=1
})
