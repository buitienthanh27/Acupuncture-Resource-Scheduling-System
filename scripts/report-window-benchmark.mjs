// OC-07 · disposable PostgreSQL tables only. Run after compiling the backend.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { Client } from 'pg'
import { settings } from '../dist/backend/config/settings.js'
import { PgTreatmentExecutionReader } from '../dist/backend/infrastructure/repositories/clinical/reporting.js'

const db = settings(process.env).db
assert.deepEqual([db.host, db.database, db.user], ['127.0.0.1', 'clinicflow_test', 'clinicflow_dev'])
const concurrent = process.argv.includes('--concurrent')
const schema = concurrent ? 'cf_report_' + randomUUID().replaceAll('-', '') : null
if (schema) assert.equal(process.env.CLINICFLOW_TEST_DB, db.database)
const c = new Client(db)
await c.connect()
const sql = (q, args) => c.query(q, args)
async function explain(label, q, args) {
  const samples = []
  // Execute each insert only once. Use a median of five after warming each read.
  for (let i = 0; i < (q.startsWith('INSERT') ? 1 : 5); i++) {
    const { rows } = await sql('EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ' + q, args)
    samples.push(rows[0]['QUERY PLAN'][0])
  }
  samples.sort((a, b) => a['Execution Time'] - b['Execution Time'])
  const plan = samples[Math.floor(samples.length / 2)],
    top = plan.Plan
  const indexes = new Set()
  function visit(node) {
    if (node['Index Name']) indexes.add(node['Index Name'])
    node.Plans?.forEach(visit)
  }
  visit(top)
  console.log(
    label,
    JSON.stringify({
      samples: samples.length,
      rows: top['Actual Rows'],
      ms: plan['Execution Time'],
      hits: top[concurrent ? 'Shared Hit Blocks' : 'Local Hit Blocks'],
      reads: top[concurrent ? 'Shared Read Blocks' : 'Local Read Blocks'],
      temp: top['Temp Written Blocks'],
      indexes: [...indexes]
    })
  )
}
try {
  await sql("BEGIN; SET LOCAL statement_timeout='90s'")
  if (schema) await sql(`CREATE SCHEMA ${schema}; SET LOCAL search_path=${schema},pg_catalog`)
  else await sql('SET LOCAL search_path=pg_temp,pg_catalog')
  const layout = `CREATE TEMP TABLE seed AS SELECT i,md5(i::text)::uuid id,'2026-01-01 00:00+07'::timestamptz+i*interval '5 minutes' finish FROM generate_series(1,101000)i;
 CREATE TEMP TABLE patients AS SELECT id, 'P-'||i internal_code,'Mẫu '||i display_name,1988 birth_year FROM seed;
 ALTER TABLE patients ADD PRIMARY KEY(id);
 CREATE TEMP TABLE users (id uuid primary key,display_name text);
 CREATE TEMP TABLE employees (id uuid primary key,full_name text);
 CREATE TEMP TABLE patient_diagnoses(id uuid primary key,patient_id uuid,confirmed_by_employee_id uuid);
 CREATE TEMP TABLE visits AS SELECT id,id AS patient_id,id AS course_id,'COMPLETED'::text status,finish-interval '1 hour' arrived_at,null::uuid patient_diagnosis_id,'{"code":"MOCK"}'::jsonb diagnosis_snapshot FROM seed;
 ALTER TABLE visits ADD PRIMARY KEY(id);
 CREATE INDEX visits_course_latest ON visits(course_id,arrived_at DESC,id);
 CREATE TEMP TABLE treatment_courses(id uuid PRIMARY KEY,patient_id uuid,course_no int,status text,started_at timestamptz,completed_sessions int,total_sessions int,record_completed_at timestamptz,discharge_recorded_at timestamptz,record_completed_by uuid,discharge_recorded_by uuid);
 CREATE TEMP TABLE treatment_sessions(id uuid PRIMARY KEY,visit_id uuid,status text,dispatch_explanation jsonb);
 CREATE TEMP TABLE treatment_session_steps(id uuid PRIMARY KEY,session_id uuid,procedure_execution_id uuid,procedure_id uuid,procedure_version_id uuid,step_kind text,status text,actual_started_at timestamptz,actual_ended_at timestamptz,effective_segments jsonb,historical_participants jsonb);
 CREATE INDEX idx_steps_usage ON treatment_session_steps(session_id,procedure_id,actual_ended_at)`
  await sql(schema ? layout.replaceAll('CREATE TEMP TABLE', 'CREATE UNLOGGED TABLE') : layout)
  const inserts = [
    `INSERT INTO treatment_courses SELECT id,id,1,CASE WHEN i%11=0 THEN 'CANCELLED' ELSE 'COMPLETED' END,finish-interval '9 days',10,10,finish,CASE WHEN i%3>0 THEN finish+interval '5 hours' END FROM seed WHERE i BETWEEN $1 AND $2`,
    `INSERT INTO treatment_sessions SELECT id,id,'COMPLETED',CASE WHEN i%100=0 OR i IN (25344,25343) THEN jsonb_build_object('execution',jsonb_build_object('stepEnds',jsonb_build_object(id::text,extract(epoch FROM (finish+CASE WHEN i=25344 THEN interval '-1 minute' WHEN i=25343 THEN interval '6 minutes' ELSE interval '3 minutes' END))*1000))) END FROM seed WHERE i BETWEEN $1 AND $2`,
    `INSERT INTO treatment_session_steps SELECT id,id,id,md5('p')::uuid,md5('v')::uuid,'DIRECT','COMPLETED',finish-interval '15 minutes',finish,jsonb_build_array(jsonb_build_object('kind','DIRECT','employeeId',md5('e')::uuid,'start',extract(epoch FROM finish)*1000-900000,'end',extract(epoch FROM finish)*1000)),'[]'::jsonb FROM seed WHERE i BETWEEN $1 AND $2`
  ]
  for (const q of inserts) await sql(q, [1, 100000])
  const writes = async (label) => {
    await sql('SAVEPOINT measuring')
    for (const q of inserts) await explain(label + ' ' + q.split(' ')[2], q, [100001, 101000])
    await sql('ROLLBACK TO measuring')
  }
  const analyze = () =>
    sql(
      'ANALYZE patients,users,employees,visits,patient_diagnoses,treatment_courses,treatment_sessions,treatment_session_steps,seed'
    )
  const statements = new Map()
  const reader = new PgTreatmentExecutionReader(() => ({
    query: async (q, args) => {
      statements.set(q, args)
      return { rows: [] }
    }
  }))
  const day = '2026-03-30',
    range = { from: day, to: day, status: 'ALL' }
  await reader.dischargeActivity(null, range)
  await reader.discharges(null, range, 50, 50)
  await reader.participants(null, { date: day }, 1000)
  assert.equal(statements.size, 3)
  const names = ['summary', 'discharge', 'day']
  // Reconstruct the pre-095 filter and page boundaries over the exact same projection.
  function baseline(q, name) {
    if (name === 'day') {
      const start = q.indexOf('AND t.id IN ('),
        end = q.indexOf('), methods AS', start)
      assert.ok(start > 0 && end > start)
      return q.slice(0, start) + q.slice(end)
    }
    if (name === 'discharge') {
      const start = q.indexOf('FROM (\n'),
        end = q.indexOf('JOIN patients p', start)
      const filter = q.slice(q.indexOf('WHERE c.record_completed_at', start), q.indexOf('ORDER BY coalesce', start))
      assert.ok(start > 0 && end > start && filter.length)
      const full = q.slice(0, start) + 'FROM treatment_courses c ' + q.slice(end)
      return full.replace('ORDER BY coalesce', filter + ' ORDER BY coalesce') + ' LIMIT $5 OFFSET $6'
    }
    return q
  }
  const order = (rows, name) => (name === 'summary' ? rows.sort((a, b) => a.at - b.at) : rows)
  const results = []
  await analyze()
  await writes('before')
  for (const [q, args] of statements) {
    const name = names[results.length],
      original = baseline(q, name)
    const old = order((await sql(original, args)).rows, name)
    assert.equal(old.length, { summary: 24, discharge: 50, day: 288 }[name])
    results.push({ name, old, q, args })
    await explain('before ' + name, original, args)
  }
  const migration = await readFile(
    new URL('../src/backend/infrastructure/database/migrations/095_report_windows.sql', import.meta.url),
    'utf8'
  )
  await sql(migration)
  await analyze()
  for (const { name, old, q, args } of results) {
    const next = order((await sql(q, args)).rows, name)
    assert.deepEqual(next, old)
    if (name === 'day') {
      const { rows } = await sql('SELECT id FROM seed WHERE i IN (25344,25343) ORDER BY i DESC')
      assert.ok(!next.some((item) => item.sessionId === rows[0].id))
      assert.ok(next.some((item) => item.sessionId === rows[1].id))
    }
    await explain('after ' + name, q, args)
  }
  await writes('after')
  console.log(
    (
      await sql(
        "SELECT relname,pg_relation_size(oid)::int bytes FROM pg_class WHERE relnamespace=coalesce(to_regnamespace($1),pg_my_temp_schema()) AND relname IN ('records_discharge_timeline','report_steps_ended','report_sessions_corrected') ORDER BY 1",
        [schema]
      )
    ).rows
  )
  if (schema) {
    const { runReportReaders } = await import('./demo/report-readers.mjs')
    const {
      rows: [owned]
    } = await sql('SELECT to_regnamespace($1)::oid AS oid', [schema])
    await sql('COMMIT')
    try {
      await runReportReaders({ db, schema, writer: c, range, results })
    } finally {
      const check = await sql(
        'SELECT 1 FROM pg_namespace WHERE oid=$1 AND nspname=$2 AND nspowner=current_user::regrole',
        [owned.oid, schema]
      )
      assert.ok(/^cf_report_[a-f0-9]{32}$/.test(schema) && check.rowCount === 1)
      await sql('DROP SCHEMA ' + schema + ' CASCADE')
    }
  } else await sql('ROLLBACK')
} finally {
  // Closing the owner connection also rolls back incomplete setup.
  await c.end()
}
