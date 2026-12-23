// Runs from the verified release directory. The non-service path is only for an isolated test installation.
import {execFile,execFileSync} from 'node:child_process'
import {randomUUID,randomBytes,createPublicKey} from 'node:crypto'
import {promisify} from 'node:util'
import {access,readFile,writeFile,statfs,unlink} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {probe,folderId} from './paths.mjs'
import {createServer} from 'node:net'
import {root,local,empty,distinct,pin,executable,atomic,protect,system} from './station.mjs'
import {createPool} from '../../dist/backend/infrastructure/database/pg-pool.js'
import {initializeCatalog} from '../../dist/backend/infrastructure/database/initialize-catalog.js'
import {initializePrivate,maintenanceFile,securePrivate} from './private-access.mjs'

const run=async(file,args)=>promisify(execFile)(file,args,{windowsHide:true,timeout:120000})
export const control=async(data,action,log=join(data,'server.log'))=>execFileSync(executable('pg_ctl'),[action,'-w','-D',data,...(action==='start'?['-l',log]:['-m','fast'])],{stdio:'ignore',windowsHide:true,timeout:90000})
const absent=async file=>access(file).then(()=>false).catch(e=>{if(e.code==='ENOENT')return true;throw e})
export async function preflight(input){
  const [program,directory,data,target]=await Promise.all([resolve(root,'../..'),input.directory,input.data,input.target].map(local))
  distinct([program,directory,data,target])
  if(!(await absent(pin)))throw Error('STATION_EXISTS')
  for(const dir of [directory,data,target]){
    if(/[%'\r\n]/.test(dir))throw Error('INVALID_PATH')
    await empty(dir)
    await probe({path:dir,key:folderId(dir)})
    const space=await statfs(dir)
    if(space.bavail*space.bsize<Math.max(512*1024*1024,input.requiredBytes??0))throw Error('INSUFFICIENT_SPACE')
  }
  if(!Number.isInteger(input.port)||input.port<1024||input.port>65535)throw Error('PORT')
  const socket=createServer()
  await new Promise((resolve,reject)=>socket.once('error',reject).listen(input.port,'127.0.0.1',()=>socket.close(resolve)))
  if(!/^postgres \(PostgreSQL\) 18\.7/.test((await run(executable('postgres'),['--version'])).stdout))throw Error('PG_VERSION')
  if(input.publicPem.includes('PRIVATE')||!input.publicPem.startsWith('-----BEGIN PUBLIC KEY-----'))throw Error('PUBLIC_KEY')
  const key=createPublicKey(input.publicPem)
  if(key.asymmetricKeyType!=='rsa'||key.asymmetricKeyDetails.modulusLength<3072)throw Error('PUBLIC_KEY')
  return {directory,data,target}
}

export async function provision(input,{station=false}={}){
  const {directory,data,target}=await preflight(input)
  const {port,publicPem}=input
  const datasetId=randomUUID(),epoch=randomUUID()
  const pass=()=>randomBytes(40).toString('hex')
  const master=pass(),runtime=pass(),task=pass()
  // Explicit ACLs before creating secrets, WAL or patient data in fresh directories.
  const sid=(await run(system('whoami.exe'),['/user','/fo','csv','/nh'])).stdout.match(/S-1-5-[0-9-]+/)?.[0]
  if(!sid)throw Error('ACCOUNT')
  for(const dir of [directory,data,target])await run(system('icacls.exe'),[dir,'/inheritance:r','/grant:r',
    '*'+sid+':(OI)(CI)F','*S-1-5-18:(OI)(CI)F','*S-1-5-32-544:(OI)(CI)F'])
  await initializePrivate(directory)
  if(station)await securePrivate(directory)
  const pw=join(directory,'private','admin','init-'+randomUUID())
  await writeFile(pw,master+'\n',{flag:'wx',mode:0o600})
  try{await run(executable('initdb'),['-D',data,'-U','cf_provision','--encoding=UTF8','--locale=C','--auth=scram-sha-256','--pwfile='+pw])}
  finally{await unlink(pw)}
  const override=join(data,'postgresql.auto.conf')
  await writeFile(override,`listen_addresses = '127.0.0.1'
port = ${port}
wal_level = replica
archive_timeout = '5min'
archive_mode = off
log_statement = 'none'
`)
  if(/[%'\r\n]/.test(root))throw Error('PROGRAM_PATH')
  const base={host:'127.0.0.1',port,user:'cf_provision',password:master}
  await control(data,'start',join(directory,'initialize.log'))
  try{
    const admin=createPool({...base,database:'postgres'},()=>{})
    let systemIdentifier
    try{
      const status=(await admin.query("SELECT current_setting('data_directory') AS dir,system_identifier::text AS id FROM pg_control_system()")).rows[0]
      if(await local(status.dir)!==data)throw Error('WRONG_CLUSTER')
      systemIdentifier=status.id
      await admin.query("CREATE DATABASE clinicflow")
      await admin.query("CREATE ROLE clinic_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD '"+runtime+"'")
      await admin.query("CREATE ROLE clinic_backup LOGIN REPLICATION NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD '"+task+"'")
      await admin.query('REVOKE ALL ON DATABASE clinicflow FROM PUBLIC; GRANT CONNECT ON DATABASE clinicflow TO clinic_runtime,clinic_backup')
    }finally{await admin.end()}
    const pool=createPool({...base,database:'clinicflow'},()=>{})
    const client=await pool.connect()
    const migration=name=>readFile(join(root,'src/backend/infrastructure/database/migrations',name+'.sql'),'utf8')
    try{
      await client.query(await migration('001_extensions'))
      await client.query("BEGIN; SET LOCAL clinicflow.runtime_role='clinic_runtime'")
      await initializeCatalog(client,await migration('010_resources_catalog'),datasetId,epoch)
      for(const name of ['020_identity_audit','030_intake_diagnoses','031_exam_reservations','040_treatment_execution'])await client.query(await migration(name))
      await client.query(`GRANT EXECUTE ON FUNCTION pg_control_system() TO clinic_runtime,clinic_backup;
        GRANT USAGE ON SCHEMA public TO clinic_backup;
        GRANT SELECT ON ALL TABLES IN SCHEMA public TO clinic_backup;
        GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO clinic_backup`)
      if((await client.query("SELECT count(*)::int AS n FROM pg_tables WHERE schemaname='public'")).rows[0].n!==26)throw Error('SCHEMA')
      await client.query('COMMIT')
    }catch(e){await client.query('ROLLBACK');throw e}
    finally{client.release();await pool.end()}
    const ref={directory,datasetId,systemIdentifier}
    const settings={...ref,data,target,targetKey:folderId(target),port,secret:protect(runtime),handoverUntil:Date.now()+86400000,
      attemptsPerMinute:input.attemptsPerMinute??30,failureLimit:input.failureLimit??5,cooldownMs:input.cooldownMs??60000}
    await atomic(join(directory,'desk.json'),settings)
    await atomic(join(directory,'monitor.json'),{datasetId,systemIdentifier,epoch,target,expected:input.expected,maintenance:null})
    await atomic(join(directory,'private','task.json'),{secret:protect(task,false,true)})
    await atomic(maintenanceFile(directory),{maintenance:protect(master,false,true)})
    if(station)await securePrivate(directory)
    await writeFile(join(directory,'owner-public.pem'),publicPem,{flag:'wx'})
    for(const dir of [directory,data,target])await writeFile(join(dir,'dataset.id'),datasetId,{flag:'wx'})
    await writeFile(join(directory,'enabled'),datasetId,{flag:'wx'})
    const binary=join(root,'runtime','node','node.exe').replaceAll('\\','/')
    const writer=join(root,'scripts','windows','wal.mjs').replaceAll('\\','/')
    await writeFile(override,`archive_mode = on
archive_command = '"${binary}" "${writer}" "%p" "%f"'
`,{flag:'a'})
    await writeFile(pin,JSON.stringify(ref),{flag:'wx'})
    return settings
  }finally{await control(data,'stop')}
}
