import assert from 'node:assert/strict'
import {demoFixture} from './demo/seed.mjs'
import {sandbox} from './demo/database.mjs'
import {seedPositions} from './demo/positions.mjs'
import {prepareBook} from './demo/book-draft.mjs'
import {PgOrders} from '../dist/backend/infrastructure/repositories/clinical/orders.js'

// No customer schema. Only this disposable schema receives the synthetic historical versions.
const fixture=await sandbox()
try{
  await demoFixture(fixture).seed(crypto.randomUUID())
  await seedPositions(fixture)
  const db=fixture.pool
  const {rows:[subject]}=await db.query(`SELECT v.id,v.patient_id,v.course_id FROM visits v
    JOIN patients p ON p.id=v.patient_id WHERE p.internal_code='CF7-01'`)
  await prepareBook(fixture,subject.id)
  const {rows:[order]}=await db.query(`SELECT o.id FROM treatment_orders o
    JOIN visits v ON v.id=o.visit_id WHERE v.course_id=$1 AND v.status='COMPLETED'`,[subject.course_id])
  const now=Date.now()
  const origins=client=>new PgOrders(()=>client).categoryOrigins(null,subject.patient_id,subject.course_id,now)
  const expected=await origins(db)
  assert.ok(expected[0].confirmedAt)
  const explain=async(label,client,run)=>{
    const probe={query:async(sql,values)=>{
      const plan=(await client.query('EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) '+sql,values)).rows[0]['QUERY PLAN'][0]
      console.log(label,plan.Plan['Shared Hit Blocks'],plan.Plan['Shared Read Blocks'],plan['Execution Time'],
        JSON.stringify(plan).match(/"Index Name":"[^"]+"/g),plan.Triggers)
      return {rows:[]}
    }}
    await run(probe)
  }
  const revise=client=>client.query(`UPDATE treatment_orders SET version=version+1,amended_at=now(),
    confirmed_by_user_id=(SELECT id FROM users WHERE username='doctor2') WHERE id=$1`,[order.id])
  await explain('initial read',db,origins)
  await revise(db)
  assert.deepEqual(await origins(db),expected)
  // Additional histories are synthetic, concentrated on another order. 50,000 total snapshots.
  await db.query(`INSERT INTO treatment_order_revisions(order_id,version,visit_id,course_id,patient_id,signer_id,
    diagnosis_id,diagnosis_snapshot,ordered_items,concurrent_pairs,clinical_review)
    SELECT o.id,n,v.id,v.course_id,v.patient_id,o.confirmed_by_user_id,v.patient_diagnosis_id,
      v.diagnosis_snapshot,o.ordered_items,o.concurrent_pairs,o.clinical_review
    FROM (SELECT * FROM treatment_orders WHERE id<>$1 LIMIT 1) o JOIN visits v ON v.id=o.visit_id
    CROSS JOIN generate_series(1,49999) n`,[order.id])
  await db.query('ANALYZE treatment_order_revisions')
  assert.equal((await db.query('SELECT count(*) FROM treatment_order_revisions')).rows[0].count,'50000')
  await explain('after 50k',db,origins)
  assert.deepEqual(await origins(db),expected)
  const client=await db.connect()
  try{
    await client.query('BEGIN')
    await explain('revision',client,revise)
    await client.query('ROLLBACK')
  }finally{client.release()}
  console.log((await db.query("SELECT pg_table_size('treatment_order_revisions') data,pg_indexes_size('treatment_order_revisions') indexes")).rows)
}finally{await fixture.close()}
