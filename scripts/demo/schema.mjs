import {writeFile,mkdir} from 'node:fs/promises'
import {sandbox} from './database.mjs'
const db=await sandbox()
const tables=[]
try{
  const rows=async(sql,param=[])=>(await db.pool.query(sql,param)).rows
  for(const {name} of await rows("SELECT tablename AS name FROM pg_tables WHERE schemaname=current_schema() ORDER BY tablename")){
    const columns=await rows(`SELECT a.attnum AS n,a.attname AS name,format_type(a.atttypid,a.atttypmod) AS type,
      a.attnotnull AS required,pg_get_expr(d.adbin,d.adrelid) AS default FROM pg_attribute a
      LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
      WHERE a.attrelid=$1::regclass AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attnum`,[name])
    const constraints=await rows(`SELECT conname AS name,contype AS type,conkey AS cols,pg_get_constraintdef(oid,true) AS sql,
      CASE WHEN contype='f' THEN confrelid::regclass::text END AS target,confkey AS refs
      FROM pg_constraint WHERE conrelid=$1::regclass AND contype<>'n' ORDER BY contype,conname`,[name])
    const indexes=await rows(`SELECT c.relname AS name,pg_get_indexdef(i.indexrelid) AS sql FROM pg_index i
      JOIN pg_class c ON c.oid=i.indexrelid WHERE i.indrelid=$1::regclass
      AND NOT EXISTS(SELECT FROM pg_constraint WHERE conindid=i.indexrelid) ORDER BY c.relname`,[name])
    const triggers=await rows(`SELECT tgname AS name,pg_get_triggerdef(oid,true) AS sql FROM pg_trigger
      WHERE tgrelid=$1::regclass AND NOT tgisinternal ORDER BY tgname`,[name])
    tables.push({name,columns,constraints,indexes,triggers})
  }
  const [{schema}]=await rows('SELECT current_schema() AS schema')
  const metadata=JSON.stringify(tables).replaceAll(schema+'.','')
  if(tables.length!==26||metadata.includes('cf_demo_'))throw new Error('Unexpected schema: '+tables.length)
  await mkdir('tmp',{recursive:true})
  await writeFile('tmp/oc04-schema.json',metadata)
  console.info(tables.length,'tables',tables.flatMap(t=>t.columns).length,'columns',
    tables.flatMap(t=>t.constraints.filter(c=>c.type==='f')).length,'foreign keys')
}finally{await db.close()}
