import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {generateKeyPairSync} from 'node:crypto'
import {mkdtemp,mkdir,readFile,writeFile,access} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'

const {filename,mode}=JSON.parse(await readFile('tmp/setup-check.json','utf8'))
assert.equal(mode,'check')
const fixture=await mkdtemp(join(resolve('tmp'),'setup-qc-'))
const [program,directory,data,target]=['program','profile','data','archive'].map(d=>join(fixture,d))
for(const path of [directory,data,target])await mkdir(path)
const publicKeyFile=join(fixture,'public.pem')
const {publicKey}=generateKeyPairSync('rsa',{modulusLength:3072})
await writeFile(publicKeyFile,publicKey.export({type:'spki',format:'pem'}))
const p={directory,data,target,publicKeyFile,port:36291,requiredBytes:650000000,
  attemptsPerMinute:30,failureLimit:5,cooldownMs:60000,expected:[{start:0,end:1440}]}
const file=join(fixture,'setup.json')
const launch=(selected)=>promisify(execFile)(filename,['/S','/PROGRAM='+selected,'/PROFILE='+file,'/MODE=install'],
  {windowsHide:true,timeout:300000})
await writeFile(file,JSON.stringify(p))
await launch(program)
await assert.rejects(access(program))
await assert.rejects(access(join(data,'PG_VERSION')))
await assert.rejects(launch(data),{code:2})
await writeFile(file,JSON.stringify({...p,target:join(fixture,'absent')}))
await assert.rejects(launch(program),{code:2})
await assert.rejects(access(program))
console.log('PASS actual NSIS check executable offline: check-only even if asked to install, no data created, overlap and unavailable disk fail')
