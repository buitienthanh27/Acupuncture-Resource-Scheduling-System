import type { ServiceEvent, ServiceWork } from '../../contracts/reporting.js'
import type { ServiceRecord } from '../../ports/reporting.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import { clinicDate } from '../../../domain/shared/clinic-date.js'
import { participants, priceAt } from '../../../domain/reporting/valuation.js'

function performed(part: ServiceWork): part is ServiceWork & { role: 'DIRECT' | 'SUPERVISION' } {
  return part.role === 'DIRECT' || part.role === 'SUPERVISION'
}

export function evidence(source: ServiceEvent) {
  const work = source.work.filter(performed)
  return {
    work: source.kind === 'EXAM' ? work.filter((w) => w.role === 'DIRECT') : work,
    gaps: source.gaps,
    primary: source.kind === 'PROCEDURE' ? source.primary : null
  }
}

// Validate stored facts. Do not use the current policy to redistribute a past service.
export function checkRecord({ heldPriceStart, source, day, key, price, recipients, version, policy }: ServiceRecord) {
  if (
    !Number.isSafeInteger(version) ||
    version < 1 ||
    !source.id.trim() ||
    !source.visitId.trim() ||
    source.actualStart === null ||
    source.completedAt === null ||
    source.actualStart > source.completedAt ||
    clinicDate(source.completedAt) !== day ||
    source.kind !== key.kind ||
    (source.kind === 'EXAM'
      ? source.status !== 'RESULT_SAVED' ||
        policy !== null ||
        recipients.length > 1 ||
        (recipients.length === 1 && source.finishedBy !== recipients[0])
      : source.status !== 'COMPLETED' ||
        key.kind !== 'PROCEDURE' ||
        !source.procedureId.trim() ||
        source.procedureId !== key.procedureId ||
        policy === null) ||
    (price && !priceAt(key, heldPriceStart ?? source.actualStart, [price]))
  )
    throw new DomainError('INVALID_REPORT_SOURCE')
  const employees = participants(evidence(source), source.actualStart, source.completedAt).map((p) => p.employeeId)
  const known = new Set(employees)
  if (new Set(recipients).size !== recipients.length || recipients.some((id) => !known.has(id)))
    throw new DomainError('INVALID_REPORT_SOURCE')
  return employees
}
