import { session } from 'electron'
import { randomUUID, X509Certificate } from 'node:crypto'
import type { Host } from './host.js'

export function isolatedSession(host: Pick<Host, 'fingerprint'>) {
  const isolated = session.fromPartition('clinicflow-' + randomUUID(), { cache: false })
  isolated.setPermissionRequestHandler((_web, _permission, callback) => callback(false))
  isolated.setPermissionCheckHandler(() => false)
  isolated.setCertificateVerifyProc((request, done) => {
    try {
      const pin = new X509Certificate(request.certificate.data).fingerprint256
      done(request.hostname === '127.0.0.1' && pin === host.fingerprint ? 0 : -2)
    } catch {
      done(-2)
    }
  })
  return isolated
}
