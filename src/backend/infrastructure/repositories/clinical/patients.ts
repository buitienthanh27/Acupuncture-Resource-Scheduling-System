import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { RepositoryScope } from '../../../application/ports/repository-scope.js'
import type { PatientStore } from '../../../application/ports/clinical/intake.js'
import type { Patient, PatientData, Course } from '../../../domain/clinical/intake.js'

const columns = `p.id,p.internal_code AS "internalCode",p.display_name AS "displayName",p.version,
  p.status='ACTIVE' AS active,p.history_review_required AS "historyReviewRequired",
  p.phone_normalized AS phone,p.external_ref_code AS "externalRefCode",p.birth_year AS "birthYear",
  p.gender,p.notes_operational AS "notesOperational"`
function toPatient(row: Patient): Patient {
  return {
    id: row.id,
    internalCode: row.internalCode,
    displayName: row.displayName,
    version: row.version,
    active: row.active,
    historyReviewRequired: row.historyReviewRequired,
    ...(row.phone && { phone: row.phone }),
    ...(row.birthYear && { birthYear: row.birthYear }),
    ...(row.gender && { gender: row.gender }),
    ...(row.externalRefCode && { externalRefCode: row.externalRefCode }),
    ...(row.notesOperational && { notesOperational: row.notesOperational })
  }
}
export class PgPatientScope implements RepositoryScope<PatientStore> {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  forTransaction(tx: Tx): PatientStore {
    const db = () => this.resolve(tx)
    return {
      async get(id, lock) {
        const rows = await db().query<Patient>(
          'SELECT ' + columns + ' FROM patients p WHERE p.id=$1' + (lock ? ' FOR UPDATE' : ''),
          [id]
        )
        return rows.rows[0] ? toPatient(rows.rows[0]) : null
      },
      async candidates(data: readonly PatientData[]) {
        const rows = await db().query<Patient>(
          `SELECT ${columns} FROM patients p
          WHERE internal_code=ANY($1::varchar[]) OR external_ref_code=ANY($2::varchar[]) OR phone_normalized=ANY($3::varchar[])`,
          [data.map((p) => p.internalCode), data.map((p) => p.externalRefCode), data.map((p) => p.phone)]
        )
        return rows.rows.map(toPatient)
      },
      async search(key) {
        const pattern = '%' + key.replaceAll('!', '!!').replaceAll('%', '!%').replaceAll('_', '!_') + '%'
        const rows = await db().query<Patient & { course: Course | null }>(
          `SELECT ${columns},
          CASE WHEN c.id IS NOT NULL THEN json_build_object('id',c.id,'patientId',c.patient_id,'version',c.version,
            'status',c.status,'total',c.total_sessions,'completed',c.completed_sessions,'packageId',c.default_package_id) END AS course
          FROM patients p LEFT JOIN treatment_courses c ON c.patient_id=p.id AND c.status IN ('PENDING_INITIAL_EXAM','ACTIVE')
          WHERE lower(p.internal_code) LIKE $1 ESCAPE '!' OR lower(p.external_ref_code) LIKE $1 ESCAPE '!'
          OR clinical_name_key(p.display_name) LIKE $1 ESCAPE '!' OR p.phone_normalized LIKE $1 ESCAPE '!'
          ORDER BY (lower(p.internal_code)=$2) DESC,p.internal_code LIMIT 50`,
          [pattern, key]
        )
        return rows.rows.map((row) => ({ patient: toPatient(row), course: row.course }))
      },
      async save(p, expected) {
        const values = [
          p.id,
          p.internalCode,
          p.externalRefCode,
          p.displayName,
          p.birthYear,
          p.gender,
          p.phone,
          p.notesOperational
        ]
        try {
          const saved =
            expected === null
              ? await db().query(
                  `INSERT INTO patients(id,internal_code,external_ref_code,display_name,birth_year,gender,phone_normalized,notes_operational)
              VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
                  values
                )
              : await db().query(
                  `UPDATE patients SET external_ref_code=$3,display_name=$4,birth_year=$5,gender=$6,
              phone_normalized=$7,notes_operational=$8,version=version+1,updated_at=clock_timestamp()
              WHERE id=$1 AND internal_code=$2 AND version=$9`,
                  [...values, expected]
                )
          if (saved.rowCount !== 1) throw new DomainError('STALE_REVISION')
        } catch (error) {
          if ((error as { code?: string }).code === '23505') throw new DomainError('IDENTITY_CONFLICT')
          throw error
        }
      }
    }
  }
}
