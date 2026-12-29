import { expect, it } from 'vitest'
import { strFromU8, unzipSync } from 'fflate'
import { prepare, sample } from '../reporting-profile.js'
it('NFR-10 exports all ten thousand unique effective participants and reads the sheet back', async () => {
  const rows = Array.from({ length: 10000 }, (_, i) => ({
    ...sample,
    patientCode: 'BN-' + i,
    sessionId: 'session-' + i,
    procedureExecutionId: 'procedure-' + i
  }))
  const run = prepare(rows)
  run.d.limit = rows.length
  const t = performance.now()
  const { bytes } = await run.runExport()
  const ms = Math.round(performance.now() - t)
  const peak = process.resourceUsage().maxRSS
  const sheet = strFromU8(unzipSync(bytes)['xl/worksheets/sheet1.xml']!)
  expect(sheet.match(/<row /g)?.length).toBe(10001)
  expect(sheet).toContain('BN-9999')
  expect(sheet).not.toMatch(/<f>|<hyperlink/)
  console.log('NFR-10 generated', rows.length, 'rows in', ms, 'ms, bytes', bytes.length, 'process peak KiB', peak)
}, 45000)
