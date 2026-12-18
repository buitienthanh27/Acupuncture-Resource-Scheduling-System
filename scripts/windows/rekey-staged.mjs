// Reissue only PostgreSQL runtime credentials on a cleanly stopped recovery clone.
// ClinicFlow users and Owner recovery credentials are handled by the application recovery ledger.
import {execFileSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {access} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {z} from 'zod'
import {read,local,root,distinct,executable,protect,atomic} from './station.mjs'

const expectation=z.strictObject({stage:z.string(),datasetId:z.uuid(),systemIdentifier:z.string().regex(/^\d+$/)})
const systemEnv=()=>({SystemRoot:process.env.SystemRoot,TEMP:process.env.TEMP,TMP:process.env.TMP,LC_ALL:'C'})

export async function rekeyStagedRecovery(input){
  const expected=expectation.parse(input)
  const stage=await local(expected.stage)
  distinct([await local(root),stage])
  const data=await local(join(stage,'data'))
  const record=await read(join(stage,'staged.json'))
  if(record.datasetId!==expected.datasetId||!z.uuid().safeParse(record.base).success)throw Error('WRONG_STAGE')
  await access(join(data,'postmaster.pid')).then(()=>{throw Error('STOP_RECOVERY_CLUSTER_FIRST')},error=>{
    if(error.code!=='ENOENT')throw error
  })
  const control=execFileSync(executable('pg_controldata'),[data],{encoding:'utf8',timeout:8000,windowsHide:true,env:systemEnv()})
  if(control.match(/^Database system identifier:\s*(\d+)\s*$/m)?.[1]!==expected.systemIdentifier||
    control.match(/^Database cluster state:\s*(.+)\s*$/m)?.[1]?.trim()!=='shut down')throw Error('WRONG_OR_UNCLEAN_CLUSTER')
  const makeSecret=()=>randomBytes(40).toString('hex')
  const credentials={runtime:makeSecret(),maintenance:makeSecret(),backup:makeSecret()}
  const roles=[['clinic_runtime',credentials.runtime],['cf_provision',credentials.maintenance],['clinic_backup',credentials.backup]]
  // Only fixed role names and generated lowercase hexadecimal may appear in these statements.
  const sql=roles.map(([role,password])=>"ALTER ROLE "+role+" PASSWORD '"+password+"';").join(' ')
  try{
    const result=execFileSync(executable('postgres'),['--single','-D',data,'-c','password_encryption=scram-sha-256',
      '-c','log_statement=none','-c','log_min_error_statement=panic','clinicflow'],{
      encoding:'utf8',input:'BEGIN; '+sql+' COMMIT;\n',timeout:20000,windowsHide:true,
      env:systemEnv(),stdio:['pipe','pipe','pipe']
    })
    if(/(?:FATAL|PANIC|ERROR):/.test(result))throw Error('REKEY_FAILED')
  }catch{throw Error('REKEY_FAILED')}
  return credentials
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const input=expectation.parse(await read(process.argv[2]))
    const value=await rekeyStagedRecovery(input)
    await atomic(join(input.stage,'fixture-runtime-binding.json'),{
      datasetId:input.datasetId,systemIdentifier:input.systemIdentifier,
      secret:protect(value.runtime),backup:protect(value.backup,false,true),maintenance:protect(value.maintenance,false,true)
    })
    console.log('Recovery clone PostgreSQL credentials resealed for this Windows machine. No station activated.')
  }catch{console.error('Could not reseal the isolated recovery clone. No station was activated.');process.exitCode=1}
}
