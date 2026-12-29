import { readFileSync } from 'node:fs'
import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate'

export const historyLine = (
  person = '001',
  visit = 'B01',
  staff = 'TEST-1',
  run = 'TH01',
  method = 'MASSAGE',
  day = 1
) => [
  'Phòng thử',
  person,
  'Người mẫu ' + person,
  'LT01',
  '10',
  visit,
  'Hoàn tất',
  run,
  method,
  'Hoàn tất',
  staff,
  'Trực tiếp',
  day + '/12/2025 08:00',
  day + '/12/2025 08:30',
  'D-TEST',
  'CT-01'
]
export function workbook(lines: (string | number)[][]) {
  const template = unzipSync(readFileSync('Docs/requirements/templates/ClinicFlow-History-v1.xlsx'))
  const path = 'xl/worksheets/sheet1.xml'
  const xml = strFromU8(template[path]!)
  const rows = lines
    .map(
      (line, i) =>
        '<x:row r="' +
        (i + 7) +
        '">' +
        line
          .map((v, j) => {
            const ref = String.fromCharCode(65 + j) + (i + 7)
            const head = '<x:c r="' + ref + '"'
            if (typeof v === 'number') return head + '><x:v>' + v + '</x:v></x:c>'
            if (v.startsWith('=')) return head + '><x:f>1+1</x:f><x:v>2</x:v></x:c>'
            return head + ' t="inlineStr"><x:is><x:t>' + v + '</x:t></x:is></x:c>'
          })
          .join('') +
        '</x:row>'
    )
    .join('')
  template[path] = strToU8(
    xml
      .replace(/<x:row r="7"[\s\S]*?<\/x:sheetData>/, '</x:sheetData>')
      .replace('</x:sheetData>', rows + '</x:sheetData>')
  )
  return Buffer.from(zipSync(template))
}
