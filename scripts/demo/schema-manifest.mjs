// Local PostgreSQL 18 rehearsal. Operate only on the disposable sandbox and its physical copies.
import {createHash} from 'node:crypto'
import {localProfiles,migrateWorkstations} from '../web-migrations.mjs'

const digest=text=>createHash('sha256').update(text).digest('hex')
async function inspect(client,db){
  const rows=async (sql,params)=>(await client.query(sql,params)).rows
  const [{schema,database,version}]=await rows(`SELECT current_schema() AS schema,current_database() AS database,
    current_setting('server_version_num')::int AS version`)
  if(database!=='clinicflow_test'||version<180000||version>=190000||
    !/^cf_demo_[a-f0-9]{32}$/.test(schema)||db.role!=='runtime_'+schema)throw Error('INVALID_TEST_TARGET')
  const [{ready}]=await rows(`SELECT
    (SELECT count(*) FROM pg_extension WHERE extname IN ('btree_gist','pg_trgm'))=2 AND EXISTS (
      SELECT FROM pg_roles WHERE rolname=$1 AND NOT (rolsuper OR rolcanlogin OR rolcreaterole
        OR rolcreatedb OR rolreplication OR rolbypassrls) AND NOT EXISTS (
          SELECT FROM pg_auth_members WHERE member=pg_roles.oid)) AS ready`,[db.role])
  if(!ready)throw Error('INVALID_PREREQUISITES_OR_RUNTIME_ROLE')
  const tables=await rows(`SELECT c.relname AS table_name,count(*)::int AS columns FROM pg_class c
    JOIN pg_attribute a ON c.oid=a.attrelid AND a.attnum>0 AND NOT a.attisdropped
    WHERE c.relnamespace=current_schema()::regnamespace AND c.relkind IN ('r','p')
    GROUP BY c.relname ORDER BY c.relname COLLATE "C"`)
  const columns=await rows(`SELECT table_name,column_name,ordinal_position,udt_name,is_nullable,column_default,
    character_maximum_length,numeric_precision,numeric_scale,is_identity,is_generated,generation_expression
    FROM information_schema.columns WHERE table_schema=current_schema() ORDER BY table_name COLLATE "C",ordinal_position`)
  const constraints=await rows(`SELECT c.relname,k.conname,k.contype,k.convalidated,pg_get_constraintdef(k.oid) AS definition
    FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid WHERE c.relnamespace=current_schema()::regnamespace
    ORDER BY c.relname COLLATE "C",k.conname COLLATE "C"`)
  const indexes=await rows(`SELECT c.relname,i.indisvalid,i.indisready,pg_get_indexdef(c.oid) AS definition
    FROM pg_index i JOIN pg_class c ON c.oid=i.indexrelid WHERE c.relnamespace=current_schema()::regnamespace
    ORDER BY c.relname COLLATE "C"`)
  const sequences=await rows(`SELECT sequencename,data_type,start_value,min_value,max_value,increment_by,cycle,cache_size
    FROM pg_sequences WHERE schemaname=current_schema() ORDER BY sequencename COLLATE "C"`)
  const triggers=await rows(`SELECT c.relname,t.tgname,t.tgenabled,pg_get_triggerdef(t.oid) AS definition
    FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace=current_schema()::regnamespace
    AND NOT t.tgisinternal ORDER BY c.relname COLLATE "C",t.tgname COLLATE "C"`)
  const functions=await rows(`SELECT pg_get_functiondef(oid) AS definition FROM pg_proc
    WHERE pronamespace=current_schema()::regnamespace ORDER BY pg_get_functiondef(oid) COLLATE "C"`)
  // Only the app role and PUBLIC are compared here. The backup worker has separate column grants.
  const grants=await rows(`WITH objects AS (
    SELECT 'schema' AS kind,'schema' AS name,nspacl AS acl FROM pg_namespace WHERE nspname=current_schema()
    UNION ALL SELECT relkind::text,relname,relacl FROM pg_class WHERE relnamespace=current_schema()::regnamespace
    UNION ALL SELECT 'column',c.relname||'.'||a.attname,a.attacl FROM pg_attribute a JOIN pg_class c ON a.attrelid=c.oid
      WHERE c.relnamespace=current_schema()::regnamespace AND a.attacl IS NOT NULL
    UNION ALL SELECT 'function',oid::regprocedure::text,COALESCE(proacl,acldefault('f',proowner))
      FROM pg_proc WHERE pronamespace=current_schema()::regnamespace)
    SELECT kind,name,p.grantee=0 AS public,p.privilege_type,p.is_grantable FROM objects CROSS JOIN LATERAL aclexplode(acl) p
    WHERE p.grantee IN (0,$1::regrole) ORDER BY kind COLLATE "C",name COLLATE "C",3,p.privilege_type COLLATE "C",5`,[db.role])
  const structure=digest(JSON.stringify({columns,constraints,indexes,sequences,triggers,functions,grants})
    .replaceAll(schema,'<sandbox>').replaceAll('\\r\\n','\\n'))
  return {tables,structure}
}

