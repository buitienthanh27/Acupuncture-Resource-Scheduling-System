import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import { seedRecordCases } from './trial-fixtures.mjs'
import {PgUnitOfWork} from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import {composeRecordReconciliation} from '../../dist/backend/bootstrap/legacy-entry.js'
import {capture} from './workspace-readiness.mjs'
import {clinicDate} from '../../dist/backend/domain/shared/clinic-date.js'

export async function exerciseRecordRecheck({writer,password,checker,receiver,fixture,click,button,confirm,layout,setPolicy,periodReview,deliveryGrants}){
  const {pool}=fixture
  const midnight=process.argv.includes('--midnight')
  const browserEntry=process.argv.includes('--legacy-entry')
  const uow=new PgUnitOfWork(pool)
  await uow.run((tx) => seedRecordCases(uow.resolve(tx), midnight, Boolean(periodReview)))
  const {rows:[source]}=await pool.query(`SELECT v.id AS visit,v.course_id AS course,a.visit_id AS target,
    v.patient_id AS patient,a.recipient_id AS recipient,
    st.session_id AS session,st.id AS step,st.effective_segments->0->>'id' AS segment,st.actual_started_at AS start,st.actual_ended_at AS finish,
    st.assigned_employee_id AS first,e.id AS second,
    (st.actual_ended_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS day
    FROM visits v JOIN patients p ON p.id=v.patient_id JOIN visits last ON last.course_id=v.course_id
    JOIN visit_work_assignments a ON a.visit_id=last.id JOIN treatment_sessions s ON s.visit_id=v.id
    JOIN treatment_session_steps st ON st.session_id=s.id JOIN employees e ON e.code='CF7-T2' WHERE p.internal_code='POS15-SEPARATE'`)
  assert.notEqual(source.visit,source.target)
  if (deliveryGrants && process.argv.includes('--dual-delivery')) {
    return dualDelivery(receiver, pool, source)
  }
  await writer.page.goto(writer.origin+'/login')
  await writer.page.locator('[name=username]').fill('leader')
  await writer.page.locator('[name=password]').fill(password)
  await click(writer,'Đăng nhập')
  await writer.page.waitForURL(writer.origin+'/board')
  const first={employeeId:source.first,start:+source.start,end:+source.finish}
  const second={...first,employeeId:source.second}
  const third={...second,start:first.start+60000}
  async function amend(previous,corrected,evidence){
    const auth=await (await writer.get('auth/me')).json()
    const res=await writer.get('dispatch/completed?q=POS15-SEPARATE')
    assert.equal(res.status(),200,await res.text())
    const {value}=await res.json()
    const segment=value.rows.find(x=>x.segmentId===source.segment)
    assert.ok(segment)
    for(const key of ['start','end','employeeId'])assert.equal(segment[key],previous[key])
    const result=await writer.request.post(writer.origin+'/api/v1/sessions/'+source.session+'/corrections',{
      headers:{Origin:writer.origin,'X-CSRF-Token':auth.csrfToken,'Idempotency-Key':crypto.randomUUID()},
      data:{expectedRecoveryEpoch:value.recoveryEpoch,expectedConfigVersion:value.configVersion,
        reason:'Đối chiếu nhật ký tại giường',data:{visitId:source.visit,bedId:segment.bed,stepId:source.step,
          segmentId:source.segment,expectedSessionVersion:segment.version,...corrected,evidence}}
    })
    assert.equal(result.status(),200,await result.text())
    const receipt=await result.json()
    assert.ok(!('periodCorrection' in receipt.value))
    const {rows}=await pool.query(`SELECT after_state->'periodCorrection' AS event FROM audit_logs
      WHERE action_code='EXECUTION_CORRECT' AND entity_id=$1 AND after_state->>'revision'=$2`,
    [source.session,receipt.revision])
    assert.equal(rows.length,1)
    assert.equal(rows[0].event.courseId,source.course)
    assert.equal(rows[0].event.visitId,source.visit)
    assert.equal(rows[0].event.from,clinicDate(previous.end))
    assert.equal(rows[0].event.to,clinicDate(corrected.end))
  }
  const facts=async()=> (await pool.query(`SELECT record_completed_at,record_completed_by,
    discharge_recorded_at,discharge_recorded_by,completed_sessions,status,closure_decision
    FROM treatment_courses WHERE id=$1`,[source.course])).rows[0]
  const path='flow/'+source.target
  const row=x=>x.page.getByRole('region',{name:'Danh sách công việc'}).getByRole('button',{name:/POS15-SEPARATE/})
  const submit=async(name,ok)=>{
    await click(receiver,name)
    await confirm(receiver,ok)
  }
  const load=async()=> (await receiver.get(path)).json()
  async function write(x,d,reviewId,key=crypto.randomUUID()){
    const auth=await (await x.get('auth/me')).json()
    const {recordId,recordVersion,visitId,visitVersion,courseId}=d
    const command={recordId,recordVersion,visitId,visitVersion,courseId,confirmed:true,
      ...reviewId?{action:'REVIEW_EXECUTION',reviewId}:{action:'DISCHARGE'}}
    return x.request.post(x.origin+'/api/v1/courses/'+courseId+(reviewId?'/review-execution':'/discharge'),{
      headers:{Origin:x.origin,'X-CSRF-Token':auth.csrfToken,'Idempotency-Key':key},
      data:{expectedRecoveryEpoch:d.epoch,expectedConfigVersion:d.configVersion,command}})
  }
  if(browserEntry){
    await receiver.page.route('**/*',async route=>{
      if(route.request().resourceType()!=='document')return route.continue()
      const response=await route.fetch()
      await route.fulfill({response,headers:{...response.headers(),'permissions-policy':'clipboard-write=(), clipboard-read=()'}})
    })
  }
  await Promise.all([checker.login('records','RECORDS'),receiver.login('discharge','RECORDS')])
  await row(receiver).click()
  await submit('Chỉ hoàn thiện','Xác nhận hoàn thiện')
  await button(receiver,'Ghi nhận ra viện').waitFor()
  const prior=await load()
  const verified=await facts()
  assert.ok(verified.record_completed_at)
  const move = () => amend(first, { ...first, end: first.end - 120000 }, 'Phiếu đối chiếu qua ngày')
  if (deliveryGrants) return exerciseDelivery({ receiver, load, pool, source, move, facts, verified })
  if (periodReview) return periodReview.run({ checker, receiver, writer, source, load, pool, verified, facts, move })
  // Only this synthetic visit and named recipient receive W9 access in this disposable fixture.
  const fields=['employee','method','time']
  const {periods}=composeRecordReconciliation(uow,async()=>null,()=>{})
  const target={patientId:source.patient,courseId:source.course,visitId:source.visit,day:source.day}
  const days=new Set([source.day,clinicDate(+source.finish-120000)])
  let access='write'
  setPolicy(async(_tx,{actor},key)=>access!=='none' && actor.position==='RECORDS' && actor.accountId===source.recipient &&
    key.patientId===source.patient && key.courseId===source.course && key.visitId===source.visit && days.has(key.day)
    ?{readable:fields,confirmable:access==='write'?fields:[]}:null)
  const entry=async(x,route,data,status=200,key)=>{
    const {csrfToken}=await (await x.get('auth/me')).json()
    const response=await x.request.post(x.origin+'/api/v1/legacy-entry/'+route,{
      headers:{Origin:x.origin,'X-CSRF-Token':csrfToken,...key&&{'Idempotency-Key':key}},data})
    assert.equal(response.status(),status,await response.text())
    return response.json()
  }
  await entry(checker,'fields',target,403)
  if(browserEntry){
    const {exerciseEntry}=await import('./legacy-clipboard.mjs')
    await exerciseEntry({page:receiver.page,pool,target,recipient:source.recipient,row:row(receiver),midnight,
      grant:next=>{access=next},changeEmployee:()=>amend(first,second,'Phiếu đối chiếu A'),
      changeTime:()=>amend(second,{...second,end:first.end-(midnight?120000:60000)},'Phiếu đối chiếu B')})
    return
  }
  const previous=new Map()
  const review=async expected=>{
    const current=await entry(receiver,'fields',target)
    assert.equal(current.items.length,3)
    assert.deepEqual(current.items.filter(item=>item.status==='RECHECK').map(item=>item.field).sort(),expected)
    for(const {sourceId,field,revision,status} of current.items){
      if(status==='CONFIRMED')continue
      if(status==='RECHECK'){
        const old=previous.get(field)
        const stale=await entry(receiver,'confirm',old.command,409,old.key)
        assert.equal(stale.error.code,'STALE_REVISION')
      }
      const command={...target,sourceId,field,revision,compared:true,
        expectedRecoveryEpoch:current.epoch,expectedConfigVersion:current.configVersion}
      const key=crypto.randomUUID()
      const receipt=await entry(receiver,'confirm',command,200,key)
      assert.equal(receipt.actorId,source.recipient)
      previous.set(field,{command,key})
    }
  }
  const shot=async(name,target)=>{
    if(process.env.CLINICFLOW_SHOTS)await capture(receiver.page,'526-'+name,target)
  }
  await review([])
  await shot('verified',button(receiver,'Ghi nhận ra viện'))
  await amend(first,second,'Phiếu đối chiếu A')
  await review(['employee'])
  await receiver.page.getByText('Phiếu đối chiếu A',{exact:true}).waitFor()
  await shot('employee',receiver.page.getByText('Phiếu đối chiếu A',{exact:true}))
  await amend(second,third,'Phiếu đối chiếu B')
  await review(['time'])
  assert.equal((await write(receiver,prior)).status(),409)
  // Keep the original selection. The legacy desk and position portal share the event stream.
  await receiver.page.getByText('Phiếu đối chiếu A',{exact:true}).waitFor()
  await receiver.page.getByText('Còn 2 thay đổi cần kiểm',{exact:true}).waitFor()
  const filter=receiver.page.getByLabel('Trạng thái hồ sơ')
  await filter.selectOption({label:'Cần kiểm lại thủ thuật'})
  await row(receiver).filter({hasText:'Cần kiểm lại thủ thuật'}).click()
  const check='Đã đối chiếu thủ thuật'
  await receiver.page.getByText('Phiếu đối chiếu A',{exact:true}).waitFor()
  assert.equal(await button(receiver,'Ghi nhận ra viện').count(),0)
  const d=await load()
  assert.equal(d.recordHistory.reviews.length,2)
  assert.equal(d.recordHistory.verifiedAt,+verified.record_completed_at)
  assert.equal((await checker.get(path)).status(),404)
  assert.equal((await write(checker,d,d.recordHistory.reviews[0].id)).status(),404)
  assert.equal((await write(receiver,d,crypto.randomUUID())).status(),409)
  await layout(receiver,'doi-chieu-thuc-hien')
  await filter.selectOption('all')
  const [receipt]=await Promise.all([
    receiver.page.waitForResponse(res=>res.request().method()==='POST'&&res.url().endsWith('/review-execution')),
    submit(check,'Xác nhận đã kiểm')
  ])
  assert.equal(receipt.status(),200)
  const replay=await write(receiver,d,d.recordHistory.reviews[0].id,receipt.request().headers()['idempotency-key'])
  assert.equal(replay.status(),200)
  assert.deepEqual(await replay.json(),await receipt.json())
  await receiver.page.getByText('Phiếu đối chiếu B',{exact:true}).waitFor()
  await shot('time',receiver.page.getByText('Phiếu đối chiếu B',{exact:true}))
  assert.equal((await write(receiver,d,d.recordHistory.reviews[0].id)).status(),409)
  assert.equal(await button(receiver,'Ghi nhận ra viện').count(),0)
  await submit(check,'Xác nhận đã kiểm')
  await button(receiver,'Ghi nhận ra viện').waitFor()
  await shot('ready',button(receiver,'Ghi nhận ra viện'))
  assert.deepEqual(await facts(),verified)
  assert.equal((await load()).recordHistory.reviews.filter(r=>r.reviewedAt&&r.reviewer).length,2)
  console.info('POS-05-S4 · Hai lần sửa của buổi trước, phân công, lọc, chặn ra viện và phiên bản cũ')
  if(process.argv.includes('--record-race')){
    const ready=await load()
    // Block one synthetic patient, then line both commands up behind that lock.
    // Query only blocker PIDs, never sessions' statements or payloads.
    const gate=await pool.connect()
    const dischargeFirst=process.argv.includes('--discharge-first')
    const correct=()=>amend(third,{...third,end:first.end-60000},'Phiếu đối chiếu C')
    const discharge=()=>write(receiver,ready)
    const waitForBlocked=async pid=>{
      for(let i=0;i<250;i++){
        const {rows}=await pool.query(`SELECT pid FROM pg_stat_activity
          WHERE datname=current_database() AND $1=ANY(pg_blocking_pids(pid))`,[pid])
        if(rows.length)return rows[0].pid
        await new Promise(resolve=>setTimeout(resolve,20))
      }
      throw new Error('Expected the second record writer to wait on the first')
    }
    const jobs=[]
    try{
      await gate.query('BEGIN')
      const {rows:[lock]}=await gate.query(`SELECT pg_backend_pid() AS pid FROM patients p
        JOIN treatment_courses c ON c.patient_id=p.id WHERE c.id=$1 FOR UPDATE OF p`,[source.course])
      jobs.push(dischargeFirst?discharge():correct())
      const blocker=await waitForBlocked(lock.pid)
      jobs.push(dischargeFirst?correct():discharge())
      await waitForBlocked(blocker)
    }finally{
      await gate.query('ROLLBACK')
      gate.release()
    }
    const response=(await Promise.all(jobs))[dischargeFirst?0:1]
    assert.equal(response.status(),dischargeFirst?200:409,await response.text())
    const snapshot=await facts()
    assert.equal(!!snapshot.discharge_recorded_at,response.status()===200)
    const active=await load()
    assert.equal(active.recordHistory.reviews.filter(x=>!x.reviewedAt).length,1)
    assert.equal(active.recordHistory.reviews[2].evidence,'Phiếu đối chiếu C')
    const result=await write(receiver,active,active.recordHistory.reviews[2].id)
    assert.equal(result.status(),200,await result.text())
    assert.deepEqual(await facts(),snapshot)
    if(response.status()===409)assert.equal((await write(receiver,await load())).status(),200)
    assert.equal((await pool.query("SELECT FROM audit_logs WHERE action_code='WEB_DISCHARGE'")).rowCount,1)
    assert.equal((await receiver.get(path)).status(),404)
    assert.equal((await facts()).completed_sessions,2)
    assert.ok((await (await writer.get('reports/daily-executions/pending')).text()).includes(source.day))
    console.info('POS-05-S4 · Ghi đồng thời, ra viện trả',response.status(),'· 1 lần ra viện, giữ việc kiểm và ngày xuất lại')
    return
  }
  await submit('Ghi nhận ra viện','Xác nhận ra viện')
  await row(receiver).waitFor({state:'detached'})
  const original=await facts()
  assert.ok(original.discharge_recorded_at)
  const finalEnd=first.end-(midnight?120000:60000)
  await amend(third,{...third,end:finalEnd},'Phiếu đối chiếu C')
  if(midnight){
    const originalDay=await entry(receiver,'fields',target)
    assert.equal(originalDay.items.length,3)
    assert.ok(originalDay.items.every(item=>item.status==='RECHECK' && item.value===null))
    for(const {command,key} of previous.values())await entry(receiver,'confirm',command,409,key)
    const next=await entry(receiver,'fields',{...target,day:clinicDate(finalEnd)})
    assert.equal(next.items.length,3)
    assert.ok(next.items.every(item=>item.status==='PENDING' && item.value!==null))
    const {periods:windows,corrections}=await uow.run(tx=>periods.periods(tx,target,Date.now(),[]))
    assert.deepEqual(windows.flatMap(w=>w.services.map(s=>s.completedAt)),[finalEnd])
    assert.equal(corrections.at(-1).from,source.day)
    assert.equal(corrections.at(-1).to,clinicDate(finalEnd))
    const raw=await pool.query('SELECT actual_ended_at FROM treatment_session_steps WHERE id=$1',[source.step])
    assert.equal(+raw.rows[0].actual_ended_at,first.end)
    console.info('POS-18-S5 · 00:01 → 23:59. Đủ 3 nhắc ngày cũ, 3 mục ngày mới, một dịch vụ và giờ gốc nguyên vẹn.')
  }else{
    await review(['time'])
    assert.equal((await pool.query('SELECT FROM legacy_entry_receipts WHERE visit_id=$1',[source.visit])).rowCount,6)
    console.info('POS-18-S5 · 3 trường ban đầu, đổi KTV, giờ bắt đầu, giờ kết thúc. Đúng 6 biên nhận PG.')
  }
  await row(receiver).filter({hasText:'Cần kiểm lại thủ thuật'}).click()
  await receiver.page.getByText('Phiếu đối chiếu C',{exact:true}).waitFor()
  assert.equal(await button(receiver,'Ghi nhận ra viện').count(),0)
  const after=await load()
  assert.equal(after.recordHistory.dischargedAt,+original.discharge_recorded_at)
  assert.equal(after.recordHistory.dischargedBy,'Hồ sơ có quyền ra viện')
  assert.equal((await checker.get(path)).status(),404)
  await receiver.page.locator('summary').filter({hasText:'Lịch sử hồ sơ'}).first().click()
  await receiver.page.getByText('Ghi ra viện',{exact:true}).waitFor()
  await layout(receiver,'kiem-lai-sau-ra-vien')
  await submit(check,'Xác nhận đã kiểm')
  await row(receiver).waitFor({state:'detached'})
  assert.deepEqual(await facts(),original)
  assert.equal((await receiver.get(path)).status(),404)
  const {rows:audits}=await pool.query(`SELECT entity_id,actor_user_id,after_state FROM audit_logs
    WHERE action_code='WEB_REVIEW_EXECUTION'`)
  assert.equal(audits.length,3)
  assert.deepEqual(audits.map(a=>a.after_state.reviewId).sort(),after.recordHistory.reviews.map(r=>r.id).sort())
  for(const audit of audits){
    assert.equal(audit.entity_id,source.target)
    assert.equal(audit.actor_user_id,source.recipient)
    assert.equal(audit.after_state.courseId,source.course)
    assert.equal(audit.after_state.status,'EXECUTION_REVIEWED')
    assert.ok(!('evidence' in audit.after_state))
  }
  const pending=await writer.get('reports/daily-executions/pending')
  assert.equal(pending.status(),200)
  assert.ok((await pending.text()).includes(source.day))
  assert.equal((await pool.query("SELECT FROM audit_logs WHERE action_code='EXECUTION_CORRECT'")).rowCount,3)
  console.info('EXE-11 → POS-05-S4 → RPT-04 · Lệnh thật, sau kiểm vẫn còn nhắc xuất lại ngày liên quan')
  console.info('POS-05-S4 · Sau ra viện chỉ mở việc rà lại, giữ người, thời điểm, 2 buổi và quyết định')
}

