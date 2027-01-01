import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { sandbox } from './demo/database.mjs'
import { demoFixture } from './demo/seed.mjs'
import { seedPositions } from './demo/positions.mjs'
import { sanitize, sampleImage } from './demo/identity-images.mjs'

const db = await sandbox()
try {
  await demoFixture(db).seed(randomUUID())
  await seedPositions(db)
  const c = await db.pool.connect()
  try {
    await c.query('BEGIN')
    const { original, thumbnail } = await sanitize(await sampleImage(), 100000)
    const rows = async (q, args) => (await c.query(q, args)).rows
    const [{ actor }] = await rows("SELECT id AS actor FROM users WHERE username='reception'")
    const [{ station }] = await rows(
      `INSERT INTO workstations(id,fingerprint,recovery_epoch,approved_by,approved_at,expires_at)
      VALUES(uuidv4(),repeat('b',64),$1,$2,now(),now()+interval '2 hours') RETURNING id AS station`,
      [db.epoch, actor]
    )
    await c.query(`INSERT INTO patients(id,internal_code,display_name)
      SELECT uuidv4(),'IMG-'||n,'Mẫu '||n FROM generate_series(1,10000) n`)
    const [{ patient }] = await rows("SELECT id AS patient FROM patients WHERE internal_code='IMG-9999'")
    await c.query(
      `INSERT INTO patient_identity_images(patient_id,version,recovery_epoch,original,thumbnail,expires_at)
      SELECT id,2,$1,$2,$3,now()+CASE WHEN internal_code LIKE '%000' THEN interval '-1 second' ELSE interval '1 day' END
      FROM patients WHERE internal_code LIKE 'IMG-%'`,
      [db.epoch, original, thumbnail]
    )
    await c.query(
      `INSERT INTO patient_image_events(patient_id,version,actor_id,station_id,action)
      SELECT patient_id,least(n,2),$1,$2,CASE n WHEN 1 THEN 'ADD' WHEN 2 THEN 'REPLACE' ELSE 'VIEW' END
      FROM patient_identity_images CROSS JOIN generate_series(1,10) n`,
      [actor, station]
    )
    await c.query('ANALYZE patient_image_events; ANALYZE patient_identity_images')
    const explain = async (q, args) => {
      const plan = (await rows('EXPLAIN (ANALYZE,BUFFERS,WAL,FORMAT JSON) ' + q, args))[0]['QUERY PLAN'][0]
      const p = plan.Plan
      return {
        type: p['Node Type'],
        ms: plan['Execution Time'],
        hits: p['Shared Hit Blocks'],
        reads: p['Shared Read Blocks'],
        wal: p['WAL Bytes']
      }
    }
    const history =
      "SELECT version,action,actor_id,recorded_at,reason FROM patient_image_events WHERE patient_id=$1 AND action IN ('ADD','REPLACE','DELETE') ORDER BY version"
    const expired =
      'SELECT patient_id FROM patient_identity_images WHERE expires_at<=now() ORDER BY expires_at,patient_id LIMIT 100'
    async function sample() {
      const results = [await rows(history, [patient]), await rows(expired)]
      assert.deepEqual(
        results.map((r) => r.length),
        [2, 10]
      )
      const read = await explain(history, [patient]),
        expiry = await explain(expired)
      await c.query('SAVEPOINT cost')
      const write = await explain(
        `INSERT INTO patient_image_events(patient_id,version,actor_id,station_id,action)
        SELECT patient_id,3,$1,$2,'REPLACE' FROM patient_identity_images ORDER BY patient_id LIMIT 1000`,
        [actor, station]
      )
      await c.query('ROLLBACK TO cost')
      return { results, read, expiry, write }
    }
    const footprint = await rows(
      "SELECT pg_relation_size('patient_image_history') AS history,pg_relation_size('patient_images_expiry') AS expiry"
    )
    const { results, ...indexed } = await sample()
    await c.query('DROP INDEX patient_image_history,patient_images_expiry')
    const { results: scan, ...unindexed } = await sample()
    assert.deepEqual(results, scan)
    for (const plan of ['read', 'expiry'])
      assert.ok(indexed[plan].hits + indexed[plan].reads < unindexed[plan].hits + unindexed[plan].reads)
    console.log(JSON.stringify({ footprint, indexed, unindexed }))
  } finally {
    await c.query('ROLLBACK')
    c.release()
  }
} finally {
  await db.close()
}
