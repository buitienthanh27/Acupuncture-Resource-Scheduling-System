import { createServer } from 'node:http'
import { createServer as https } from 'node:https'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { X509Certificate } from 'node:crypto'
import type { Settings } from '../config/settings.js'
import { createApp } from './app.js'
import { createAppContainer } from './container.js'

export async function startHost(config: Settings, launch?: { key: string; unclean: boolean }) {
  const container = createAppContainer(config, launch)
  const app = createApp(container.health, {
    spaOrigin: config.spaOrigin,
    assets: fileURLToPath(new URL('../../frontend/', import.meta.url)),
    onError: () => container.logger.error('Request failed'),
  })
  let fingerprint: string | undefined
  async function secureServer() {
    const { generate } = await import('selfsigned')
    const pair = await generate([{ name: 'commonName', value: '127.0.0.1' }], {
      keySize: 2048, algorithm: 'sha256',
      extensions: [{ name: 'subjectAltName', altNames: [{ type: 7, ip: '127.0.0.1' }] }],
    })
    fingerprint = new X509Certificate(pair.cert).fingerprint256
    return https({ cert: pair.cert, key: pair.private }, app)
  }
  const server = launch ? await secureServer() : createServer(app)
  try {
    server.listen(launch ? 0 : config.port, '127.0.0.1')
    await once(server, 'listening')
  } catch (error) {
    await container.close()
    throw error
  }
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Missing listener')
  let closing: Promise<void> | undefined
  return {
    port: address.port, fingerprint,
    close() {
      return closing ??= (async () => {
        container.health.startup.cancel()
        const timer = setTimeout(() => server.closeAllConnections(), 3500)
        try { await new Promise<void>(resolve => server.close(() => resolve())) }
        finally { clearTimeout(timer); await container.close() }
      })()
    },
  }
}
