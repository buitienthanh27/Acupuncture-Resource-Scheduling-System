import { app } from 'electron'
import { launch, takeLock } from './lifecycle.js'

if (takeLock()) {
  app.on('window-all-closed', () => {})
  launch().then(runtime => {
    let leaving = false
    const stop = async () => {
      if (leaving) return
      leaving = true
      try { await runtime.stop(); app.exit(0) }
      catch { console.error('ClinicFlow could not close cleanly.'); app.exit(1) }
    }
    app.on('before-quit', event => { event.preventDefault(); void stop() })
    runtime.host.child.once('exit', () => { if (!leaving) app.exit(1) })
    runtime.window.once('closed', () => { void stop() })
    runtime.window.show()
  }).catch(() => {
    console.error('ClinicFlow could not open the local service.')
    app.exit(1)
  })
}
