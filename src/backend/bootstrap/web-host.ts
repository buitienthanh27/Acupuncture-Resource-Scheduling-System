import { once } from 'node:events'
import { createServer, type ServerOptions } from 'node:https'
import type { RequestListener } from 'node:http'
import type { WebEndpoint } from '../config/web.js'

// Local OC-07 verification only. No IPC or request disconnect controls the server.
export async function startWebHost(
  host: WebEndpoint,
  tls: Required<Pick<ServerOptions, 'cert' | 'key' | 'ca'>>,
  handler: RequestListener
) {
  if (host.kind !== 'HOST' || !tls.cert || !tls.key || !tls.ca) throw new Error('Invalid web host')
  let stopping: Promise<void> | undefined
  const server = createServer(
    {
      key: tls.key,
      cert: tls.cert,
      ca: tls.ca,
      minVersion: 'TLSv1.2',
      requestCert: true,
      rejectUnauthorized: true
    },
    (req, res) => {
      if (stopping) {
        res.writeHead(503).end()
        return
      }
      handler(req, res)
    }
  )
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const addr = server.address()
  if (!addr || typeof addr === 'string') throw new Error('Invalid web listener')
  return {
    port: addr.port,
    get running() {
      return server.listening && !stopping
    },
    close() {
      stopping ??= new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()))
        server.closeAllConnections()
      })
      return stopping
    }
  }
}
