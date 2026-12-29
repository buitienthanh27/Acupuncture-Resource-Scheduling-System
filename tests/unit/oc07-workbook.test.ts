import { expect, it } from 'vitest'
import {
  positions,
  selectPosition,
  workbookGrants,
  type SpecialGrant
} from '../../src/backend/domain/identity/positions.js'
import { templateActions, checkActions } from '../../src/backend/domain/identity/templates.js'
import { canUseWorkbook } from '../../src/backend/domain/identity/workbook.js'
import { groupSheet } from '../../src/backend/domain/clinical/history-import.js'
import type { ImportDependencies } from '../../src/backend/application/ports/clinical/history-import.js'
import { PreviewTreatmentHistory } from '../../src/backend/application/use-cases/patients/history-import.js'
import { historyLine } from '../history-fixture.js'

const doctor = { active: true, canExamine: true, medicalStaff: true, canTreat: true, accountId: 'A', employeeId: 'E' }
const all: SpecialGrant[] = [...workbookGrants, 'HISTORY_VERIFY']
const operations = ['template', 'preview', 'errors', 'verify', 'confirm'] as const
it('POS-18-S2 denies every position by default even with an expanded template', () => {
  for (const position of positions) {
    const actor = selectPosition('A', [{ position, permissions: [], actions: all }], position, doctor)
    for (const op of operations) expect(canUseWorkbook(actor, op)).toBe(false)
    expect(templateActions[position].some((a) => a.startsWith('HISTORY_'))).toBe(false)
    if (position !== 'DOCTOR') expect(() => checkActions(position, ['HISTORY_VERIFY'])).toThrow('FORBIDDEN')
  }
})
it('POS-18-S2 checks individual grants, the template ceiling, current position and clinical link', () => {
  const profile = (keys: SpecialGrant[], actions?: string[]) =>
    selectPosition(
      'A',
      [
        { position: 'DOCTOR', permissions: keys, ...(actions ? { actions } : {}) },
        { position: 'RECORDS', permissions: all }
      ],
      'DOCTOR',
      doctor
    )
  for (const op of operations) expect(canUseWorkbook(profile(all), op)).toBe(true)
  for (const key of all) {
    const remaining = all.filter((k) => k !== key)
    for (const actor of [profile(remaining), profile(all, remaining)]) {
      for (const op of operations)
        expect(canUseWorkbook(actor, op)).toBe(
          key !== 'HISTORY_' + op.toUpperCase() &&
            (op === 'template' || !['HISTORY_UPLOAD', 'HISTORY_PREVIEW'].includes(key))
        )
    }
  }
  expect(() =>
    selectPosition('A', [{ position: 'DOCTOR', permissions: all }], 'DOCTOR', { ...doctor, canExamine: false })
  ).toThrow('INVALID_EMPLOYEE_LINK')
  const other = selectPosition(
    'A',
    [
      { position: 'DOCTOR', permissions: all },
      { position: 'RECORDS', permissions: [] }
    ],
    'RECORDS',
    doctor
  )
  for (const op of operations) expect(canUseWorkbook(other, op)).toBe(false)
})
it('POS-18-S3 distinguishes missing and oversized cells without returning their contents in the error', () => {
  const rows = ['', 'x'.repeat(101)].map((value, i) => {
    const cells = historyLine('A' + i)
    cells[7] = value
    return { cells, formula: false, line: i + 7 }
  })
  const errors = groupSheet(rows, Date.UTC(2026, 1, 1)).map((g) => g.problems[0])
  expect(errors).toEqual(
    [0, 101].map((length, i) => ({ line: i + 7, field: 'Mã lần thực hiện', code: 'INVALID_CELL', length, limit: 100 }))
  )
})

it('POS-18-S1 preserves the open course, distinguishes source and excludes untrusted desk proofs', async () => {
  const line = historyLine('AB', 'B3')
  const course = {
    source: line[0],
    ref: line[3],
    total: 10,
    completed: 2,
    status: 'ACTIVE',
    id: 'prior',
    packageId: 'pkg'
  }
  const target = { person: { name: line[2], active: true }, courses: [course], visits: [], methods: [], loaded: [] }
  const read = new PreviewTreatmentHistory({
    position: 'RECEPTION',
    uow: { run: (fn: () => unknown) => fn() },
    security: { require: async () => {} },
    windows: { current: async () => ({ now: Date.UTC(2026, 11, 1), epoch: 'A', configVersion: 1 }) },
    resources: {
      roster: async () => ({ employees: [{ code: line[10], id: 'E' }] }),
      configuration: async () => ({ policy: { uses: 21, returnDays: 7, reviewAfter: 42 }, version: 1 }),
      historyOptions: async () => ({
        methods: [{ code: line[8], procedureId: 'P' }],
        diagnoses: [{ code: line[14] }],
        packages: []
      })
    },
    digest: (s: string) => s,
    history: { inspect: async () => target },
    proof: async () => ({ actor: 'old', after: { employeeId: 'E', data: [], steps: [] } })
  } as unknown as ImportDependencies)
  async function preview(cells: string[]) {
    return (await read.execute('clerk', { rows: [{ cells, formula: false, line: 7 }], digest: 'file' }, false))
      .groups[0]!
  }
  const first = await preview(line)
  expect(first.courses[0]).toMatchObject({ prior: 2, after: 3, linked: 'prior', status: 'ACTIVE' })
  expect(first.verified).toBeNull()
  expect(first.problems).toHaveLength(0)
  const different = await preview(['Other', ...line.slice(1)])
  expect(different.courses[0]?.linked).toBeNull()
  expect(different.problems).toContainEqual(expect.objectContaining({ code: 'SOURCE_CONFLICT' }))
  expect(course.completed).toBe(2)
})
