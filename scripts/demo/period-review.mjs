// 7.46. Positions, objects and file attestations exist only inside this disposable rehearsal.
import assert from 'node:assert/strict'
import { periodWorkbook } from '../../dist/backend/infrastructure/excel/daily-workbook.js'
import {randomUUID} from 'node:crypto'
import {clinicDate} from '../../dist/backend/domain/shared/clinic-date.js'
import {receiver as fileReceiver} from './compare-periods.mjs'
import {capture} from './workspace-readiness.mjs'
import {showStation} from './browser.mjs'

const button=(page,name)=>page.getByRole('button',{name,exact:true})
const uiDate=day=>day.split('-').reverse().join('/')
async function seed(client){
  // First visit on day seven, final record on day eight. Pin local dates even on night runs.
  const {rowCount}=await client.query(`UPDATE treatment_courses c SET
    started_at=((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date-14+time '08:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    completed_at=((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date-7+time '12:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'
    FROM patients p WHERE c.patient_id=p.id AND p.internal_code='POS15-SEPARATE'
    AND current_schema() ~ '^cf_demo_[0-9a-f]{32}$'`)
  assert.equal(rowCount,1)
  await client.query(`UPDATE visits v SET arrived_at=c.completed_at-interval '1 hour',course_counted_at=c.completed_at
    FROM treatment_courses c JOIN patients p ON p.id=c.patient_id WHERE c.id=v.course_id
    AND v.session_number_target=2 AND p.internal_code='POS15-SEPARATE'`)
}

async function daily({page,origin},date,item,name){
  await showStation(page)
  const response=page.waitForResponse(r=>r.url().includes('/reports/daily-executions?date='+date))
  await page.goto(origin+'/reports/daily?date='+date)
  const report=await response
  assert.equal(report.status(),200)
  const data=await report.json()
  assert.equal(data.limited,false)
  const rows=data.rows.filter(r=>r.patientCode==='POS15-SEPARATE')
  assert.deepEqual(rows.map(r=>[r.procedureExecutionId,r.actualEndedAt]),item?[[item.id,item.completedAt]]:[])
  await page.getByRole('heading',{name:'Báo cáo ngày · '+uiDate(date)}).waitFor()
  if(item){
    const row=page.getByRole('row').filter({hasText:'POS15-SEPARATE'})
    await row.waitFor()
    assert.match(await row.innerText(),/Xoa bóp/)
    assert.match(await row.innerText(),/CF7-T1/)
  }else await page.getByText(/Không có thủ thuật kết thúc trong ngày này/).waitFor()
  const counts=page.getByRole('group',{name:'Kết quả theo ngày kết thúc thủ thuật'})
  assert.equal(data.completedPatients,item?1:0)
  assert.equal(data.completedExecutions,item?1:0)
  await counts.getByText(data.completedPatients+' Bệnh nhân có thủ thuật hoàn tất',{exact:true}).waitFor()
  await counts.getByText(data.completedExecutions+' Thủ thuật hoàn tất',{exact:true}).waitFor()
  assert.equal(await page.getByRole('button',{name:/Bộ lọc/}).count(),0)
  await capture(page,name)
}

