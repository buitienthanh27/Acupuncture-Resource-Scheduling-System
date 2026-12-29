import { expect, it } from 'vitest'
import {
  selectPosition,
  positions,
  type Position,
  type SpecialGrant
} from '../../src/backend/domain/identity/positions.js'
import { checkActions, templateActions } from '../../src/backend/domain/identity/templates.js'
import { canUsePaper, canUseWorkbook } from '../../src/backend/domain/identity/workbook.js'

const link = { accountId: 'A', employeeId: 'E', active: true, canExamine: true, canTreat: true, medicalStaff: true }
const grants: SpecialGrant[] = ['PAPER_PRINT', 'PAPER_PREVIEW', 'PAPER_VERIFY', 'PAPER_CONFIRM']
const select = (position: Position, permissions: SpecialGrant[], actions?: string[]) =>
  selectPosition('A', [{ position, permissions, actions: actions ?? null }], position, link)
it.each(positions)('POS-24-S6 %s has no implicit paper access even for an examiner', (position) => {
  const actor = select(position, [])
  const permitted = ['RECEPTION', 'RECORDS', 'DOCTOR'].includes(position)
  expect(templateActions[position].some((k) => k.startsWith('PAPER_'))).toBe(false)
  for (const op of ['print', 'preview', 'verify', 'confirm'] as const) {
    expect(canUsePaper(actor, op)).toBe(false)
    expect(canUsePaper(select(position, grants), op)).toBe(permitted && (op !== 'verify' || position === 'DOCTOR'))
  }
  if (position !== 'DOCTOR') expect(() => checkActions(position, ['PAPER_VERIFY'])).toThrow()
})
it('POS-24-S6 requires both a personal grant and an allowed template, never carries it across positions or sources', () => {
  const doctor = select('DOCTOR', grants, ['PAPER_PREVIEW', 'PAPER_VERIFY'])
  expect(canUsePaper(doctor, 'confirm')).toBe(false)
  expect(canUsePaper(doctor, 'verify')).toBe(true)
  expect(canUseWorkbook(doctor, 'verify')).toBe(false)
  expect(canUsePaper(select('DOCTOR', ['HISTORY_UPLOAD', 'HISTORY_PREVIEW', 'HISTORY_VERIFY']), 'verify')).toBe(false)
  expect(canUsePaper(select('DOCTOR', ['PAPER_CONFIRM']), 'confirm')).toBe(false)
  expect(canUsePaper(select('DOCTOR', ['PAPER_PREVIEW', 'PAPER_CONFIRM']), 'verify')).toBe(false)
  expect(canUsePaper(select('RECORDS', ['PAPER_PRINT']), 'preview')).toBe(false)
  expect(canUsePaper(select('RECORDS', ['PAPER_PRINT']), 'print')).toBe(true)
  expect(canUsePaper(select('DOCTOR', [], grants), 'verify')).toBe(false)
  expect(() =>
    selectPosition('A', [{ position: 'DOCTOR', permissions: grants }], 'DOCTOR', { ...link, canExamine: false })
  ).toThrow()
  const records = selectPosition(
    'A',
    [
      { position: 'DOCTOR', permissions: grants },
      { position: 'RECORDS', permissions: [] }
    ],
    'RECORDS',
    link
  )
  expect(canUsePaper(records, 'confirm')).toBe(false)
})
