import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

// Same synthetic handover and discharge in the browser and under backup load.
export async function seedReportSample(pool){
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
  return {course,today}
}

export async function reportReference(pool,course,today){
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
  return {paths,source}
}

export function verifyReportRows({day,list,detail,kpi},source,revision){
  assert.equal(day.revision,revision.board)
  assert.equal(kpi.revision,revision.board)
  assert.equal(day.rowCount,2)
  assert.equal(day.distinctExecutions,2)
  const codes = day.contributions.map(item => {
    assert.equal(item.completed,1)
    assert.equal(item.backfill,0)
    return day.employees.find(person=>person.id===item.employeeId).label.split(' · ').at(-1)
  })
  assert.deepEqual(codes.sort(),['CF7-T2','CF7-T3','CF7-T4'])
  assert.equal(day.activity.completed.counts.reduce((a,b)=>a+b,0),2)
  assert.equal(day.activity.methods.reduce((a,b)=>a+b.count,0),2)
  assert.equal(list.summary.waiting,1)
  assert.equal(list.summary.discharged,0)
  assert.equal(list.summary.trend.counts.reduce((a,b)=>a+b,0),1)
  assert.equal(day.patients,1)
  assert.deepEqual(list.rows,[detail.course])
  assert.equal(detail.course.courseId,source[0].course)
  assert.equal(detail.course.completed,1)
  assert.equal(detail.course.discharged,null)
  assert.deepEqual(detail.executions,day.rows)
  assert.equal(day.rows.flatMap(r=>r.staff).length,3)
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
  }
}
