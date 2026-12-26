import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {showStation} from './browser.mjs'

const positionAction='TRACK_OPEN_COURSES'
const dayFormat=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'})
const dayMs=86_400_000

async function seed(db){
  const now=Date.now(), today=dayFormat.format(now), day=dayFormat.format(now-2*dayMs)
  const pivot=Date.parse(day+'T23:55:00+07:00')
  const {rows:[catalog]}=await db.pool.query(`
    SELECT u.id AS signer,u.employee_id AS worker,pkg.id AS pkg
    FROM users u CROSS JOIN service_packages pkg WHERE u.username='doctor' AND pkg.code='PKG_M'`)
  async function course(code,active=true,person){
    const id=randomUUID(),patient=person??randomUUID()
    if(!person)await db.pool.query('INSERT INTO patients(id,internal_code,display_name) VALUES($1,$2,$3)',
      [patient,code,'Người bệnh '+code])
    await db.pool.query(`INSERT INTO treatment_courses(id,patient_id,course_no,status,total_sessions,default_package_id)
      VALUES($1,$2,$3,$4,10,$5)`,[id,patient,person?2:1,active?'ACTIVE':'COMPLETED',catalog.pkg])
    return {id,patient}
  }
  async function visit(c,state,at,{historical=false,started,proof=false,copied=false}={}){
    const id=randomUUID(),order=randomUUID()
    await db.pool.query(`INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,queued_for_bed_at,
      intake_window_snapshot,checked_in_by_user_id,is_retroactive_backfill,counted_in_course)
      VALUES($1,$2,$3,1,$4,$5,$5,'{"windowKey":"FOLLOW-UP-TEST"}',$6,$7,false)`,
    [id,c.patient,c.id,state,new Date(at),catalog.signer,historical])
    if(proof||started||copied)await db.pool.query(`INSERT INTO treatment_orders(id,visit_id,service_package_id,ordered_items,
      confirmed_by_user_id,clinical_review) VALUES($1,$2,$3,'[{"orderItemId":"sample"}]',$4,$5)`,
    [order,id,catalog.pkg,catalog.signer,{actor:catalog.signer,employeeId:catalog.worker,source:'Hồ sơ giả',at,
      ...(copied&&{sourceOrder:randomUUID()})}])
    if(started)await db.pool.query(`INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,
      dispatch_source,status,actual_started_at,actual_treatment_end_at,treatment_outcome)
      VALUES($1,$2,$3,$4,'RETROACTIVE','INTERRUPTED',$5,$6,'INTERRUPTED_PRESERVED')`,
    [randomUUID(),id,order,catalog.worker,new Date(started),new Date(started+30*60_000)])
  }
  const paused=await course('TRACK-START')
  // Entered a day later. Actual work starts just before midnight Vietnam.
  await visit(paused,'INTERRUPTED',pivot+dayMs,{historical:true,started:pivot})
  await visit(paused,'PENDING_ORDER_DETAILS',pivot+dayMs+60000)
  const old=await course('TRACK-SIGNED',false)
  await visit(old,'INTERRUPTED',pivot-dayMs,{historical:true,started:pivot-dayMs})
  const current=await course('TRACK-SIGNED',true,old.patient)
  await visit(current,'LEFT_WAITING',pivot,{proof:true})
  await visit(current,'QUEUED_FOR_BED',pivot+dayMs,{copied:true})
  await db.pool.query(`
    UPDATE treatment_orders o SET confirmed_by_user_id=u.id,amended_at=$2,version=o.version+1,
      clinical_review=o.clinical_review||jsonb_build_object('trail',jsonb_build_array(jsonb_build_object('actor',u.id)))
    FROM visits v CROSS JOIN users u
    WHERE v.id=o.visit_id AND v.course_id=$1 AND v.status='LEFT_WAITING' AND u.username='doctor2'`,
  [current.id,new Date(pivot+dayMs)])
  await visit(await course('TRACK-DRAFT'),'PENDING_ORDER_DETAILS',pivot)
  await visit(await course('TRACK-VERIFY'),'PENDING_EXTERNAL',pivot,{proof:true})
  await visit(await course('TRACK-CLOSED',false),'COMPLETED',pivot,{proof:true})
  await visit(await course('TRACK-OLD'),'INTERRUPTED',pivot-8*dayMs,{historical:true,started:pivot-8*dayMs})
  for(let n=0;n<8;n++){
    const c=await course('QUEUE-'+n)
    await db.pool.query('UPDATE patients SET display_name=$2,birth_year=1987 WHERE id=$1',[c.patient,'Nguyễn Thị Minh Anh Trần Lê Hoàng Phương Thanh'])
    await visit(c,'LEFT_WAITING',pivot-dayMs,{proof:true})
  }
  return {day,today}
}