// Only synthetic fixtures. Start with the same recipient in both positions and
// exercise the ordinary switch, per-field controls, period list and handoff.
async function dualDelivery(station, pool, source) {
  const {page} = station
  await pool.query("UPDATE clinic_operational_state SET dedicated_record_desk=false")
  await pool.query(`UPDATE user_positions SET permissions=array_append(permissions, 'COMPLETE_RECORD')
    WHERE user_id=(SELECT id FROM users WHERE username='doctor') AND position='DOCTOR'
      AND NOT ('COMPLETE_RECORD'=ANY(permissions))`)
  await pool.query(`UPDATE visit_work_assignments SET recipient_id=(SELECT id FROM users WHERE username='doctor')
    WHERE visit_id=$1 AND position='RECORDS' AND ended_at IS NULL`,[source.target])
  await station.login('doctor','DOCTOR')
  const path = 'flow/'+source.target
  const detail = async () => {
    const response = await station.get(path)
    assert.equal(response.status(),200)
    return response.json()
  }
  const clinical = await detail()
  assert.ok(clinical.mayCompleteRecord && !clinical.legacyTargets && !clinical.periodTarget)
  await page.getByRole('button',{name:/Menu tài khoản/}).click()
  await page.getByRole('menuitem',{name:'Chuyển sang Hồ sơ'}).click()
  await page.getByRole('heading',{name:'Hồ sơ',exact:true}).waitFor()
  const job=page.getByRole('button',{name:/POS15-SEPARATE/})
  const daily = page.getByRole('button',{name:'Đối chiếu theo ngày',exact:true})
  await daily.click()
  const dayList=page.getByRole('dialog',{name:'Đối chiếu theo ngày'})
  const dailyJob=dayList.getByRole('button',{name:/POS15-SEPARATE/})
  await dailyJob.waitFor()
  await capture(page,'006-danh-sach',dailyJob)
  const [entries] = await Promise.all([
    page.waitForResponse(r=>r.url().endsWith('/legacy-entry/fields') && r.request().method()==='POST'),
    dailyJob.click()
  ])
  const current = await entries.json()
  const times = current.items.find(item=>item.field==='time')
  assert.ok(times)
  if (clinicDate(+source.start) !== clinicDate(+source.finish)) {
    assert.deepEqual(current.intervals[times.sourceId], [{ start:+source.start, end:+source.finish }])
    assert.equal(times.intervals, undefined)
  }
  const dailyFields=page.getByRole('dialog',{name:'Nhập sang phần mềm cũ'})
  await dailyFields.getByRole('button',{name:'Chép và kiểm Thời gian'}).click()
  const approve = dailyFields.getByRole('button',{name:'Xác nhận đã nhập'})
  await approve.waitFor()
  assert.equal(await page.getByRole('alertdialog').count(),0)
  assert.equal(await dailyFields.getByText('Mã nhân viên',{exact:true}).count(),0)
  await capture(page,'006-doi-chieu',approve)
  await dailyFields.getByRole('button',{name:'Hủy',exact:true}).click()
  await dailyFields.getByRole('button',{name:/Danh sách ngày/}).click()
  await dailyJob.waitFor()
  await page.keyboard.press('Escape')
  await dayList.waitFor({state:'detached'})
  await job.click()
  const delivery = await detail()
  assert.ok(delivery.deliveryOnly && delivery.legacyTargets?.length && delivery.periodTarget?.courseId === source.course)
  assert.equal(delivery.recordHistory, undefined)
  const open = (name) => page.getByRole('button',{ name, exact:true })
  await open('Sao chép dữ liệu').waitFor()
  assert.equal(await page.getByRole('button',{name:/Hoàn thiện|Ghi nhận ra viện|Yêu cầu bổ sung/}).count(),0)
  await capture(page,'004-giao-nhan',open('Sao chép dữ liệu'))
  await open('Sao chép dữ liệu').click()
  const fields = page.getByRole('dialog',{name:'Nhập sang phần mềm cũ'})
  const compare = open('Chép và kiểm Thời gian')
  await compare.waitFor()
  await open('Sao chép Thủ thuật').waitFor()
  assert.equal(await fields.getByText('Mã nhân viên',{exact:true}).count(),0)
  await capture(page,'004-doi-chieu',compare)
  await page.keyboard.press('Escape')
  await fields.waitFor({state:'detached'})
  await open('Đối chiếu kỳ').click()
  const period = page.getByRole('dialog',{name:'Đối chiếu hồ sơ theo kỳ'})
  await period.getByRole('button',{name:'Tải lại kỳ'}).waitFor()
  assert.equal(await open('Xuất Excel').count(),0)
  await capture(page,'004-ky',period)
  await page.keyboard.press('Escape')
  await period.waitFor({state:'detached'})
  await page.reload()
  await daily.click()
  await dailyJob.click()
  await compare.click()
  const receipt=page.waitForResponse(r=>r.url().endsWith('/legacy-entry/confirm') && r.request().method()==='POST')
  await approve.click()
  assert.equal((await receipt).status(),200)
  const progress=dailyFields.getByText('1/2 đã đối chiếu')
  await progress.waitFor()
  await page.reload()
  await daily.click()
  await dailyJob.click()
  await progress.waitFor()
  assert.equal(await compare.count(),0)
  await capture(page,'006-da-ghi',progress)
  await pool.query("UPDATE visit_work_assignments SET recipient_id=$1 WHERE visit_id=$2 AND ended_at IS NULL AND position='RECORDS'",[source.recipient,source.target])
  await page.reload()
  await page.getByRole('heading',{name:'Hồ sơ được giao'}).waitFor()
  await job.waitFor({state:'detached'})
  assert.equal(await dailyFields.count(),0)
  assert.ok(await daily.isDisabled())
  assert.equal((await station.get(path)).status(),404)
  console.info('FIND-004 · W5 → Hồ sơ · hai trường riêng, chỉ xem kỳ, mất quyền sau bàn giao')
}

