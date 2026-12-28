import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {checkReportStations} from './demo/report-stations.mjs'
import {capture} from './demo/workspace-readiness.mjs'

export async function testOverview({pool,browser,demo,desk,board,write,shot,technician}){
  const context=await browser.newContext({baseURL:demo.origin,viewport:{width:1440,height:900},hasTouch:true})
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.setDefaultTimeout(15000)
  const response=()=>page.waitForResponse(r=>new URL(r.url()).pathname==='/api/v1/reports/kpis')
  const live=page.getByRole('region',{name:'Tại thời điểm cập nhật'})
  const period=page.getByRole('region',{name:'Trong kỳ'})
  async function read(pending){
    const reply=await pending
    assert.equal(reply.status(),200)
    assert.match(reply.headers()['cache-control'],/no-store/)
    const data=await reply.json()
    assert.equal(data.generatedAt,data.live.asOf)
    assert.equal(data.live.asOf,data.window.asOf)
    assert.doesNotMatch(JSON.stringify(data),/patient_id|CF7-|patientName|visitId|employeeId|queued_for_bed_at/i)
    await live.waitFor()
    await period.waitFor()
    return data
  }
  try{
    await page.goto('/login')
    await page.locator('[name=username]').fill('owner')
    await page.locator('[name=password]').fill(demo.password)
    await page.getByRole('button',{name:'Đăng nhập',exact:true}).click()
    await page.waitForURL('/board')
    const initial=response()
    await page.goto('/reports')
    await page.waitForURL('/reports/kpis')
    const a=await read(initial)
    const scope='/api/v1/reports/kpis?from='+new Date(a.window.from).toISOString()+'&to='+new Date(a.window.to).toISOString()
    assert.ok([401,403,404].includes((await desk.request.get(demo.origin+scope)).status()))
    assert.deepEqual(a.live.waiting.groups,{exam:2,verification:1,measurement:2,placement:4,reserved:1})
    assert.equal(a.live.waiting.total,10)
    assert.equal(a.live.waiting.absent,1)
    assert.equal(a.live.beds.active,9)
    assert.equal(a.live.beds.reserved,1)
    assert.equal(a.live.beds.treating,1)
    assert.ok(a.bedUse.denominator>0)
    assert.ok(a.bedUse.numerator>0&&a.bedUse.percent>0&&a.bedUse.percent<=100)
    await live.getByText('1/9',{exact:true}).waitFor()
    await live.getByText('10',{exact:true}).waitFor()
    await page.evaluate(()=>document.fonts.ready)
    for(const [width,height] of [[1440,900],[1024,768],[768,1024],[390,844],[320,680]]){
      await page.setViewportSize({width,height})
      await page.emulateMedia({reducedMotion:width<768?'reduce':'no-preference'})
      await shot({page},'overview'+width)
      const overflow=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('main,main section,main dl,main form')]
        .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.tagName,e.clientWidth,e.scrollWidth]))
      assert.deepEqual(overflow,[],JSON.stringify({width,overflow}))
    }
    await page.setViewportSize({width:1024,height:768})
    const {revision,proposal}=board.plan
    assert.equal((await write(desk,board,{action:'ALLOCATE',revision,proposal})).status(),200)
    const fresh=response()
    await page.getByRole('button',{name:'Tải lại',exact:true}).click()
    const b=await read(fresh)
    assert.equal(b.arrivals,a.arrivals)
    assert.equal(b.patients,a.patients)
    assert.equal(b.live.waiting.total,10)
    assert.equal(b.live.waiting.groups.placement,2)
    assert.equal(b.live.waiting.groups.reserved,3)
    assert.equal(b.live.beds.reserved,3)
    assert.equal(b.live.beds.ready,a.live.beds.ready-2)
    assert.equal(b.live.beds.treating,1)
    await page.getByLabel('Ngày báo cáo').fill('2001-01-02')
    assert.equal(await period.count(),0)
    const past=response()
    await page.getByRole('button',{name:'Áp dụng'}).tap()
    const c=await read(past)
    assert.equal(c.arrivals,0)
    assert.equal(c.patients,0)
    assert.equal(c.wait.mean,null)
    assert.equal(c.bedUse.percent,null)
    assert.equal(c.live.waiting.total,10)
    await period.getByText('Chưa đủ dữ liệu',{exact:true}).first().waitFor()
    const details=page.getByRole('button',{name:'Hiệu suất và thời gian chờ'})
    await details.focus()
    await page.keyboard.press('Enter')
    await page.getByRole('region',{name:'Bảng chỉ số'}).waitFor()
    await page.getByRole('button',{name:'Tổng quan',exact:true}).tap()
    await live.waitFor()
    const {course,today}=await testReports({pool,page,shot,desk,demo})
    await checkReportStations({pool,page,shot,browser,demo,technician,course,today})
    assert.deepEqual(errors,[])
    console.info('OK · POS-23 · Hai phiên, 5 khổ màn hình, 10 lượt, giữ thêm 2 giường, kỳ cũ, quyền, cảm ứng và bàn phím')
  }finally{await context.close()}
}

