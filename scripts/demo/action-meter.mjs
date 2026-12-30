import assert from 'node:assert/strict'

// Count physical presses, not synthesized clicks on label-associated inputs.
// No DOM text, identifiers or clipboard data are captured.
export async function measureActions(page, job) {
  if (process.env.CLINICFLOW_SHOTS || process.argv.includes('--headed')) {
    throw new Error('Measure separately from screenshot capture and slow motion')
  }
  const start = page.url()
  const meter = await page.evaluateHandle(() => {
    const result = { presses: 0, dialogs: 0, first: 0 }
    const record = (event) => {
      if (!event.isTrusted || event.button !== 0) return
      if (!result.presses) result.first = performance.now()
      result.presses++
      if (event.target.closest('[role=alertdialog]')) result.dialogs++
    }
    document.addEventListener('pointerdown', record, true)
    return () => {
      document.removeEventListener('pointerdown', record, true)
      return {
        presses: result.presses,
        dialogs: result.dialogs,
        elapsedMs: Math.round(performance.now() - result.first),
        viewport: [innerWidth, innerHeight]
      }
    }
  })
  return async (presses, dialogs) => {
    const result = await meter.evaluate((read) => read())
    await meter.dispose()
    assert.equal(page.url(), start)
    console.info('Action measure', job, JSON.stringify(result))
    assert.equal(result.presses, presses)
    assert.equal(result.dialogs, dialogs)
  }
}
