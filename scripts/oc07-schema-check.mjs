// Rehearsal only. sandbox binds both paths to disposable schemas, never to public.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {mkdir,writeFile} from 'node:fs/promises'
import {sandbox} from './demo/database.mjs'
import {demoFixture} from './demo/seed.mjs'
import {baseline,reconcile,rehearseUpgrade,verify} from './demo/schema-manifest.mjs'
import {base,batchSha256,loadWebMigrations,localProfiles,workstation} from './web-migrations.mjs'

async function check(upgrade){
  const db=await sandbox({emptyCatalog:!upgrade})
  try{
    if(upgrade){
      await demoFixture(db).seed()
      await db.pool.query("INSERT INTO patients(id,internal_code,display_name) VALUES(uuidv4(),'BN-008723','Số mẫu')")
    }
    const client=await db.pool.connect()
    try{
      const before=await baseline(client,db)
      const count=name=>before.data[name].count
      for(const name of ['patients','visits','treatment_orders','treatment_sessions','treatment_session_steps','audit_logs'])
        assert.equal(count(name)>0,upgrade,name)
      assert.equal(before.active.length>0,upgrade)
      assert.equal(count('user_sessions')>before.active.length,upgrade)

      async function mustRollback(run,error){
        await client.query('BEGIN')
        try{await assert.rejects(run,error)}finally{await client.query('ROLLBACK')}
        await verify(client,db,'legacy')
        await reconcile(client,before,false)
      }
      const apply=()=>rehearseUpgrade(client,db,before)
      if(upgrade){
        // Rehearse the exact boundary around 097 while keeping the canonical migration batch intact.
        await mustRollback(async()=>{
          await client.query("SELECT set_config('clinicflow.runtime_role',$1,true)",[db.role])
          const imageStep='097_patient_identity_images'
          const index=workstation.indexOf(imageStep)
          assert.ok(index>0)
          for(const name of workstation.slice(0,index))await client.query(sql[name])
          const person=await client.query("SELECT id FROM patients WHERE internal_code='BN-008723'")
          await client.query("INSERT INTO patient_national_ids(patient_id,national_id) VALUES($1,'000000000736')",[person.rows[0].id])
          const checkId=async()=>{
            const result=await client.query("SELECT count(*)=1 AS kept FROM patient_national_ids WHERE patient_id=$1 AND national_id='000000000736'",[person.rows[0].id])
            assert.equal(result.rows[0].kept,true)
          }
          const absent=async()=>{
            const {rows:[row]}=await client.query("SELECT to_regclass('patient_identity_images') IS NULL AND to_regclass('patient_image_events') IS NULL AS absent")
            assert.equal(row.absent,true)
            await checkId()
          }
          await absent()
          await client.query('SAVEPOINT before_images')
          await client.query(sql[imageStep])
          await checkId()
          const {rows:[access]}=await client.query(`SELECT EXISTS(SELECT FROM patient_identity_images) OR EXISTS(SELECT FROM patient_image_events) AS populated,
            has_table_privilege($1,'patient_image_events','UPDATE,DELETE') AS mutate_log,
            has_table_privilege($1,'patient_identity_images','DELETE') AS erase_row,
            has_column_privilege($1,'patient_identity_images','recovery_epoch','UPDATE') AS rebind`,[db.role])
          assert.deepEqual(access,{populated:false,mutate_log:false,erase_row:false,rebind:false})
          await client.query('ROLLBACK TO before_images')
          await absent()
          await client.query(sql[imageStep])
          await checkId()
          throw Error('REHEARSED_097')
        },/^Error: REHEARSED_097$/)
        console.log('096 to 097, rollback and replay with an existing identifier, empty images, restricted SQL grants')
        for(const key of ['datasetId','epoch'])
          await mustRollback(()=>rehearseUpgrade(client,{...db,[key]:randomUUID()},before),/DATASET_OR_EPOCH_MISMATCH/)
        await mustRollback(async()=>{
          await client.query('ALTER ROLE '+db.role+' LOGIN')
          await apply()
        },/INVALID_PREREQUISITES_OR_RUNTIME_ROLE/)
        await mustRollback(async()=>{
          await client.query('REVOKE SELECT ON patients FROM '+db.role)
          await apply()
        },/SCHEMA_MISMATCH legacy 26/)
        await mustRollback(async()=>{
          await client.query('ALTER TABLE patients ALTER COLUMN status DROP DEFAULT')
          await apply()
        },/SCHEMA_MISMATCH legacy 26/)
        await mustRollback(async()=>{
          await client.query('CREATE TABLE partial_upgrade(id int)')
          await apply()
        },/SCHEMA_MISMATCH legacy 27/)
        await mustRollback(async()=>{
          await client.query("UPDATE patients SET display_name='Sai dữ liệu' WHERE internal_code='BN-008723'")
          await apply()
        },/DATA_CHANGED patients/)
        await mustRollback(async()=>{
          await client.query("UPDATE users SET is_active=false WHERE username='owner'")
          await rehearseUpgrade(client,db,await baseline(client,db))
        },/Verify Owner/)
        const writer=await db.pool.connect()
        try{
          await writer.query("BEGIN; UPDATE patients SET version=version+1 WHERE internal_code='BN-008723'")
          await mustRollback(apply,{code:'55P03'})
        }finally{await writer.query('ROLLBACK');writer.release()}
      }
      // Target drift is detected before commit even with exactly 62 tables.
      await mustRollback(async()=>{
        await apply()
        await client.query('REVOKE USAGE ON SEQUENCE patient_number FROM '+db.role)
        await verify(client,db,'web')
      },/SCHEMA_MISMATCH web 62/)
      // Full rollback after DDL, sequence initialization and old-session invalidation.
      await mustRollback(async()=>{
        await apply()
        await client.query('CREATE TABLE workstations(id int)')
      },{code:'42P07'})
      await client.query('BEGIN')
      try{
        await client.query('SAVEPOINT before_web')
        await apply()
        await client.query('ROLLBACK TO before_web')
        await verify(client,db,'legacy')
        await reconcile(client,before,false)
        await apply()
        await client.query('COMMIT')
      }catch(e){await client.query('ROLLBACK');throw e}

      // A second connection sees the committed result. Retrying must not replay any migration.
      const reader=await db.pool.connect()
      try{
        const manifest=await verify(reader,db,'web')
        await reconcile(reader,before,true)
        assert.equal((await reader.query("SELECT nextval('patient_number') AS n")).rows[0].n,upgrade?'8724':'1')
        await reader.query('BEGIN')
        try{await assert.rejects(()=>rehearseUpgrade(reader,db,before),/SCHEMA_MISMATCH legacy 62/)}
        finally{await reader.query('ROLLBACK')}
        await verify(reader,db,'web')
        await reconcile(reader,before,true)
        console.log({path:upgrade?'upgrade':'fresh',tables:manifest.tables.length,compared:Object.keys(before.data).length,
          patients:count('patients'),visits:count('visits'),orders:count('treatment_orders'),steps:count('treatment_session_steps'),
          logs:count('audit_logs'),revoked:before.active.length,alreadyRevoked:count('user_sessions')-before.active.length})
        return manifest
      }finally{reader.release()}
    }finally{client.release()}
  }finally{await db.close()}
}

const {migrations,sql}=await loadWebMigrations()
const fresh=await check(false)
assert.deepEqual(await check(true),fresh)
const result={postgres:18,batchSha256,migrations,profiles:localProfiles,
  fresh:{prerequisite:base[0],initialize:base[1],then:[...base.slice(2),...workstation]},upgrade:workstation,...fresh}
await mkdir('tmp',{recursive:true})
await writeFile('tmp/oc07-web-manifest.json',JSON.stringify(result,null,2)+'\n')
console.log({migrations:migrations.length,structure:fresh.structure})
