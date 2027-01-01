// Only called with the restored, isolated cluster built by oc07-restore-drill.
// No HTTP listener for administration. All credentials are ephemeral test data.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {Client,Pool} from 'pg'
import express from 'express'
import request from 'supertest'
import {PgOrders} from '../../dist/backend/infrastructure/repositories/clinical/orders.js'
import {categoryReview} from '../../dist/backend/domain/clinical/category-review.js'
import {demoFixture} from './seed.mjs'
import {verifyHiddenValues,reopenValues} from './restore-values.mjs'
import {checkBackupImage} from './identity-images.mjs'
import {PgPatientImages} from '../../dist/backend/infrastructure/repositories/clinical/patient-images.js'
import {protectedApi} from '../../dist/backend/bootstrap/container.js'
import {composeWebAccess} from '../../dist/backend/bootstrap/web-access.js'
import {PgUnitOfWork} from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import {PgWorkstationScope} from '../../dist/backend/infrastructure/repositories/identity/workstations.js'
import {PgRecordPeriods} from '../../dist/backend/infrastructure/repositories/identity/record-periods.js'
import {verifyStation} from '../../dist/backend/domain/identity/station.js'
import {secrets} from '../../dist/backend/infrastructure/security/argon.js'

// Leave two separate transactions open when the operator fences the original writer.
// A fresh read-only restart must show the committed receipt, never either partial write.
export async function fenceWriters(options,stop){
  const writers=[new Client(options),new Client(options)]
  try{
    const ended=writers.map(c=>new Promise(resolve=>{
      c.on('error',()=>{})
      c.once('end',resolve)
    }))
    for(const [i,client] of writers.entries()){
      await client.connect()
      await client.query('BEGIN')
      const result=await client.query(`UPDATE workstations SET revoked_by=approved_by,revoked_at=clock_timestamp()
        WHERE fingerprint=$1 AND revoked_at IS NULL`,[(i?'b':'a').repeat(64)])
      assert.equal(result.rowCount,1)
    }
    await stop()
    await Promise.all(ended)
    for(const c of writers)await assert.rejects(c.query('COMMIT'))
  }finally{await Promise.allSettled(writers.map(c=>c.end()))}
}

export function eligible(source,candidate){
  // Never log rows. The entire dataset here is small and synthetic.
  if(JSON.stringify(source)!==JSON.stringify(candidate))throw Error('UNRECONCILED_SOURCE')
}

async function inspect(pool){
  const {rows:[facts]}=await pool.query(`SELECT s.simulation_enabled,s.service_values_enabled,s.allocation_enabled,
    EXISTS(SELECT FROM visit_clinical_reviews r JOIN visits v ON r.visit_id=v.id
      JOIN patients p ON v.patient_id=p.id WHERE r.needs_category AND r.status='OPEN'
      AND r.category IS NULL AND p.internal_code='CF7-01') AS review,
    EXISTS(SELECT FROM course_record_queries q JOIN visits v ON (v.id,v.course_id)=(q.visit_id,q.course_id)
      JOIN treatment_courses c ON c.id=v.course_id JOIN record_period_files f ON f.course_id=c.id
      JOIN record_period_saves r ON r.file_id=f.id WHERE c.status='ACTIVE' AND q.replied_at IS NULL) AS pending,
    (SELECT count(*)::int FROM workstations WHERE revoked_at IS NULL AND recovery_epoch=s.recovery_epoch) AS stations,
    (SELECT count(*)::int FROM service_prices) AS prices,
    (SELECT count(*)::int FROM treatment_session_steps t
      JOIN service_prices p ON p.procedure_id=t.procedure_id AND p.effective @> t.actual_started_at
      WHERE t.status='IN_PROGRESS' AND p.version=1 AND p.amount_vnd=70000) AS applicable
    FROM clinic_operational_state s WHERE s.id=1`)
  assert.deepEqual(facts,{simulation_enabled:false,service_values_enabled:false,allocation_enabled:true,
    review:true,pending:true,stations:2,prices:4,applicable:1})
}

