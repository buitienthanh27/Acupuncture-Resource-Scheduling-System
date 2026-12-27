import {execFile,spawn} from 'node:child_process'
import {lstat,mkdtemp,readFile,realpath,rm,statfs} from 'node:fs/promises'
import {basename,dirname,join} from 'node:path'
import {promisify} from 'node:util'
import {sealArchive} from '../../dist/backend/infrastructure/repositories/identity/archive.js'

const execute=promisify(execFile)
const windows=process.platform==='win32'
const archive=windows?join(process.env.SystemRoot,'System32','tar.exe'):'/usr/bin/tar'

// One PostgreSQL 18 cluster dedicated to ClinicFlow. Never pass credentials through argv.
export async function createPhysicalBase(cfg,stage,env,onMeasured){
  const base=await realpath(cfg.scratch)
  const capacity=await statfs(base,{bigint:true})
  const sameVolume=(await lstat(base,{bigint:true})).dev===(await lstat(stage,{bigint:true})).dev
  // Peak includes the plaintext base AND its sealed copy, until publication.
  const required=BigInt(cfg.requiredBytes)*(sameVolume?2n:1n)
  if(capacity.bavail*capacity.bsize<required)throw Error('SPACE')
  const tool=name=>join(cfg.bin,windows?name+'.exe':name)
  const options={env,windowsHide:true,timeout:cfg.timeoutMs}
  const key=await readFile(cfg.publicKey,'utf8')
  const version=await execute(tool('pg_basebackup'),['--version'],options)
  if(!/\b18\./.test(version.stdout))throw Error('WRONG_VERSION')
  const dir=await mkdtemp(join(base,'cf-base-'))
  const initial=await lstat(dir,{bigint:true})
  try{
    await execute(tool('pg_basebackup'),['-h','127.0.0.1','-p',String(cfg.port),'-U',cfg.user,'--no-password',
      '-D',dir,'--wal-method=stream','--checkpoint=fast','--manifest-checksums=SHA256'],options)
    await execute(tool('pg_verifybackup'),[dir],options)
    const tar=spawn(archive,['-cf','-','-C',dir,'.'],{...options,stdio:['ignore','pipe','ignore']})
    const done=new Promise((resolve,reject)=>{
      tar.once('error',reject)
      tar.once('close',code=>code===0?resolve():reject(Error('TAR_FAILED')))
    })
    try{
      await sealArchive(tar.stdout,done,stage,key,cfg.datasetId,cfg.epoch,'CLINICFLOW-BASE-1')
    }finally{
      if(tar.exitCode===null&&tar.signalCode===null)tar.kill()
      await done.catch(()=>{})
    }
    await onMeasured?.()
  }finally{
    const current=await lstat(dir,{bigint:true})
    if(dirname(await realpath(dir))!==base||!/^cf-base-[a-zA-Z0-9]{6}$/.test(basename(dir))||
       !current.isDirectory()||current.dev!==initial.dev||current.ino!==initial.ino)throw Error('UNSAFE_DIRECTORY')
    await rm(dir,{recursive:true})
  }
}
