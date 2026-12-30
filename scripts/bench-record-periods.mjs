import { randomUUID, createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { sandbox } from './demo/database.mjs'
import { demoFixture } from './demo/seed.mjs'
import { seedPositions } from './demo/positions.mjs'
import { PgRecordPeriods } from '../dist/backend/infrastructure/repositories/identity/record-periods.js'

const fixture = await sandbox()
try {
  await demoFixture(fixture).seed(randomUUID())
  await seedPositions(fixture)
  const db = fixture.pool
  const schema = (await db.query('SELECT current_schema() AS name')).rows[0].name
  assert.match(schema, /^cf_demo_[0-9a-f]{32}$/)
  assert.equal(fixture.role, 'runtime_' + schema)
  const {
    rows: [{ actor, version, days, basis }]
  } = await db.query(`SELECT u.id AS actor,p.version,p.days,p.basis
    FROM users u CROSS JOIN record_period_policy_versions p WHERE u.username='records' ORDER BY p.version DESC LIMIT 1`)
  const bytes = Buffer.alloc(512, 1)
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  await db.query(
    `WITH people AS (
    INSERT INTO patients(id,internal_code,display_name) SELECT uuidv4(),'BENCH-'||n,'Mẫu'
      FROM generate_series(1,5000) n RETURNING id
    ), courses AS (
      INSERT INTO treatment_courses(id,patient_id,course_no,default_package_id,total_sessions,status,started_at)
      SELECT uuidv4(),p.id,1,g.id,70,'ACTIVE','2024-01-01' FROM people p CROSS JOIN service_packages g
      WHERE g.code='PKG_M' RETURNING id,patient_id
    ), files AS (
      INSERT INTO record_period_files(id,actor_id,session_id,request_id,recovery_epoch,patient_id,course_id,start_day,end_day,
        status,policy_version,board_revision,content_id,sha256,payload)
      SELECT uuidv4(),$1,uuidv4(),uuidv4(),$2,c.patient_id,c.id,'2024-01-01'::date+n*7,'2024-01-07'::date+n*7,
        'DUE',$3,n,$4,$4,$5 FROM courses c CROSS JOIN generate_series(0,9) n RETURNING id,board_revision
    ) INSERT INTO record_period_saves(file_id) SELECT id FROM files WHERE board_revision%2=0`,
    [actor, fixture.epoch, version, sha256, bytes]
  )
  await db.query('ANALYZE record_period_files; ANALYZE record_period_saves')
  const {
    rows: [key]
  } = await db.query('SELECT patient_id AS "patientId",course_id AS "courseId" FROM record_period_files LIMIT 1')
  const repo = new PgRecordPeriods(() => db)
  const history = () => repo.history(null, key, [fixture.epoch])
  const expected = await history()
  assert.equal(expected.length, 10)
  assert.equal(expected.filter((row) => row.confirmed).length, 5)
  assert.equal((await db.query('SELECT count(*)::int AS n FROM record_period_files')).rows[0].n, 50000)
  const entry = {
    ...expected[0].latest,
    requestId: randomUUID(),
    actor,
    sessionId: randomUUID(),
    id: randomUUID(),
    bytes,
    sha256,
    saved: false,
    policy: { version, days, basis }
  }
  const first = expected[0].latest
  const viewer = { actor, epoch: fixture.epoch, sessionId: first.sessionId }
  const scoped = await repo.history(null, key, [fixture.epoch], viewer)
  assert.deepEqual(
    scoped.filter((row) => row.own).map((row) => row.own.id),
    [first.id]
  )
  assert.ok(expected.every((row) => !row.own))
  const client = await db.connect()
  try {
    const profile = async (name, mode, action) => {
      await client.query('BEGIN')
      try {
        const store = new PgRecordPeriods(() => ({
          async query(sql, params) {
            const result = await client.query('EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) ' + sql, params)
            const data = result.rows[0]['QUERY PLAN'][0]
            console.log(
              name,
              data['Execution Time'],
              data.Plan['Shared Hit Blocks'],
              data.Plan['Shared Read Blocks'],
              JSON.stringify(data.Plan).match(/"Index Name":"[^"]+"/g)
            )
            // EXPLAIN ANALYZE returns a plan. Fetch the actual rows for reads only.
            // Repeating INSERT here would execute the same write twice.
            if (mode === 'read') return client.query(sql, params)
            return { rows: [], rowCount: 1 }
          }
        }))
        return await action(store)
      } finally {
        await client.query('ROLLBACK')
      }
    }
    console.log(
      'index bytes',
      (await client.query("SELECT pg_relation_size('record_period_by_course') AS bytes")).rows[0].bytes
    )
    for (const label of ['indexed', 'baseline']) {
      if (label === 'baseline') await client.query('DROP INDEX ' + schema + '.record_period_by_course')
      const epochs = await profile(label + ' lineage', 'read', (r) => r.reconciledEpochs(null, fixture.epoch))
      assert.deepEqual(epochs, [fixture.epoch])
      const rows = await profile(label + ' list', 'read', (r) => r.history(null, key, epochs))
      assert.deepEqual(rows, expected)
      const own = await profile(label + ' session', 'read', (r) => r.history(null, key, epochs, viewer))
      assert.deepEqual(own, scoped)
      await profile(label + ' write', 'write', (r) => r.insert(null, entry))
      assert.deepEqual(await history(), expected)
    }
  } finally {
    client.release()
  }
} finally {
  await fixture.close()
}
