import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { SharedReview, SharedReviewStore } from '../../../application/ports/clinical/shared-reviews.js'

const fields = `r.id,r.visit_id AS "visitId",r.submitted_by AS "submittedBy",
  floor(extract(epoch FROM r.submitted_at)*1000)::float8 AS at,r.version,r.draft_digest AS digest,
  r.draft,r.context,r.note,r.response,r.needs_category AS "needsCategory",r.needs_diagnosis AS "needsDiagnosis",
  r.category,r.diagnosis,r.status`

export class PgSharedReviews implements SharedReviewStore {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async current(tx: Tx, visitId: string) {
    const { rows } = await this.resolve(tx).query<SharedReview>(
      `SELECT ${fields} FROM visit_clinical_reviews r
      WHERE r.visit_id=$1 AND r.status IN ('OPEN','RETURNED','DECLINED')`,
      [visitId]
    )
    return rows[0] ?? null
  }
  async get(tx: Tx, id: string) {
    const { rows } = await this.resolve(tx).query<SharedReview>(
      `SELECT ${fields} FROM visit_clinical_reviews r WHERE r.id=$1`,
      [id]
    )
    return rows[0] ?? null
  }
  async pending(tx: Tx, category: boolean, diagnosis: boolean) {
    const { rows } = await this.resolve(tx).query<SharedReview & { patientName: string; patientCode: string }>(
      `
      SELECT ${fields},p.display_name AS "patientName",p.internal_code AS "patientCode"
      FROM visit_clinical_reviews r JOIN visits v ON v.id=r.visit_id JOIN patients p ON p.id=v.patient_id
      WHERE r.status='OPEN' AND p.status='ACTIVE' AND v.version=(r.draft->>'visitVersion')::int
        AND v.status IN ('IN_INITIAL_EXAM','PENDING_ORDER_DETAILS')
        AND (($1 AND r.needs_category AND r.category IS NULL) OR ($2 AND r.needs_diagnosis AND r.diagnosis IS NULL))
      ORDER BY r.submitted_at,r.id`,
      [category, diagnosis]
    )
    return rows
  }
  async insert(tx: Tx, r: SharedReview) {
    await this.resolve(tx).query(
      `INSERT INTO visit_clinical_reviews
      (id,visit_id,submitted_by,submitted_at,draft_digest,draft,context,note,needs_category,needs_diagnosis,category,diagnosis)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        r.id,
        r.visitId,
        r.submittedBy,
        new Date(r.at),
        r.digest,
        r.draft,
        r.context,
        r.note,
        r.needsCategory,
        r.needsDiagnosis,
        r.category,
        r.diagnosis
      ]
    )
  }
  async update(tx: Tx, r: SharedReview) {
    const result = await this.resolve(tx).query(
      `UPDATE visit_clinical_reviews SET status=$1,category=$2,diagnosis=$3,
      response=$4,version=version+1 WHERE id=$5 AND version=$6`,
      [r.status, r.category, r.diagnosis, r.response, r.id, r.version]
    )
    if (result.rowCount !== 1) throw new DomainError('STALE_REVISION')
  }
}
