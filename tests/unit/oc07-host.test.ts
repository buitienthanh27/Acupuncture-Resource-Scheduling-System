import { expect, it } from 'vitest'
import { webEndpoint } from '../../src/backend/config/web.js'
import { startWebHost } from '../../src/backend/bootstrap/web-host.js'
import {
  verifyDestination,
  approveStation,
  verifyStation,
  revokeStation
} from '../../src/backend/domain/identity/station.js'
import { call, certificates, hostConfig } from '../web-certificates.js'

it('LAN-02-S2 LAN-05-S4 rejects a wrong site, origin or build before credentials', () => {
  const server = webEndpoint(hostConfig)
  const expected = webEndpoint({ ...hostConfig, kind: 'STATION' })
  verifyDestination(expected, server)
  expect(() => verifyDestination(expected, { ...server, datasetId: 'other' })).toThrow('WRONG_CLINIC')
  expect(() => verifyDestination(expected, { ...server, origin: 'https://other.test' })).toThrow('WRONG_CLINIC')
  expect(() => verifyDestination(expected, { ...server, protocol: 2 })).toThrow('INCOMPATIBLE_PROTOCOL')
  for (const change of [
    { protocol: 0 },
    { kind: 'other' },
    { origin: 'http://clinic.test' },
    { origin: 'https://clinic.test/x' }
  ]) {
    expect(() => webEndpoint({ ...hostConfig, ...change })).toThrow()
  }
})

it('LAN-02-S1/S3 requires an active registration for the verified device and recovery epoch', () => {
  const fp = 'a'.repeat(64)
  const station = approveStation('A', fp, 100, 'owner', 'epoch', 1)
  expect(verifyStation(station, fp, 'epoch', 99)).toMatchObject({ approvedBy: 'owner', approvedAt: 1 })
  expect(() => approveStation('B', fp, 50, 'owner', 'epoch', 50)).toThrow('INVALID_STATION')
  for (const invalid of [
    null,
    { ...station, fingerprint: 'b'.repeat(64) },
    { ...station, epoch: 'old' },
    revokeStation(station, 'owner', 66),
    { ...station, expires: 99 }
  ]) {
    expect(() => verifyStation(invalid, fp, 'epoch', 99)).toThrow('STATION_NOT_AUTHORIZED')
  }
})

it('LAN-01-S2 independent HTTPS host survives tab closures and rejects an unauthenticated peer', async () => {
  const tls = await certificates()
  let hits = 0
  const host = await startWebHost(hostConfig, tls.server, (_req, res) => {
    res.end(String(++hits))
  })
  try {
    await expect(call(host.port, { ca: tls.a.ca }, '/')).rejects.toThrow()
    expect((await call(host.port, tls.a, '/')).text).toBe('1')
    expect(host.running).toBe(true)
    expect((await call(host.port, tls.b, '/')).text).toBe('2')
  } finally {
    await Promise.all([host.close(), host.close()])
  }
  expect(host.running).toBe(false)
}, 20000)
