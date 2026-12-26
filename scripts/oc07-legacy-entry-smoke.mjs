// POS-18-S5. Isolated browser probe using the built application use case and in-memory ports.
// No product route or external destination. The only page is intercepted before any network access.
import assert from 'node:assert/strict'
import { LegacyEntry } from '../dist/backend/application/use-cases/patients/legacy-entry.js'
import { launchBrowser } from './demo/browser.mjs'

const target={patientId:'patient',courseId:'course',visitId:'visit',day:'2026-12-22'}
const items=['method','time'].map((field,i)=>({sourceId:'service',field,revision:'1',value:['Thủ thuật mẫu','09:00'][i]}))
const receipts=[], audit=[], requests=new Map()
const run=work=>work({})
const fields=items.map(i=>i.field)
const workflow=new LegacyEntry({
  read:run,uow:{run},access:async()=>({actorId:'operator',position:'RECORDS',epoch:'epoch',configVersion:1,
    now:Date.now(),readable:fields,confirmable:fields}),
  source:async()=>({...target,items}),latest:async()=>receipts,
  byRequest:async(_,actor,key)=>requests.get(actor+key),
  append:async(_,receipt)=>receipts.push(receipt),audit:async(_,receipt)=>audit.push(receipt),
  remember:async(_,actor,key,position,receipt)=>requests.set(actor+key,{position,receipt}),invalidate(){},
})
const browser=await launchBrowser()
try{
  const page=await browser.newPage({permissions:[]})
  await page.route('**/*',route=>route.fulfill({contentType:'text/html; charset=utf-8',
    headers:{'Permissions-Policy':'clipboard-write=(), clipboard-read=()'},
    body:'<!doctype html><html lang="vi"><title>OC-07 / 4.44</title><h1>Kiểm thử W9 · Dữ liệu giả</h1><p>Chrome chặn quyền ghi bảng tạm. Chọn văn bản thủ công.</p><input readonly aria-label="Giá trị thử"></html>'}))
  await page.goto('https://clinicflow.test/')
  const view=await workflow.list('test',target)
  const input=page.getByRole('textbox')
  await input.evaluate((el,value)=>{el.value=value},view.items[0].value)
  // Fail closed: never attempt a write unless the browser policy explicitly blocks it.
  assert.equal(await page.evaluate(()=>document.featurePolicy.allowsFeature('clipboard-write')),false)
  assert.equal(await input.evaluate(async el=>{
    try{await navigator.clipboard.writeText(el.value)}catch(error){return error.name}
  }),'NotAllowedError')
  await input.click()
  await input.press('Control+a')
  assert.equal(await input.evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd)),view.items[0].value)
  assert.equal(receipts.length,0)
  for(const {field,sourceId,revision} of view.items){
    await workflow.confirm('test',{...target,field,sourceId,revision,key:field,compared:true,
      expectedRecoveryEpoch:view.epoch,expectedConfigVersion:view.configVersion})
  }
  assert.deepEqual(receipts,audit)
  assert.equal(receipts.length,2)
  assert.ok(!receipts.some(row=>'value' in row))
  Object.assign(items[1],{value:'09:15',revision:'2'})
  const after=await workflow.list('test',target)
  assert.deepEqual(after.items.map(i=>i.status),['CONFIRMED','RECHECK'])
  console.info('POS-18-S5 · NotAllowedError, manual selection, 0 implicit writes, 2 explicit confirmations, only corrected time flagged')
}finally{await browser.close()}
