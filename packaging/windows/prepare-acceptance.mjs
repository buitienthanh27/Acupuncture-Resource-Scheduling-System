// Creates only a disposable fixture plan. No software is installed by this command.
import {generateKeyPairSync,createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {mkdir,mkdtemp,readFile,stat,writeFile} from 'node:fs/promises'
import {join,resolve,relative,isAbsolute} from 'node:path'
import {createServer} from 'node:net'

const repo=resolve()
const tmp=join(repo,'tmp')
const source=resolve(process.argv[2]??join(tmp,'setup-release.json'))
const input=JSON.parse(await readFile(source,'utf8'))
if(input.mode!=='release'||!/^[a-f0-9]{64}$/.test(input.sha256)||!/^[a-f0-9]{64}$/.test(input.manifest)){
  throw Error('An actual NSIS release manifest is required')
}
const installer=resolve(input.filename)
const part=relative(tmp,installer)
if(part.startsWith('..')||isAbsolute(part)||!(await stat(installer)).isFile())throw Error('Installer must be a verified lab artifact')
const hash=createHash('sha256')
for await(const chunk of createReadStream(installer))hash.update(chunk)
if(hash.digest('hex')!==input.sha256)throw Error('Installer checksum differs')
const root=await mkdtemp(join(tmp,'pc-acceptance-'))
const [program,directory,data,target]=['program','profile','data','archive'].map(p=>join(root,p))
for(const p of [directory,data,target])await mkdir(p)
const publicKeyFile=join(root,'fixture-public.pem')
// The actual-desktop installation only exercises encryption. A separate PITR drill owns its RSA fixture.
const {publicKey}=generateKeyPairSync('rsa',{modulusLength:3072})
await writeFile(publicKeyFile,publicKey.export({type:'spki',format:'pem'}),{flag:'wx'})
const probe=createServer()
await new Promise((done,reject)=>probe.once('error',reject).listen(0,'127.0.0.1',done))
const port=probe.address().port
await new Promise(done=>probe.close(done))
const p={directory,data,target,publicKeyFile,port,requiredBytes:650000000,attemptsPerMinute:30,
  failureLimit:5,cooldownMs:60000,expected:[{start:0,end:1440}]}
const profileFile=join(root,'setup.json')
await writeFile(profileFile,JSON.stringify(p,null,2),{flag:'wx'})
const plan={purpose:'ClinicFlow disposable acceptance on a designated Windows PC',root,program,profileFile,
  installer,installerSha256:input.sha256.toLowerCase(),manifestSha256:input.manifest.toLowerCase(),createdAt:new Date().toISOString()}
const file=join(root,'plan.json')
await writeFile(file,JSON.stringify(plan,null,2),{flag:'wx'})
await writeFile(join(tmp,'oc11-pc-plan.json'),JSON.stringify({file,root}),{flag:'w'})
console.log(file)
