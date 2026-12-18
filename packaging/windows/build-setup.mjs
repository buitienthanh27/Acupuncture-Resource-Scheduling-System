import {execFileSync} from 'node:child_process'
import {readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {randomUUID} from 'node:crypto'
import {verifyRelease} from '../../scripts/windows/maintenance.mjs'
import {digest} from '../../scripts/windows/paths.mjs'

const [compilerRef,mode='release']=process.argv.slice(2)
if(!compilerRef||!['check','release'].includes(mode))throw Error('Specify the local makensis.exe and check or release')
const compiler=resolve(compilerRef)
const payload=JSON.parse(await readFile('tmp/release9.json','utf8'))
await verifyRelease(payload.target,payload.digest)
const filename=resolve('tmp','ClinicFlow-'+(mode==='check'?'SetupCheck':'Setup')+'-'+randomUUID()+'.exe')
const flags=mode==='check'?['/DCHECK_BUILD=1']:[]
execFileSync(compiler,['/V2',...flags,'/DPAYLOAD='+payload.target,'/DPAYLOAD_SHA='+payload.digest,'/DOUTFILE='+filename,
  resolve('packaging/windows/clinicflow.nsi')],{windowsHide:true,stdio:'inherit'})
const evidence={filename,mode,sha256:await digest(filename),manifest:payload.digest}
await writeFile(join('tmp','setup-'+mode+'.json'),JSON.stringify(evidence))
console.log(evidence)