async function exerciseDelivery({ receiver, load, pool, source, move, facts, verified }) {
  const {page}=receiver
  const {showStation}=await import('./browser.mjs')
  await showStation(page)
  const current=await load()
  assert.equal(current.periodTarget?.courseId,source.course)
  assert.ok(current.legacyTargets?.length)
  const button=(where,name)=>where.getByRole('button',{name,exact:true})
  await button(page,'Sao chép dữ liệu').press('Enter')
  const fields=page.getByRole('dialog',{name:'Nhập sang phần mềm cũ'})
  const confirm=button(fields,'Chép và kiểm Thời gian')
  await confirm.waitFor()
  assert.equal(await fields.getByText('Mã nhân viên',{exact:true}).count(),0)
  assert.equal(await button(fields,'Chép và kiểm Thủ thuật').count(),0)
  await button(fields,'Sao chép Thủ thuật').waitFor()
  await capture(page,'01-rights',confirm)
  const reread = async (routeName, dialog, reload, name) => {
    const release = Promise.withResolvers()
    await page.route('**/' + routeName, async (route) => {
      await release.promise
      await route.continue()
    }, { times: 1 })
    try {
      await button(dialog, reload).press('Enter')
      const loader = dialog.locator('[data-skeleton]')
      await loader.waitFor()
      assert.equal(await dialog.getByRole('button', { name: /Tải bản trước|Tải lại tệp|Xuất Excel|Chép và kiểm|Sao chép/ }).count(), 0)
      await capture(page, name, loader)
    } finally {
      release.resolve()
    }
  }
  await reread('legacy-entry/fields', fields, 'Tải lại dữ liệu cần nhập', '01-loading')
  await confirm.waitFor()
  await page.keyboard.press('Escape')
  await fields.waitFor({state:'detached'})
  await button(page,'Đối chiếu kỳ').press('Enter')
  const sheet=page.getByRole('dialog',{name:'Đối chiếu hồ sơ theo kỳ'})
  const issue=button(sheet,'Xuất Excel')
  await issue.waitFor()
  await capture(page,'02-issue',issue)
  const save=async (control,action)=>{
    const [file,response]=await Promise.all([page.waitForEvent('download'),page.waitForResponse(r=>r.url().endsWith('/record-periods/'+action)),control.click()])
    assert.equal(response.status(),200)
    assert.match(file.suggestedFilename(),/^ClinicFlow-Ky-.*\.xlsx$/)
    return readFile(await file.path())
  }
  const first=await save(issue,'issue')
  const copy=button(sheet,'Tải lại tệp')
  await copy.waitFor()
  await sheet.getByText('Chờ xác nhận lưu',{exact:true}).waitFor()
  assert.ok(first.equals(await save(copy,'download')))
  await capture(page,'03-download',copy)
  let corrupted=false
  const attempted = () => { corrupted = true }
  page.once('download', attempted)
  await page.route('**/record-periods/download',async route=>{
    const response=await route.fetch()
    await route.fulfill({response,body:Buffer.from('invalid-test-file')})
  },{times:1})
  await copy.click()
  await sheet.getByText(/Chưa nhận được tệp/).waitFor()
  page.off('download', attempted)
  assert.equal(corrupted,false)
  await capture(page,'04-retry',copy)
  const {rows:[result]}=await pool.query('SELECT count(*) AS issued,count(s.file_id) AS saved FROM record_period_files f LEFT JOIN record_period_saves s ON f.id=s.file_id WHERE f.course_id=$1',[source.course])
  assert.deepEqual(result,{issued:'1',saved:'0'})
  const status = (name) => sheet.getByText(name, { exact: true })
  const toggle = () => sheet.getByRole('button', { expanded: false }).press('Enter')
  await toggle()
  const earlier = await save(issue, 'issue')
  await status('Chờ xác nhận lưu').nth(1).waitFor()
  await page.keyboard.press('Escape')
  await sheet.waitFor({ state: 'detached' })
  await move()
  // Wait for the updated assignment and detail before opening the period sheet.
  await page.getByText('Phiếu đối chiếu qua ngày', { exact: true }).first().waitFor()
  await button(page, 'Đối chiếu kỳ').click()
  await status('2 kỳ cần xuất lại').waitFor()
  assert.equal(await status('Cần xuất lại').count(), 2)
  const previous = button(sheet, 'Tải bản trước')
  await status('23:59').waitFor()
  await capture(page, '05-corrected', previous)
  assert.ok(earlier.equals(await save(previous, 'download')))
  await toggle()
  assert.ok(first.equals(await save(previous, 'download')))
  await status('2 kỳ cần xuất lại').waitFor()
  await toggle()
  const updated = await save(issue, 'issue')
  assert.ok(!earlier.equals(updated))
  await status('Chờ xác nhận lưu').waitFor()
  assert.equal(await status('Cần xuất lại').count(), 1)
  assert.ok(updated.equals(await save(copy, 'download')))
  await reread('record-periods/list', sheet, 'Tải lại kỳ', '06-loading')
  await copy.waitFor()
  assert.equal(await previous.count(), 1)
  await previous.focus()
  await capture(page, '06-replaced', copy)
  const [oldDownload] = await Promise.all([page.waitForEvent('download'), previous.press('Enter')])
  assert.match(oldDownload.suggestedFilename(), /-ban-truoc\.xlsx$/)
  assert.ok(earlier.equals(await readFile(await oldDownload.path())))
  assert.ok(updated.equals(await save(copy, 'download')))
  assert.equal(await status('Cần xuất lại').count(), 1)
  assert.deepEqual(await facts(), verified)
  const count = await pool.query(
    'SELECT count(*)::int AS issued, count(s.file_id)::int AS saved FROM record_period_files f LEFT JOIN record_period_saves s ON f.id=s.file_id WHERE f.course_id=$1',
    [source.course]
  )
  assert.deepEqual(count.rows, [{ issued: 3, saved: 0 }])
  console.info('W9 / assigned fields, cross-midnight correction, two original Excel files, one replacement, no receipt · passed')
}

