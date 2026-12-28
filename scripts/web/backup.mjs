// One invocation per cron / startup check. No HTTP route, workstation session or dotenv.
import {execFile} from 'node:child_process'
import {lstat,readFile,realpath} from 'node:fs/promises'
import {dirname,isAbsolute,join,relative,sep} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {promisify} from 'node:util'
import {Pool} from 'pg'
import pgpass from 'pgpass'
import {z} from 'zod'
import {webDaily} from '../../dist/backend/infrastructure/repositories/identity/web-daily.js'
import {createPhysicalBase} from './physical-base.mjs'

const path=z.string().refine(isAbsolute)
const identifier=z.string().regex(/^[a-z_][a-z_0-9]{0,62}$/)
const config=z.strictObject({
  datasetId:z.uuid(),epoch:z.uuid(),database:identifier,schema:identifier,user:identifier,port:z.int().min(1).max(65535),
  requiredBytes:z.int().positive(),timeoutMs:z.int().min(1000).max(2147483647),
  target:path,scratch:path,passfile:path,publicKey:path,verifier:path,bin:path
})
const proof=z.strictObject({id:z.uuid(),format:z.literal('CLINICFLOW-BASE-1'),at:z.int().positive(),size:z.int().positive()})
const execute=promisify(execFile)
const within=(parent,child)=>{
  const rel=relative(parent,child)
  return !isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep)
}
async function regular(file,privateFile=false){
  const info=await lstat(file)
  if(!info.isFile()||(process.platform!=='win32'&&(info.mode&(privateFile?0o077:0o022))))throw Error('UNSAFE_FILE')
}
async function isolatedDirectory(folder){
  const info=await lstat(folder)
  if(!info.isDirectory()||(process.platform!=='win32'&&(info.mode&0o077)))throw Error('UNSAFE_DIRECTORY')
  const resolved=await realpath(folder)
  // A base written below PGDATA can recursively include itself, keys or other generations.
  for(let at=resolved;;at=dirname(at)){
    const marker=await lstat(join(at,'PG_VERSION')).catch(error=>{
      if(error.code!=='ENOENT')throw error
    })
    if(marker)throw Error('UNSAFE_DIRECTORY')
    if(dirname(at)===at)break
  }
  return resolved
}
async function readConfig(file){
  await regular(path.parse(file))
  const cfg=config.parse(JSON.parse(await readFile(file,'utf8')))
  await regular(cfg.passfile,true)
  await regular(cfg.publicKey)
  await regular(cfg.verifier)
  const target=await isolatedDirectory(cfg.target),scratch=await isolatedDirectory(cfg.scratch)
  if(within(target,scratch)||within(scratch,target))throw Error('UNSAFE_DIRECTORY')
  for(const item of [file,cfg.passfile,cfg.verifier,cfg.publicKey]){
    if(within(target,await realpath(item))||within(scratch,await realpath(item)))throw Error('UNSAFE_DIRECTORY')
  }
  await regular(join(target,'dataset.id'))
  return {...cfg,target,scratch}
}

async function ready(pool,cfg,startup){
  for(let i=0;;i++){
    try{
      const {rows:[info]}=await pool.query(`SELECT current_setting('server_version_num')::int AS version,
        current_schema() AS schema,pg_is_in_recovery() AS standby,
        EXISTS(SELECT FROM pg_tablespace WHERE spcname NOT IN ('pg_default','pg_global')) AS extra_spaces,
        EXISTS(SELECT FROM pg_database WHERE NOT datistemplate AND datname NOT IN ('postgres',current_database())) AS shared`)
      if(info.version<180000||info.version>=190000||info.schema!==cfg.schema||info.standby||
        info.extra_spaces||info.shared)throw Error('WRONG_CLUSTER')
      return
    }catch(error){
      if(!startup||i>=11||!['ECONNREFUSED','57P03','ETIMEDOUT'].includes(error.code))throw error
      await delay(5000)
    }
  }
}
async function run(){
  const [, ,file,mode,...extra]=process.argv
  if(extra.length||!['--daily','--catch-up'].includes(mode))throw Error('CONFIG_REQUIRED')
  const cfg=await readConfig(file)
  // Both node-postgres and libpq read the same private passfile. Ignore ambient service overrides.
  for(const name of Object.keys(process.env))if(name.startsWith('PG'))delete process.env[name]
  process.env.PGPASSFILE=cfg.passfile
  const env={}
  for(const key of ['PATH','SystemRoot','WINDIR','TEMP','TMP','TMPDIR','LANG','TZ'])if(process.env[key])env[key]=process.env[key]
  const connection={host:'127.0.0.1',port:cfg.port,user:cfg.user,database:cfg.database}
  // Do not let pgpass write file names to cron logs. A failed lookup is fatal.
  pgpass.warnTo(null)
  const password=await new Promise((resolve,reject)=>pgpass(connection,value=>{
    if(value)resolve(value)
    else reject(Error('PASSFILE_UNAVAILABLE'))
  }))
  const pool=new Pool({...connection,password,ssl:false,
    options:'-c search_path='+cfg.schema+',pg_catalog',max:1,connectionTimeoutMillis:5000,statement_timeout:15000})
  try{
    await ready(pool,cfg,mode==='--catch-up')
    return await webDaily(pool,{target:cfg.target,datasetId:cfg.datasetId,epoch:cfg.epoch,requiredBytes:cfg.requiredBytes,
      createVerifiedBase:stage=>createPhysicalBase(cfg,stage,{...env,PGPASSFILE:cfg.passfile,PGCONNECT_TIMEOUT:'10'}),
      async verify(manifest){
        // An operator-managed adapter must perform authenticated decryption. It never receives the DB credentials.
        try{
          const {stdout}=await execute(process.execPath,[cfg.verifier,manifest,cfg.datasetId],
            {env,timeout:cfg.timeoutMs,maxBuffer:4096,windowsHide:true})
          return proof.parse(JSON.parse(stdout))
        }catch{throw Error('VERIFICATION_FAILED')}
      }})
  }finally{await pool.end()}
}

// Only fixed, non-sensitive status codes may reach cron mail and system logs.
try{
  const result=await run()
  const outcome={status:result.status}
  if(result.status!=='BUSY'){
    outcome.date=result.keep.at(-1).date
    outcome.generations=result.keep.length
    if(result.insufficient)outcome.warning='SECOND_COPY_PENDING'
    if(result.pendingCleanup)outcome.maintenance='CHECK_UNPUBLISHED_FILES'
  }
  console.log(JSON.stringify(outcome))
}catch(error){
  const allowed=['WRONG_CLUSTER','WRONG_VERSION','UNSAFE_DIRECTORY','UNSAFE_FILE','TARGET','SOURCE_CHANGED',
    'LOCK_LOST','SPACE','ARCHIVE_DAMAGED','CLOCK_ROLLBACK','DAY_CHANGED','INVALID_PROOF','VERIFICATION_FAILED',
    'CONFIG_REQUIRED','PASSFILE_UNAVAILABLE','INVALID_INVENTORY','WRONG_GENERATION','GENERATION_CHANGED','DUMP_FAILED','OWNER_PUBLIC_KEY_REQUIRED']
  const code=allowed.includes(error.message)?error.message:'BACKUP_FAILED'
  console.error(JSON.stringify({status:'FAILED',code}))
  process.exitCode=1
}
