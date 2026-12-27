import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {strFromU8,unzipSync} from 'fflate'
import {request} from 'playwright-core'

const api='/api/v1/'
const local=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'medium',hourCycle:'h23'})
async function json(client,path){
  const reply=await client.get(api+path)
  assert.equal(reply.status(),200,path.split('?')[0])
  assert.match(reply.headers()['cache-control'],/no-store/)
  return reply.json()
}
async function forbidden(reply){
  assert.ok([401,403,404].includes(reply.status()),'Expected denied access, got '+reply.status())
  assert.equal(reply.headers()['x-export-id'],undefined)
  assert.doesNotMatch(reply.headers()['content-type']??'',/spreadsheet|octet-stream/)
  assert.doesNotMatch(await reply.text(),/CF7-|Người bệnh mẫu|patientName|patientCode|procedureExecutionId|staff|dischargedBy/)
}
const rev=async pool=>(await pool.query(`SELECT board_revision::text AS board,config_version AS config
  FROM clinic_operational_state WHERE id=1`)).rows[0]
const exportsCount=async pool=>(await pool.query(`SELECT count(*) AS n FROM audit_logs
  WHERE action_code IN ('DAILY_EXPORT_ISSUED','DISCHARGE_EXPORT_ISSUED','KPI_EXPORT_ISSUED')`)).rows[0].n

// Only inspect the two internally generated files of this disposable fixture.
async function sheet(pool,client,username,path,daily,revision){
  const res=await client.get(api+path)
  assert.equal(res.status(),200)
  assert.match(res.headers()['cache-control'],/no-store/)
  const id=res.headers()['x-export-id']
  assert.ok(id)
  const bytes=await res.body()
  const {rows}=await pool.query(`SELECT a.after_state AS receipt,u.username FROM audit_logs a
    JOIN users u ON u.id=a.actor_user_id WHERE a.action_code=$1 AND
    (a.entity_id=$2 OR a.after_state->>'exportId'=$2)`,[daily?'DAILY_EXPORT_ISSUED':'DISCHARGE_EXPORT_ISSUED',id])
  assert.equal(rows.length,1)
  assert.equal(rows[0].username,username)
  const {receipt}=rows[0]
  assert.equal(receipt.sha256,createHash('sha256').update(bytes).digest('hex'))
  assert.equal(receipt.revision,revision)
  assert.equal(receipt.rowCount,daily?2:1)
  if(!daily)assert.equal(receipt.executions,2)
  const zip=unzipSync(bytes)
  const read=n=>strFromU8(zip['xl/worksheets/sheet'+n+'.xml'])
  const summary=read(1),details=daily?summary:read(2)
  assert.doesNotMatch(details,/<f[ >]|allocation|đơn giá|tiền công/i)
  const data=details.match(/<row .*?<\/row>/gs).slice(1)
  assert.equal(data.length,2)
  return {summary,details,data}
}
async function compare({pool,client,username,paths,source,revision}){
  const day=await json(client,paths.day)
  const list=await json(client,paths.list)
  const detail=await json(client,paths.detail)
  const kpi=await json(client,paths.kpi)
  assert.equal(day.revision,revision.board)
  assert.equal(kpi.revision,revision.board)
  assert.equal(day.rowCount,2)
  assert.equal(day.distinctExecutions,2)
  assert.equal(day.patients,1)
  assert.deepEqual(list.rows,[detail.course])
  assert.equal(detail.course.courseId,source[0].course)
  assert.equal(detail.course.completed,1)
  assert.equal(detail.course.discharged,null)
  assert.deepEqual(detail.executions,day.rows)
  assert.equal(day.rows.flatMap(r=>r.staff).length,3)
  const daily=await sheet(pool,client,username,paths.dailyFile,true,revision.board)
  const exit=await sheet(pool,client,username,paths.exitFile,false,revision.board)
  assert.ok(exit.summary.includes(source[0].course)&&exit.summary.includes('Chờ ra viện'))
  for(const [index,step] of source.entries()){
    const row=day.rows[index]
    assert.equal(row.procedureExecutionId,step.execution)
    assert.equal(row.visitId,step.visit)
    assert.equal(row.sessionId,step.session)
    assert.equal(row.courseId,step.course)
    assert.equal(row.methodCode,step.method)
    assert.equal(row.patientCode,step.patient)
    const periods=row.staff.flatMap(e=>e.periods.map(p=>({code:e.employeeCode,start:p.start,end:p.end})))
    assert.deepEqual(periods,step.periods)
    assert.ok(daily.data[index].includes(step.execution))
    for(const xml of [daily.data[index],exit.data[index]]){
      for(const value of [step.method,step.visit,step.course,step.patient])assert.ok(xml.includes(value))
      for(const p of step.periods){
        assert.ok(xml.includes(p.code+' · '))
        assert.ok(xml.includes(local.format(p.start)+' – '+local.format(p.end)))
      }
    }
  }
  assert.deepEqual(await rev(pool),revision)
  return {rows:day.rows,course:detail.course,daily:daily.details,exit:exit.details,summary:exit.summary}
}

