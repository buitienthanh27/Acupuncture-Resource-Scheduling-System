import { app, Menu } from 'electron'
import { stationTray } from './tray.js'
import { launch, takeLock } from './lifecycle.js'

if (takeLock()) {
  app.on('window-all-closed', () => {})
  launch()
    .then((runtime) => {
      let leaving = false
      const stop = async () => {
        if (leaving) return
        leaving = true
        try {
          await runtime.stop()
          app.exit(0)
        } catch {
          console.error('ClinicFlow could not close cleanly.')
          app.exit(1)
        }
      }
      const tray = stationTray(runtime.window, runtime.host, stop)
      const requestExit = () => {
        if (!leaving) void tray.quit()
      }
      app.on('second-instance', () => void tray.restore())
      Menu.setApplicationMenu(
        Menu.buildFromTemplate([
          {
            label: 'ClinicFlow',
            submenu: [
              { label: 'Thu nhỏ', click: () => runtime.window.hide() },
              { label: 'Thoát ClinicFlow…', accelerator: 'CmdOrCtrl+Q', click: requestExit }
            ]
          },
          { role: 'editMenu' }
        ])
      )
      app.on('before-quit', (event) => {
        event.preventDefault()
        requestExit()
      })
      runtime.host.child.once('exit', () => {
        if (!leaving) app.exit(1)
      })
      runtime.window.once('closed', () => {
        if (!leaving) app.exit(1)
      })
      runtime.window.show()
    })
    .catch(() => {
      console.error('ClinicFlow could not open the local service.')
      app.exit(1)
    })
}