export function periodReview(){
  let grant
  const proofs=new Map()
  const policy={
    allows:async(_tx,actor,station,key,action)=>!!station&&!!grant&&actor.position==='RECORDS'&&actor.accountId===grant.recipient&&
      key.patientId===grant.patient&&key.courseId===grant.course&&['LIST','ISSUE','CONFIRM','DOWNLOAD'].includes(action),
    write:periodWorkbook,
    trustedPeriodSave:({exportId,sha256,proof})=>proofs.get(proof)===exportId+':'+sha256,
  }
  async function run({checker,receiver,writer,source,load,pool,verified,facts,move}){
    const {origin,page}=receiver
    const course={patientId:source.patient,courseId:source.course}
    const op=async(client,path,data,id)=>{
      const {csrfToken}=await (await client.get('auth/me')).json()
      return client.request.post(origin+'/api/v1/'+path,{headers:{Origin:origin,'X-CSRF-Token':csrfToken,
        ...id&&{'Idempotency-Key':id}},data})
    }
    const post=(...args)=>op(receiver,...args)
    const list=async()=>{
      const response=await post('record-periods/list',course)
      assert.equal(response.status(),200,await response.text())
      const rows=await response.json()
      assert.equal(rows.length,2)
      assert.doesNotMatch(JSON.stringify(rows),/amount|price|revenue|employeeName/i)
      return rows
    }
    const open=button(page,'Đối chiếu kỳ')
    const sheet=page.getByRole('dialog',{name:'Đối chiếu hồ sơ theo kỳ'})
    const status=text=>sheet.getByText(text,{exact:true})
    const refresh=()=>button(sheet,'Tải lại kỳ').click()
    assert.equal((await load()).periodTarget,undefined)
    assert.equal(await open.count(),0)
    assert.equal((await post('record-periods/list',course)).status(),403)
    grant=source
    assert.equal((await op(checker,'record-periods/list',course)).status(),403)
    // The legacy report desk has no workstation credential, even when it can read the daily report.
    assert.equal((await op(writer,'record-periods/list',course)).status(),401)
    for(const wrong of ['courseId','patientId'])assert.equal((await post('record-periods/list',{...course,[wrong]:randomUUID()})).status(),403)
    const hidden=await receiver.get('reports/daily-executions?date='+source.day)
    assert.equal(hidden.status(),404)
    assert.doesNotMatch(await hidden.text(),/POS15-|patientCode|patientName|rows|employeeId/)
    assert.deepEqual((await load()).periodTarget,course)
    assert.equal((await load()).legacyTargets,undefined)
    const rows=await list()
    assert.deepEqual(rows.map(r=>r.services.length),[0,1])
    const old=rows[1].services[0]
    const nextDay=clinicDate(+source.finish-120000)
    assert.equal(clinicDate(old.completedAt),source.day)
    assert.equal(rows[0].end,nextDay)
    assert.equal(rows[1].start,source.day)
    const files=await fileReceiver({post},course,proofs)
    await page.reload()
    const target=page.getByRole('button',{name:/POS15-SEPARATE/})
    await target.click()
    // UI boundary probes only. Real data and files below use the unmodified HTTP responses.
    const probe=async(json,message)=>{
      await page.route('**/api/v1/record-periods/list',route=>route.fulfill({json}),{times:1})
      await open.press('Enter')
      await status(message).first().waitFor()
      assert.equal(await status('00:01').count(),0)
      await page.keyboard.press('Escape')
      await sheet.waitFor({state:'detached'})
    }
    await probe([],'Chưa có kỳ đến hạn.')
    await probe([{...rows[0],missing:[{day:nextDay,code:'UNCHECKED_STEP'}]}],'Thiếu xác nhận')
    for(const mismatch of [{patientId:randomUUID()},{courseId:randomUUID()},{epoch:randomUUID()},
      {services:[{...old,courseId:randomUUID()}]}]){
      await probe([{...rows[1],...mismatch}],'Kỳ không khớp hồ sơ. Đóng và tải lại hồ sơ.')
    }
    await open.press('Enter')
    await status('Chưa xuất').first().waitFor()
    assert.equal(await status('Chưa xuất').count(),2)
    assert.equal(await sheet.getByRole('button',{name:'Xác nhận'}).count(),0)
    const saved=[]
    for(const row of rows)saved.push(await files.issue(row))
    await refresh()
    await status('Chờ xác nhận lưu').first().waitFor()
    assert.equal(await status('Chờ xác nhận lưu').count(),2)
    await capture(page,'01-awaiting')
    for(const file of saved)await files.confirm(file)
    await refresh()
    await status('Đã lưu nội bộ').first().waitFor()
    assert.equal(await status('Đã lưu nội bộ').count(),2)
    await status('00:01').waitFor()
    await capture(page,'02-saved')
    await page.keyboard.press('Escape')
    await sheet.waitFor({state:'detached'})
    assert.ok(await open.evaluate(el=>document.activeElement===el))
    await daily(writer,source.day,old,'03-before')
    console.log('7.46 · Checked grant isolation, two periods, issue versus trusted receipt, original daily row and keyboard focus')
    await move()
    const after=await list()
    assert.deepEqual(after.map(r=>r.delivery),['REISSUE','REISSUE'])
    assert.deepEqual(after.map(r=>r.services.length),[1,0])
    const corrected=after[0].services[0]
    assert.equal(corrected.id,old.id)
    assert.equal(corrected.completedAt,+source.finish-120000)
    assert.deepEqual(after.map(r=>r.presentDays),rows.map(r=>r.presentDays))
    for(const file of saved)await files.checkOriginal(file)
    await files.confirm(saved[0],409)
    await files.issue(rows[1],true)
    await showStation(page)
    await open.tap()
    await status('Cần xuất lại').first().waitFor()
    assert.equal(await status('Cần xuất lại').count(),2)
    await status('23:59').waitFor()
    assert.equal(await status('00:01').count(),0)
    await status('2 kỳ cần xuất lại').waitFor()
    await sheet.getByText(/Giờ kết thúc công đoạn từ 00:01 ngày .* sang 23:59 ngày/).waitFor()
    await capture(page,'04-reissue')
    await sheet.getByRole('button',{expanded:false}).press('Enter')
    await status('Chưa có thủ thuật hoàn tất').waitFor()
    await capture(page,'05-moved')
    await daily(writer,source.day,undefined,'06-empty')
    await daily(writer,nextDay,corrected,'07-after')
    const reminders=await (await writer.get('reports/daily-executions/pending')).json()
    for(const date of [source.day,nextDay])assert.ok(reminders.items.some(item=>item.date===date))
    await writer.page.goto(origin+'/reports/pending')
    await writer.page.getByText(uiDate(source.day),{exact:true}).waitFor()
    await capture(writer.page,'08-reminders')
    for(const width of [320,390,768]){
      await writer.page.setViewportSize({width,height:740})
      const sizes=await writer.page.locator('tbody tr').evaluateAll(rows=>rows.map(row=>{
        const date=row.querySelector('strong')
        const actions=[...row.querySelectorAll('a,button')]
        return date.getClientRects().length===1&&row.scrollWidth<=row.clientWidth+1&&
          actions.length===2&&actions.every(el=>el.getBoundingClientRect().height>=44&&el.scrollWidth<=el.clientWidth+1)
      }))
      assert.deepEqual(sizes,[true,true],'Pending report controls at '+width)
    }
    await writer.page.locator('tbody tr').filter({hasText:uiDate(nextDay)}).getByRole('link',{name:'Xem ngày'}).press('Enter')
    await writer.page.getByRole('heading',{name:'Báo cáo ngày · '+uiDate(nextDay)}).waitFor()
    await writer.page.getByRole('row').filter({hasText:'POS15-SEPARATE'}).waitFor()
    const picker=writer.page.getByRole('combobox',{name:'Loại báo cáo'})
    await picker.selectOption('pending')
    await writer.page.getByText(uiDate(source.day),{exact:true}).waitFor()
    assert.equal(await picker.inputValue(),'pending')
    assert.equal(await writer.page.locator('tbody tr').count(),2)
    console.log('7.46 · Same execution moved across midnight, both files preserved, both periods and daily reminders retained')
    await showStation(page)
    // Simulate a lost read, then use the actual server for recovery and revocation.
    await page.route('**/api/v1/record-periods/list',route=>route.abort('failed'),{times:1})
    await refresh()
    await status('Chưa tải được kỳ. Vui lòng thử lại.').waitFor()
    assert.equal(await status('Cần xuất lại').count(),0)
    await button(sheet,'Thử lại').press('Enter')
    await status('Cần xuất lại').first().waitFor()
    await page.context().setOffline(true)
    await page.getByRole('heading',{name:'Chưa thể kiểm tra phiên'}).waitFor()
    assert.equal(await sheet.count(),0)
    assert.doesNotMatch(await page.locator('body').innerText(),/POS15-|23:59|Cần xuất lại/)
    await page.context().setOffline(false)
    await target.click()
    await open.click()
    await status('Cần xuất lại').first().waitFor()
    grant=undefined
    await refresh()
    await sheet.getByText('Không còn quyền xem kỳ của đợt này.').waitFor()
    assert.equal(await status('Cần xuất lại').count(),0)
    await capture(page,'09-revoked')
    assert.equal((await post('record-periods/download',{...course,exportId:saved[0].exportId})).status(),403)
    assert.equal((await load()).periodTarget,undefined)
    assert.deepEqual(await facts(),verified)
    const {rows:[raw]}=await pool.query('SELECT actual_ended_at FROM treatment_session_steps WHERE id=$1',[source.step])
    assert.equal(+raw.actual_ended_at,old.completedAt)
    console.log('7.46 · Offline cleared, reconnected, list and download revoked, original facts and discharge unchanged')
  }
  return {seed,policy,run}
}
