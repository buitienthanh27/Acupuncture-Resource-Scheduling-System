import { describe, it, expect } from 'vitest'
import type {
  PatientImages,
  ImageAccess,
  ImageHistory
} from '../../src/backend/application/ports/clinical/patient-images.js'
import { patientImages } from '../../src/backend/application/use-cases/patients/patient-images.js'
import type { TransactionContext as Tx } from '../../src/backend/domain/shared/transaction-context.js'

const target = { patientId: 'P01', patientVersion: 4 }
const add = { ...target, action: 'ADD', bytes: Uint8Array.of(12, 13), imageVersion: 0 } as const
const replace = { ...add, action: 'REPLACE', imageVersion: 1, bytes: Uint8Array.of(44) } as const
const current = { ...target, imageVersion: 1 }
const del = { ...current, action: 'DELETE', reason: 'Gắn nhầm' } as const

function fixture() {
  const tx = {} as Tx
  const a: ImageAccess = {
    accountId: 'R1',
    stationId: 'S1',
    ...target,
    position: 'RECEPTION',
    grants: ['ADD'],
    policy: { maxBytes: 3, retainUntil: 120 },
    now: 10
  }
  const state = {
    version: 0,
    image: null as Parameters<PatientImages['write']>[3],
    loads: 0,
    fail: false,
    conflict: false,
    wrongSource: false,
    events: [] as Parameters<PatientImages['log']>[1][]
  }
  const repo: PatientImages = {
    async authorize(t, session) {
      expect(t).toBe(tx)
      return session === 'live' ? a : null
    },
    async lock(t, id) {
      expect(t).toBe(tx)
      expect(id).toBe(a.patientId)
      return { version: state.version, expiresAt: state.image?.expiresAt ?? null }
    },
    async load(t, id, version, size) {
      expect(t).toBe(tx)
      state.loads++
      return {
        patientId: state.wrongSource ? 'other' : id,
        version,
        size,
        bytes: size === 'VIEW' ? state.image!.original : state.image!.thumbnail
      }
    },
    async sanitize(bytes) {
      return bytes[0] === 0 ? null : { original: bytes.slice(), thumbnail: Uint8Array.of(7) }
    },
    async write(t, id, previous, value) {
      expect(t).toBe(tx)
      expect(id).toBe(a.patientId)
      if (previous !== state.version || state.conflict) return false
      state.image = value
      state.version++
      return true
    },
    async history() {
      return state.events
        .filter((e) => ['ADD', 'REPLACE', 'DELETE'].includes(e.action))
        .map((e) => ({ ...e, patientId: state.wrongSource ? 'other' : e.patientId, bytes: [123] })) as ImageHistory[]
    },
    async log(t, e) {
      expect(t).toBe(tx)
      if (state.fail) throw Error('AUDIT_FAILED')
      state.events.push(e)
    }
  }
  const api = patientImages(
    {
      async run(work) {
        const before = structuredClone(state)
        try {
          return await work(tx)
        } catch (e) {
          Object.assign(state, before, { loads: state.loads })
          throw e
        }
      }
    },
    repo
  )
  return { a, state, api, repo }
}
describe('POS-17 optional identity image, isolated policy and fake renditions', () => {
  it('rolls back if retention is shortened during conversion or a read grant is withdrawn mid-request', async () => {
    const { a, state, api, repo } = fixture()
    const convert = repo.sanitize
    repo.sanitize = async (bytes, limit) => {
      a.policy!.retainUntil = 80
      return convert(bytes, limit)
    }
    await expect(api.change('live', add)).rejects.toThrow('FORBIDDEN')
    expect(state.image).toBeNull()
    expect(state.events).toEqual([])
    repo.sanitize = convert
    await api.change('live', add)
    a.grants = ['VIEW', 'FULL_NUMBER']
    const load = repo.load
    repo.load = async (...args) => {
      a.grants = ['VIEW']
      return load(...args)
    }
    await expect(api.read('live', current, 'THUMBNAIL')).rejects.toThrow('FORBIDDEN')
    expect(state.events.map((e) => e.action)).toEqual(['ADD'])
  })
  it('defaults to no capture when processing is not configured or target, session, position or version changed', async () => {
    const { a, state, api } = fixture()
    await expect(api.change('expired', add)).rejects.toThrow('FORBIDDEN')
    await expect(api.change('live', { ...add, patientId: 'P02' })).rejects.toThrow('FORBIDDEN')
    await expect(api.change('live', { ...add, patientVersion: 3 })).rejects.toThrow('STALE_REVISION')
    a.position = 'DOCTOR'
    await expect(api.change('live', add)).rejects.toThrow('FORBIDDEN')
    a.position = 'RECEPTION'
    a.policy = null
    await expect(api.change('live', add)).rejects.toThrow('FORBIDDEN')
    expect(state.events).toEqual([])
    expect(state.version).toBe(0)
  })
  it.each(['VIEW', 'THUMBNAIL'] as const)(
    'requires separate read and full number grants for %s on every read',
    async (size) => {
      const { a, api, state } = fixture()
      expect(await api.change('live', add)).toEqual({ version: 1 })
      for (const grants of [['ADD'], ['VIEW'], ['FULL_NUMBER'], ['HISTORY'], ['DELETE', 'REPLACE']] as const) {
        a.grants = grants
        await expect(api.read('live', current, size)).rejects.toThrow('FORBIDDEN')
      }
      expect(state.loads).toBe(0)
      a.grants = ['VIEW', 'FULL_NUMBER']
      expect(await api.read('live', current, size)).toEqual(size === 'VIEW' ? add.bytes : Uint8Array.of(7))
      await expect(api.history('live', target)).rejects.toThrow('FORBIDDEN')
      state.wrongSource = true
      await expect(api.read('live', current, size)).rejects.toThrow('STALE_REVISION')
      state.wrongSource = false
      a.now = 120
      a.policy = { retainUntil: 150, maxBytes: 3 }
      await expect(api.read('live', current, size)).rejects.toThrow('STALE_REVISION')
      a.grants = ['FULL_NUMBER']
      await expect(api.read('live', current, size)).rejects.toThrow('FORBIDDEN')
    }
  )
  it('protects replacement, deletion, history and tombstone versions independently', async () => {
    const { a, api, state } = fixture()
    await expect(api.change('live', { ...add, bytes: Uint8Array.of(0) })).rejects.toThrow('INVALID_DATA')
    await expect(api.change('live', { ...add, bytes: new Uint8Array(4) })).rejects.toThrow('INVALID_DATA')
    await api.change('live', add)
    await expect(api.change('live', add)).rejects.toThrow('STALE_REVISION')
    await expect(api.change('live', { ...add, imageVersion: 1 })).rejects.toThrow('STALE_REVISION')
    await expect(api.change('live', replace)).rejects.toThrow('FORBIDDEN')
    await expect(api.change('live', del)).rejects.toThrow('FORBIDDEN')
    a.grants = ['REPLACE']
    expect(await api.change('live', replace)).toEqual({ version: 2 })
    expect(state.image?.original).toEqual(replace.bytes)
    a.grants = ['DELETE']
    await expect(api.change('live', del)).rejects.toThrow('STALE_REVISION')
    await expect(api.change('live', { ...del, imageVersion: 2, reason: '  ' })).rejects.toThrow('REASON_REQUIRED')
    await api.change('live', { ...del, imageVersion: 2 })
    expect(state.image).toBeNull()
    expect(state.events.map((e) => [e.action, e.version, e.reason])).toEqual([
      ['ADD', 1, null],
      ['REPLACE', 2, null],
      ['DELETE', 3, 'Gắn nhầm']
    ])
    expect(JSON.stringify(state.events)).not.toMatch(/original|bytes|thumbnail|nationalId/)
    a.grants = ['VIEW', 'FULL_NUMBER']
    await expect(api.read('live', { ...current, imageVersion: 3 }, 'THUMBNAIL')).rejects.toThrow('STALE_REVISION')
    a.grants = ['HISTORY']
    const history = await api.history('live', target)
    expect(history).toHaveLength(3)
    expect(history[0]).toEqual({ version: 1, action: 'ADD', actor: 'R1', at: 10, reason: null })
    state.wrongSource = true
    await expect(api.history('live', target)).rejects.toThrow('STALE_REVISION')
    expect(a.patientVersion).toBe(4)
    a.grants = ['ADD']
    await expect(api.change('live', add)).rejects.toThrow('STALE_REVISION')
    expect(await api.change('live', { ...add, imageVersion: 3 })).toEqual({ version: 4 })
  })
  it('fails atomically on a competing write or an audit failure', async () => {
    const { api, state } = fixture()
    state.conflict = true
    await expect(api.change('live', add)).rejects.toThrow('STALE_REVISION')
    state.conflict = false
    state.fail = true
    await expect(api.change('live', add)).rejects.toThrow('AUDIT_FAILED')
    expect(state.version).toBe(0)
    expect(state.image).toBeNull()
    expect(state.events).toEqual([])
  })
})
