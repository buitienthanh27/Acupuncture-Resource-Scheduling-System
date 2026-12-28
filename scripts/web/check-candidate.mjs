import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync,unlinkSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import test from 'node:test'
import {buildInventory,verifyCandidate} from './candidate.mjs'

test('G6 local copy binds runtime, SQL, backup and web assets to one external fingerprint',t=>{
  const dir=mkdtempSync('tmp/check-copy-')
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return exercise(join(dir,'package'))
})
async function exercise(root){
  const {items,sha256,files,bytes}=await buildInventory(root)
  const verify=()=>verifyCandidate(root,sha256)
  assert.deepEqual(verify(),{sha256,files,bytes})
  // The backend resolves the blank workbook relative to the compiled module.
  // A test against the repository alone will miss an incomplete handoff.
  const workbook=await import(pathToFileURL(join(root,'dist/backend/infrastructure/excel/history-workbook.js')))
  assert.deepEqual(await workbook.historyTemplate(),readFileSync('Docs/requirements/templates/ClinicFlow-History-v1.xlsx'))
  assert.equal((await buildInventory()).sha256,sha256)
  assert.throws(()=>verifyCandidate(root,''),/EXPECTED_SHA256/)
  assert.throws(()=>verifyCandidate(root,'0'.repeat(64)),/CANDIDATE_MISMATCH/)
  const extra=join(root,'dist/web/extra.js')
  writeFileSync(extra,'')
  assert.throws(verify,/CANDIDATE_MISMATCH/)
  unlinkSync(extra)
  const file=items.find(it=>it.path==='dist/web/index.html')
  writeFileSync(join(root,file.path),Buffer.alloc(file.size))
  assert.throws(verify,/CANDIDATE_MISMATCH/)
  unlinkSync(join(root,file.path))
  assert.throws(verify,/CANDIDATE_MISMATCH/)
}
