import assert from 'node:assert/strict'

export async function testRoomRace({desk,first,other,get,write,shot,button,jobs,board}){
  const id=code=>jobs.find(j=>j.patientCode===code).visitId
  const selected=id('CF7-07'),earlier=id('CF7-06')
  const {page}=desk
  const bed=board.beds.find(b=>b.code==='G03').id
  const room=page.getByLabel('Lọc phòng')
  await room.selectOption('P03')
  await button(desk,'Lịch tài nguyên').click()
  await button(desk,/^Khoảng trống/).click()
  await page.getByRole('dialog').getByText('Khoảng có thể xếp').waitFor()
  await page.keyboard.press('Escape')
  await button(desk,'Bảng điều phối').click()
  await page.getByRole('region',{name:'Hàng chờ'}).getByRole('button',{name:/CF7-07/}).click()
  await button(desk,'Phân thủ công').click()
  const field=page.getByLabel('Phòng và giường')
  const waiting=page.waitForResponse(r=>r.url().endsWith('manual-preview')&&r.request().postDataJSON().choice.bed===bed)
  await field.selectOption(bed)
  const before=await waiting
  assert.equal(before.status(),200,await before.text())
  const stale={action:'MANUAL',...before.request().postDataJSON(),proposal:(await before.json()).proposal,reason:'Chọn phòng thử'}
  await page.getByLabel('Lý do phân thủ công').fill(stale.reason)
  await button(desk,'Xem lại phân công').click()
  const modal=page.getByRole('alertdialog')
  await modal.getByText(/P03 \/ G03/).waitFor()
  const job=first.page.getByRole('listitem').filter({hasText:'CF7-06'})
  await job.getByRole('button',{name:'Đón người bệnh'}).tap()
  await job.getByRole('button',{name:'Hoàn tất hướng dẫn'}).tap()
  await first.page.getByRole('alertdialog').getByRole('button',{name:'Hoàn tất hướng dẫn'}).tap()
  await job.waitFor({state:'hidden'})
  const next=await get(other)
  const {csrfToken}=await (await other.get('auth/me')).json()
  const choice={...stale.choice,visit:earlier}
  const revision=next.plan.revision
  const preview=await other.request.post(other.origin+'/api/v1/flow/manual-preview',{
    headers:{Origin:other.origin,'X-CSRF-Token':csrfToken},data:{choice,revision}})
  assert.equal(preview.status(),200,await preview.text())
  const saved=await write(other,next,{...stale,choice,revision,proposal:(await preview.json()).proposal})
  assert.equal(saved.status(),200,await saved.text())
  await modal.waitFor({state:'hidden'})
  await page.getByText(/Lịch đã thay đổi/).waitFor()
  await field.locator('option[value="'+bed+'"]').waitFor({state:'detached'})
  assert.equal(await field.inputValue(),'')
  assert.ok((await field.locator('option').count())>1)
  assert.equal(await page.getByLabel('Lý do phân thủ công').inputValue(),stale.reason)
  assert.equal(await button(desk,'Xem lại phân công').isEnabled(),false)
  await shot(desk,'room-full')
  const denied=await write(desk,board,stale)
  assert.equal(denied.status(),409)
  assert.equal((await denied.json()).error.code,'STALE_REVISION')
  const current=await get(desk)
  assert.equal(current.beds.length,board.beds.length)
  assert.equal(current.visits.find(v=>v.visitId===earlier).bed,bed)
  assert.equal(current.visits.find(v=>v.visitId===earlier).state,'ALLOCATED')
  const blocked=current.visits.find(v=>v.visitId===selected)
  assert.equal(blocked.state,'QUEUED_FOR_BED')
  assert.equal(blocked.bed,null)
  assert.deepEqual(blocked.phases,[])
  assert.deepEqual(current.machines,board.machines)
  console.info('OK · P03 vừa đầy, bỏ duyệt cũ, giữ nháp, còn phòng khác, máy và lượt chờ không đổi')
}
