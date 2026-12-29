import { expect, it } from 'vitest'
import { auth, db, id, post, runtime } from './clinic-api.js'
import { board, reserve } from './execution-fixture.js'

it('EXE-02 both commands waiting on patient lock serialize contact vs release-unused; exactly one can commit', async () => {
  const { command, sessionId, visit, bed, bedId } = await reserve()
  const data = (
    await runtime.query(
      `SELECT v.patient_id AS "patientId",v.course_id AS "courseId",v.version,c.version AS "courseVersion"
    FROM visits v JOIN treatment_courses c ON c.id=v.course_id WHERE v.id=$1`,
      [visit]
    )
  ).rows[0]
  const { configVersion } = await board()
  const provider = await runtime.connect()
  try {
    await provider.query('BEGIN')
    await provider.query('SELECT id FROM patients WHERE id=$1 FOR UPDATE', [data.patientId])
    const contact = command(bed + 'contact', 1).then((r) => r.status)
    const release = auth(post('/visits/' + visit + '/release-unused'))
      .set('Idempotency-Key', id())
      .send({
        expectedConfigVersion: configVersion,
        expectedRecoveryEpoch: db.epoch,
        reason: 'Test',
        data: { ...data, sessionId, bedId, unused: true, action: 'CANCEL' }
      })
      .then((r) => r.status)
    await expect
      .poll(
        async () =>
          (
            await provider.query(`SELECT EXISTS(SELECT FROM pg_locks
      WHERE pg_backend_pid()=ANY(pg_blocking_pids(pid))) AS waiting`)
          ).rows[0].waiting,
        { timeout: 3000 }
      )
      .toBe(true)
    await provider.query('COMMIT')
    const result = await Promise.all([contact, release])
    expect(result.sort()).toEqual([200, 409])
    const row = (
      await runtime.query(
        `SELECT s.status,r.status AS hold,r.bed_contact_at IS NOT NULL AS used
      FROM treatment_sessions s JOIN resource_reservations r ON r.session_id=s.id
      WHERE s.id=$1 AND resource_kind='BED' AND reservation_phase='ACTUAL'`,
        [sessionId]
      )
    ).rows[0]
    expect(row).toEqual(
      (await contact) === 200
        ? { status: 'RESERVED', hold: 'ACTIVE', used: true }
        : { status: 'CANCELLED', hold: 'RELEASED', used: false }
    )
  } finally {
    provider.release(true)
  }
}, 18000)
