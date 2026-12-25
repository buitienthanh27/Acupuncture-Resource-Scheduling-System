import assert from 'node:assert/strict'

// Only called after sandbox() created an isolated disposable fixture.
export async function seedVerification(db){
  await db.pool.query(`
    WITH templates AS (
      INSERT INTO position_templates(name,position,actions) VALUES
        ('Phiếu tại quầy','RECEPTION',ARRAY['READ_DETAIL','READ_SHIFT','LOOKUP','CHECK_IN','DEFER','REUSE_ORDER','REQUEST_ORDER_VERIFICATION']),
        ('Xác minh của bác sĩ','DOCTOR',ARRAY['READ_DETAIL','READ_SHIFT','SIGN_ORDER','START_EXAM','VERIFY_EXTERNAL_ORDER'])
      RETURNING id,position
    )
    UPDATE user_positions p SET template_id=t.id FROM templates t,users u WHERE p.user_id=u.id AND p.position=t.position
      AND u.username IN ('doctor','doctor2','reception');
    WITH past AS (
      UPDATE visits v SET status='COMPLETED',arrived_at=v.arrived_at-interval '2 days',counted_in_course=true
      FROM patients p WHERE p.id=v.patient_id AND p.internal_code IN ('BN-001','BN-002') RETURNING v.*
    )
    INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,status,actual_started_at,
      actual_treatment_end_at,treatment_outcome)
    SELECT uuidv4(),v.id,o.id,d.confirmed_by_employee_id,'RETROACTIVE','COMPLETED',v.arrived_at+interval '1 minute',
      v.arrived_at+interval '15 minutes','NORMAL'
    FROM past v JOIN treatment_orders o ON o.visit_id=v.id JOIN patient_diagnoses d ON d.id=v.patient_diagnosis_id;
    INSERT INTO initial_examinations(id,visit_id,course_id,status,examiner_employee_id,exam_desk_id,
      actual_started_at,actual_completed_at,confirmed_by_user_id,result_snapshot)
    SELECT uuidv4(),v.id,v.course_id,'COMPLETED',u.employee_id,b.id,v.arrived_at,v.arrived_at+interval '1 minute',u.id,'{}'
    FROM visits v JOIN patients p ON p.id=v.patient_id JOIN users u ON u.username='doctor'
    JOIN beds b ON b.code='EXAM-01' WHERE p.internal_code='BN-002';
  `)
}