// A reserved demonstration visit becomes a closed, reconciled case in this isolated schema only.
async function testReports({pool,page,shot,desk,demo}){
  const {rows:[{course}]}=await pool.query(`SELECT c.id AS course FROM treatment_courses c JOIN patients p ON c.patient_id=p.id
    WHERE p.internal_code='CF7-12'`)
  await pool.query(`UPDATE treatment_session_steps s SET status='COMPLETED',actual_started_at=date_trunc('milliseconds',now())-interval '2 minutes',
      actual_ended_at=now()-interval '15 seconds',effective_segments=jsonb_build_array(
        jsonb_build_object('id',uuidv4(),'actorId',(SELECT id FROM users WHERE username='owner'),'source','Web test','kind','DIRECT','employeeId',s.assigned_employee_id,'start',floor(extract(epoch FROM now())*1000)-120000,
          'end',floor(extract(epoch FROM now())*1000)-71000),
        jsonb_build_object('id',uuidv4(),'actorId',(SELECT id FROM users WHERE username='owner'),'source','Web test','kind','DIRECT','employeeId',(SELECT id FROM employees WHERE code='CF7-T2'),
          'start',floor(extract(epoch FROM now())*1000)-65000,'end',floor(extract(epoch FROM now())*1000)-15000))
      FROM treatment_sessions t JOIN visits v ON v.id=t.visit_id WHERE t.id=s.session_id AND v.course_id=$1`,[course])
  await pool.query(await readFile('tests/integration/fixtures/oc07-report-step.sql','utf8'),[course])
  await pool.query(`UPDATE treatment_sessions t SET status='COMPLETED',actual_started_at=(SELECT min(actual_started_at)
      FROM treatment_session_steps WHERE session_id=t.id),actual_treatment_end_at=(SELECT max(actual_ended_at)
      FROM treatment_session_steps WHERE session_id=t.id),treatment_outcome='NORMAL'
      FROM visits v WHERE t.visit_id=v.id AND v.course_id=$1`,[course])
  await pool.query("UPDATE visits SET status='COMPLETED',counted_in_course=true,course_counted_at=now() WHERE course_id=$1",[course])
  await pool.query(`UPDATE treatment_courses SET status='COMPLETED',completed_sessions=1,completed_at=now(),
    closure_decision='Kết thúc đợt thử',record_completed_at=now(),record_completed_by=(SELECT id FROM users WHERE username='owner')
    WHERE id=$1`,[course])
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(Date.now())
  const query='?from='+today+'&to='+today
  for(const suffix of [query,query+'&courseId='+course,'.xlsx'+query])
    assert.ok([401,403,404].includes((await desk.request.get(demo.origin+'/api/v1/reports/discharges'+suffix)).status()))
  for(const [tab,label] of [['daily','Báo cáo ngày'],['discharges','Bệnh nhân ra viện']]){
    await page.getByRole('link',{name:label,exact:true}).click()
    const patient=(tab==='daily'?page.getByRole('row').filter({hasText:'+1'}):page)
      .getByRole('button',{name:'Người bệnh mẫu 12'})
    await patient.waitFor()
    if(tab==='daily'){
      assert.equal(await page.locator('tbody tr').count(),2)
      assert.match(await page.locator('tbody').innerText(),/CF7-T4/)
      assert.match(await page.locator('tbody').innerText(),/CF7-T3/)
      assert.match(await page.locator('tbody').innerText(),/\+1/)
    }else{
      await page.locator('tbody').getByText('Chờ ra viện',{exact:true}).waitFor()
    }
    for(const [width,height] of [[1440,900],[1024,768],[768,1024],[390,844],[320,680]]){
      await page.setViewportSize({width,height})
      await page.emulateMedia({reducedMotion:width<768?'reduce':'no-preference'})
      await shot({page},tab+width)
      const nav=page.getByRole('navigation',{name:'Báo cáo tại quầy'})
      if(width<=920){
        const select=nav.getByRole('combobox',{name:'Loại báo cáo'})
        assert.equal(await select.inputValue(),tab)
        assert.equal(await select.locator('option').count(),5)
        assert.ok((await select.boundingBox()).height>=44)
      }else await nav.getByRole('link',{name:label,exact:true}).waitFor()
      assert.ok(await nav.evaluate(el=>el.clientHeight<65))
      const overflow=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('main,main form,main nav,main table')]
        .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.tagName,e.clientWidth,e.scrollWidth]))
      assert.deepEqual(overflow,[],JSON.stringify({width,overflow}))
    }
    await page.setViewportSize({width:390,height:844})
    if(tab==='daily'){
      const row=page.locator('tbody tr').filter({hasText:'+1'})
      const toggle=row.locator('summary')
      await toggle.press('Enter')
      assert.equal(await page.getByRole('dialog').count(),0)
      const staff=row.locator('details')
      assert.match(await staff.innerText(),/CF7-T2/)
      assert.match(await staff.innerText(),/CF7-T3/)
      assert.equal(await staff.locator('div small').count(),2)
      await capture(page,'report-periods',toggle)
      await toggle.tap()
      assert.equal(await staff.evaluate(el=>el.open),false)
    }
    await patient.tap()
    const dialog=page.getByRole('dialog')
    await dialog.getByText(/CF7-T2/).first().waitFor()
    if(tab==='daily')await dialog.getByText(/CF7-T3/).first().waitFor()
    await page.keyboard.press('Escape')
    await dialog.waitFor({state:'hidden'})
    await page.getByRole('button',{name:'Lưu Excel'}).click()
    const download=page.waitForEvent('download')
    await page.getByRole('button',{name:'Tải Excel'}).click()
    const file=await download
    assert.equal(await file.failure(),null)
    assert.match(file.suggestedFilename(),/\.xlsx$/)
    const {unzipSync,strFromU8}=await import('fflate')
    const zip=unzipSync(await readFile(await file.path()))
    if(process.env.CLINICFLOW_SHOTS)await file.saveAs(process.env.CLINICFLOW_SHOTS+'/ClinicFlow-demo-'+tab+'.xlsx')
    assert.ok(strFromU8(zip['xl/worksheets/sheet1.xml']).includes(course))
    if(tab==='discharges'){
      const detail=strFromU8(zip['xl/worksheets/sheet2.xml'])
      assert.ok(detail.includes(course)&&detail.includes('CF7-T3')&&detail.includes('CF7-T2'))
      await page.locator('[data-toast-stack] [role=status]').filter({hasText:'Đã gửi tệp ra viện tới trình duyệt.'}).waitFor()
      const status=page.getByRole('group',{name:'Trạng thái ra viện'})
      const selectStatus=name=>status.getByRole('button',{name,exact:true})
      const wait=selectStatus('Chờ ra viện')
      const exportButton=page.getByRole('button',{name:'Lưu Excel'})
      const range=page.getByRole('button',{name:/Bộ lọc/})
      assert.equal(await range.getAttribute('aria-expanded'),'false')
      await selectStatus('Đã ra viện').tap()
      await page.getByText('Không có hồ sơ trong khoảng ngày đã chọn.').waitFor()
      await wait.press('Enter')
      await patient.waitFor()
      assert.equal(await wait.getAttribute('aria-pressed'),'true')
      await capture(page,'report-waiting',wait)
      await range.tap()
      const from=page.getByRole('textbox',{name:/Từ ngày/})
      await from.fill('31122099')
      await page.getByText('Ngày kết thúc phải từ ngày bắt đầu trở đi.').waitFor()
      await selectStatus('Tất cả').tap()
      assert.equal(await from.inputValue(),'31/12/2099')
      assert.ok(await exportButton.isDisabled())
      assert.equal(await patient.count(),0)
      await capture(page,'report-invalid',from)
      await page.getByRole('button',{name:'Hôm nay',exact:true}).tap()
      await patient.waitFor()
      assert.ok(await exportButton.isEnabled())
      assert.equal(await range.getAttribute('aria-expanded'),'false')
      console.info('OK · Một lần chọn trạng thái, giữ khoảng ngày nháp, khóa xuất, về hôm nay và xem giờ KTV trong dòng')
    }
    await page.setViewportSize({width:1440,height:900})
  }
  console.info('OK · POS-32 · 2 tabs × 5 sizes, handoff, detail, 2 downloads, linked sheets, empty, denied')
  return {course,today}
}
