import { ResourcePorts } from '../../src/backend/application/use-cases/resources/read-catalog.js'
import { vi, afterEach } from 'vitest'
import { api, auth, db, id, post, runtime } from './clinic-api.js'
import { prepare } from './scheduling-fixture.js'

let offset = 0
function simulateTime() {
  const current = ResourcePorts.prototype.current
  vi.spyOn(ResourcePorts.prototype, 'current').mockImplementation(async function (this: ResourcePorts, tx, lock) {
    const state = await current.call(this, tx, lock)
    return { ...state, now: state.now + offset }
  })
}
afterEach(() => {
  offset = 0
  vi.restoreAllMocks()
})
const board = async () => (await auth(api.get('/api/v1/dispatch/board')).expect(200)).body.value
async function reserve(pkg?: string) {
  const visit = await prepare(pkg)
  const r = (await auth(post('/dispatch/evaluate')).send({}).expect(200)).body.value
  const envelope = { expectedConfigVersion: r.configVersion, expectedRecoveryEpoch: db.epoch, reason: 'Thử tại quầy' }
  const data = { ...r.proposal, signature: r.signature, source: 'RECOMMENDED_APPROVED' }
  const saved = await auth(post('/dispatch/commit'))
    .set('Idempotency-Key', id())
    .send({ ...envelope, data })
    .expect(200)
  const { sessionId, bedId } = saved.body.value.assigned[0]
  const command = (path: string, version: number, fields: object = {}, key = id(), who = auth) =>
    who(post('/sessions/' + sessionId + '/' + path))
      .set('Idempotency-Key', key)
      .send({ ...envelope, data: { visitId: visit, bedId, expectedSessionVersion: version, ...fields } })
  const segment = (
    await runtime.query("SELECT id FROM resource_reservations WHERE session_id=$1 AND reservation_phase='ACTUAL'", [
      sessionId
    ])
  ).rows[0].id
  const bed = 'bed-segments/' + segment + '/'
  const steps = (
    await runtime.query('SELECT id FROM treatment_session_steps WHERE session_id=$1 ORDER BY sequence_no', [sessionId])
  ).rows.map((x) => 'steps/' + x.id + '/')
  return { visit, sessionId, bedId, bed, command, segment, steps }
}

export { board, reserve, simulateTime }
export function advance(minutes: number) {
  offset += minutes * 60000
}
