import assert from 'node:assert/strict'
import {PgFlow} from '../../dist/backend/infrastructure/repositories/clinical/flow.js'
import {prepareBook} from './book-draft.mjs'
import {capture} from './workspace-readiness.mjs'

export async function prepareTemplateScope(fixture,id){
  await prepareBook(fixture,id)
  await fixture.pool.query(`
    WITH prior AS (UPDATE scheduling_policies SET ended_at=now(),is_active=false WHERE is_active RETURNING *)
    INSERT INTO scheduling_policies SELECT (jsonb_populate_record(NULL::scheduling_policies,to_jsonb(prior)||
      jsonb_build_object('id',uuidv4(),'version_no',version_no+1,'ended_at',NULL,'is_active',true,
        'approved_at',now(),'max_order_procedures',3))).* FROM prior;
    INSERT INTO diagnosis_codes(id,code,display_name,status,approved_by_user_id,approved_at)
      SELECT uuidv4(),'DEMO-KEM','Mã kèm minh họa','ACTIVE',id,now() FROM users WHERE username='owner';
    WITH new_procedure AS (INSERT INTO procedures(id,code,display_name)
      VALUES(uuidv4(),'DEMO-FOURTH','Thủ thuật bổ sung mẫu') RETURNING id)
    INSERT INTO procedure_versions
      SELECT (jsonb_populate_record(NULL::procedure_versions,to_jsonb(v)||jsonb_build_object(
        'id',uuidv4(),'procedure_id',p.id,'display_name','Thủ thuật bổ sung mẫu'))).*
      FROM procedure_versions v JOIN procedures m ON m.id=v.procedure_id CROSS JOIN new_procedure p
      WHERE m.code='MASSAGE' AND v.status='ACTIVE';
    UPDATE procedures p SET active_version_id=v.id,status='ACTIVE' FROM procedure_versions v
      WHERE p.code='DEMO-FOURTH' AND v.procedure_id=p.id AND v.status='ACTIVE';
    UPDATE condition_templates SET ended_at=clock_timestamp()
      WHERE group_id=(SELECT id FROM condition_groups WHERE code='NHOM_VAI_GAY') AND ended_at IS NULL;
    INSERT INTO condition_templates(id,group_id,version,fields,sessions,notes,created_by)
      SELECT uuidv4(),g.id,2,'{}',10,'Mẫu kiểm thử phạm vi ký',u.id FROM condition_groups g
      CROSS JOIN users u WHERE g.code='NHOM_VAI_GAY' AND u.username='owner';
    INSERT INTO condition_template_items(template_id,item_order,procedure_version_id)
      SELECT t.id,CASE p.code WHEN 'ELECTRO_ACUPUNCTURE' THEN 1 WHEN 'MOXIBUSTION' THEN 2
        WHEN 'MASSAGE' THEN 3 ELSE 4 END,v.id
      FROM condition_templates t JOIN condition_groups g ON g.id=t.group_id
      CROSS JOIN procedures p JOIN procedure_versions v ON v.procedure_id=p.id
      WHERE g.code='NHOM_VAI_GAY' AND t.version=2 AND v.status='ACTIVE'
        AND p.code IN ('ELECTRO_ACUPUNCTURE','MOXIBUSTION','MASSAGE','DEMO-FOURTH');
    INSERT INTO condition_template_items(template_id,item_order,diagnosis_id)
      SELECT t.id,5,d.id FROM condition_templates t JOIN condition_groups g ON g.id=t.group_id
      CROSS JOIN diagnosis_codes d WHERE g.code='NHOM_VAI_GAY' AND t.version=2 AND d.code='DEMO-01';
  `)
}

