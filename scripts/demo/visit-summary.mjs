import assert from 'node:assert/strict'
import {capture} from './workspace-readiness.mjs'

export async function inspectSummary(page,name,scope=page){
  const trigger=scope.getByRole('button',{name:/^Tiến trình lượt của /})
  const [response]=await Promise.all([
    page.waitForResponse(r=>r.url().endsWith('/summary')&&r.request().method()==='GET'),
    trigger.press('Enter')
  ])
  assert.equal(response.status(),200,name+' summary')
  const receipt=await response.json()
  assert.ok(!receipt.summary.identity)
  assert.doesNotMatch(JSON.stringify(receipt),/phone|nationalId|systolic|diastolic|diagnosis|assignee|patientId|accountId/i)
  if(['GUIDE','TECHNICIAN'].includes(receipt.position))assert.ok(!receipt.summary.course&&!receipt.summary.examiner)
  const dialog=page.getByRole('dialog',{name:'Tiến trình lượt',exact:true})
  await dialog.getByRole('region',{name:'Tóm tắt lượt'}).waitFor()
  await dialog.getByText(receipt.patientCode,{exact:true}).waitFor()
  assert.ok((await dialog.innerText()).includes(receipt.visitId.slice(-8).toUpperCase()))
  await capture(page,name,dialog)
  await page.keyboard.press('Escape')
  await dialog.waitFor({state:'detached'})
  assert.ok(await trigger.evaluate(node=>node===document.activeElement),name+' restores focus')
  console.info('OK · Tiến trình '+receipt.position+' · đúng lượt, giới hạn trường và trả focus')
  return receipt
}
