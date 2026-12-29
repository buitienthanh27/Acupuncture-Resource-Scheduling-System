import { generate } from 'selfsigned'
import { X509Certificate } from 'node:crypto'
import { request } from 'node:https'
import type { IncomingHttpHeaders } from 'node:http'

export const hostConfig = {
  kind: 'HOST' as const,
  origin: 'https://clinic.test',
  protocol: 1,
  datasetId: '40b065eb-b5c1-4743-9c02-f41acfec17f1'
}

export async function certificates() {
  const common = (value: string) => [{ name: 'commonName', value }]
  const issuer = await generate(common('Test CA'), {
    algorithm: 'sha256',
    extensions: [
      { name: 'basicConstraints', cA: true, critical: true },
      { name: 'keyUsage', keyCertSign: true, critical: true }
    ]
  })
  const issue = async (name: string, expired = false) => {
    const pair = await generate(common(name), {
      algorithm: 'sha256',
      ...(expired
        ? { notBeforeDate: new Date(Date.now() - 172800000), notAfterDate: new Date(Date.now() - 86400000) }
        : {}),
      ca: { key: issuer.private, cert: issuer.cert },
      extensions: [
        { name: 'basicConstraints', cA: false },
        { name: 'keyUsage', digitalSignature: true, keyEncipherment: true },
        { name: 'subjectAltName', altNames: [{ type: 2, value: name }] }
      ]
    })
    return {
      cert: pair.cert,
      key: pair.private,
      ca: issuer.cert,
      fingerprint: new X509Certificate(pair.cert).fingerprint256.replaceAll(':', '').toLowerCase()
    }
  }
  const [server, a, b] = await Promise.all([issue('clinic.test'), issue('a.test'), issue('b.test')])
  return { server, a, b, issue }
}

export function call(
  port: number,
  tls: { ca: string; key?: string; cert?: string },
  path: string,
  headers: Record<string, string> = {},
  body?: object
) {
  return new Promise<{ status: number; headers: IncomingHttpHeaders; text: string }>((resolve, reject) => {
    const req = request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        agent: false,
        servername: 'clinic.test',
        key: tls.key,
        cert: tls.cert,
        ca: tls.ca,
        method: body ? 'POST' : 'GET',
        headers: { Host: 'clinic.test', Origin: hostConfig.origin, 'Content-Type': 'application/json', ...headers }
      },
      (res) => {
        let text = ''
        res.setEncoding('utf8')
        res.on('data', (chunk) => {
          text += chunk
        })
        res.on('error', reject)
        res.on('end', () => resolve({ status: res.statusCode!, headers: res.headers, text }))
      }
    )
    req.on('error', reject)
    req.end(body && JSON.stringify(body))
  })
}