export async function checkTemplateScope({a,button,click,confirm,fixture,id,read,write}){
  const {page}=a,db=fixture.pool
  const current=await read(a)
  const options=current.options,prior=current.orderBase
  const duration=process.argv.includes('--course')?'COURSE':'VISIT'
  const suffix=duration==='VISIT'?'luot':'dot'
  assert.equal(options.maxOrderProcedures,3)
  assert.ok(prior)
  const stored=async orderId=>(await db.query(`SELECT ordered_items,clinical_review,version FROM treatment_orders WHERE id=$1`,[orderId])).rows[0]
  const priorSigned=await stored(prior.orderId)
  const primary=options.diagnoses.find(code=>code.code==='DEMO-01')
  const secondary=options.diagnoses.find(code=>code.code==='DEMO-KEM')
  const template=options.templates.find(row=>row.version===2)
  const methods=template.procedures.map(id=>options.methods.find(m=>m.id===id))
  assert.equal(methods.length,4)
  assert.ok(primary&&secondary)
  await page.getByLabel('Mã bệnh').selectOption(primary.id)
  await page.getByLabel('Căn cứ chỉ định').fill('Sổ đã đối chiếu mẫu')
  await click(a,'Đăng xuất')
  const pending=page.getByRole('alertdialog',{name:'Bỏ thay đổi và đăng xuất?'})
  await pending.waitFor()
  assert.equal(await page.getByRole('alertdialog').count(),1)
  await capture(page,'dang-xuat-co-nhap',pending)
  await pending.getByRole('button',{name:'Tiếp tục nhập'}).click()
  await page.getByRole('button',{name:/Menu tài khoản/}).click()
  await page.getByRole('menuitem',{name:'Đổi mật khẩu'}).click()
  await page.getByRole('alertdialog').getByRole('button',{name:'Tiếp tục nhập'}).click()
  assert.equal(await page.getByLabel('Căn cứ chỉ định').inputValue(),'Sổ đã đối chiếu mẫu')
  assert.equal(new URL(page.url()).pathname,'/worklist')
  await capture(page,'225436-mau-v2-'+suffix,button(a,'Áp dụng mẫu'))
  assert.equal(await page.getByRole('region',{name:'Danh sách công việc'})
    .locator('button[aria-current=true]').evaluate(node=>getComputedStyle(node).boxShadow),'none')
  await click(a,'Áp dụng mẫu')
  await page.getByText(/Đã áp dụng mẫu Vai gáy · v2/).waitFor()
  for(const width of [1440,1024,768,390,320]){
    await page.setViewportSize({width,height:width<390?680:900})
    const exam=await page.getByRole('heading',{name:'Kết quả khám',exact:true}).boundingBox()
    const plan=await page.getByRole('heading',{name:'Liệu trình điều trị',exact:true}).boundingBox()
    if(width>=1024)assert.ok(Math.abs(exam.y-plan.y)<=2&&plan.x>exam.x,'clinical columns '+width+': '+JSON.stringify({exam,plan}))
    else assert.ok(plan.y>exam.y,'stacked clinical columns '+width)
    if(width<=390){
      const refresh=await button(a,'Cập nhật danh sách').boundingBox()
      const heading=await page.getByRole('heading',{name:'Bàn khám',level:1}).boundingBox()
      assert.ok(heading.y>=refresh.y&&heading.y+heading.height<=refresh.y+refresh.height,'refresh on title row '+width)
      await page.getByRole('button',{name:/Menu tài khoản/}).click()
      await page.getByRole('menuitem',{name:'Đổi mật khẩu'}).waitFor()
      assert.equal(await page.getByRole('menuitem',{name:'Đăng xuất'}).count(),0)
      await page.keyboard.press('Escape')
    }
  }
  await page.setViewportSize({width:1440,height:900})
  await click(a,'Thêm mã kèm')
  await page.getByLabel('Mã bệnh kèm').press('Enter')
  const search=page.getByRole('combobox',{name:'Tìm trong danh sách'})
  await search.fill('demo-kem')
  const option=page.getByRole('listbox').getByRole('option',{name:/DEMO-KEM/})
  assert.equal(await option.evaluate(node=>getComputedStyle(node).outlineStyle),'none')
  await search.press('Enter')
  await page.getByRole('list',{name:'Mã bệnh kèm'}).getByText('DEMO-KEM · Mã kèm minh họa').waitFor()
  assert.equal(await button(a,'Bỏ mã kèm DEMO-KEM').evaluate(node=>getComputedStyle(node).whiteSpace),'nowrap')
  await click(a,'Điều chỉnh liệu trình')
  const drawer=page.getByRole('dialog',{name:'Điều chỉnh liệu trình'})
  const label=drawer.getByText('Vượt giới hạn 1 thủ thuật',{exact:true})
  await capture(page,'225436-vuot-gioi-han-'+suffix,label)
  assert.equal(await drawer.getByRole('button',{name:'Xong'}).isDisabled(),true)
  assert.equal(await drawer.getByLabel('Thêm thủ thuật').isDisabled(),true)
  const attempt={action:'SIGN_ORDER',visitId:id,visitVersion:current.visitVersion,examVersion:current.examVersion,
    historyRevision:options.historyRevision,result:'Khám thử tại bàn',diagnosisId:primary.id,secondaryDiagnosisIds:[secondary.id],
    templateId:template.id,primaryGroupId:template.groupId,orderScope:{...prior,duration},
    packageId:null,procedures:methods.map(m=>m.procedureId),total:10,source:'Sổ đã đối chiếu mẫu'}
  const blocked=await write(a,current,attempt)
  assert.equal(blocked.status(),409,await blocked.text())
  assert.equal((await blocked.json()).error.code,'ORDER_PROCEDURE_LIMIT')
  assert.equal((await db.query('SELECT 1 FROM treatment_orders WHERE visit_id=$1',[id])).rowCount,0)
  await drawer.getByRole('button',{name:'Bỏ Cứu',exact:true}).click()
  assert.equal(await drawer.getByLabel('Thêm thủ thuật').isDisabled(),true)
  const replace=drawer.getByLabel('Thay thế Xoa bóp',{exact:true})
  await capture(page,'225436-thay-the-'+suffix,replace)
  await replace.press('Enter')
  await search.fill('cuu')
  await search.press('Enter')
  await drawer.getByText('2. Cứu',{exact:false}).waitFor()
  await drawer.getByLabel('Thay thế Cứu',{exact:true}).selectOption(methods[2].procedureId)
  await drawer.getByText('2. Xoa bóp',{exact:false}).waitFor()
  const append=drawer.getByLabel('Thêm thủ thuật')
  await drawer.getByRole('button',{name:'Bỏ Thủ thuật bổ sung mẫu',exact:true}).click()
  assert.equal(await append.isEnabled(),true)
  await append.selectOption(methods[3].procedureId)
  assert.equal(await append.isDisabled(),true)
  await click(a,'Xong')
  await drawer.waitFor({state:'hidden'})
  await page.getByText('3 mục thủ thuật · 10 buổi',{exact:true}).waitFor()
  assert.equal(await button(a,'Ký chỉ định').isDisabled(),true)
  const scope=page.getByRole('radio',{name:duration==='VISIT'?'Chỉ buổi này':'Từ buổi này đến hết đợt'})
  await scope.check()
  await capture(page,'225436-ma-kem-'+suffix,page.getByRole('list',{name:'Mã bệnh kèm'}))
  await capture(page,'225436-pham-vi-'+suffix,scope)
  await click(a,'Ký chỉ định')
  const modal=page.getByRole('alertdialog')
  const action=duration==='VISIT'?'Ký riêng buổi này':'Ký đến hết đợt'
  const signingScope=modal.getByRole('region',{name:'Phạm vi áp dụng'})
  await signingScope.getByText(
    duration==='VISIT'?'Chỉ áp dụng cho buổi này':'Áp dụng từ buổi này đến hết đợt').waitFor()
  assert.equal(await signingScope.evaluate(node=>getComputedStyle(node).borderInlineStartWidth),'0px')
  assert.match(await modal.innerText(),/Mã kèm\s+DEMO-KEM/)
  assert.match(await modal.innerText(),/CF7-01/)
  assert.equal(await modal.getByRole('table').getByRole('row').count(),4)
  await page.keyboard.press('Escape')
  assert.ok(await button(a,'Ký chỉ định').evaluate(control=>control===document.activeElement))
  assert.equal((await db.query('SELECT 1 FROM treatment_orders WHERE visit_id=$1',[id])).rowCount,0)
  await click(a,'Ký chỉ định')
  await capture(page,'225436-ky-'+suffix,modal)
  const [result]=await Promise.all([
    page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/confirm-order')),
    confirm(a,action),
  ])
  assert.equal(result.status(),200,await result.text())
  const signed=await stored((await result.json()).value.orderId)
  assert.deepEqual(signed.clinical_review.secondaryDiagnoses,[secondary])
  assert.deepEqual(signed.clinical_review.template,{id:template.id,groupId:template.groupId,version:2})
  assert.equal(signed.clinical_review.orderScope.duration,duration)
  assert.deepEqual(signed.ordered_items.map(item=>item.procedureId),
    methods.filter(m=>m.name!=='Cứu').map(m=>m.procedureId))
  assert.deepEqual(await stored(prior.orderId),priorSigned)
  const {rows:[visit]}=await db.query(`UPDATE visits SET status='COMPLETED' WHERE id=$1
    RETURNING patient_id AS "patientId",course_id AS "courseId",diagnosis_snapshot`,[id])
  assert.equal(visit.diagnosis_snapshot.id,primary.id)
  const next=await new PgFlow(()=>db).lastOrder(null,{...visit,visitId:null})
  assert.equal(next.orderId,duration==='VISIT'?prior.orderId:(await result.json()).value.orderId)
  console.info('POS-25-S2 · Chặn 4/3, ký đúng ba mục, tách mã chính và kèm, nguồn mẫu v2 và phạm vi '+duration)
}
