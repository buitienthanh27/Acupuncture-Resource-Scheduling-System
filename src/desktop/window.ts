import { BrowserWindow, session } from 'electron'
import { randomUUID, X509Certificate } from 'node:crypto'
import type { Host } from './host.js'

export function createWindow(host: Pick<Host, 'origin' | 'fingerprint' | 'key'>) {
  const isolated = session.fromPartition('clinicflow-' + randomUUID(), { cache: false })
  isolated.setPermissionRequestHandler((_web, _permission, callback) => callback(false))
  isolated.setPermissionCheckHandler(() => false)
  isolated.setCertificateVerifyProc((request, done) => {
    try {
      const pin = new X509Certificate(request.certificate.data).fingerprint256
      done(request.hostname === '127.0.0.1' && pin === host.fingerprint ? 0 : -2)
    } catch { done(-2) }
  })
  const window = new BrowserWindow({
    show: false, width: 1440, height: 900, autoHideMenuBar: true,
    webPreferences: {
      session: isolated, sandbox: true, contextIsolation: true, nodeIntegration: false,
      webSecurity: true, devTools: false,
    },
  })
  const web = window.webContents
  const owner = web.id
  web.setWindowOpenHandler(() => ({ action: 'deny' }))
  web.on('will-navigate', event => event.preventDefault())
  web.on('will-attach-webview', event => event.preventDefault())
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
  return window
}