export async function exerciseCourseTracking({fixture,station,browser,b,demo,layout}){
  const [reception,other]=await Promise.all([station(0),station(1)])
  const admin=await browser.newContext()
  await Promise.all([reception.login('reception','RECEPTION'),other.login('nurse','RECEPTION')])
  const manager=await admin.request.post(demo.origin+'/api/v1/auth/login',{
    headers:{Origin:demo.origin},data:{username:'admin',password:demo.password}
  })
  assert.equal(manager.status(),200)
  const {csrfToken}=await manager.json()
  const {day,today}=await seed(fixture)
  const query=(params={})=>'patients/treatment-follow-up?'+new URLSearchParams({from:day,to:day,...params})
  async function unauthorized(response,codes=[403]){
    assert.ok(codes.includes(response.status()),String(response.status()))
    assert.match(response.headers()['cache-control'],/no-store/)
    assert.doesNotMatch(await response.text(),/TRACK-|patientCode|patientName|courseId|items/)
  }
  await unauthorized(await reception.get(query()))
  await unauthorized(await other.get(query()))
  await unauthorized(await b.get(query()))
  const tab=reception.page.getByRole('tab',{name:'Theo dõi điều trị'})
  assert.equal(await tab.count(),0)
  async function manage(method,path,data,expected){
    const result=await admin.request.fetch(demo.origin+'/api/v1/role-templates'+path,{
      method,headers:{Origin:demo.origin,'X-CSRF-Token':csrfToken},data})
    assert.equal(result.status(),expected,await result.text())
    return result.json()
  }
  const info=await manage('GET','',undefined,200)
  assert.ok(info.options.RECEPTION.includes(positionAction))
  assert.ok(!info.options.DISPATCH.includes(positionAction))
  await manage('POST','',{name:'Mẫu sai vị trí',position:'DISPATCH',actions:[positionAction]},403)
  const actions=['LOOKUP','READ_DETAIL','CHECK_IN']
  const template=await manage('POST','',{name:'Quầy được theo dõi',position:'RECEPTION',actions:[...actions,positionAction]},201)
  // Creation alone grants nobody. An administrator has to assign the selected template.
  await unauthorized(await reception.get(query()))
  const templates=await admin.newPage()
  await showStation(templates)
  await templates.goto(demo.origin+'/role-templates')
  await templates.getByRole('button',{name:'Tạo mẫu mới'}).click()
  const newTemplate=templates.getByRole('dialog',{name:'Tạo mẫu phân quyền'})
  const trackingPermission=newTemplate.getByRole('checkbox',{name:/Theo dõi điều trị/})
  assert.equal(await trackingPermission.isChecked(),false)
  await newTemplate.getByLabel('Sao chép quyền từ').selectOption(template.id)
  assert.equal(await trackingPermission.isChecked(),false)
  await templates.close()
  const member=info.members.find(m=>m.username==='reception'&&m.position==='RECEPTION')
  assert.ok(member)
  await manage('POST','/'+template.id+'/assign',{
    userId:member.userId,expectedVersion:template.version,expectedUserVersion:member.version},200)
  await reception.login('reception','RECEPTION')
  await unauthorized(await other.get(query()))
  const list=async params=>{
    const response=await reception.get(query(params))
    assert.equal(response.status(),200,await response.text())
    assert.match(response.headers()['cache-control'],/no-store/)
    return response.json()
  }
  const {items,asOf}=await list()
  assert.equal(asOf,today)
  const selected=items.filter(x=>x.patientCode.startsWith('TRACK-'))
  assert.deepEqual(selected.map(({patientCode,kind,days,day:at})=>[patientCode,kind,days,at]).sort(),[
    ['TRACK-SIGNED','NOT_STARTED',2,day],['TRACK-START','STARTED',2,day]
  ])
  assert.ok(selected.every(row=>Object.keys(row).sort().join()===['courseId','day','days','kind','patientCode','patientName'].join()))
  assert.deepEqual((await list({filter:'NOT_STARTED'})).items.filter(x=>x.patientCode.startsWith('TRACK-')).map(x=>x.patientCode),['TRACK-SIGNED'])
  assert.deepEqual((await list({filter:'STARTED'})).items.filter(x=>x.patientCode.startsWith('TRACK-')).map(x=>x.patientCode),['TRACK-START'])
  const first=await list({limit:'1'})
  assert.ok(first.next)
  const second=await list({limit:'1',afterDay:first.next.day,afterCourse:first.next.courseId})
  assert.notEqual(first.items[0].courseId,second.items[0].courseId)
  await reception.page.getByRole('tab',{name:'Lượt hôm nay'}).focus()
  await reception.page.keyboard.press('ArrowRight')
  const panel=reception.page.getByRole('region',{name:'Theo dõi điều trị'})
  await panel.waitFor()
  await panel.getByRole('button',{name:'7 ngày'}).click()
  await panel.getByText('QUEUE-0',{exact:true}).waitFor()
  await layout(reception,'theo-doi-danh-sach')
  await panel.getByRole('button',{name:/Khoảng theo dõi/}).click()
  await panel.getByLabel('Từ ngày').press('Escape')
  await panel.getByLabel('Từ ngày').waitFor({state:'hidden'})
  await panel.getByRole('button',{name:/Khoảng theo dõi/}).click()
  await panel.getByLabel('Từ ngày').fill(day)
  await panel.getByLabel('Đến ngày').fill(day)
  await panel.getByRole('button',{name:'Áp dụng',exact:true}).click()
  await panel.getByText('TRACK-START',{exact:true}).waitFor()
  await panel.getByText('TRACK-SIGNED',{exact:true}).waitFor()
  const row=code=>panel.getByRole('listitem').filter({hasText:code})
  assert.match(await row('TRACK-START').innerText(),/2 ngày chưa điều trị lại/)
  assert.match(await row('TRACK-SIGNED').innerText(),/2 ngày chưa bắt đầu/)
  assert.doesNotMatch(await panel.innerText(),/TRACK-(VERIFY|DRAFT|CLOSED|OLD)/)
  await layout(reception,'theo-doi-hai-moc')
  await panel.getByRole('button',{name:'Chưa bắt đầu',exact:true}).click()
  await panel.getByText('TRACK-SIGNED',{exact:true}).waitFor()
  assert.equal(await panel.getByText('TRACK-START',{exact:true}).count(),0)
  await reception.page.emulateMedia({reducedMotion:'reduce'})
  await layout(reception,'theo-doi-dot-mo')
  await panel.getByRole('button',{name:/Khoảng theo dõi/}).click()
  await panel.getByLabel('Từ ngày').fill(today)
  await panel.getByText('Chưa áp dụng ngày mới').waitFor()
  await panel.getByLabel('Từ ngày').press('Enter')
  await panel.getByText('Từ ngày phải trước hoặc bằng đến ngày.').waitFor()
  assert.equal(await row('TRACK-SIGNED').count(),1)
  await panel.getByLabel('Đến ngày').fill(today)
  await panel.getByLabel('Từ ngày').fill('2000-01-01')
  await panel.getByLabel('Đến ngày').fill('2000-01-01')
  await panel.getByLabel('Đến ngày').press('Enter')
  await panel.getByText('Không tìm thấy đợt mở theo bộ lọc.').waitFor()
  await layout(reception,'theo-doi-rong')
  await panel.getByRole('button',{name:/Khoảng theo dõi/}).click()
  await panel.getByLabel('Từ ngày').fill(day)
  await panel.getByLabel('Đến ngày').fill(day)
  await panel.getByRole('button',{name:'Áp dụng',exact:true}).click()
  await row('TRACK-SIGNED').waitFor()
  const oldAuth=await (await reception.get('auth/me')).json()
  const cookies=await reception.page.context().cookies(demo.origin)
  const stream=await fetch(demo.origin+'/api/v1/auth/events',{headers:{Origin:demo.origin,
    Cookie:cookies.map(c=>c.name+'='+c.value).join('; ')},signal:AbortSignal.timeout(10000)})
  assert.equal(stream.status,200)
  const reader=stream.body.getReader()
  await reader.read()
  await manage('PATCH','/'+template.id,{expectedVersion:template.version,name:template.name,actions},200)
  await unauthorized(await reception.get(query()),[401,403])
  assert.equal((await reception.post('refresh',{},oldAuth.csrfToken)).status(),401)
  let ended=false
  for(let i=0;i<5&&!ended;i++)ended=(await reader.read()).done
  assert.equal(ended,true)
  await panel.waitFor({state:'detached'})
  await reception.login('reception','RECEPTION')
  assert.equal(await tab.count(),0)
  await unauthorized(await reception.get(query()))
  const lookup=await reception.get('flow')
  assert.equal(lookup.status(),200)
  assert.ok((await lookup.json()).actions.includes('CHECK_IN'))
  console.info('POS-16-S1/S2/S3 · Hai mốc Việt Nam, phân trang, cấp thủ công, thu quyền giữa phiên, đóng SSE và chặn mở trực tiếp')
}