export async function reviewRestored({ options, datasetId, epoch, loginPassword, point, changeGrant, hiddenValues }) {
  const runtime=new Pool({...options,max:3})
  const uow=new PgUnitOfWork(runtime)
  async function assertImageFence(){
    // Observe the restricted database role. Only version and deletion metadata are queried.
    const store=new PgPatientImages(uow.resolve,async()=>null,async()=>null)
    const {rows:[{patient_id:id}]}=await runtime.query('SELECT patient_id FROM patient_identity_images')
    await uow.run(async tx=>{
      assert.equal(await store.load(tx,id,1,'VIEW'),null)
      assert.equal(await store.load(tx,id,1,'THUMBNAIL'),null)
    })
  }
  const origin='https://127.0.0.1:4100'
  const {bindings,installation}=demoFixture({datasetId})
  const local=protectedApi(uow,installation,{...bindings,origin})
  const api=request(express().use('/api/v1',local.router))
  const post=path=>api.post('/api/v1/'+path).set('Origin',origin)
  const login=username=>post('auth/login').send({username,password:loginPassword})
  const newEpoch=randomUUID()
  const archive=new PgRecordPeriods(uow.resolve)
  const devices=new PgWorkstationScope(uow.resolve)
  const orders=new PgOrders(uow.resolve)
  const station=(fingerprint,expected)=>uow.run(async tx=>{
    const d=devices.forTransaction(tx)
    return verifyStation(await d.station(fingerprint,false),fingerprint,expected,await d.now())
  })
  const {administration,events}=composeWebAccess(uow,
    {kind:'HOST',origin,protocol:1,datasetId},bindings)
  try{
    await inspect(runtime)
    await verifyHiddenValues(uow, hiddenValues)
    await checkBackupImage(runtime,true)
    await assertImageFence()
    for(const letter of ['a','b'])await station(letter.repeat(64),epoch)
    const marker={epoch:newEpoch,datasetId,startedAt:Date.now(),point}
    await assert.rejects(local.beginRecovery.execute({...marker,datasetId:randomUUID()}),/CATALOG_UNAVAILABLE/)
    await local.beginRecovery.execute(marker)
    await local.beginRecovery.execute(marker)
    await assert.rejects(uow.run(tx=>archive.reconciledEpochs(tx,newEpoch)),/RECOVERY_REQUIRED/)
    await assertImageFence()
    for(const letter of ['a','b'])await assert.rejects(station(letter.repeat(64),newEpoch),/STATION_NOT_AUTHORIZED/)
    await login('leader').expect(401)
    const owner=await login('owner').expect(200)
    assert.equal(owner.body.recovery,true)
    const headers={Cookie:owner.get('Set-Cookie')[0].split(';')[0],'X-CSRF-Token':owner.body.csrfToken}
    const view=async()=>(await api.get('/api/v1/ops/recovery').set(headers).expect(200)).body
    const write=(action,data)=>post('ops/recovery/'+action).set(headers).send(data)
    const proof=r=>({epoch:newEpoch,version:r.version,reason:'Diễn tập đối chiếu bản phục hồi riêng'})
    const first=await view()
    assert.ok(first.blocked>0)
    const accounts=first.rows.filter(row=>row.category==='USER')
    const doctor=accounts.find(row=>row.value.startsWith('doctor · '))
    assert.ok(doctor && ['CF7-D1','DOCTOR','RECORDS','ENTRY_TIME_READ','PERIOD_LIST','PERIOD_DOWNLOAD'].every(value=>doctor.value.includes(value)))
    const dispatch = accounts.find((row) => row.value.startsWith('dispatch · '))
    assert.ok(dispatch?.value.includes('RESUME_AUTO'))
    console.info('LAN-05-S3 · Owner sees staff link, both positions and scoped grants in the restored review')
    await write('release',proof(first)).expect(409)
    await api.get('/api/v1/ops/status').set(headers).expect(503)
    // Exercise a mismatch and a stale operator confirmation, then verify every live item.
    const item={key:first.rows[0].key,match:false,evidence:'Chưa đối chiếu'}
    await write('reconcile',{...proof(first),item}).expect(200)
    await write('release',proof(first)).expect(409)
    let current=await view()
    for(const row of first.rows){
      await write('reconcile',{...proof(current),item:{key:row.key,match:true,
        evidence:'Đã so nguồn thử và hai bản, không còn chênh lệch tại đích chọn'}}).expect(200)
      current=await view()
    }
    assert.equal(current.blocked, 0)
    // The owner finished the checklist, then the restored grant changed on the isolated copy.
    for (const [account, position, username, permission] of [
      [dispatch, 'DISPATCH', 'dispatch', 'RESUME_AUTO'],
      [doctor, 'RECORDS', 'doctor', 'PERIOD_DOWNLOAD']
    ]) {
      await changeGrant(position, username, permission)
      await write('release', proof(current)).expect(409)
      const changed = await view()
      assert.notEqual(changed.version, current.version)
      assert.equal(changed.blocked, 1)
      assert.deepEqual(
        changed.rows.filter((row) => row.match !== true).map((row) => row.key),
        [account.key]
      )
      const updated = changed.rows.find((row) => row.key === account.key)
      assert.ok(!updated.value.includes(permission))
      if (account === doctor) {
        assert.ok(updated.value.includes('ENTRY_TIME_READ') && updated.value.includes('PERIOD_LIST'))
      }
      await write('release', proof(changed)).expect(409)
      await api.get('/api/v1/ops/status').set(headers).expect(503)
      const checkGrant = { key: account.key, match: true, evidence: 'Đối chiếu lại quyền trên bản thử đã phục hồi' }
      await write('reconcile', { ...proof(current), item: checkGrant }).expect(409)
      await write('reconcile', { ...proof(changed), item: checkGrant }).expect(200)
      current = await view()
      assert.equal(current.blocked, 0)
    }
    await write('release', proof(current)).expect(200)
    console.info('8.10 / 8.18 · dispatch and records grants independently revoked, each invalidated one check. W9 read retained, stale release refused')
    await api.get('/api/v1/auth/me').set(headers).expect(401)
    const {
      rows: [state]
    } = await runtime.query(
      `SELECT recovery_review_required AS blocked,
      recovery_epoch AS epoch,auto_resume_required AS paused,intake_gate_status AS gate,
      (SELECT count(*)::int FROM user_sessions WHERE revoked_at IS NULL) AS sessions,
      (SELECT count(*)::int FROM audit_logs
        WHERE entity_type='recovery' AND entity_id=o.recovery_epoch::text AND action_code='RECOVERY_RELEASED') AS releases,
      (SELECT count(*)::int FROM audit_logs a JOIN users u ON u.id=a.actor_user_id
        WHERE entity_type='recovery' AND entity_id=o.recovery_epoch::text AND action_code='RECOVERY_RELEASED'
        AND u.username='owner' AND u.id=o.recovery_reviewed_by_user_id AND a.after_state->>'version'=$1) AS approvals
      FROM clinic_operational_state o WHERE id=1`,
      [current.version]
    )
    assert.deepEqual(state, {
      blocked: false,
      epoch: newEpoch,
      paused: true,
      gate: 'PAUSED',
      sessions: 0,
      releases: 1,
      approvals: 1
    })
    const lineage=await uow.run(tx=>archive.reconciledEpochs(tx,newEpoch))
    assert.deepEqual(new Set(lineage),new Set([epoch,newEpoch]))
    const {rows:[key]}=await runtime.query('SELECT course_id AS "courseId",patient_id AS "patientId" FROM record_period_files')
    const {rows:[policy]}=await runtime.query(`SELECT version_no AS version,category_review_day AS "reviewDay",
      clinical_limit_mode AS mode FROM scheduling_policies WHERE version_no=1`)
    const origins=await uow.run(tx=>orders.categoryOrigins(tx,key.patientId,key.courseId,point))
    assert.equal(origins.length,1)
    const category={...key,categoryId:origins[0].categoryId}
    const review=categoryReview(category,[{...category,primary:true,confirmedAt:origins[0].confirmedAt}],policy,point)
    assert.equal(review.day,21)
    assert.equal(review.status,'DUE')
    const saved=await uow.run(tx=>archive.history(tx,key,lineage))
    assert.equal(saved.length,1)
    assert.equal(saved[0].confirmed.epoch,epoch)
    for(const letter of ['a','b'])await assert.rejects(station(letter.repeat(64),newEpoch),/STATION_NOT_AUTHORIZED/)
    const fresh=await login('owner').expect(200)
    const token=fresh.get('Set-Cookie')[0].split(';')[0].split('=')[1]
    const fingerprint=secrets.digest(randomUUID())
    await administration.register.execute(secrets.digest(token),fingerprint,Date.now()+3600000)
    await station(fingerprint,newEpoch)
    await reopenValues(uow, hiddenValues, api, fresh.get('Set-Cookie')[0].split(';')[0])
    await checkBackupImage(runtime,true)
    await assertImageFence()
    console.info('8.18 · original and thumbnail cleared, deletion history retained across recovery')
    assert.equal((await runtime.query('SELECT count(*)::int AS n FROM workstations WHERE recovery_epoch=$1',[newEpoch])).rows[0].n,1)
    console.info('8.18 · switches, day-21 review, pending requests, open course, price versions, period metadata, two stale stations denied')
    console.info('8.5 · unverified and stale releases denied, one Owner approval, session rotation, one new station, intake and Auto paused')
  }finally{
    events.close()
    await runtime.end()
  }
}
