import type { ActivePosition } from './positions.js'

export type PaperOperation = 'print' | 'preview' | 'verify' | 'confirm'

export function canUsePaper(actor: ActivePosition, op: PaperOperation) {
  if (!['RECEPTION', 'RECORDS', 'DOCTOR'].includes(actor.position)) return false
  const has = (grant: string) => actor.paper?.some((k) => k === grant) === true
  if (op === 'print') return has('PAPER_PRINT')
  if (!has('PAPER_PREVIEW')) return false
  if (op === 'verify' && (actor.position !== 'DOCTOR' || !actor.employeeId)) return false
  return has('PAPER_' + op.toUpperCase())
}

export type WorkbookOperation = 'template' | 'preview' | 'verify' | 'confirm' | 'errors'

// Every HTTP operation carrying a workbook discloses at least the preview scope.
// The body is parsed only after this check. No implicit grants on legacy sessions.
export function canUseWorkbook(actor: ActivePosition, op: WorkbookOperation) {
  if (!['RECEPTION', 'RECORDS', 'DOCTOR'].includes(actor.position)) return false
  const has = (name: string) => actor.workbook?.some((k) => k === 'HISTORY_' + name) === true
  if (op === 'template') return has('TEMPLATE')
  if (!has('UPLOAD') || !has('PREVIEW')) return false
  if (op === 'verify' && (actor.position !== 'DOCTOR' || !actor.employeeId)) return false
  return has(op.toUpperCase())
}