export async function checkReportStations({pool,page,shot,browser,demo,technician,course,today}){
  const query='?from='+today+'&to='+today
  const paths={day:'reports/daily-executions?date='+today,dailyFile:'reports/daily-executions.xlsx?date='+today,
    list:'reports/discharges'+query,detail:'reports/discharges'+query+'&courseId='+course,
    exitFile:'reports/discharges.xlsx'+query,kpi:'reports/kpis?date='+today,kpiFile:'reports/kpis.xlsx?date='+today}
  const {rows:source}=await pool.query(`SELECT p.internal_code AS patient,v.id AS visit,v.course_id AS course,
    t.id AS session,s.procedure_execution_id AS execution,m.code AS method,
    jsonb_agg(jsonb_build_object('code',e.code,'start',seg->'start','end',seg->'end') ORDER BY seg->'start') AS periods
    FROM patients p JOIN visits v ON v.patient_id=p.id JOIN treatment_sessions t ON t.visit_id=v.id
    JOIN treatment_session_steps s ON s.session_id=t.id JOIN procedures m ON m.id=s.procedure_id
    CROSS JOIN LATERAL jsonb_array_elements(s.effective_segments) seg
    JOIN employees e ON e.id=(seg->>'employeeId')::uuid
    WHERE v.course_id=$1 AND s.status='COMPLETED'
    GROUP BY p.id,v.id,t.id,s.id,m.id ORDER BY s.actual_started_at`,[course])
  assert.deepEqual(source.map(x=>x.periods.map(p=>p.code)),[['CF7-T3','CF7-T2'],['CF7-T4']])
  const context=await browser.newContext({baseURL:demo.origin,viewport:{width:1024,height:768}})
  const remote=await context.newPage()
  remote.setDefaultTimeout(12000)
  const errors=[]
  remote.on('pageerror',e=>errors.push(e.message))
  try{
    await remote.goto('/login')
    await remote.locator('[name=username]').fill('leader')
    await remote.locator('[name=password]').fill(demo.password)
    await remote.getByRole('button',{name:'Đăng nhập',exact:true}).click()
    await remote.waitForURL('/board')
    const base={paths,pool,source}
    const a={client:page.request,username:'owner'},b={client:remote.request,username:'leader'}
    const check=async revision=>{
      const left=await compare({...base,...a,revision})
      const right=await compare({...base,...b,revision})
      assert.deepEqual(left,right)
      console.info('8.17 · Two stations, two reports, 2 executions, 3 staff entries, 4 verified XLSX receipts',revision)
      return left
    }
    const start=await rev(pool)
    const before=await check(start)
    const prev=await exportsCount(pool)
    for(const path of Object.values(paths))await forbidden(await technician.get(path))
    assert.equal(await exportsCount(pool),prev)
    await remote.goto('/reports/daily')
    await remote.getByRole('row').filter({hasText:'CF7-T4'}).waitFor()
    await shot({page:remote},'station-b-daily1024')
    await changeAndRevoke({page,remote,a,b,pool,paths,demo,shot,start,before,check,source})
    assert.deepEqual(errors,[])
  }finally{await context.close()}
}

