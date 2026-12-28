import assert from 'node:assert/strict'
import {showStation} from './browser.mjs'
import {capture} from './workspace-readiness.mjs'

export async function testGapReview({desk,other,first,get,button,jobs,board,pool}){
  const {page}=desk
  await showStation(page)
  const snapshot=async()=> (await pool.query(`
    SELECT (SELECT jsonb_agg(s ORDER BY s.id) FROM treatment_sessions s) sessions,
      (SELECT jsonb_agg(p ORDER BY p.id) FROM treatment_session_steps p) steps,
      (SELECT jsonb_agg(r ORDER BY r.id) FROM resource_reservations r) reservations,
      (SELECT jsonb_agg(v ORDER BY v.id) FROM visits v) visits`)).rows[0]
  const before=await snapshot()
  assert.equal((await get(first)).plan,undefined)
  assert.equal(await button(first,/^Khoảng trống/).count(),0)
  const open=button(desk,/^Khoảng trống/)
  const sheet=page.getByRole('dialog',{name:'Khoảng có thể xếp'})
  const visit=jobs.find(j=>j.patientCode==='CF7-07').visitId
  const review=button(desk,'Chi tiết lượt của Người bệnh mẫu 7')
  const dialog=page.getByRole('dialog',{name:/CF7-07/})
  assert.ok(board.visits.some(x=>x.state==='TEMPORARILY_ABSENT'))
  await button(desk,'Lịch tài nguyên').click()
  await page.getByLabel('Lọc phòng').selectOption('P02')
  await capture(page,'01-calendar')
  for(const width of [320,390]){
    await page.setViewportSize({width,height:width===320?680:844})
    const timeline=page.getByRole('region',{name:'Lịch trong ca'})
    assert.ok(await timeline.evaluate(n=>n.clientHeight>=220),'Keep the time axis and four lanes in view')
    for(const label of ['Lọc phòng','Trục thời gian']){
      assert.ok(await page.getByLabel(label).evaluate(n=>{
        const style=getComputedStyle(n),ctx=document.createElement('canvas').getContext('2d')
        ctx.font=style.font
        return n.clientHeight>=42&&ctx.measureText(n.selectedOptions[0].text).width+parseFloat(style.paddingLeft)+parseFloat(style.paddingRight)<=n.clientWidth
      }),label+' '+width)
    }
  }
  await page.setViewportSize({width:1440,height:900})
  await open.press('Enter')
  await sheet.getByText('Phòng P02',{exact:true}).waitFor()
  await sheet.getByText('Đạt mục tiêu 30 phút').waitFor()
  await capture(page,'06-long')
  const filter=sheet.getByLabel('Lọc theo gói')
  await filter.press('c')
  await page.getByPlaceholder('Tìm trong danh sách').fill('cuu')
  await page.keyboard.press('Enter')
  await sheet.getByText('Dư 5 phút').waitFor()
  await capture(page,'02-short')
  await sheet.locator('summary').press('Enter')
  const chosen=board.programs.find(p=>p.name==='Cứu')
  assert.equal(await filter.inputValue(),chosen.id)
  const offers=board.plan.gap.slots.filter(x=>x.packageId===chosen.id&&board.beds.some(b=>b.id===x.bed&&b.zone==='P02'))
  assert.ok(offers.length>1)
  for(const x of offers){
    assert.equal(x.end-x.start,22*60000)
    assert.equal(x.requiredMinutes,17)
    const code=board.beds.find(b=>b.id===x.bed).code
    const person=board.staff.find(e=>e.id===x.employee).name
    assert.ok((await sheet.getByText(code,{exact:true}).locator('..').innerText()).includes(person))
  }
  assert.equal(await sheet.getByText('G01',{exact:true}).count(),0)
  await capture(page,'03-options')
  await button(other,'Nhận việc').click()
  const roster=other.page.getByRole('dialog',{name:'Nhận việc'})
  await roster.getByRole('searchbox',{name:'Tìm nhân viên'}).fill('CF7-T4')
  const toggle=roster.getByRole('switch',{name:/Nhận điều trị .*CF7-T4$/})
  await toggle.and(roster.locator('[aria-checked=true]')).waitFor()
  await toggle.click()
  await toggle.and(roster.locator('[aria-checked=false]')).waitFor()
  await sheet.getByText(/Lịch đã thay đổi/).waitFor()
  assert.equal(await filter.inputValue(),chosen.id)
  assert.equal(await sheet.locator('section').count(),0)
  assert.ok((await get(desk)).plan.gap.slots.every(x=>x.packageId!==chosen.id))
  await capture(page,'07-stale')
  await toggle.click()
  await sheet.getByText('Dư 5 phút').waitFor()
  assert.equal(await filter.inputValue(),chosen.id)
  await other.page.keyboard.press('Escape')
  console.info('OK · Trạm thứ hai tắt rồi mở nhận việc của D. SSE giữ gói, bỏ kết quả cũ, không trộn gói khác.')
  await page.keyboard.press('Escape')
  assert.ok(await open.evaluate(n=>document.activeElement===n))
  console.info('OK · Tìm Cứu không dấu, P02, 22 − 17 = 5, kiểm từng cặp người và giường, Escape trả focus.')
  // Keep 45 whole minutes on the server during the read. Preserve the configured 20-minute cutoff.
  async function setEnd(minutes){
    const end=Date.now()+minutes*60000+55000
    const updated=await pool.query(`UPDATE clinic_operational_state SET active_window_snapshot=active_window_snapshot||
      jsonb_build_object('end',$1::bigint,'cutoff',$1::bigint-1200000)
      WHERE active_window_key='DEMO' AND current_schema() ~ '^cf_demo_[0-9a-f]{32}$'`,[end])
    assert.equal(updated.rowCount,1)
    await page.reload()
    await page.getByRole('heading',{name:'Điều phối điều trị'}).waitFor()
    return get(desk)
  }
  const late=await setEnd(45)
  assert.deepEqual(late.plan.shortfalls.find(x=>x.visit===visit),{visit,remainingMinutes:45,
    requiredMinutes:47,treatmentMinutes:45,bufferMinutes:2,minimumMissingMinutes:2})
  assert.ok(![...late.plan.immediate,...late.plan.future].some(p=>p.visit===visit||p.release>late.end))
  assert.equal(late.visits.find(v=>v.visitId===visit).bed,null)
  await review.click()
  await dialog.getByText(/Thiếu ít nhất 2 phút/).waitFor()
  await dialog.getByText('Còn 45 phút').waitFor()
  await dialog.getByText('Cần 47 phút').waitFor()
  await dialog.getByText('Điều trị 45 phút + đệm 2 phút').waitFor()
  await capture(page,'04-deficit')
  await page.keyboard.press('Escape')
  const closed=await setEnd(18)
  assert.equal(closed.plan.gap.intakeOpen,false)
  await button(desk,'Lịch tài nguyên').click()
  await open.click()
  await sheet.getByText(/Đã ngừng nhận mới/).waitFor()
  await sheet.getByText('Chưa xác định được khoảng đủ nguồn lực.').waitFor()
  await capture(page,'05-cutoff')
  assert.deepEqual(await snapshot(),before)
  console.info('OK · 45 + 2 > 45. Không đặt qua giờ nghỉ, không tự đổi lượt, giữ chỗ hay sửa thời gian thực. KTV không thấy kế hoạch.')
}
