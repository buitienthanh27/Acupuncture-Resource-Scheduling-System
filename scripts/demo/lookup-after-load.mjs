import assert from 'node:assert/strict'
import { PgPatientIdentities } from '../../dist/backend/infrastructure/repositories/clinical/patient-identity.js'
import { searchKey } from '../../dist/backend/domain/clinical/intake.js'

// Run only on the newly created test schema, never on the clinic's tables.
// Measure exactly the adapter SQL. Do not print parameters, records or raw plans.
export async function lookupAfterLoad(pool) {
  const client = await pool.connect()
  try {
    const {
      rows: [row]
    } = await client.query('SELECT current_schema() AS schema, current_database() AS db')
    assert.match(row.schema, /^cf_demo_[0-9a-f]{32}$/)
    assert.equal(row.db, 'clinicflow_test')
    const sql = []
    const repo = new PgPatientIdentities(() => ({
      async query(text, params) {
        assert.match(text, /^\s*(SELECT|WITH)\s/i)
        sql.push({ text, params })
        return { rows: [] }
      }
    }))
    const terms = ['R1-000002', 'R1-000018', 'R1-045678']
    for (const term of terms) {
      await repo.directory(null, searchKey(term), 0, 50, false)
    }
    const flatten = (plan) => [plan, ...(plan.Plans ?? []).flatMap(flatten)]
    const results = []
    const before = []
    for (const stage of ['bulk', 'maintained']) {
      if (stage === 'maintained') {
        await client.query('VACUUM (ANALYZE) ' + row.schema + '.patients')
      }
      for (const [index, { text, params }] of sql.entries()) {
        const { rows } = await client.query(text, params)
        assert.equal(rows.length, 1)
        assert.equal(rows[0].internalCode, terms[index])
        if (stage === 'bulk') before.push(rows)
        else assert.deepEqual(rows, before[index])
        const samples = []
        for (let i = 0; i < 5; i++) {
          const result = await client.query('EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, FORMAT JSON) ' + text, params)
          const doc = result.rows[0]['QUERY PLAN'][0]
          const plan = doc.Plan
          const nodes = flatten(plan)
          samples.push({
            ms: doc['Execution Time'],
            hit: plan['Shared Hit Blocks'],
            read: plan['Shared Read Blocks'],
            seq: nodes
              .filter((p) => p['Node Type'] === 'Seq Scan' && p['Actual Loops'] > 0)
              .map((p) => p['Relation Name']),
            indexes: nodes.filter((p) => p['Index Name'] && p['Actual Loops'] > 0).map((p) => p['Index Name'])
          })
        }
        results.push({ stage, example: index + 1, median: samples.toSorted((a, b) => a.ms - b.ms)[2] })
      }
    }
    return results
  } finally {
    client.release()
  }
}
