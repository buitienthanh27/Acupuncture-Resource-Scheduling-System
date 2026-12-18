import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {mkdir,readFile,rename,writeFile,mkdtemp} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {swapProgram,recoverProgram,parkProgram,siblings,present} from './release-swap.mjs'
import {folderId} from './paths.mjs'

const root=await mkdtemp(join(resolve('tmp'),'program-swap-'))
const content=p=>readFile(p,'utf8')
async function fixture(id){
  const base=join(root,id)
  await mkdir(base)
  const [program,directory,data,target]=['program','profile','data','backup'].map(name=>join(base,name))
  const cfg={datasetId:randomUUID(),directory,data,target}
  const op=siblings(program)
  for(const dir of [program,directory,data,target,op.staged])await mkdir(dir)
  for(const [dir,text] of [[program,'v1'],[op.staged,'v2'],[data,'ledger'],[target,'backup'],[directory,'auth']]){
    await writeFile(join(dir,'value'),text)
  }
  const saved=()=>Promise.all([data,target,directory].map(dir=>content(join(dir,'value'))))
  return {program,cfg,op,saved,journal:join(directory,'program-change.json')}
}
for(const phase of ['journal','previous-preserved','candidate-in-slot','candidate-verified']){
  const f=await fixture(phase)
  await assert.rejects(swapProgram(f.cfg,f.program,f.op,folderId(f.op.staged),()=>{},step=>{
    if(step===phase)throw Error('INTERRUPTED')
  }),/INTERRUPTED/)
  assert.equal(await present(f.journal),true)
  await recoverProgram(f.cfg,f.program,async old=>assert.ok(old))
  assert.equal(await content(join(f.program,'value')),'v1')
  assert.deepEqual(await f.saved(),['ledger','backup','auth'])
  assert.equal(await present(f.journal),false)
}
const f=await fixture('success')
const result=await swapProgram(f.cfg,f.program,f.op,folderId(f.op.staged),async()=>{
  assert.equal(await content(join(f.program,'value')),'v2')
})
assert.equal(await content(join(result.previous,'value')),'v1')
assert.deepEqual(await f.saved(),['ledger','backup','auth'])
const parked=await parkProgram(f.cfg,f.program,()=>{})
assert.equal(await present(f.program),false)
assert.deepEqual(await f.saved(),['ledger','backup','auth'])
const again=siblings(f.program)
await rename(parked,again.staged)
await swapProgram(f.cfg,f.program,again,folderId(again.staged),()=>{})
assert.equal(await content(join(f.program,'value')),'v2')
assert.deepEqual(await f.saved(),['ledger','backup','auth'])
const missing=await fixture('wrong-journal')
await assert.rejects(swapProgram(missing.cfg,missing.program,missing.op,folderId(missing.op.staged),()=>{},()=>{
  throw Error('INTERRUPTED')
}),/INTERRUPTED/)
await assert.rejects(recoverProgram({...missing.cfg,datasetId:randomUUID()},missing.program,()=>{}),/WRONG_JOURNAL/)
await rename(missing.program,missing.op.rejected)
await mkdir(missing.program)
await assert.rejects(recoverProgram(missing.cfg,missing.program,()=>{}),/UNRECOGNIZED_PROGRAM/)
console.log('PASS install slot, upgrade, four interruption points, rollback, uninstall, reattach, wrong dataset and wrong program')
