import type { DuplicateReview, FlowActor } from '../../contracts/clinical-flow.js'
import type { WebClinic } from '../../ports/clinical/flow.js'
import type { TransactionContext } from '../../../domain/shared/transaction-context.js'
import { patientContact, requireFact } from '../../../domain/clinical/intake.js'
import { identityFields, type ComparedPatient } from '../../../domain/clinical/patient-identity.js'
import { clinicDate } from '../../../domain/shared/clinic-date.js'

const size = 50

// Each page extends the previous proof. The last page is distinguished from a
// continuation, so neither a truncated list nor a different draft can be submitted.
export function reviewChain(
  web: WebClinic,
  actor: FlowActor,
  draft: DuplicateReview,
  state: { epoch: string; now: number }
) {
  requireFact(
    actor.position === 'RECEPTION' &&
      (!actor.actions || (actor.actions.includes('LOOKUP') && actor.actions.includes('CREATE_PATIENT'))),
    'FORBIDDEN'
  )
  const { displayName, phone } = patientContact(draft)
  const { birthDate, birthYear, nationalId } = identityFields(draft, clinicDate(state.now))
  const scope = web.sealReview(
    JSON.stringify([
      state.epoch,
      actor.accountId,
      actor.stationId,
      displayName,
      phone,
      birthDate,
      birthYear,
      nationalId
    ])
  )
  const seal = (...values: unknown[]) => web.sealReview(JSON.stringify([scope, ...values]))
  const extend = (previous: string, rows: ComparedPatient[], more: boolean) =>
    seal(
      'page',
      previous,
      rows.map((m) => [m.id, m.version]),
      more
    )
  return {
    async page(tx: TransactionContext) {
      let after: string | null = null,
        previous = ''
      if (draft.cursor) {
        const [id, chain, tag] = draft.cursor.split('.')
        requireFact(id && chain && tag === seal('continue', id, chain), 'STALE_REVISION')
        after = id
        previous = chain
      }
      const found = await web.identities.matches(tx, displayName, phone, nationalId, { after, limit: size + 1 })
      const rows = found.slice(0, size),
        more = found.length > size
      const proof = extend(previous, rows, more)
      const last = rows.at(-1)?.id
      const detail = !actor.actions || actor.actions.includes('READ_DETAIL')
      return {
        items: rows.map((m) => ({
          id: m.id,
          internalCode: m.internalCode,
          displayName: m.displayName,
          version: m.version,
          birthYear: m.birthYear,
          phoneTail: m.phone?.slice(-4),
          ...(m.sameNumber && { numberMatched: true }),
          ...(detail && m.birthDate && { birthDate: m.birthDate })
        })),
        cursor: more ? [last, proof, seal('continue', last, proof)].join('.') : null,
        proof: more ? null : proof
      }
    },
    verify(matches: ComparedPatient[], proof: string) {
      let expected = ''
      for (let start = 0; start < matches.length || start === 0; start += size) {
        expected = extend(expected, matches.slice(start, start + size), start + size < matches.length)
      }
      requireFact(expected === proof, 'STALE_REVISION')
      return matches.map(({ id, version }) => ({ id, version }))
    }
  }
}