async function changeAndRevoke({page,remote,a,b,pool,paths,demo,shot,start,before,check,source}){
  const headers=async client=>({Origin:demo.origin,'X-CSRF-Token':(await json(client,'auth/me')).csrfToken})
  const admin=await headers(a.client)
  const settings=await json(a.client,'system/settings')
  const {epoch,version,qr,drafts,history,days,basis,pendingDrafts}=settings
  assert.ok(settings.simulation)
  assert.equal(start.config,version)
  const change=data=>a.client.patch(api+'system/settings',{headers:admin,data})
  const disable={epoch,version,qr,drafts,history,days,basis,pendingDrafts,simulation:false}

  await remote.goto('/simulation')
  const [trial]=await Promise.all([
    remote.waitForResponse(res=>res.url().endsWith('/simulations/compare')),
    remote.getByRole('button',{name:'Chạy mô phỏng',exact:true}).click()
  ])
  assert.equal(trial.status(),200)
  const data=trial.request().postDataJSON()
  const oldHeaders=await headers(b.client)
  // Copy the test session in memory before the change. This client never subscribes to SSE.
  const stale=await request.newContext({baseURL:demo.origin,storageState:await remote.context().storageState()})
  try{
    const simulate=()=>stale.post(api+'simulations/compare',{headers:oldHeaders,data})
    assert.equal((await simulate()).status(),200)
    assert.equal((await stale.patch(api+'system/settings',{headers:oldHeaders,data:disable})).status(),403)
    const input=remote.getByLabel('Lượt đang chờ',{exact:true})
    await input.fill('7')
    assert.equal((await change(disable)).status(),200)
    const changed=await rev(pool)
    assert.equal(changed.config,start.config+1)
    assert.notEqual(changed.board,start.board)
    assert.equal((await change(disable)).status(),409)
    assert.deepEqual(await rev(pool),changed)
    const denied=await simulate()
    assert.equal(denied.status(),403)
    assert.equal((await denied.json()).error.code,'FEATURE_DISABLED')
    await remote.locator('a[href="/simulation"]').waitFor({state:'detached'})
    await remote.getByText(/Mô phỏng đã tắt/).waitFor()
    const run=remote.getByRole('button',{name:'Chạy mô phỏng',exact:true})
    assert.equal(await run.count(),0)
    assert.ok(await input.isDisabled())
    assert.equal(await input.inputValue(),'7')
    await shot({page:remote},'station-b-off1024')
    await page.goto('/reports/kpis')
    await page.getByRole('button',{name:'Cơ cấu',exact:true}).click()
    assert.equal(await page.locator('a[href="/simulation"]').count(),0)
    await shot({page},'station-a-off1440')
    assert.deepEqual(await check(changed),before)
    const restored=await change({...disable,version:changed.config,simulation:true})
    assert.equal(restored.status(),200)
    const enabled=await rev(pool)
    assert.equal(enabled.config,changed.config+1)
    await run.waitFor()
    assert.ok(await input.isEnabled())
    assert.equal(await input.inputValue(),'7')
    await page.getByRole('link',{name:'Mở mô phỏng',exact:true}).waitFor()
    const [retry]=await Promise.all([remote.waitForResponse(r=>r.url().endsWith('/simulations/compare')),run.click()])
    assert.equal(retry.status(),200)
    await remote.goto('/reports/discharges')
    await remote.getByRole('button',{name:'Người bệnh mẫu 12'}).waitFor()
    await shot({page:remote},'station-b-exit1024')
    assert.equal((await simulate()).status(),200)
    const profile=(await json(a.client,'system/accounts')).accounts.find(t=>t.username===b.username)
    const {id,username,displayName,employeeId,active}=profile
    const count=await exportsCount(pool)
    const removed=await a.client.patch(api+'system/accounts/'+id,{headers:admin,data:{
      username,displayName,employeeId,active,expectedVersion:profile.version,roles:[],
      grants:[{position:'RECEPTION',templateId:null,templateVersion:null,medicalStaff:false,permissions:[]}]
    }})
    assert.equal(removed.status(),200)
    for(const path of Object.values(paths))await forbidden(await stale.get(api+path))
    await forbidden(await simulate())
    assert.equal(await exportsCount(pool),count)
    await remote.reload()
    await remote.locator('[name=username]').waitFor()
    assert.doesNotMatch(await remote.locator('body').innerText(),/CF7-|Người bệnh mẫu/)
    await shot({page:remote},'station-b-revoked1024')
    await remote.locator('[name=username]').fill(username)
    await remote.locator('[name=password]').fill(demo.password)
    await remote.getByRole('button',{name:'Đăng nhập',exact:true}).click()
    await remote.waitForURL('/worklist')
    assert.equal((await json(b.client,'auth/me')).position,'RECEPTION')
    for(const path of Object.values(paths))await forbidden(await b.client.get(api+path))
    assert.equal(await exportsCount(pool),count)
    assert.deepEqual(await compare({pool,...a,paths,source,revision:await rev(pool)}),before)
    console.info('8.17 · Old settings rejected, feature blocked before SSE, B permission revoked, A unchanged',enabled)
  }finally{await stale.dispose()}
}
