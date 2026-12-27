// Rehearse G5 locally. No installation, database initialization, remote scan or deployment.
import {createHash} from 'node:crypto'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {parseEnv} from 'node:util'

const env={...parseEnv(readFileSync('.env','utf8')),...process.env}
if(env.NODE_ENV==='production'||env.CLINICFLOW_DB_NAME!=='clinicflow_test'||
  env.CLINICFLOW_TEST_DB!==env.CLINICFLOW_DB_NAME||env.CLINICFLOW_DB_USER!=='clinicflow_dev'||!env.CLINICFLOW_DB_PORT){
  throw new Error('Expected isolated clinicflow_test. See README.')
}
const npm=process.env.npm_execpath
if(!npm)throw new Error('Use npm run verify:local')
const git=(...args)=>execFileSync('git',args,{maxBuffer:32*1024*1024})
function revision(){
  const scope=['--','src','scripts','tests','package*.json','tsconfig*.json','eslint.config.*','vitest.config.*']
  const head=git('rev-parse','HEAD').toString().trim()
  const diff=git('diff','--binary','--no-ext-diff','--no-textconv','HEAD',...scope)
  const pending=git('ls-files','-oz','--exclude-standard',...scope).toString().split('\0').filter(Boolean).sort()
  const hash=createHash('sha256').update(head).update(diff)
  for(const file of pending)hash.update('\0'+file+'\0').update(createHash('sha256').update(readFileSync(file)).digest())
  return {head,modified:Boolean(pending.length||diff.length),sourceSha256:hash.digest('hex')}
}
mkdirSync('tmp',{recursive:true})
const folder=mkdtempSync('tmp/oc07-check-')
const result={scope:'local-only',started:new Date().toISOString(),revision:revision(),checks:[],passed:false}
const save=()=>writeFileSync(join(folder,'checks.json'),JSON.stringify(result,null,2)+'\n')
console.info('Local evidence',folder)
save()
function check(name,args){
  console.info('OC-07 · '+name)
  const start=Date.now()
  const child=spawnSync(process.execPath,args,{stdio:'inherit',env:{...process.env,CLINICFLOW_SHOTS:join(folder,name)}})
  result.checks.push({name,ms:Date.now()-start,exit:child.status,signal:child.signal})
  save()
  if(child.status!==0)throw new Error('Local verification stopped at '+name)
}
for(const name of ['lint','typecheck','test','web:build','test:pg']){
  check(name.replace(':','-'),[npm,'run',name])
}
for(const name of ['schema-check','journey'])check(name,['--env-file=.env','scripts/oc07-'+name+'.mjs'])
for(const flag of ['combined-discharge','record-recheck','paper-closure','shared-exit']){
  check(flag,['--env-file=.env','scripts/oc07-clinical-smoke.mjs','--'+flag])
}
check('web-access',['--env-file=.env','scripts/web-access-smoke.mjs'])
check('report-stations',['--env-file=.env','scripts/oc07-team-smoke.mjs','--overview'])
if(result.revision.sourceSha256!==revision().sourceSha256)throw new Error('Source changed during local verification')
result.structure=JSON.parse(readFileSync('tmp/oc07-web-manifest.json','utf8')).structure
result.passed=true
result.finished=new Date().toISOString()
save()
console.info('OC-07 local checks passed',folder)
