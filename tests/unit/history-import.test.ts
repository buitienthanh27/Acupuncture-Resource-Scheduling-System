import { expect, it } from 'vitest'
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { historyLine, workbook } from '../history-fixture.js'
import { historyTemplate, readHistoryWorkbook } from '../../src/backend/infrastructure/excel/history-workbook.js'
import { groupSheet, excelTime, participants } from '../../src/backend/domain/clinical/history-import.js'

const now = Date.UTC(2026, 11, 17)
it('INT-10 reads only the correct worksheet and rejects a damaged file', async () => {
  expect(await readHistoryWorkbook(await historyTemplate())).toEqual([])
  await expect(readHistoryWorkbook(Buffer.from('CSV'))).rejects.toThrow('INVALID_WORKBOOK')
  await expect(readHistoryWorkbook(workbook([]).subarray(0, 300))).rejects.toThrow('INVALID_WORKBOOK')
})
it('INT-10 accepts styled empty extra columns without accepting data or duplicate cell references', async () => {
  function withExtraCells(cells: string) {
    const files = unzipSync(workbook([historyLine()]))
    const sheet = 'xl/worksheets/sheet1.xml'
    const xml = strFromU8(files[sheet]!)
    files[sheet] = strToU8(xml.replace('</x:row></x:sheetData>', cells + '</x:row></x:sheetData>'))
    return Buffer.from(zipSync(files))
  }
  const empty = '<x:c r="AA7" s="1"/><x:c r="AB7" s="1"/>'
  expect(await readHistoryWorkbook(withExtraCells(empty))).toEqual(await readHistoryWorkbook(workbook([historyLine()])))
  await expect(readHistoryWorkbook(withExtraCells(empty + '<x:c r="AB7"/>'))).rejects.toThrow('INVALID_WORKBOOK')
  await expect(readHistoryWorkbook(withExtraCells('<x:c r="AB7"><x:v>1</x:v></x:c>'))).rejects.toThrow(
    'INVALID_WORKBOOK'
  )
})
it('INT-10/13 uses stable text IDs, Vietnam time and groups participants by execution', async () => {
  const lines = [
    historyLine(),
    historyLine('001', 'B01', 'TEST-2'),
    historyLine('002'),
    historyLine('002', 'B01', 'TEST-1', 'TH02')
  ]
  const rows = await readHistoryWorkbook(workbook(lines))
  expect(rows[0]?.line).toBe(7)
  const [a, b] = groupSheet(rows, now)
  expect(a).toMatchObject({ code: '001', rows: 2, problems: [] })
  expect(a!.visits[0]!.items).toHaveLength(1)
  expect(a!.visits[0]!.items[0]!.start).toBe(Date.parse('2025-12-01T01:00:00Z'))
  expect(participants(a!.visits[0]!)).toEqual(['TEST-1', 'TEST-2'])
  expect(participants(b!.visits[0]!)).toEqual(['TEST-1'])
  expect(excelTime(46357.375)).toBe(excelTime('01/12/2026 09:00'))
  expect(excelTime('31/02/2026 09:00')).toBeNaN()
})
it('INT-10 formulae, numbers used as IDs and inconsistent occurrences are isolated', async () => {
  const a = historyLine(),
    b: (string | number)[] = historyLine('002'),
    c = historyLine('003')
  a[15] = '=1+1'
  b[7] = 1
  c[13] = '01/12/2025 09:00'
  const g = groupSheet(await readHistoryWorkbook(workbook([a, b, c, historyLine('003'), historyLine('004')])), now)
  expect(g.map((x) => x.problems[0]?.code)).toEqual(['FORMULA', 'TEXT_ID', 'EXECUTION_CONFLICT', undefined])
})
