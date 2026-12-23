import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { Pool } from 'pg'
import { PgUnitOfWork } from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import { secrets } from '../../dist/backend/infrastructure/security/argon.js'
import { composeWebAccess } from '../../dist/backend/bootstrap/web-access.js'

// Only used after sandbox() has checked the database and created its disposable schema.
export async function seedPositions(db) {
  const client=await db.pool.connect()
  try {
    await client.query('BEGIN')
    await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)",[db.role])
    for (const migration of ['060_workstations','061_web_configuration','062_visit_assignments','063_browser_access','064_system_admin']) {
      await client.query(await readFile('src/backend/infrastructure/database/migrations/'+migration+'.sql','utf8'))
    }
    await client.query(await readFile('tests/integration/fixtures/oc07-worklist.sql','utf8'))
    await client.query('COMMIT')
  } catch(error) {
    await client.query('ROLLBACK')
    throw error
  } finally {client.release()}
}

export function localPortal(db,origin,desk,limits,events) {
  const runtime=new Pool(db.restricted.db)
  const local={origin,desk,events,async prepare(username,requested){
    const result=await db.pool.query(`SELECT p.position FROM users u JOIN user_positions p ON p.user_id=u.id
      LEFT JOIN position_templates t ON p.template_id=t.id
      WHERE lower(u.username)=lower($1) AND NOT u.must_change_password AND coalesce(t.active,true)
      ORDER BY array_position(ARRAY['RECEPTION','DISPATCH','DOCTOR','GUIDE','TECHNICIAN','RECORDS'],p.position)`,[username])
    const position=requested??result.rows[0]?.position
    if(!position)return null
    // A distinct synthetic workstation per login. Never use client-supplied machine IDs.
    const fingerprint=secrets.digest(randomUUID())
    await db.pool.query(`INSERT INTO workstations(id,fingerprint,recovery_epoch,approved_by,approved_at,expires_at)
      SELECT uuidv4(),$1,$2,id,clock_timestamp(),clock_timestamp()+interval '10 hours'
      FROM users WHERE username='owner'`,[fingerprint,db.epoch])
    return {fingerprint,position}
  }}
  const web=composeWebAccess(new PgUnitOfWork(runtime),
    {kind:'HOST',origin:'https://localhost',protocol:1,datasetId:db.datasetId},limits,local)
  return {router:web.router,async close(){web.events.close();await runtime.end()}}
}
