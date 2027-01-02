import assert from 'node:assert/strict'
import type { Pool, PoolClient } from 'pg'

// Only catalog identifiers from the disposable schema enter the generated SELECTs.
export async function checkForeignKeys(pool: Pool | PoolClient, schema: string) {
  assert.match(schema, /^(?:oc02|cf_demo)_[a-f0-9]{32}$/)
  assert.equal((await pool.query('SELECT current_schema() AS s')).rows[0]?.s, schema)
  const { rows } = await pool.query<{ relation: string; validated: boolean; probe: string; definition: string }>(
    `SELECT child.relname||'.'||fk.conname AS relation, fk.convalidated AS validated,
       pg_get_constraintdef(fk.oid) AS definition,
       format('SELECT %L AS relation, EXISTS (SELECT FROM %I.%I c WHERE %s) AS populated,
         EXISTS (SELECT FROM %I.%I c WHERE (%s) AND NOT EXISTS
           (SELECT FROM %I.%I p WHERE %s)) AS orphan',
         child.relname||'.'||fk.conname, ns.nspname,child.relname,k.present,
         ns.nspname,child.relname,k.present,pns.nspname,parent.relname,k.link) AS probe
     FROM pg_constraint fk
     JOIN pg_class child ON child.oid=fk.conrelid JOIN pg_namespace ns ON ns.oid=child.relnamespace
     JOIN pg_class parent ON parent.oid=fk.confrelid JOIN pg_namespace pns ON pns.oid=parent.relnamespace
     CROSS JOIN LATERAL (
       SELECT string_agg(format('c.%I IS NOT NULL',a.attname),
                 CASE WHEN fk.confmatchtype='f' THEN ' OR ' ELSE ' AND ' END) AS present,
              string_agg(format('p.%I=c.%I',b.attname,a.attname),' AND ') AS link
       FROM unnest(fk.conkey,fk.confkey) AS cols(src,dst)
       JOIN pg_attribute a ON a.attrelid=fk.conrelid AND a.attnum=cols.src
       JOIN pg_attribute b ON b.attrelid=fk.confrelid AND b.attnum=cols.dst
     ) k WHERE fk.contype='f' AND ns.nspname=$1`,
    [schema]
  )
  assert.ok(rows.length > 0)
  assert.deepEqual(
    rows.filter((r) => !r.validated).map((r) => r.relation),
    []
  )
  const probes = (
    await pool.query<{ relation: string; populated: boolean; orphan: boolean }>(
      rows.map((r) => r.probe).join(' UNION ALL ')
    )
  ).rows
  assert.deepEqual(
    probes.filter((r) => r.orphan).map((r) => r.relation),
    []
  )
  const populated = probes.filter((r) => r.populated).length
  assert.ok(populated > 0)
  if (process.env.CLINICFLOW_RELATION_COVERAGE === '1') {
    const definitions = new Map(rows.map(({ relation, definition }) => [relation, definition]))
    // Schema metadata only. No keys or values from clinical rows.
    console.info(
      'OC07_RELATIONS ' +
        JSON.stringify(
          probes.map(({ relation, populated }) => ({ relation, populated, definition: definitions.get(relation) }))
        )
    )
  }
  return { foreignKeys: rows.length, populated }
}
