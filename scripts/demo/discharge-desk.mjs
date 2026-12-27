import assert from 'node:assert/strict'
import {showStation} from './browser.mjs'

// Check the saved records under a different account, including a real handoff when supplied.
export async function reviewDischargeDesk({desk,restricted,password,fixture,click,layout,visit=null}){
  const {origin,page}=desk
  const {rows}=await fixture.pool.query(`
    SELECT p.internal_code AS code,c.id,c.course_no,c.completed_sessions,c.total_sessions,
      c.record_completed_at AS checked,u.display_name AS checker,
      c.discharge_recorded_at AS discharged,d.display_name AS recorder
    FROM treatment_courses c JOIN patients p ON p.id=c.patient_id
    JOIN users u ON u.id=c.record_completed_by LEFT JOIN users d ON d.id=c.discharge_recorded_by
    WHERE CASE WHEN $1::uuid IS NULL THEN p.internal_code IN ('POS15-BOTH','POS15-SEPARATE')
               ELSE c.id=(SELECT course_id FROM visits WHERE id=$1) END ORDER BY p.internal_code`,[visit])
  assert.equal(rows.length,visit?1:2)
  if(visit){
    assert.notEqual(rows[0].checker,rows[0].recorder)
    assert.ok(rows[0].discharged>rows[0].checked)
    const events=await fixture.pool.query(`SELECT action_code,after_state FROM audit_logs WHERE entity_id=$1
      AND action_code IN ('WEB_COMPLETE_RECORD','WEB_DISCHARGE') ORDER BY occurred_at`,[visit])
    assert.deepEqual(events.rows.map(r=>r.action_code),['WEB_COMPLETE_RECORD','WEB_DISCHARGE'])
    for(const {after_state:a} of events.rows){
      assert.equal(a.courseId,rows[0].id)
      assert.equal(a.closureRevision,1)
      assert.equal(a.closureSource,'DOCTOR')
      assert.ok(!('decision' in a))
    }
  }
  const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'})
  const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',timeStyle:'medium'})
  const today=date.format(rows[0].checked)
  const path='reports/discharges?from='+today+'&to='+today+'&status=ALL'
  const denied=await restricted.get(path)
  assert.equal(denied.status(),404,'Workstation router must not expose the desk report')
  assert.doesNotMatch(await denied.text(),/POS15-|checkedTime|recordedBy/)
  await showStation(page)
  await page.goto(origin+'/login')
  await page.locator('[name=username]').fill('leader')
  await page.locator('[name=password]').fill(password)
  await click(desk,'Đăng nhập')
  await page.waitForURL(origin+'/board')
  assert.equal((await desk.get(path)).status(),200)
  await page.goto(origin+'/reports/discharges')
  const row=code=>page.locator('tbody tr').filter({hasText:code})
  for(const r of rows){
    await row(r.code).waitFor()
    const label=await row(r.code).innerText()
    assert.ok(label.includes('Đợt '+r.course_no))
    assert.ok(label.includes(r.discharged?'Đã ra viện':'Chờ ra viện'))
    assert.ok(label.includes(clock.format(r.discharged??r.checked)))
  }
  await layout(desk,visit?'bao-cao-ban-giao':'bao-cao-411')
  for(const r of rows){
    const opener=row(r.code).getByRole('button')
    await opener.focus()
    const [answer]=await Promise.all([
      page.waitForResponse(res=>new URL(res.url()).searchParams.get('courseId')===r.id),
      opener.press('Enter')
    ])
    assert.equal(answer.status(),200)
    const {course,executions}=await answer.json()
    if(visit)assert.ok(executions.length>0)
    assert.equal(course.courseId,r.id)
    assert.equal(course.completed,r.completed_sessions)
    assert.equal(course.total,r.total_sessions)
    const dialog=page.getByRole('dialog',{name:'Chi tiết đợt điều trị'})
    const marks=dialog.locator('dl[aria-label="Mốc xác nhận hồ sơ"]')
    await marks.waitFor()
    assert.ok((await dialog.innerText()).includes(r.code))
    assert.equal(await marks.locator('time').count(),r.discharged?2:1)
    for(const [i,stamp,actor] of [[0,r.checked,r.checker],[1,r.discharged,r.recorder]]){
      const line=marks.locator('dd').nth(i)
      if(stamp){
        assert.ok((await line.innerText()).includes(actor))
        assert.equal(await line.locator('time').getAttribute('datetime'),date.format(stamp)+'T'+clock.format(stamp)+'+07:00')
      }else assert.equal(await line.innerText(),'Chờ ra viện')
    }
    await layout(desk,visit?'quay-sau-ban-giao':r.discharged?'quay-da-ra-vien':'quay-cho-ra-vien')
    await page.keyboard.press('Escape')
    await dialog.waitFor({state:'detached'})
    assert.ok(await opener.evaluate(el=>document.activeElement===el))
  }
  console.info('4.11 · Quầy đối chiếu đúng đợt, hai mốc và người ghi theo PostgreSQL. Vị trí không có quyền bị chặn.')
}
