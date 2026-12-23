import {createHash,randomUUID} from 'node:crypto'
import {readFile,mkdir,writeFile,cp,readdir,stat} from 'node:fs/promises'
import {join,relative,dirname,basename} from 'node:path'
import {createReadStream} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../',import.meta.url))
const version='18.7-4',sha='c9bf7cec5fc3943bd89a3212db22d23394b1b14fa021432395bd1cbd05e77347'
const file=join(root,'tmp','postgresql-'+version+'-windows-x64-binaries.zip')
async function sum(path){
  const h=createHash('sha256')
  for await(const b of createReadStream(path))h.update(b)
  return h.digest('hex')
}
if(process.platform!=='win32'||process.arch!=='x64'||process.versions.node!=='24.21.0'||await sum(file)!==sha)throw Error('Unverified Windows toolchain')
const target=join(root,'tmp','win64-'+randomUUID())
const app=join(target,'resources','app')
const lock=JSON.parse(await readFile(join(root,'package-lock.json'),'utf8')).packages
const copy=async(from,to,filter)=>cp(from,to,{recursive:true,errorOnExist:true,force:false,filter})
await mkdir(app,{recursive:true})
const electron=join(root,'node_modules','electron','dist')
if((await readFile(join(electron,'version'),'utf8')).trim()!==lock['node_modules/electron'].version)throw Error('Wrong Electron')
for(const name of await readdir(electron)){
  if(name==='resources')continue
  await copy(join(electron,name),join(target,name==='electron.exe'?'ClinicFlow.exe':name))
}
await writeFile(join(app,'package.json'),JSON.stringify({name:'clinicflow',productName:'ClinicFlow',version:lock[''].version,type:'module',main:'dist/desktop/main.js'}))
for(const name of ['backend','frontend','desktop','tools'])await copy(join(root,'dist',name),join(app,'dist',name),p=>!p.endsWith('.map'))
const historyTemplate='Docs/requirements/templates/ClinicFlow-History-v1.xlsx'
await mkdir(join(app,dirname(historyTemplate)),{recursive:true})
await copy(join(root,historyTemplate),join(app,historyTemplate))
for(const name of ['install','fresh','manage','release-swap','configure-cloudinary','fetch-cloudinary','cloudinary','backup-wait','restore-stage','rekey-staged','paths','station','host','wal','daily-task','backup','watch','tools','provision','replicate','maintenance','private-access']){
  const p='scripts/windows/'+name+'.mjs'
  await copy(join(root,p),join(app,p))
}
for(const name of ['setup','integrate','registration','registration-state','manage','private-access'])await copy(join(root,'scripts/windows/'+name+'.ps1'),join(app,'scripts/windows/'+name+'.ps1'))
const sql='src/backend/infrastructure/database/migrations'
await copy(join(root,sql),join(app,sql),p=>!p.endsWith('.sql')||/^0(01|10|20|30|31|40)_/.test(basename(p)))
const components=[]
for(const [key,dep] of Object.entries(lock)){
  if(!key||dep.dev||dep.os&&!dep.os.includes('win32')||dep.cpu&&!dep.cpu.includes('x64'))continue
  if(!key.startsWith('node_modules/')||key.includes('..')||!dep.integrity)throw Error('Unsafe package')
  const path=join(root,key)
  const actual=JSON.parse(await readFile(join(path,'package.json'),'utf8'))
  if(actual.version!==dep.version)throw Error(key)
  components.push([key,dep.version,dep.license,dep.integrity])
  await copy(path,join(app,key),p=>!['node_modules','.git','test','tests','example','examples','coverage'].includes(basename(p))&&!p.endsWith('.map'))
}
const node=join(app,'runtime','node')
await copy(process.execPath,join(node,'node.exe'))
const license=join(root,'tmp','node-24.21.0-LICENSE')
if(await sum(license)!=='5888dbb9a1d2b18f2c3e6c5f6af1b39de658372b402a0577b002777f14c62ace')throw Error('Node license')
await copy(license,join(node,'LICENSE'))
const pg=join(app,'runtime','postgresql','18')
await mkdir(pg,{recursive:true})
const binaries=['initdb','postgres','pg_ctl','pg_basebackup','pg_verifybackup','pg_dump','pg_restore','pg_controldata','pg_waldump','pg_upgrade','psql']
execFileSync('tar.exe',['-xf',file,'-C',pg,'--strip-components','1','pgsql/share','pgsql/lib','pgsql/server_license.txt',
 'pgsql/commandlinetools_3rd_party_licenses.txt',...binaries.map(k=>'pgsql/bin/'+k+'.exe'),'pgsql/bin/*.dll'],{windowsHide:true})
for(const k of ['btree_gist','pg_trgm']){
  await stat(join(pg,'share','extension',k+'.control'))
  await stat(join(pg,'lib',k+'.dll'))
}
await stat(join(app,'node_modules','@fontsource','be-vietnam-pro','LICENSE'))
const files={}
for(const item of await readdir(target,{recursive:true,withFileTypes:true})){
  const p=join(item.parentPath,item.name),key=relative(target,p).replaceAll('\\','/')
  if(item.isSymbolicLink()||/\.(pem|key|log|pfx|env)$|(^|\/)\.env|station\.ref|^resources\/app\/scripts\/demo/i.test(key)||
    /\.xlsx$/i.test(key)&&key!=='resources/app/'+historyTemplate)throw Error('Disallowed payload '+key)
  if(item.isFile())files[key]=await sum(p)
}
const manifest=JSON.stringify({postgres:{version,sha},node:process.version,electron:lock['node_modules/electron'].version,components,files},null,2)
await writeFile(join(target,'release.json'),manifest)
const digest=createHash('sha256').update(manifest).digest('hex')
await writeFile(join(root,'tmp','release9.json'),JSON.stringify({app,target,digest}))
console.log(target,files['ClinicFlow.exe'],Object.keys(files).length,components.length,'modules. Release SHA256:',digest)
