import assert from 'node:assert/strict'

// The coordinator sees the new state, while the technician submits the original step.
export async function checkInsertion({fixture,id,b,c,board,read,write,button,layout,recipientId,handoff}){
  const db=fixture.pool
  const ready=button(c,'Bắt đầu Trực tiếp')
  await ready.waitFor()
  const original=await read(c)
  const direct=original.steps.find(s=>s.kind==='DIRECT')
  const running=original.steps.find(s=>s.kind==='MACHINE_RUN')
  assert.ok(direct.canStart)
  await layout(c,'truoc-chen-')
  const stale={action:'START_STEP',stepId:direct.id,visitId:id,sessionVersion:original.sessionVersion}
  const facts=async()=> (await db.query(`SELECT s.id,s.bed_id,r.id AS reservation,
    m.actual_started_at,m.monitor_employee_id,m.status,d.actual_started_at AS inserted,
    (SELECT count(*)::int FROM initial_examinations WHERE visit_id=s.visit_id) AS exams
    FROM treatment_sessions s JOIN treatment_session_steps m ON m.session_id=s.id AND m.id=$2
    JOIN treatment_session_steps d ON d.session_id=s.id AND d.id=$3
    JOIN resource_reservations r ON r.session_id=s.id AND r.resource_kind='BED' AND r.status='ACTIVE'
      AND r.reservation_phase='ACTUAL' WHERE s.visit_id=$1`,[id,running.id,direct.id])).rows
  const before=await facts()
  assert.equal(before.length,1)
  assert.equal(before[0].status,'IN_PROGRESS')
  assert.equal(before[0].exams,1)
  assert.equal(before[0].inserted,null)
  if(handoff){
    await db.query('UPDATE employees SET accepts_treatment=true WHERE id=$1',[recipientId])
    const current=await board()
    const hand={action:'HANDOFF',visitId:id,sessionVersion:original.sessionVersion,stepId:running.id,
      recipientId,reason:'Bàn giao giám sát trước khi làm bước trực tiếp'}
    const key=crypto.randomUUID()
    const saved=await write(b,current,hand,key)
    assert.equal(saved.status(),200,await saved.text())
    const retry=await write(b,current,hand,key)
    assert.equal(retry.status(),200,await retry.text())
    assert.deepEqual(await retry.json(),await saved.json())
  }else{
    const withdrawn=await db.query('UPDATE condition_phase_rules SET ended_at=clock_timestamp() WHERE ended_at IS NULL')
    assert.ok(withdrawn.rowCount>0)
  }
  const rejected=await write(c,original,stale)
  assert.equal(rejected.status(),409,await rejected.text())
  const fresh=await read(c)
  assert.ok(!fresh.steps.find(s=>s.id===direct.id)?.canStart)
  const retry=await write(c,fresh,{...stale,sessionVersion:fresh.sessionVersion})
  assert.equal(retry.status(),409,await retry.text())
  assert.deepEqual(await facts(),[{...before[0],...handoff?{monitor_employee_id:recipientId}:{}}])
  assert.equal((await db.query(`SELECT 1 FROM audit_logs WHERE entity_id=$1 AND action_code='WEB_START_STEP'
    AND after_state->>'stepId'=$2`,[id,direct.id])).rowCount,0)
  const detail=(await board()).visits.find(v=>v.visitId===id)
  assert.equal(detail.phases.find(s=>s.id===running.id).status,'IN_PROGRESS')
  await button(b,/G\d+.*CF7-01/).first().click()
  await b.page.getByText(/Hoàn tất sớm/).first().waitFor()
  await layout(b,handoff?'ban-giao-':'doi-quy-tac-')
  await c.page.reload()
  const assigned=c.page.getByRole('region').getByRole('button',{name:/CF7-01/}).first()
  await assigned.tap()
  await c.page.getByText(/Tiến độ/).first().waitFor()
  assert.equal(await ready.count(),0)
  await layout(c,'sau-chen-')
  console.info('8.25',handoff?'handoff':'withdrawn pair','blocked old and refreshed insertion, one exam, same actual bed and running machine')
}
