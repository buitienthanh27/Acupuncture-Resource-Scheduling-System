import { DomainError } from '../shared/domain-error.js'

export interface Endpoint {
  kind: 'HOST' | 'STATION'
  origin: string
  datasetId: string
  protocol: number
}

export function verifyDestination(expected: Endpoint, server: Endpoint) {
  if (
    expected.kind !== 'STATION' ||
    server.kind !== 'HOST' ||
    expected.origin !== server.origin ||
    expected.datasetId !== server.datasetId
  )
    throw new DomainError('WRONG_CLINIC')
  if (expected.protocol !== server.protocol) throw new DomainError('INCOMPATIBLE_PROTOCOL')
}

// The fingerprint is the SHA-256 of the leaf certificate as lowercase hex.
// The network adapter obtains it from an authenticated TLS socket only.
export interface Station {
  id: string
  fingerprint: string
  epoch: string
  approvedAt: number
  approvedBy: string
  expires: number
  revokedAt: number | null
  revokedBy: string | null
}

export function approveStation(
  id: string,
  fingerprint: string,
  expires: number,
  owner: string,
  epoch: string,
  now: number
): Station {
  if (
    !id ||
    !owner ||
    !epoch ||
    !/^[a-f0-9]{64}$/.test(fingerprint) ||
    !Number.isSafeInteger(expires) ||
    expires <= now
  )
    throw new DomainError('INVALID_STATION')
  return { id, fingerprint, expires, epoch, approvedBy: owner, approvedAt: now, revokedAt: null, revokedBy: null }
}

export function verifyStation(station: Station | null, fingerprint: string, epoch: string, now: number) {
  if (
    !station ||
    station.epoch !== epoch ||
    station.fingerprint !== fingerprint ||
    station.revokedAt !== null ||
    station.approvedAt > now ||
    now >= station.expires
  ) {
    throw new DomainError('STATION_NOT_AUTHORIZED')
  }
  return station
}

export function revokeStation(station: Station, owner: string, now: number): Station {
  if (!owner || station.revokedAt !== null || now < station.approvedAt) throw new DomainError('INVALID_STATION')
  return { ...station, revokedAt: now, revokedBy: owner }
}
