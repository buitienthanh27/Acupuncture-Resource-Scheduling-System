// The last probe in the first log defines the reference schema. Other fixtures may be older.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const marker = 'OC07_RELATIONS '
const [reference, ...additional] = process.argv.slice(2)
assert.ok(reference, 'Usage: node scripts/oc07-relation-coverage.mjs reference.log [other.log ...] > relations.csv')

function readProbes(file) {
  const probes = readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.startsWith(marker))
    .map((line) => JSON.parse(line.slice(marker.length)))
  assert.ok(probes.length, 'No OC07_RELATIONS lines in ' + file)
  for (const rows of probes) {
    assert.ok(Array.isArray(rows) && rows.length > 0)
    assert.equal(new Set(rows.map((row) => row.relation)).size, rows.length)
    for (const row of rows) {
      assert.match(row.relation, /^[a-z_][a-z_0-9]*\.[a-z_][a-z_0-9]*$/)
      assert.match(row.definition, /^FOREIGN KEY \([^)]+\) REFERENCES /)
      assert.equal(typeof row.populated, 'boolean')
    }
  }
  return probes
}

const baseline = readProbes(reference)
const keys = new Map(baseline.at(-1).map((row) => [row.relation, row]))
const covered = new Set()
function collect(probes) {
  for (const rows of probes) {
    for (const row of rows) {
      if (row.populated && keys.get(row.relation)?.definition === row.definition) covered.add(row.relation)
    }
  }
}
collect(baseline)
for (const file of additional) collect(readProbes(file))
const cell = (value) => '"' + value.replaceAll('"', '""') + '"'
const rows = [...keys.values()].sort((a, b) => a.relation.localeCompare(b.relation))
const csv = rows.map(({ relation, definition, populated }) =>
  [...relation.split('.'), definition, populated ? 'Có' : 'Trống', covered.has(relation) ? 'Có' : 'Trống']
    .map(cell)
    .join(',')
)
console.error('Populated foreign keys: %d/%d', covered.size, keys.size)
process.stdout.write(
  '\uFEFFBảng,Khóa ngoại,Định nghĩa PostgreSQL,Có dữ liệu ở lần dò tham chiếu,Có dữ liệu trong ít nhất một lần dò\n' +
    csv.join('\n') +
    '\n'
)
