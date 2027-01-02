import type { WorkViewer } from '../../../application/contracts/worklist.js'

// The subquery is PgWorklist's single-item scope. Keep assignment and projection in
// one statement so a handover cannot join a former recipient to a newer snapshot.
export function withVisitSummary(work: string, viewer: WorkViewer) {
  const identity = viewer.position === 'RECEPTION' && (!viewer.actions || viewer.actions.includes('LOOKUP'))
  const progress = viewer.position !== 'GUIDE' && viewer.position !== 'TECHNICIAN'
  const desk = viewer.position === 'DISPATCH' || viewer.position === 'DOCTOR'
  return `SELECT job.*,jsonb_build_object(
    'state',v.status,'arrivedAt',v.arrived_at,'measuredAt',v.bp_measured_at,
    'screeningPending',v.bp_review_required AND v.bp_reviewed_at IS NULL,
    'examination',CASE WHEN e.id IS NOT NULL THEN jsonb_build_object(
      'startedAt',e.actual_started_at,'finishedAt',e.actual_completed_at) END,
    'guidance',CASE WHEN g.status<>'CANCELLED' THEN jsonb_build_object(
      'status',g.status,'finishedAt',CASE WHEN g.status='DONE' THEN g.ended_at END) END,
    'allocation',CASE WHEN t.id IS NOT NULL THEN jsonb_build_object(
      'allocatedAt',t.created_at,'startedAt',t.actual_started_at,'finishedAt',t.actual_treatment_end_at,
      'status',t.status,'bed',b.code) END,
    'record',CASE WHEN r.id IS NOT NULL THEN jsonb_build_object(
      'status',r.status,'completedAt',c.record_completed_at,'dischargedAt',c.discharge_recorded_at) END
    ${identity ? ",'identity',jsonb_build_object('birthDate',p.birth_date,'birthYear',p.birth_year,'gender',p.gender)" : ''}
    ${progress ? ",'course',jsonb_build_object('completed',c.completed_sessions,'total',c.total_sessions)" : ''}
    ${desk ? ",'desk',d.code,'examiner',emp.full_name" : ''}
  ) AS summary
  FROM (${work}) job JOIN visits v ON v.id=job."visitId"
  JOIN treatment_courses c ON c.id=v.course_id AND c.patient_id=v.patient_id
  ${identity ? 'JOIN patients p ON p.id=v.patient_id' : ''}
  LEFT JOIN initial_examinations e ON e.visit_id=v.id AND e.course_id=c.id AND e.status<>'CANCELLED'
  ${desk ? 'LEFT JOIN beds d ON d.id=e.exam_desk_id LEFT JOIN employees emp ON emp.id=e.examiner_employee_id' : ''}
  LEFT JOIN treatment_sessions t ON t.visit_id=v.id AND t.status<>'CANCELLED' AND t.dispatch_source<>'RETROACTIVE'
  LEFT JOIN beds b ON b.id=t.bed_id
  LEFT JOIN LATERAL (SELECT status,ended_at FROM visit_work_assignments
    WHERE visit_id=v.id AND position='GUIDE' ORDER BY ended_at DESC NULLS FIRST,assigned_at DESC,id DESC LIMIT 1) g ON true
  LEFT JOIN LATERAL (SELECT id,status FROM visit_work_assignments
    WHERE visit_id=v.id AND position='RECORDS' AND status<>'CANCELLED'
    ORDER BY ended_at DESC NULLS FIRST,assigned_at DESC,id DESC LIMIT 1) r ON true`
}