export async function configureDelivery(browser, demo) {
  const { importAccess }=await import('./import-access.mjs')
  const {admin,manage,assign}=await importAccess(browser,demo)
  try {
    if (process.argv.includes('--dual-delivery')) {
      await assign('doctor','RECORDS',['ENTRY_METHOD_READ','ENTRY_TIME_READ','ENTRY_TIME_CONFIRM','PERIOD_LIST'])
      return
    }
    const {options}=await manage('GET')
    for(const [position,actions] of Object.entries(options)){
      assert.equal(actions.filter(a=>/^(ENTRY_|PERIOD_)/.test(a)).length,position==='RECORDS'?9:0)
    }
    await manage('POST','',{position:'DOCTOR',name:'Sai vị trí',actions:['PERIOD_LIST']},403)
    const page=await admin.newPage()
    page.setDefaultTimeout(14000)
    await page.goto('/role-templates')
    await page.getByRole('button',{name:'Tạo mẫu mới'}).click()
    const panel=page.getByRole('dialog',{name:'Tạo mẫu phân quyền'})
    await panel.getByRole('combobox',{name:/^Vị trí/}).selectOption('RECORDS')
    for(const [label,name] of [['Hồ sơ theo kỳ','00-period'],['Chép dữ liệu','00-fields']]){
      await panel.getByLabel('Tìm quyền').fill(label)
      const boxes=panel.getByRole('checkbox',{name:new RegExp(label)})
      await boxes.first().waitFor()
      assert.equal(await boxes.count(),name==='00-period'?3:6)
      for(const checkbox of await boxes.all())assert.equal(await checkbox.isChecked(),false)
      await capture(page,name,boxes.first())
    }
    await assign('discharge','RECORDS',['ENTRY_METHOD_READ','ENTRY_TIME_READ','ENTRY_TIME_CONFIRM','PERIOD_LIST','PERIOD_ISSUE','PERIOD_DOWNLOAD'])
    await page.goto('/users')
    await page.getByRole('button',{name:'Chi tiết discharge',exact:true}).click()
    await page.getByRole('button',{name:'Chỉnh sửa',exact:true}).click()
    const account=page.getByRole('dialog',{name:'Chỉnh sửa tài khoản'})
    const read=account.getByRole('checkbox',{name:/Chép dữ liệu · Xem thời gian/})
    assert.equal(await read.isChecked(),true)
    await read.uncheck()
    await account.getByText('Cần Xem thời gian').waitFor()
    await capture(page,'00-account',read)
    await read.check()
    await page.close()
  }finally{
    await admin.close()
  }
}
