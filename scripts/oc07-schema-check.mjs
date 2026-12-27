// Rehearsal only. sandbox binds both paths to disposable schemas, never to public.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {sandbox} from './demo/database.mjs'
import {demoFixture} from './demo/seed.mjs'
import {batchSha256,migrationNames,physicalTables,workstation} from './web-migrations.mjs'

const source='src/backend/infrastructure/database/migrations/'
const sql=async name=>(await readFile(source+name+'.sql','utf8')).replaceAll('\r\n','\n')
const digest=text=>createHash('sha256').update(text).digest('hex')
assert.deepEqual((await readdir(source)).filter(n=>n.endsWith('.sql')).sort(),migrationNames.map(n=>n+'.sql'))
const migrations=await Promise.all(migrationNames.map(async name=>({name,sha256:digest(await sql(name))})))

assert.equal(digest(JSON.stringify(migrations)),batchSha256,'The SQL batch differs from the reviewed local candidate')

async function inspect(client) {
  const rows=async query=>(await client.query(query)).rows
  const tables=await rows(`SELECT table_name,count(*)::int AS columns FROM information_schema.columns
    WHERE table_schema=current_schema() GROUP BY table_name ORDER BY table_name COLLATE "C"`)
  const columns=await rows(`SELECT table_name,column_name,ordinal_position,udt_name,is_nullable,
    character_maximum_length,numeric_precision,numeric_scale,is_identity FROM information_schema.columns
    WHERE table_schema=current_schema() ORDER BY table_name COLLATE "C",ordinal_position`)
  const constraints=await rows(`SELECT c.relname,k.conname,k.contype,pg_get_constraintdef(k.oid) AS definition
    FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid WHERE c.relnamespace=current_schema()::regnamespace
    ORDER BY c.relname COLLATE "C",k.conname COLLATE "C"`)
  const indexes=await rows(`SELECT indexname,replace(indexdef, current_schema()::text||'.','') AS definition
    FROM pg_indexes WHERE schemaname=current_schema() ORDER BY indexname COLLATE "C"`)
  return {tables,structure:digest(JSON.stringify({columns,constraints,indexes}))}
}

async function check(upgrade) {
  const db=await sandbox({emptyCatalog:!upgrade})
  try {
    if(upgrade)await demoFixture(db).seed()
    const client=await db.pool.connect()
    const rows=async query=>(await client.query(query)).rows
    const count=async query=>(await rows('SELECT count(*)::int AS n FROM '+query))[0].n
    const sessions=()=>count('user_sessions WHERE revoked_at IS NULL')
    async function history(){
      return {
        binding:await rows('SELECT dataset_id,recovery_epoch FROM clinic_operational_state WHERE id=1'),
        users:await rows('SELECT id,username FROM users ORDER BY id'),
        patients:await rows('SELECT id,internal_code,display_name FROM patients ORDER BY id'),
        visits:await rows('SELECT id,patient_id,course_id,status FROM visits ORDER BY id'),
        orders:await rows('SELECT id,visit_id,ordered_items FROM treatment_orders ORDER BY id'),
        steps:await rows('SELECT id,order_item_id FROM treatment_session_steps ORDER BY id'),
        logs:await rows('SELECT id FROM audit_logs ORDER BY id')
      }
    }
    try{
      const before=await history(),active=await sessions()
      const original=await inspect(client)
      assert.equal(original.tables.length,26)
      assert.equal(before.patients.length>0,upgrade)
      assert.equal(before.orders.length>0,upgrade)
      assert.equal(active>0,upgrade)
      await client.query('BEGIN')
      await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)",[db.role])
      await client.query('SAVEPOINT before_web')
      for(const name of workstation)await client.query(await sql(name))
      assert.equal((await inspect(client)).tables.length,physicalTables)
      assert.equal(await sessions(),0)
      await client.query('ROLLBACK TO before_web')
      assert.deepEqual(await inspect(client),original)
      assert.equal(await sessions(),active)
      assert.deepEqual(await history(),before)
      for(const name of workstation)await client.query(await sql(name))
      const manifest=await inspect(client)
      assert.equal(manifest.tables.length,physicalTables)
      assert.deepEqual(await history(),before)
      assert.equal(await sessions(),0)
      for(const table of ['workstations','user_positions','record_period_files','record_period_saves'])
        assert.equal(await count(table),0,table)
      await client.query('COMMIT')
      console.log({path:upgrade?'upgrade':'fresh',tables:manifest.tables.length,patients:before.patients.length,
        visits:before.visits.length,orders:before.orders.length,logs:before.logs.length,revoked:active})
      return manifest
    }catch(e){
      await client.query('ROLLBACK')
      throw e
    }finally{client.release()}
  }finally{await db.close()}
}
const fresh=await check(false)
assert.deepEqual(await check(true),fresh)
const result={migrations,...fresh}
await mkdir('tmp',{recursive:true})
await writeFile('tmp/oc07-web-manifest.json',JSON.stringify(result,null,2)+'\n')
console.log({migrations:migrations.length,structure:fresh.structure})