export async function exerciseVerification({fixture,station,a,b,board,write,click,confirm,button,layout}){
  const [r,d]=await Promise.all([station(1),station(1)])
  const [reception]=await Promise.all([r.login('reception','RECEPTION'),d.login('doctor2','DOCTOR')])
  const cf1=reception.find(j=>j.patientCode==='CF7-01').visitId
  const cf2=reception.find(j=>j.patientCode==='CF7-02').visitId
  const payload=async response=>{
    assert.equal(response.status(),200,await response.text())
    return response.json()
  }
  const view=(x,id)=>x.get('flow/'+id).then(payload)
  const queue=x=>x.get('clinical-reviews').then(payload)
  const item=async(x,code)=>(await queue(x)).verifications.find(q=>q.patientCode===code)
  const detail=(x,id)=>x.get('clinical-reviews/orders/'+id).then(payload)
  const request=async (id,kind,source)=>{
    const v=await view(r,id)
    return payload(await write(r,v,{action:'REQUEST_ORDER_VERIFICATION',visitId:id,visitVersion:v.visitVersion,kind,source}))
  }
  const decision=(req,choice,extra={})=>({action:'RESOLVE_ORDER_VERIFICATION',visitId:req.visitId,visitVersion:req.visitVersion,
    verificationId:req.id,verificationVersion:req.version,decision:choice,reason:'Căn cứ mẫu của bác sĩ',...extra})
  const signState=await board()
  const reserve=signState.visits.find(v=>v.visitId===cf1)
  await payload(await write(b,signState,{action:'ASSIGN_EXAM',visitId:cf1,visitVersion:reserve.version,examVersion:reserve.examVersion}))
  const quiz=async(id)=> (await fixture.pool.query(`SELECT v.status,v.patient_diagnosis_id,e.status AS exam,e.actual_started_at,
    EXISTS(SELECT FROM treatment_sessions t WHERE t.visit_id=v.id) AS assigned_bed,
    (SELECT count(*)::int FROM resource_reservations rr WHERE rr.initial_exam_id=e.id AND rr.status='ACTIVE') AS holds
    FROM visits v LEFT JOIN initial_examinations e ON e.visit_id=v.id WHERE v.id=$1`,[id])).rows[0]
  assert.ok((await quiz(cf1)).holds>0)
  await r.page.getByRole('listitem').filter({hasText:'CF7-01'}).getByRole('button',{name:'Mở lượt',exact:true}).click()
  await click(r,'Gửi bác sĩ xác minh')
  await r.page.getByLabel('Nguồn đối chiếu',{exact:true}).fill('Đơn vị mẫu · Phiếu 01')
  const [sent]=await Promise.all([r.page.waitForResponse(res=>res.url()===r.origin+'/api/v1/flow'&&res.request().method()==='POST'),
    click(r,'Gửi xác minh')])
  await payload(sent)
  await r.page.getByText('Phiếu ngoài · Chờ bác sĩ đối chiếu',{exact:true}).waitFor()
  const waiting=await quiz(cf1)
  assert.equal(waiting.status,'PENDING_EXTERNAL')
  assert.equal(waiting.assigned_bed,false)
  assert.equal(waiting.holds,0)
  assert.equal(waiting.actual_started_at,null)
  await click(a,/^Hàng chờ duyệt/)
  await a.page.getByRole('region',{name:'Hàng chờ duyệt chuyên môn'}).getByRole('button',{name:/CF7-01/}).click()
  const req=await detail(d,(await item(d,'CF7-01')).id)
  const signer=await detail(a,req.id)
  assert.equal((await b.get('clinical-reviews/orders/'+req.id)).status(),403)
  const chosen=signer.options.packages.find(p=>p.code==='PKG_M')
  const order={packageId:chosen.id,diagnosisId:signer.options.diagnoses[0].id,total:10,historyRevision:signer.options.historyRevision}
  assert.equal((await write(a,signer,decision(signer,'SIGN',{order}))).status(),409)
  await a.page.getByRole('region',{name:'Chỉ định theo phiếu'}).waitFor()
  await layout(a,'phieu-ngoai')
  await a.page.getByLabel('Căn cứ của bác sĩ').fill('Đã kiểm trực tiếp trên phiếu mẫu')
  await a.page.getByLabel('Gói điều trị').selectOption(chosen.id)
  await a.page.getByLabel('Mã bệnh').selectOption(order.diagnosisId)
  assert.ok(await button(a,'Ký theo phiếu đã đối chiếu').isDisabled())
  await a.page.getByLabel('Đã đối chiếu phiếu gốc').check()
  await click(a,'Ký theo phiếu đã đối chiếu')
  await confirm(a,'Ký theo phiếu đã đối chiếu')
  await a.page.getByText('Nội dung này đã rời hàng chờ.').waitFor()
  assert.equal((await write(d,req,decision(req,'EXAM'))).status(),409)
  const signed=await quiz(cf1)
  assert.equal(signed.status,'QUEUED_FOR_BED')
  assert.equal(signed.exam,'CANCELLED')
  assert.equal(signed.assigned_bed,false)
  assert.equal(signed.actual_started_at,null)
  const {rows:[proof]}=await fixture.pool.query(`
    SELECT x.source,x.outcome,desk.username AS "desk",doctor.username AS "doctor",v.bp_measured_at
    FROM visit_order_verifications x JOIN users desk ON desk.id=x.requested_by
    JOIN users doctor ON doctor.id=x.resolved_by JOIN visits v ON v.id=x.visit_id WHERE x.visit_id=$1`,[cf1])
  assert.deepEqual(proof,{source:'Đơn vị mẫu · Phiếu 01',outcome:'SIGN',desk:'reception',doctor:'doctor',bp_measured_at:null})
  console.info('POS-10-S2 · Hai bác sĩ thấy phiếu, ký một lần, giữ nguồn và người ghi, không phát sinh khám hoặc giữ giường')

  await request(cf2,'OUTSIDE_ORDER','Phiếu mẫu thiếu căn cứ')
  await fixture.pool.query(`UPDATE patients SET history_review_required=true WHERE id=(SELECT patient_id FROM visits WHERE id=$1)`,[cf2])
  const hanging=await item(a,'CF7-02')
  const [x,y]=await Promise.all([detail(a,hanging.id),detail(d,hanging.id)])
  assert.equal(x.options,null)
  assert.equal(x.orderUnavailable,true)
  assert.equal((await write(b,await board(),decision(x,'EXAM'))).status(),403)
  const outcomes=await Promise.all([write(a,x,decision(x,'EXAM')),write(d,y,decision(y,'EXAM'))])
  assert.deepEqual(outcomes.map(o=>o.status()).sort(),[200,409])
  const referred=await quiz(cf2)
  assert.equal(referred.status,'WAITING_INITIAL_EXAM')
  assert.equal(referred.holds,0)
  assert.equal(referred.actual_started_at,null)
  assert.equal(referred.assigned_bed,false)
  console.info('POS-10-S3 · Cần khám tại chỗ, Điều phối bị chặn, hai lệnh chỉ chuyển một lần')

  async function returnVisit(code){
    const {rows:[person]}=await fixture.pool.query(`
      SELECT p.id,p.version,c.id AS "courseId",c.version AS "courseVersion"
      FROM patients p JOIN treatment_courses c ON c.patient_id=p.id WHERE p.internal_code=$1`,[code])
    const state=await r.get('flow').then(payload)
    const {value}=await payload(await write(r,state,{action:'CHECK_IN',patientId:person.id,patientVersion:person.version,
      courseId:person.courseId,courseVersion:person.courseVersion,windowKey:state.windowKey,present:true}))
    return value.visitId
  }
  const returning=await returnVisit('BN-001')
  await request(returning,'FORGOT_BOOK','Lượt đã đối chiếu bà Nguyễn mẫu')
  const book=await detail(a,(await item(a,'BN-001')).id)
  assert.ok(book.prior)
  const reuse=decision(book,'REUSE',{sourceOrderId:book.prior.orderId,sourceVersion:book.prior.version})
  const key=crypto.randomUUID()
  const copied=await payload(await write(a,book,reuse,key))
  assert.equal(copied.value.requiresMeasurement,true)
  assert.deepEqual(await payload(await write(a,book,reuse,key)),copied)
  const queued=await quiz(returning)
  assert.equal(queued.status,'QUEUED_FOR_BED')
  assert.equal(queued.exam,null)
  assert.equal(queued.assigned_bed,false)
  const nurse=await station(1)
  await nurse.login('nurse','RECEPTION')
  const measuredAt=await view(nurse,returning),auth=await nurse.get('auth/me').then(payload)
  const response=await nurse.request.post(nurse.origin+'/api/v1/visits/'+returning+'/measurement',{
    headers:{Origin:nurse.origin,'X-CSRF-Token':auth.csrfToken,'Idempotency-Key':crypto.randomUUID()},
    data:{expectedConfigVersion:measuredAt.configVersion,expectedRecoveryEpoch:measuredAt.epoch,
      version:measuredAt.visitVersion,confirmed:true}
  })
  await payload(response)
  assert.equal((await view(nurse,returning)).measured,true)
  console.info('POS-10-S1 · Bác sĩ xác minh quên sổ, giữ đúng chỉ định gốc, chờ đo và chống ghi lặp')

  const reexam=await returnVisit('BN-002')
  await request(reexam,'OUTSIDE_ORDER','Phiếu mẫu cần khám lại')
  const turn=await detail(d,(await item(d,'BN-002')).id)
  await payload(await write(d,turn,decision(turn,'EXAM')))
  const {rows}=await fixture.pool.query(`SELECT e.is_initial,e.status FROM initial_examinations e
    WHERE e.course_id=(SELECT course_id FROM visits WHERE id=$1) ORDER BY is_initial DESC`,[reexam])
  assert.deepEqual(rows,[{is_initial:true,status:'COMPLETED'},{is_initial:false,status:'WAITING'}])
  console.info('POS-10-S3 · Tái khám giữ lần khám đầu và chờ bác sĩ được phân công khám thật')
}
