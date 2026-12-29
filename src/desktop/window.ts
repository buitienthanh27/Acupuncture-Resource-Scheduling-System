import { fileURLToPath } from 'node:url'
import { registerReports } from './report-dialog.js'
import { BrowserWindow } from 'electron'
import { isolatedSession } from './isolated.js'
import type { Host } from './host.js'

export function createWindow(host: Pick<Host, 'origin' | 'fingerprint' | 'key'>) {
  const isolated = isolatedSession(host)
  const window = new BrowserWindow({
    show: false,
    width: 1440,
    height: 900,
    autoHideMenuBar: true,
    webPreferences: {
      preload: fileURLToPath(new URL('./preload.cjs', import.meta.url)),
      session: isolated,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      devTools: false
    }
  })
  const web = window.webContents
  const owner = web.id
  web.setWindowOpenHandler(() => ({ action: 'deny' }))
  web.on('will-navigate', (event) => event.preventDefault())
  web.on('will-attach-webview', (event) => event.preventDefault())
  isolated.webRequest.onBeforeRequest((details, done) => {
    const url = URL.parse(details.url)
    done({ cancel: web.isDestroyed() || details.webContentsId !== owner || url?.origin !== host.origin })
  })
  isolated.webRequest.onBeforeSendHeaders((details, done) => {
    const url = URL.parse(details.url)
    if (web.isDestroyed() || details.webContentsId !== owner || url?.origin !== host.origin) {
      done({ cancel: true })
      return
    }
    const headers = details.requestHeaders
    if (url.pathname === '/api/v1/system/startup' && details.resourceType === 'xhr') {
      headers['X-ClinicFlow-Launch'] = host.key
    }
    done({ requestHeaders: headers })
  })
  registerReports(window, host)
  return window
}
