import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type {
  ImportHistoryPort,
  TargetHistory,
  SourceCourse,
  WriteHistory
} from '../../../application/ports/clinical/history-import.js'
import { firstTime, lastTime, counts } from '../../../domain/clinical/history-import.js'
import { DomainError } from '../../../domain/shared/domain-error.js'

export class PgHistoryImport implements ImportHistoryPort {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async inspect(tx: Tx, code: string, lock: boolean, checkExternal = false): Promise<TargetHistory> {
    const db = this.resolve(tx)
    if (lock) await db.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 3))', [code])
    // The v1 sheet identifies the agreed internal code. A reference in another
    // namespace never authorizes creating a second patient or joining by name.
    if (checkExternal) {
      const external = await db.query(
        'SELECT id FROM patients WHERE external_ref_code=$1 AND internal_code<>$1' + (lock ? ' FOR SHARE' : ''),
        [code]
      )
      if (external.rowCount)
        return { externalConflict: true, person: null, courses: [], loaded: [], visits: [], methods: [] }
    }
    const patients = await db.query<NonNullable<TargetHistory['person']>>(
      `SELECT id,version,display_name AS name,
      status='ACTIVE' AS active,history_review_required AS review FROM patients WHERE internal_code=$1` +
        (lock ? ' FOR UPDATE' : ''),
      [code]
    )
    const person = patients.rows[0]
    if (!person) return { person: null, courses: [], loaded: [], visits: [], methods: [] }
    const key = [person.id]
    const courses = await db.query<SourceCourse>(
      `SELECT c.id,c.version,c.course_no AS number,c.status,c.patient_id AS "patientId",
      c.total_sessions AS total,c.completed_sessions AS completed,c.default_package_id AS "packageId",src.ref,src.source
      FROM treatment_courses c LEFT JOIN LATERAL (SELECT d.historical_evidence->>'course' AS ref,
        d.historical_evidence->>'source' AS source FROM visits v JOIN patient_diagnoses d ON d.id=v.patient_diagnosis_id
        WHERE v.course_id=c.id AND v.history_source_key IS NOT NULL AND NOT (d.historical_evidence ? 'paper') ORDER BY v.arrived_at,v.id LIMIT 1) src ON true
      WHERE c.patient_id=$1 ORDER BY c.id` + (lock ? ' FOR UPDATE OF c' : ''),
      key
    )
    const loaded = await db.query<TargetHistory['loaded'][number]>(
      `SELECT v.history_source_key AS key,
      v.history_fingerprint AS hash,v.course_id AS "courseId",s.primary_employee_id AS "primaryId",
      d.confirmed_by_employee_id AS "employeeId",o.service_package_id AS "packageId"
      FROM visits v JOIN treatment_sessions s ON s.visit_id=v.id AND s.dispatch_source='RETROACTIVE'
      JOIN patient_diagnoses d ON d.id=v.patient_diagnosis_id JOIN treatment_orders o ON o.visit_id=v.id
      WHERE v.patient_id=$1 AND v.history_source_key IS NOT NULL ORDER BY v.id`,
      key
    )
    const visits = await db.query<TargetHistory['visits'][number]>(
      `SELECT v.id,v.version,v.status AS state,v.diagnosis_snapshot->>'code' AS code,
      coalesce(s.dispatch_explanation->>'paper'='true',false) AS paper,
      floor(extract(epoch FROM s.actual_started_at)*1000)::float8 AS start,
      coalesce((s.dispatch_explanation#>>'{execution,correctedEnd}')::float8,
        floor(extract(epoch FROM s.actual_treatment_end_at)*1000)::float8) AS "end"
      FROM visits v LEFT JOIN treatment_sessions s ON s.visit_id=v.id AND s.status<>'CANCELLED'
      WHERE v.patient_id=$1 ORDER BY v.id` + (lock ? ' FOR UPDATE OF v' : ''),
      key
    )
    const methods = await db.query<TargetHistory['methods'][number]>(
      `SELECT id,count(*)::int AS count,
      max(ended) AS last FROM (
      SELECT m.procedure_id AS id,m.procedure_execution_id,
        max(coalesce((s.dispatch_explanation->'execution'->'stepEnds'->>m.id::text)::float8,
          floor(extract(epoch FROM m.actual_ended_at)*1000)::float8)) AS ended
      FROM visits v JOIN treatment_sessions s ON s.visit_id=v.id JOIN treatment_session_steps m ON m.session_id=s.id
      WHERE v.patient_id=$1 AND s.status<>'CANCELLED' GROUP BY m.procedure_id,m.procedure_execution_id
      HAVING bool_and(m.status='COMPLETED') AND bool_and(m.actual_ended_at IS NOT NULL)
      ) x GROUP BY id ORDER BY id`,
      key
    )
    return { person, courses: courses.rows, loaded: loaded.rows, visits: visits.rows, methods: methods.rows }
  }

  // Shared retroactive writer. Its caller owns the unit of work and patient lock.
  async save(tx: Tx, batch: WriteHistory) {
    const db = this.resolve(tx)
    const { patientId, actor, verified, source } = batch
    if (batch.newPerson)
      await db.query('INSERT INTO patients(id,internal_code,display_name) VALUES ($1,$2,$3)', [
        patientId,
        batch.internalCode,
        batch.name
      ])
    for (const course of batch.courses) {
      const visits = batch.visits.filter((v) => v.course === course.ref && !v.duplicate)
      if (!visits.length) continue
      const total = visits[0]!.total,
        first = new Date(firstTime(visits[0]!))
      const last = new Date(Math.max(...visits.map(lastTime)))
      const completed = course.prior + visits.filter(counts).length
      if (!course.existing) {
        await db.query(
          `INSERT INTO treatment_courses(id,patient_id,course_no,default_package_id,total_sessions,
          completed_sessions,status,started_at,completed_at,initial_exam_done)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,false)`,
          [
            course.id,
            patientId,
            course.number,
            course.pkg.id,
            total,
            completed,
            course.status,
            first,
            course.status === 'COMPLETED' ? last : null
          ]
        )
      } else {
        const result = await db.query(
          `UPDATE treatment_courses SET completed_sessions=$1,version=version+1,
          started_at=least(started_at,$2) WHERE id=$3 AND patient_id=$4 AND status=$5
          AND total_sessions=$6 AND completed_sessions=$7`,
          [completed, first, course.id, patientId, course.status, total, course.prior]
        )
        if (!result.rowCount) throw new DomainError('STALE_PREVIEW')
      }
      let sessionNumber = course.prior
      for (const v of visits) {
        const start = new Date(firstTime(v)),
          end = new Date(lastTime(v))
        const normal = v.outcome === 'Hoàn tất',
          counted = counts(v)
        const evidence = {
          ...(batch.paper ? { paper: true, originalConfirmer: batch.paper.originalConfirmer } : {}),
          source,
          patient: batch.internalCode,
          course: v.course,
          visit: v.ref,
          originalReference: v.sourceRef,
          verifiedBy: verified.actor,
          verifiedAt: verified.at,
          approvedBy: actor,
          approvedAt: batch.now,
          primaryId: v.primaryId
        }
        const ids = (await db.query('SELECT uuidv4() AS d,uuidv4() AS v,uuidv4() AS o,uuidv4() AS s')).rows[0]
        await db.query(
          `INSERT INTO patient_diagnoses(id,patient_id,diagnosis_code_id,confirmed_by_employee_id,
          confirmed_by_user_id,verified_at,historical_evidence,effective_from,effective_to,reason,source_ref)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'Đối chiếu chứng từ lịch sử',$10)`,
          [
            ids.d,
            patientId,
            v.code.id,
            verified.after.employeeId,
            verified.actor,
            new Date(verified.at),
            evidence,
            start,
            end,
            v.sourceRef
          ]
        )
        const snapshot = {
          id: v.code.id,
          code: v.code.code,
          version: v.code.version,
          name: v.code.name,
          employeeId: verified.after.employeeId,
          source: v.sourceRef,
          historical: true
        }
        await db.query(
          `INSERT INTO visits(id,patient_id,course_id,session_number_target,status,is_retroactive_backfill,
          arrived_at,history_source_key,history_fingerprint,checked_in_by_user_id,patient_diagnosis_id,diagnosis_snapshot,
          counted_in_course,course_counted_at) VALUES($1,$2,$3,$4,$5,true,$6,$7,$8,$9,$10,$11,$12,$13)`,
          [
            ids.v,
            patientId,
            course.id,
            sessionNumber + 1,
            normal ? 'COMPLETED' : 'INTERRUPTED',
            start,
            v.key,
            v.fingerprint,
            actor,
            ids.d,
            snapshot,
            counted,
            counted ? end : null
          ]
        )
        if (counted) sessionNumber++
        const items = v.mapped.map((m, i) => ({
          procedureId: m.procedureId,
          procedureVersionId: m.versionId,
          orderItemId: crypto.randomUUID(),
          requestedOrder: i + 1,
          source: v.items[i]!.ref
        }))
        await db.query(
          `INSERT INTO treatment_orders(id,visit_id,service_package_id,package_snapshot,ordered_items,confirmed_by_user_id,
          clinical_review) VALUES($1,$2,$3,$4,$5,$6,$7)`,
          [ids.o, ids.v, course.pkg.id, course.pkg, JSON.stringify(items), verified.actor, evidence]
        )
        await db.query(
          `INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,
          dispatch_explanation,actual_started_at,actual_treatment_end_at,status,treatment_outcome)
          VALUES ($1,$2,$3,$4,'RETROACTIVE',$5,$6,$7,$8,$9)`,
          [
            batch.paper?.sessionId ?? ids.s,
            ids.v,
            ids.o,
            v.primaryId,
            evidence,
            start,
            end,
            normal ? 'COMPLETED' : 'INTERRUPTED',
            normal ? 'NORMAL' : counted ? 'INTERRUPTED_COUNTED' : 'INTERRUPTED_PRESERVED'
          ]
        )
        for (const [i, item] of v.items.entries()) {
          const m = v.mapped[i]!
          await db.query(
            `INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,procedure_execution_id,
            order_item_id,method_snapshot,sequence_no,step_kind,historical_participants,status,actual_started_at,actual_ended_at,
            confirmed_by_user_id) VALUES(uuidv4(),$1,$2,$3,uuidv4(),$4,$5,$6,'HISTORICAL',$7,$8,$9,$10,$11)`,
            [
              batch.paper?.sessionId ?? ids.s,
              m.procedureId,
              m.versionId,
              items[i]!.orderItemId,
              { code: item.method, version: m.version, name: m.name, sourceRef: item.ref },
              i + 1,
              JSON.stringify(m.participants),
              item.outcome === 'Hoàn tất' ? 'COMPLETED' : 'INTERRUPTED',
              new Date(item.start),
              new Date(item.end),
              verified.actor
            ]
          )
        }
      }
    }
    // Existing allocations and actual work remain intact. Their earlier proofs are no longer fresh.
    await db.query(
      `UPDATE visits SET version=version+1,course_overrun_ack=NULL,updated_at=clock_timestamp()
      WHERE patient_id=$1 AND status NOT IN ('COMPLETED','LEFT_WAITING','INTERRUPTED','IN_TREATMENT')`,
      [patientId]
    )
    await db.query(
      `UPDATE treatment_orders o SET clinical_review=clinical_review||'{"historyChanged":true}'::jsonb,
      version=o.version+1 FROM visits v WHERE v.id=o.visit_id AND v.patient_id=$1 AND
      v.status IN ('QUEUED_FOR_BED','ALLOCATED','TEMPORARILY_ABSENT','IN_TREATMENT')`,
      [patientId]
    )
  }
}
