import type { PoolClient } from 'pg'
import type {
  PatientIdentities,
  DirectoryRow,
  ActivityVisit,
  TrackedCourse
} from '../../../application/ports/clinical/patient-identity.js'
import type { CourseTrackingQuery, PatientActivityQuery } from '../../../application/contracts/clinical-flow.js'
import { PgTreatmentExecutionReader } from './reporting.js'
import type { IdentityInput, IdentityMatch } from '../../../domain/clinical/patient-identity.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'

// This port never returns a document number. It can only check equality or add a missing one.
export class PgPatientIdentities implements PatientIdentities {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}

  async matches(
    tx: Tx,
    name: string,
    phone?: string,
    nationalId?: string,
    page?: { after: string | null; limit: number }
  ) {
    return (
      await this.resolve(tx).query<IdentityMatch & { internalCode: string }>(
        `
      SELECT p.id, p.version,p.internal_code AS "internalCode", p.display_name AS "displayName", p.phone_normalized AS phone,
        p.birth_year AS "birthYear", to_char(p.birth_date,'YYYY-MM-DD') AS "birthDate",
        n.patient_id IS NOT NULL AS "hasNumber", coalesce(n.national_id=$3,false) AS "sameNumber"
      FROM patients p LEFT JOIN patient_national_ids n ON n.patient_id=p.id
      WHERE (clinical_name_key(p.display_name)=clinical_name_key($1) OR p.phone_normalized=$2
        OR p.id=(SELECT patient_id FROM patient_national_ids WHERE national_id=$3))
        AND ($4::uuid IS NULL OR p.id>$4)
      ORDER BY p.id LIMIT $5 ${page ? '' : 'FOR SHARE OF p'}`,
        [name, phone, nationalId, page?.after, page?.limit]
      )
    ).rows
  }

  private async addNumber(tx: Tx, id: string, nationalId: string) {
    const saved = await this.resolve(tx).query(
      `INSERT INTO patient_national_ids(patient_id,national_id)
      VALUES ($1,$2) ON CONFLICT DO NOTHING`,
      [id, nationalId]
    )
    if (saved.rowCount !== 1) throw new DomainError('IDENTITY_CONFLICT')
  }

  // The patient insert, audit and these optional fields share the caller's transaction.
  async attach(tx: Tx, id: string, data: IdentityInput) {
    if (data.birthDate) {
      const saved = await this.resolve(tx).query(
        'UPDATE patients SET birth_date=$2 WHERE id=$1 AND birth_date IS NULL AND version=1',
        [id, data.birthDate]
      )
      if (saved.rowCount !== 1) throw new DomainError('STALE_REVISION')
    }
    if (data.nationalId) await this.addNumber(tx, id, data.nationalId)
  }

  async supplement(tx: Tx, id: string, version: number, data: IdentityInput) {
    const result = await this.resolve(tx).query<{ version: number }>(
      `
      UPDATE patients SET birth_year=coalesce(birth_year,$3), birth_date=coalesce(birth_date,$4),
        version=version+1, updated_at=clock_timestamp()
      WHERE id=$1 AND version=$2 AND status='ACTIVE'
        AND ($3::smallint IS NULL OR birth_year IS NULL OR (birth_year=$3 AND $4::date IS NOT NULL))
        AND ($4::date IS NULL OR birth_date IS NULL)
      RETURNING version`,
      [id, version, data.birthYear, data.birthDate]
    )
    const saved = result.rows[0]
    if (!saved) throw new DomainError('STALE_REVISION')
    if (data.nationalId) await this.addNumber(tx, id, data.nationalId)
    return saved.version
  }

  async correctNumber(tx: Tx, actor: string, id: string, version: number, number: string) {
    const { rows } = await this.resolve(tx).query<{ status: string }>(
      'SELECT correct_patient_number($1,$2,$3,$4) AS status',
      [actor, id, version, number]
    )
    const status = rows[0]?.status
    if (status === 'CORRECTED') return version + 1
    throw new DomainError(status ?? 'STALE_REVISION')
  }

  async activity(tx: Tx, q: PatientActivityQuery) {
    const visits = (
      await this.resolve(tx).query<ActivityVisit>(
        `
      SELECT v.id AS "visitId",v.status,to_char(v.arrived_at AT TIME ZONE 'Asia/Ho_Chi_Minh','YYYY-MM-DD') AS day,
        floor(extract(epoch FROM v.arrived_at)*1000)::float8 AS "arrivedAt",
        CASE WHEN x.actual_started_at IS NOT NULL THEN x.examiner_employee_id END AS examiner,
        floor(extract(epoch FROM x.actual_started_at)*1000)::float8 AS "examStarted",
        floor(extract(epoch FROM x.actual_completed_at)*1000)::float8 AS "examFinished",
        c.course_no AS "courseNo",floor(extract(epoch FROM c.discharge_recorded_at)*1000)::float8 AS "dischargedAt",
        recorder.display_name AS "dischargedBy"
      FROM (
        SELECT id,patient_id,course_id,arrived_at,status
        FROM visits
        WHERE patient_id=$1 AND (arrived_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN $2::date AND $3::date
          AND cancel_or_stop_reason IS DISTINCT FROM 'WRONG_PATIENT_AT_RECEPTION'
          AND ($6::uuid IS NULL OR id=$6)
        ORDER BY (arrived_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date DESC,arrived_at DESC,id LIMIT $4 OFFSET $5
      ) v
      JOIN treatment_courses c ON c.id=v.course_id AND c.patient_id=v.patient_id
      LEFT JOIN users recorder ON recorder.id=c.discharge_recorded_by
      LEFT JOIN initial_examinations x ON x.visit_id=v.id AND x.course_id=c.id
      ORDER BY (v.arrived_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date DESC,v.arrived_at DESC,v.id`,
        [q.patientId, q.from, q.to, q.limit + 1, q.offset, q.visitId]
      )
    ).rows
    const ids = visits.slice(0, q.limit).map((v) => v.visitId)
    const people = await new PgTreatmentExecutionReader(this.resolve).forVisits(tx, ids)
    return { visits, people }
  }

  async trackCourses(tx: Tx, q: CourseTrackingQuery, now: number) {
    return (
      await this.resolve(tx).query<TrackedCourse>(
        `
      WITH active_courses AS MATERIALIZED (
        SELECT id,patient_id FROM treatment_courses WHERE status='ACTIVE'
      ), candidates AS MATERIALIZED (
        SELECT v.id,v.course_id,v.status,v.is_retroactive_backfill
        FROM active_courses c JOIN visits v ON v.course_id=c.id
        WHERE v.cancel_or_stop_reason IS DISTINCT FROM 'WRONG_PATIENT_AT_RECEPTION'
      ), started AS MATERIALIZED (
        SELECT v.course_id,max(t.actual_started_at) AS at
        FROM candidates v JOIN treatment_sessions t ON t.visit_id=v.id
        WHERE t.status<>'CANCELLED' AND t.actual_started_at<=$1
        GROUP BY v.course_id
      ), signed AS (
        SELECT v.course_id,to_timestamp(min(stamp.millis)/1000.0) AS at
        FROM candidates v JOIN treatment_orders o ON o.visit_id=v.id
        LEFT JOIN started first ON first.course_id=v.course_id
        CROSS JOIN LATERAL (SELECT CASE WHEN jsonb_typeof(o.clinical_review->'at')='number'
          THEN (o.clinical_review->>'at')::float8 END AS millis) stamp
        WHERE first.course_id IS NULL AND $5<>'STARTED' AND NOT v.is_retroactive_backfill
          AND v.status IN ('QUEUED_FOR_BED','TEMPORARILY_ABSENT','ALLOCATED','IN_TREATMENT','COMPLETED','INTERRUPTED','LEFT_WAITING')
          AND NOT (o.clinical_review ? 'sourceOrder')
          AND (o.clinical_review->>'actor'=o.confirmed_by_user_id::text OR
            (o.amended_at IS NOT NULL AND nullif(btrim(o.clinical_review->>'actor'),'') IS NOT NULL
             AND o.clinical_review#>>'{trail,-1,actor}'=o.confirmed_by_user_id::text))
          AND nullif(btrim(o.clinical_review->>'source'),'') IS NOT NULL
          AND nullif(btrim(o.clinical_review->>'employeeId'),'') IS NOT NULL
          AND stamp.millis BETWEEN 0 AND extract(epoch FROM $1::timestamptz)*1000
        GROUP BY v.course_id
      )
      SELECT c.id AS "courseId", p.internal_code AS "patientCode", p.display_name AS "patientName",
        CASE WHEN started.at IS NULL THEN 'NOT_STARTED' ELSE 'STARTED' END AS kind, to_char(anchor.day,'YYYY-MM-DD') AS day
      FROM active_courses c JOIN patients p ON p.id=c.patient_id AND p.status='ACTIVE'
      LEFT JOIN started ON started.course_id=c.id LEFT JOIN signed ON signed.course_id=c.id
      CROSS JOIN LATERAL (SELECT (coalesce(started.at,signed.at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day) anchor
      WHERE anchor.day BETWEEN $2::date AND $3::date
        AND ($5='ALL' OR ($5='STARTED')=(started.at IS NOT NULL))
        AND ($6::date IS NULL OR (anchor.day,c.id)>($6::date,$7::uuid))
      ORDER BY anchor.day,c.id LIMIT $4`,
        [new Date(now), q.from, q.to, q.limit + 1, q.filter, q.after?.day, q.after?.courseId]
      )
    ).rows
  }

  async directory(tx: Tx, key: string, offset: number, limit: number, showDays: boolean, afterCode?: string) {
    const pattern = '%' + key.replaceAll('!', '!!').replaceAll('%', '!%').replaceAll('_', '!_') + '%'
    const date = key.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, '$3-$2-$1')
    const dateKey =
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      date >= '1900-01-01' &&
      Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().startsWith(date)
        ? date
        : null
    const filter = `lower(p.internal_code) LIKE $1 ESCAPE '!' OR lower(p.external_ref_code) LIKE $1 ESCAPE '!'
      OR clinical_name_key(p.display_name) LIKE $1 ESCAPE '!' OR p.phone_normalized LIKE $1 ESCAPE '!'
      OR p.birth_year=$3 OR p.birth_date=$4::date
      OR p.id=(SELECT patient_id FROM patient_national_ids WHERE national_id=$2)`
    // For one or two characters, limit both branches before sorting all common hits.
    // Longer terms can use PostgreSQL's combined bitmap of the selective predicates.
    const chars = [...key].length
    const pair =
      chars === 2
        ? 'patient_search_pairs(p.internal_code,p.external_ref_code,p.display_name,p.phone_normalized) @> ARRAY[$2::text] AND'
        : ''
    const exact = "($2<>'' AND lower(p.internal_code)=$2)"
    const candidates =
      chars <= 2
        ? `
      (SELECT p.*,true AS exact FROM patients p WHERE ${exact}
        AND ($8::text IS NULL OR (lower($8)=$2 AND p.internal_code>$8))
        ORDER BY p.internal_code LIMIT ($5::bigint+$6::bigint))
      UNION ALL
      (SELECT p.*,false AS exact FROM patients p
        WHERE ($8::text IS NULL OR lower($8)=$2 OR p.internal_code>$8)
          AND ($2='' OR (lower(p.internal_code)<>$2 AND ${pair} (${filter})))
        ORDER BY p.internal_code LIMIT ($5::bigint+$6::bigint))`
        : `
      SELECT p.*,${exact} AS exact FROM patients p
      WHERE (${filter}) AND ($8::text IS NULL OR
        (lower(p.internal_code)<>$2,p.internal_code)>(lower($8)<>$2,$8))`
    return (
      await this.resolve(tx).query<DirectoryRow>(
        `
      WITH page AS MATERIALIZED (
        SELECT p.id,p.internal_code AS "internalCode",p.display_name AS "displayName",p.version,
          p.birth_year AS "birthYear",to_char(p.birth_date,'YYYY-MM-DD') AS "birthDate",
          right(p.phone_normalized,4) AS "phoneTail",p.status='ACTIVE' AS active,
          p.history_review_required AS "historyReviewRequired",p.exact
        FROM (${candidates}) p
        ORDER BY exact DESC,p.internal_code LIMIT $5 OFFSET $6
      )
      SELECT p.*, CASE WHEN $7 THEN EXISTS(SELECT 1 FROM patient_national_ids n WHERE n.patient_id=p.id)
        ELSE false END AS "hasNumber",
        CASE WHEN $7 THEN (SELECT json_build_object('id',v.id,'status',v.status) FROM visits v
          WHERE v.patient_id=p.id AND NOT v.is_retroactive_backfill
            AND v.status IN ('WAITING_INITIAL_EXAM','IN_INITIAL_EXAM','PENDING_EXTERNAL',
            'PENDING_ORDER_DETAILS','QUEUED_FOR_BED','TEMPORARILY_ABSENT','ALLOCATED','IN_TREATMENT'))
        END AS "currentVisit", CASE WHEN c.id IS NOT NULL THEN json_build_object('id',c.id,'patientId',c.patient_id,
        'version',c.version,'status',c.status,'total',c.total_sessions,'completed',c.completed_sessions,
        'packageId',c.default_package_id) END AS course,
        CASE WHEN $7 THEN ARRAY(SELECT to_char(d.day,'YYYY-MM-DD') FROM (
          SELECT DISTINCT (v.arrived_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day
          FROM visits v WHERE v.patient_id=p.id
            AND v.cancel_or_stop_reason IS DISTINCT FROM 'WRONG_PATIENT_AT_RECEPTION' ORDER BY 1 DESC LIMIT 3
        ) d ORDER BY d.day DESC) ELSE '{}'::text[] END AS days
      FROM page p LEFT JOIN treatment_courses c ON c.patient_id=p.id AND c.status IN ('PENDING_INITIAL_EXAM','ACTIVE')
      ORDER BY p.exact DESC,p."internalCode"`,
        [pattern, key, /^\d{4}$/.test(key) ? Number(key) : null, dateKey, limit, offset, showDays, afterCode]
      )
    ).rows
  }
}
