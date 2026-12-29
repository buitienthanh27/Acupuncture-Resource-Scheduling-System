import { once } from 'node:events'
import { createServer, type ServerOptions } from 'node:https'
import type { RequestListener } from 'node:http'
import type { WebEndpoint } from '../config/web.js'

// Always loopback. A TCP relay may forward the original TLS stream for UAT.
export async function startWebHost(
  host: WebEndpoint,
  tls: Required<Pick<ServerOptions, 'cert' | 'key' | 'ca'>>,
  handler: RequestListener,
  port = 0
) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid listener port')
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
  server.listen(port, '127.0.0.1')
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
