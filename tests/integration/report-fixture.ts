import { unzipSync, strFromU8 } from 'fflate'
import { expect } from 'vitest'
import { api, auth } from './clinic-api.js'

export const report = '/api/v1/reports/'
export const url = report + 'daily-executions.xlsx'
export async function daily(date: string, filters: Record<string, string> = {}, who = auth) {
  const response = await who(api.get(url).query({ date, ...filters }))
    .buffer(true)
    .parse((stream, done) => {
      const data: Buffer[] = []
      stream.on('data', (chunk) => data.push(chunk))
      stream.on('end', () => done(null, Buffer.concat(data)))
      stream.on('error', done)
    })
    .expect(200)
  expect(response.headers['content-type']).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  expect(response.headers['cache-control']).toBe('private, no-store')
  expect(response.headers['content-disposition']).toBe('attachment; filename="ClinicFlow-Daily-' + date + '.xlsx"')
  const files = unzipSync(response.body)
  const sheet = strFromU8(files['xl/worksheets/sheet1.xml']!)
  const meta = strFromU8(files['xl/worksheets/sheet2.xml']!)
  const rows = sheet.match(/<row [^>]*>.*?<\/row>/gs)!.slice(1)
  const exportId = response.headers['x-export-id']
  if (!exportId) throw new Error('Missing export ID')
  return { rows, sheet, meta, bytes: response.body, exportId }
}
