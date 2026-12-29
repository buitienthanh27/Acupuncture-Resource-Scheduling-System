import { randomBytes, randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { describe, it, expect } from 'vitest'
import { jwtCodec } from '../../src/backend/infrastructure/security/jwt.js'

describe('LAN-03-S9 JWT browser boundary', () => {
  const key = randomBytes(64)
  const codec = jwtCodec('test', key)
  const payload = {
    sid: randomBytes(32).toString('hex'),
    station: null,
    sub: randomUUID(),
    aud: 'clinicflow-browser',
    iss: 'clinicflow:test',
    exp: Math.floor(Date.now() / 1000) + 120
  }
  it('matches the station, user, session and expiration of a verified JWT', () => {
    expect(codec.verify(jwt.sign(payload, key))).toMatchObject({
      sid: payload.sid,
      sub: payload.sub,
      station: null,
      exp: payload.exp
    })
  })
  it('rejects a different key or algorithm', () => {
    expect(codec.verify(jwt.sign(payload, randomBytes(64)))).toBeNull()
    expect(codec.verify(jwt.sign(payload, key, { algorithm: 'HS512' }))).toBeNull()
  })
  it.each([{ iss: 'another-clinic' }, { aud: 'other-service' }, { sub: '' }, { sid: 'unknown' }, { exp: 1 }])(
    'denies invalid claims %j',
    (change) => {
      expect(codec.verify(jwt.sign({ ...payload, ...change }, key))).toBeNull()
    }
  )
})
