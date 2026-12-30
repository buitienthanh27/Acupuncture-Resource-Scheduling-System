import type { Session } from '../types/session.type'

export function historyRights(user: Session) {
  const has = (key: string) => user.workbook?.includes('HISTORY_' + key) === true
  const position = ['RECEPTION', 'RECORDS', 'DOCTOR'].includes(user.position ?? '')
  const write = position && has('UPLOAD') && has('PREVIEW')
  const template = position && has('TEMPLATE')
  return {
    visible: write || template,
    template,
    write,
    lead: write && has('CONFIRM'),
    errors: write && has('ERRORS'),
    clinical: write && user.position === 'DOCTOR' && !!user.employeeId && has('VERIFY')
  }
}
