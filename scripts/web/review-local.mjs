// LAN-06-S1. Reconcile a selected clean G5 run with the current review queue.
// This is a local worksheet. It does not issue a release decision or run the candidate.
import { lstatSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { extract } from '../../deploy/uat/receive.mjs'
import { batchSha256 } from '../web-migrations.mjs'
import { inspectCandidate } from './candidate.mjs'
import { fingerprint, verifyLocalHandoff } from './local-handoff.mjs'

function unique(keys, source) {
  const seen = new Set()
  for (const key of keys) {
    if (seen.has(key)) throw Error('DUPLICATE_' + source + ' ' + key)
    seen.add(key)
  }
  return seen
}

export function reconcileQueue(tasks, queue) {
  const rows = [...tasks.matchAll(/^- \[([ xX])\] (\d+\.\d+)\s/gm)]
  if (!rows.length) throw Error('TASKS_NOT_FOUND')
  unique(
    rows.map((r) => r[2]),
    'TASK'
  )
  const open = new Set(rows.filter((r) => r[1] === ' ').map((r) => r[2]))
  const groups = new Map()
  const ids = []
  for (const line of queue.split(/\r?\n/)) {
    if (!line.startsWith('| ')) continue
    const [, label, keys] = line.split('|').map((cell) => cell.trim())
    if (!keys || !/^\d/.test(keys)) continue
    const block = keys.split(',').map((id) => id.trim())
    ids.push(...block)
    groups.set(label, [...(groups.get(label) ?? []), ...block])
  }
  const mapped = unique(ids, 'QUEUE')
  for (const id of mapped) if (!open.has(id)) throw Error('NOT_OPEN ' + id)
  for (const id of open) if (!mapped.has(id)) throw Error('MISSING_TASK ' + id)
  return {
    total: rows.length,
    complete: rows.length - open.size,
    remaining: open.size,
    groups: [...groups].map(([group, ids]) => ({ group, count: ids.length, ids }))
  }
}

// Use only the receiver in this trusted checkout. Do not run the delivered code.
function compareDelivery(handoff, folder, sha256) {
  if (!folder || !/^[a-f0-9]{64}$/.test(sha256 ?? '')) throw Error('EXPECTED_DELIVERY')
  const archive = join(folder, 'clinicflow.tar.gz')
  const metadata = join(folder, 'inventory.json')
  for (const file of [archive, metadata]) {
    const stat = lstatSync(file)
    if (!stat.isFile() || stat.size > 32 * 1024 * 1024) throw Error('INVALID_DELIVERY_FILE')
  }
  return compareDeliveryBytes(handoff, readFileSync(archive), JSON.parse(readFileSync(metadata, 'utf8')), sha256)
}

export function compareDeliveryBytes(handoff, bytes, metadata, sha256) {
  const dir = mkdtempSync(join(tmpdir(), 'clinicflow-review-'))
  try {
    extract(bytes, sha256, dir, batchSha256)
    const { items, ...inventory } = inspectCandidate(dir, handoff.candidate.sha256)
    const expected = { revision: handoff.revision.head, sha256, inventory, migrationBatch: batchSha256, items }
    if (!isDeepStrictEqual(inventory, handoff.candidate) || !isDeepStrictEqual(metadata, expected))
      throw Error('DELIVERY_MISMATCH')
    return sha256
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

export function cleanHandoff(folder, proof, expectedHead) {
  if (!/^[a-f0-9]{40}$/.test(expectedHead ?? '')) throw Error('EXPECTED_COMMIT')
  const handoff = verifyLocalHandoff(folder, proof)
  const { revision } = handoff
  if (revision.head !== expectedHead) throw Error('WRONG_COMMIT')
  // The G5 source digest starts with HEAD and includes the diff and any untracked source.
  if (revision.modified || revision.sourceSha256 !== fingerprint(expectedHead)) throw Error('SOURCE_NOT_CLEAN')
  return { ...handoff, checksSha256: proof }
}

export function reviewLocal(folder, proof, expectedHead, ...delivery) {
  if (delivery.length !== 0 && delivery.length !== 2) throw Error('EXPECTED_DELIVERY')
  const handoff = cleanHandoff(folder, proof, expectedHead)
  const tasks = readFileSync('openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md', 'utf8')
  const queue = readFileSync('Docs/process/evidence/oc07-local-queue.md', 'utf8')
  const result = { ...handoff, openSpec: reconcileQueue(tasks, queue), releaseDecision: null }
  if (delivery.length) result.deliverySha256 = compareDelivery(handoff, ...delivery)
  return result
}

if (import.meta.main) {
  console.info(JSON.stringify(reviewLocal(...process.argv.slice(2)), null, 2))
}