export async function verify(client,db,profile){
  const manifest=await inspect(client,db)
  const target=localProfiles[profile]
  if(manifest.tables.length!==target.tables||manifest.structure!==target.structure)
    throw Error('SCHEMA_MISMATCH '+profile+' '+manifest.tables.length+' '+manifest.structure)
  const {rowCount}=await client.query(`SELECT 1 FROM clinic_operational_state
    WHERE id=1 AND dataset_id=$1 AND recovery_epoch=$2`,[db.datasetId,db.epoch])
  if(rowCount!==1)throw Error('DATASET_OR_EPOCH_MISMATCH')
  return manifest
}

function identifier(name){
  if(!/^[a-z_][a-z_0-9]*$/.test(name))throw Error('UNEXPECTED_NAME')
  return '"'+name+'"'
}

// Compare all columns inside the isolated rehearsal. Preserve bigint precision
// without sending row content to the verification log.
export function snapshotSql(names,schema){
  if(!names.length)throw Error('NO_TABLES')
  const prefix=schema?identifier(schema)+'.':''
  return names.map(name=>{
    const table=prefix+identifier(name)
    return `SELECT '${name}' AS name,count(*)::int AS n,
      encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t))::text,'[]'),'UTF8')),'hex') AS digest
      FROM ${table} t`
  }).join(' UNION ALL ')+' ORDER BY name'
}

// Synthetic data only. Compare every original column, even timestamp microseconds.
// Never print credentials, patient data, row contents or session identifiers.
async function fingerprints(client,columns,active){
  const result={}
  for(const [table,fields] of Object.entries(columns)){
    const sessions=table==='user_sessions'
    const projection=fields.map(name=>sessions&&name==='revoked_at'
      ?'CASE WHEN id=ANY($1::uuid[]) THEN NULL ELSE revoked_at END AS revoked_at':identifier(name))
    const {rows}=await client.query(`SELECT encode(sha256(convert_to(to_jsonb(t)::text,'UTF8')),'hex') AS hash
      FROM (SELECT ${projection.join(',')} FROM ${identifier(table)}) t`,sessions?[active]:[])
    result[table]={count:rows.length,hash:digest(rows.map(r=>r.hash).sort().join(''))}
  }
  return result
}

const activeIds=async client=>(await client.query('SELECT id FROM user_sessions WHERE revoked_at IS NULL ORDER BY id')).rows.map(r=>r.id)

export async function baseline(client,db){
  const manifest=await verify(client,db,'legacy')
  const {rows}=await client.query(`SELECT table_name,array_agg(column_name::text ORDER BY ordinal_position) AS fields
    FROM information_schema.columns WHERE table_schema=current_schema() GROUP BY table_name`)
  const columns=Object.fromEntries(rows.map(r=>[r.table_name,r.fields]))
  if(manifest.tables.some(t=>columns[t.table_name]?.length!==t.columns))throw Error('INCOMPLETE_COLUMN_LIST')
  const active=await activeIds(client)
  return {columns,active,data:await fingerprints(client,columns,active)}
}

export async function reconcile(client,before,upgraded,{revoked=false}={}){
  const actual=await fingerprints(client,before.columns,before.active)
  for(const [name,value] of Object.entries(before.data))
    if(actual[name].hash!==value.hash||actual[name].count!==value.count)throw Error('DATA_CHANGED '+name)
  if(JSON.stringify(await activeIds(client))!==JSON.stringify(upgraded||revoked?[]:before.active))
    throw Error('SESSION_MISMATCH')
  if(upgraded){
    const {rows:[row]}=await client.query(`SELECT EXISTS(SELECT FROM workstations) OR EXISTS(SELECT FROM user_positions)
      OR EXISTS(SELECT FROM record_period_files) OR EXISTS(SELECT FROM record_period_saves) AS unexpected`)
    if(row.unexpected)throw Error('UNEXPECTED_NEW_DATA')
  }
}

// The caller owns BEGIN/ROLLBACK/COMMIT. Only a 040 sandbox, never public or a live installation.
// A fixture requiring the conditional repair in 069 needs its own explicit reconciliation.
export async function rehearseUpgrade(client,db,before){
  await client.query("SET LOCAL lock_timeout='2s'")
  const {tables}=await verify(client,db,'legacy')
  await client.query('LOCK TABLE '+tables.map(t=>identifier(t.table_name)).join(',')+' IN SHARE ROW EXCLUSIVE MODE NOWAIT')
  await reconcile(client,before,false)
  await migrateWorkstations(client,db.role)
  const manifest=await verify(client,db,'web')
  await reconcile(client,before,true)
  return manifest
}
