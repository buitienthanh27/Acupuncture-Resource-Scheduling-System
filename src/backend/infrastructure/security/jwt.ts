import jwt from 'jsonwebtoken'
import { createHmac, randomBytes, randomUUID } from 'node:crypto'
import type { TokenCodec } from '../../application/ports/browser.js'

// One process serves one clinic. Restart invalidates its browser credentials.
export function jwtCodec(dataset: string, key: Buffer = randomBytes(64)): TokenCodec {
  if (key.length < 32) throw new Error('Invalid signing key length')
  const issuer = 'clinicflow:' + dataset,
    audience = 'clinicflow-browser'
  return {
    issue(s) {
      const exp = Math.floor(Math.min(s.expires, Date.now() + 15 * 60_000) / 1000)
      return {
        expires: exp * 1000,
        token: jwt.sign(
          { sid: s.digest, station: s.fingerprint, exp, ...(s.position === 'MANAGEMENT' && { management: true }) },
          key,
          {
            algorithm: 'HS256',
            issuer,
            audience,
            subject: s.user,
            jwtid: randomUUID()
          }
        )
      }
    },
    verify(value) {
      try {
        const p = jwt.verify(value, key, { algorithms: ['HS256'], issuer, audience, maxAge: '15m' })
        if (
          typeof p === 'string' ||
          typeof p.sub !== 'string' ||
          !p.sub ||
          typeof p.exp !== 'number' ||
          typeof p.sid !== 'string' ||
          !/^[a-f0-9]{64}$/.test(p.sid) ||
          (p.station !== null && typeof p.station !== 'string')
        )
          return null
        return {
          sid: p.sid,
          station: p.station,
          exp: p.exp,
          sub: p.sub,
          ...(p.management === true && { management: true as const })
        }
      } catch {
        return null
      }
    },
    csrf(hash) {
      return createHmac('sha256', key)
        .update('csrf:' + hash)
        .digest('base64url')
    }
  }
}
