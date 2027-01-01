// Entirely synthetic 8.4. A disposable second PGDATA replaces a frozen first one.
// No application listener and no configuration for connecting to an existing server.
import assert from 'node:assert/strict'
import {cp} from 'node:fs/promises'
import {join} from 'node:path'
import {Client} from 'pg'
import {verify,reconcile,rehearseUpgrade,snapshotSql} from './schema-manifest.mjs'

async function fingerprint(client,binding){
  const {tables}=await verify(client,binding,'web')
  const rows=await client.query(snapshotSql(tables.map(t=>t.table_name)))
  const numbers=await client.query('SELECT last_value,is_called FROM patient_number')
  return JSON.stringify([rows.rows,numbers.rows])
}

export async function rollbackBeforeWrites({original,dir,binding,before,pool,options,freeze,active,launch,stop,verifyDir}){
  const start=performance.now()
  const client=await pool.connect()
  let webTables
  try{
    await client.query('BEGIN')
    const manifest=await rehearseUpgrade(client,binding,before)
    webTables=manifest.tables.length
    await client.query('COMMIT')
    // With no web listener and only the migration connection, block the
    // simulated cutback if even a single revision differs after the migration.
    const upgraded=await fingerprint(client,binding)
    const unchanged=async()=>{
      if(await fingerprint(client,binding)!==upgraded)throw Error('WRITES_AFTER_UPGRADE')
    }
    await client.query('BEGIN')
    await client.query('UPDATE clinic_operational_state SET board_revision=board_revision+1 WHERE id=1')
    await assert.rejects(unchanged(),/WRITES_AFTER_UPGRADE/)
    await client.query('ROLLBACK')
    await unchanged()
    await reconcile(client,before,true)
  }finally{client.release(true)}
  await freeze()
  assert.equal(active.size,0)
  const fallback=join(dir,'before-writes')
  await cp(original,fallback,{recursive:true,force:false,errorOnExist:true})
  await verifyDir(fallback)
  const connect=async review=>{
    const port=await launch(fallback,review)
    assert.deepEqual([...active],[fallback])
    const c=new Client({...options,port,options:'-c search_path='+binding.role.slice('runtime_'.length)+',public'})
    await c.connect()
    return c
  }
  const restored=await connect(true)
  try{
    await assert.rejects(verify(restored,binding,'web'),/SCHEMA_MISMATCH/)
    await verify(restored,binding,'legacy')
    await reconcile(restored,before,false)
    await assert.rejects(restored.query('DELETE FROM patients WHERE false'),{code:'25006'})
    // Expire sessions from the restored copy before the sole writer can return.
    await restored.query('BEGIN READ WRITE')
    const revoked=await restored.query('UPDATE user_sessions SET revoked_at=clock_timestamp() WHERE revoked_at IS NULL RETURNING id')
    assert.deepEqual(revoked.rows.map(r=>r.id).sort(),before.active)
    await restored.query('COMMIT')
  }finally{await restored.end();await stop(fallback)}
  assert.equal(active.size,0)
  const writer=await connect(false)
  try{
    const legacy=await verify(writer,binding,'legacy')
    await reconcile(writer,before,false,{revoked:true})
    await writer.query(`INSERT INTO audit_logs(id,actor_kind,action_code,entity_type,entity_id)
      VALUES(uuidv4(),'SYSTEM','ROLLBACK_PROBE','DRILL','TEST')`)
    assert.equal((await writer.query("SELECT id FROM audit_logs WHERE action_code='ROLLBACK_PROBE'")).rowCount,1)
    const counts=[Object.keys(before.data).length,webTables,legacy.tables.length].join(' -> ')
    console.info('8.4 · '+counts+', changed revision blocked, restored columns verified',
      {revoked:before.active.length,isolatedWriters:active.size,elapsedMs:Math.round(performance.now()-start)})
  }finally{await writer.end();await stop(fallback)}
  assert.equal(active.size,0)
  await verifyDir(original)
}
