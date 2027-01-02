import {base,loadWebMigrations} from '../web-migrations.mjs'
import {readFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {Pool} from 'pg'
import {settings} from '../../dist/backend/config/settings.js'
import {initializeCatalog} from '../../dist/backend/infrastructure/database/initialize-catalog.js'

// 5.14A. Mirror the first-release ACL in throwaway schemas. Only the synthetic
// photo and restore exercises need migration 097's original grants.
export async function disableDemoImages(db) {
  const { rows: [row] } = await db.pool.query('SELECT current_schema() AS name')
  if (!/^cf_demo_[a-f0-9]{32}$/.test(row?.name) || db.role !== 'runtime_' + row.name)
    throw Error('Invalid image test schema')
  await db.pool.query(
    `REVOKE ALL PRIVILEGES ON ${row.name}.patient_identity_images, ${row.name}.patient_image_events FROM ${db.role}`
  )
}

// Development fixtures only. Never attach to the default schema or a real clinic installation.
export async function sandbox({emptyCatalog=false, env=process.env}={}){
  const config=settings(env),db=config.db
  if(process.env.NODE_ENV==='production'||config.mode==='production'||db?.host!=='127.0.0.1'||db.database!=='clinicflow_test'||
    db.user!=='clinicflow_dev'||env.CLINICFLOW_TEST_DB!==db.database||!env.CLINICFLOW_DB_PORT)
    throw new Error('Requires isolated local clinicflow_test')
  const {sql}=await loadWebMigrations()
  const schema='cf_demo_'+randomUUID().replaceAll('-',''),role='runtime_'+schema
  const datasetId=randomUUID(),epoch=randomUUID()
  const pool=new Pool({...db,options:'-c search_path='+schema+',public',connectionTimeoutMillis:3000})
  const client=await pool.connect()
  try{
    const info=(await client.query(`SELECT current_database() AS db,current_setting('server_version_num')::int AS version,
      (SELECT count(*) FROM pg_extension WHERE extname IN ('btree_gist','pg_trgm'))::int AS extensions`)).rows[0]
    if(info.db!==db.database||info.version<180000||info.version>=190000||info.extensions!==2)
      throw new Error('Requires PostgreSQL 18 with 001 extensions')
    await client.query('BEGIN')
    await client.query('CREATE SCHEMA '+schema)
    await client.query('CREATE ROLE '+role+' NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE')
    await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)",[role])
    await initializeCatalog(client,sql['010_resources_catalog'],datasetId,epoch)
    if(!emptyCatalog)await client.query(await readFile('tests/integration/fixtures/oc02-demo.sql','utf8'))
    for(const name of base.slice(2))
      await client.query(sql[name])
    await client.query('COMMIT')
  }catch(e){
    await client.query('ROLLBACK')
    client.release(true)
    await pool.end()
    throw e
  }
  client.release()
  const restricted={...config,db:{...db,options:'-c search_path='+schema+',public -c role='+role}}
  async function close(){
    try{
      // Names generated here only. Verify ownership of this exact disposable dataset.
      const row=(await pool.query('SELECT dataset_id FROM '+schema+'.clinic_operational_state WHERE id=1')).rows[0]
      if(row?.dataset_id!==datasetId||!/^cf_demo_[0-9a-f]{32}$/.test(schema))throw new Error('Demo binding mismatch')
      try {
        if (process.env.CLINICFLOW_RELATION_COVERAGE === '1') {
          const { checkForeignKeys } = await import('../../tests/integration/foreign-key-probes.ts')
          await checkForeignKeys(pool, schema)
        }
      } finally {
        await pool.query('BEGIN; DROP SCHEMA '+schema+' CASCADE; DROP ROLE '+role+'; COMMIT')
      }
    }finally{await pool.end()}
  }
  return {pool,datasetId,epoch,restricted,role,close}
}
