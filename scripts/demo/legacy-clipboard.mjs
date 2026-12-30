import { measureActions } from './action-meter.mjs'
import assert from 'node:assert/strict'
import {showStation} from './browser.mjs'
import {capture} from './workspace-readiness.mjs'

// Exercises the shipped screen, its authenticated API and the disposable PostgreSQL schema.
export async function exerciseEntry({page,pool,target,recipient,row,grant,changeEmployee,changeTime,midnight}){
  await showStation(page)
  const button=(root,name)=>root.getByRole('button',{name,exact:true})
  const open=button(page,'Sao chép dữ liệu')
  const sheet=page.getByRole('dialog',{name:'Nhập sang phần mềm cũ'})
  const ask=page.getByRole('alertdialog')
  const shot=async(name,focus)=>{
    if(process.env.CLINICFLOW_SHOTS)await capture(page,'749-'+name,focus)
  }
  const count=async()=> (await pool.query('SELECT FROM legacy_entry_receipts WHERE visit_id=$1',[target.visitId])).rowCount
  const act=label=>button(sheet,'Xác nhận '+label)
  const close=async()=>{
    await page.keyboard.press('Escape')
    await sheet.waitFor({state:'detached'})
    assert.ok(await open.evaluate(el=>document.activeElement===el))
  }
  const confirm=async(label,final='Xác nhận đã nhập',quick=false)=>{
    if(!quick) await (final==='Xác nhận đã kiểm' ? button(sheet,'Đã kiểm ngày cũ · '+label) : act(label)).click()
    const [response]=await Promise.all([
      page.waitForResponse(r=>r.url().endsWith('/legacy-entry/confirm')),
      button(ask,final).click(),
    ])
    assert.equal(response.status(),200,await response.text())
    const command=response.request().postDataJSON()
    assert.equal(command.visitId,target.visitId)
    assert.equal(command.patientId,target.patientId)
    assert.equal(command.courseId,target.courseId)
    assert.equal(command.compared,true)
    assert.equal(command.day, target.day)
    const receipt = await response.json()
    assert.ok(Number.isSafeInteger(receipt.recordedAt) && receipt.recordedAt > 0)
    assert.deepEqual(receipt, {
      ...target,
      actorId: recipient,
      position: 'RECORDS',
      epoch: command.expectedRecoveryEpoch,
      sourceId: command.sourceId,
      field: command.field,
      revision: command.revision,
      recordedAt: receipt.recordedAt
    })
    assert.deepEqual(Object.keys(command).sort(),['compared','courseId','day','expectedConfigVersion',
      'expectedRecoveryEpoch','field','patientId','revision','sourceId','visitId'])
    await act(label).waitFor({state:'detached'})
  }
  await page.reload()
  await row.click()
  await open.waitFor()
  await shot('record',open)
  await open.focus()
  const [loaded] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/legacy-entry/fields') && r.request().method() === 'POST'),
    page.keyboard.press('Enter')
  ])
  assert.equal(loaded.status(), 200)
  const fields = await loaded.json()
  for (const [key, value] of Object.entries(target)) assert.equal(fields[key], value)
  const method = fields.items.find((item) => item.field === 'method')
  assert.ok(method?.value)
  await sheet.getByText('0/3 đã đối chiếu').waitFor()
  await shot('pending',sheet.getByText('0/3 đã đối chiếu'))
  const firstCopy = button(sheet,'Sao chép Thủ thuật')
  await firstCopy.focus()
  await page.keyboard.press('Alt+ArrowDown')
  assert.ok(await button(sheet,'Sao chép Mã nhân viên').evaluate(el=>el===document.activeElement))
  await page.keyboard.press('Alt+ArrowUp')
  assert.ok(await firstCopy.evaluate(el=>el===document.activeElement))
  assert.equal(await count(),0)
  // Never touch the OS clipboard. Require a real browser policy denial before testing the button.
  assert.equal(await page.evaluate(()=>document.featurePolicy.allowsFeature('clipboard-write')),false)
  const quickMode = sheet.getByRole('checkbox', {name: 'Mở đối chiếu khi chép'})
  if (process.argv.includes('--measure-entry')) {
    // Isolate work on this sheet. No OS clipboard, external software or user think time.
    const finish = await measureActions(page, 'legacy')
    await quickMode.check()
    for (const label of ['Thủ thuật', 'Mã nhân viên', 'Thời gian']) {
      await button(sheet, 'Chép và kiểm ' + label).click()
      await ask.getByRole('textbox', { name: 'Chép thủ công ' + label }).waitFor()
      await confirm(label,'Xác nhận đã nhập',true)
    }
    await sheet.getByText('3/3 đã đối chiếu').waitFor()
    await finish(7, 3)
    assert.equal(await count(), 3)
    await close()
    return
  }
  assert.ok(!await quickMode.isChecked())
  await quickMode.check()
  const quickCopy=button(sheet,'Chép và kiểm Thủ thuật')
  await quickCopy.click()
  const selection=ask.getByRole('textbox',{name:'Chép thủ công Thủ thuật'})
  await selection.waitFor()
  await page.waitForFunction(()=>document.activeElement?.matches('dialog[role="alertdialog"] textarea:read-only')&&document.activeElement.selectionEnd===document.activeElement.value.length)
  assert.equal(await selection.inputValue(),method.value)
  assert.equal(await count(),0)
  await shot('quick',ask)
  await page.keyboard.press('Escape')
  await ask.waitFor({state:'detached'})
  assert.equal(await count(),0)
  assert.ok(await quickCopy.evaluate(el=>el===document.activeElement))
  await quickMode.uncheck()
  await button(sheet,'Sao chép Thủ thuật').click()
  const manual=sheet.getByRole('textbox',{name:'Chép thủ công Thủ thuật'})
  await manual.waitFor()
  assert.equal(await manual.evaluate(el=>el.value.length>0&&el.value.slice(el.selectionStart,el.selectionEnd)===el.value),true)
  assert.equal(await manual.inputValue(), method.value)
  assert.ok(await manual.evaluate((field) => field.readOnly))
  await shot('manual',manual)
  assert.equal(await count(),0)
  await act('Thủ thuật').click()
  await ask.waitFor()
  await shot('confirm',ask)
  await page.keyboard.press('Escape')
  await ask.waitFor({state:'detached'})
  assert.equal(await count(),0)
  await confirm('Thủ thuật')
  await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Sao chép Mã nhân viên',undefined,{timeout:3000})
  await confirm('Mã nhân viên')
  await page.route('**/legacy-entry/confirm',async route=>{
    const saved=await route.fetch()
    assert.equal(saved.status(),200)
    await route.abort('failed')
  },{times:1})
  await act('Thời gian').click()
  await button(ask,'Xác nhận đã nhập').click()
  const retry=button(sheet,'Kiểm tra lại')
  await retry.waitFor()
  await shot('unknown',retry)
  assert.equal(await count(),3)
  await retry.click()
  await sheet.getByText('3/3 đã đối chiếu').waitFor()
  assert.equal(await count(),3)
  await shot('saved',sheet.getByText('3/3 đã đối chiếu'))
  await close()
  console.info('7.49 · Clipboard denied, selection, cancel, lost reply, explicit reload. Three receipts.')
  await changeEmployee()
  await page.getByText('Phiếu đối chiếu A',{exact:true}).waitFor()
  await open.click()
  await sheet.getByText('2/3 đã đối chiếu').waitFor()
  assert.equal(await sheet.getByText('Cần kiểm lại',{exact:true}).count(),1)
  await shot('employee',act('Mã nhân viên'))
  await confirm('Mã nhân viên')
  await close()
  await changeTime()
  await page.getByText('Còn 2 thay đổi cần kiểm',{exact:true}).waitFor()
  await open.click()
  if(midnight){
    await sheet.getByText('0/3 đã đối chiếu').waitFor()
    assert.equal(await sheet.getByText('3 trường không còn thuộc ngày này').count(),1)
    assert.equal(await sheet.getByRole('button',{name:/^Đã kiểm ngày cũ /}).count(),3)
    assert.equal(await sheet.getByRole('button',{name:/^Sao chép/}).count(),0)
    await shot('removed',sheet.getByText('0/3 đã đối chiếu'))
    await confirm('Thời gian','Xác nhận đã kiểm')
    const picker=sheet.getByLabel('Ngày và lượt điều trị')
    await picker.focus()
    await page.keyboard.press('Enter')
    assert.ok(await page.getByRole('combobox',{name:'Tìm trong danh sách'}).evaluate(el=>el===document.activeElement))
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await sheet.getByText('Chờ nhập',{exact:true}).first().waitFor()
    assert.equal(await sheet.getByText('Chờ nhập',{exact:true}).count(),3)
    assert.equal(await count(), 5)
    assert.equal(await sheet.getByRole('textbox', { name: /^Chép thủ công/ }).count(), 0)
    await shot('moved',sheet.getByText('0/3 đã đối chiếu'))
    const destination = await picker.inputValue()
    await picker.selectOption({ index: 0 })
    const shortcut = sheet.getByRole('button', { name: /^Mở ngày / })
    await shortcut.click()
    await sheet.getByText('Chờ nhập', { exact: true }).first().waitFor()
    assert.equal(await picker.inputValue(), destination)
    assert.equal(await count(), 5)
    await close()
    console.info('7.49 · Previous day cleared, keyboard selects new day, no receipt carried over.')
    return
  }
  await sheet.getByText('2/3 đã đối chiếu').waitFor()
  await shot('time',act('Thời gian'))
  grant('read')
  await button(sheet,'Tải lại dữ liệu cần nhập').click()
  await sheet.getByText('Chỉ xem').waitFor()
  assert.equal(await sheet.getByRole('button',{name:/^Xác nhận/}).count(),0)
  assert.equal(await quickMode.count(),0)
  await shot('readonly',sheet.getByText('Chỉ xem'))
  grant('write')
  await button(sheet,'Tải lại dữ liệu cần nhập').click()
  await act('Thời gian').click()
  grant('none')
  const [denied] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/legacy-entry/confirm')),
    button(ask, 'Xác nhận đã nhập').click()
  ])
  assert.equal(denied.status(), 403)
  await sheet.getByText('Không còn quyền đối chiếu lượt này.').waitFor()
  assert.equal(await sheet.getByText('Cần kiểm lại').count(),0)
  assert.equal(await count(),4)
  assert.equal(await sheet.getByRole('button', { name: /^(Sao chép|Xác nhận) / }).count(), 0)
  assert.equal(await sheet.getByText(method.value, { exact: true }).count(), 0)
  await shot('revoked',sheet.getByRole('alert'))
  await close()
  await page.reload()
  await row.click()
  await page.getByText('Phiếu đối chiếu A',{exact:true}).waitFor()
  assert.equal(await open.count(),0)
  console.info('7.49 · Employee-only and time-only recheck, read-only, revoked while confirming, four receipts.')
}
