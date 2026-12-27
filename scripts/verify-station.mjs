// Local QA installation only. Uses the workstation's Node, dependencies and isolated PostgreSQL test schema.
import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import {cp,copyFile,mkdir,writeFile} from 'node:fs/promises'
import {basename,dirname,join,resolve} from 'node:path'
if(process.platform!=='win32')throw new Error('Windows station check requires Windows')
const electron=createRequire(import.meta.url)('electron')
const root=resolve('tmp/oc05-station')
const app=join(root,'resources/app')
const exe=join(root,'ClinicFlowQA.exe')
await mkdir(app,{recursive:true})
await cp(dirname(electron),root,{recursive:true,filter:file=>!['electron.exe','default_app.asar'].includes(basename(file))})
await copyFile(electron,exe)
for(const rel of ['dist','scripts/demo','scripts/web-migrations.mjs','tests/history-fixture.ts']){
  await mkdir(dirname(join(app,rel)),{recursive:true})
  await cp(rel,join(app,rel),{recursive:true})
}
await writeFile(join(app,'package.json'),JSON.stringify({
  name:'clinicflow-station-qa',version:'0.1.0',type:'module',main:'scripts/demo/main.mjs'
}))
const env={CLINICFLOW_NODE_BINARY:process.execPath,CLINICFLOW_STATION_CHECK:'1'}
for(const k of ['SystemRoot','WINDIR','ComSpec','TEMP','TMP','LOCALAPPDATA','APPDATA','USERPROFILE','PATH','HOME','LANG'])
  if(process.env[k])env[k]=process.env[k]
const child=spawn(exe,['--user-data-dir='+resolve('tmp/oc05-qa-profile'),'--verify-demo'],
  {stdio:'inherit',env,windowsHide:true})
child.on('exit',code=>{process.exitCode=code??1})
