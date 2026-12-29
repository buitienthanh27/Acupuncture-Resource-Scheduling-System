// LAN-06-S1. Reconcile a selected clean G5 run with the current review queue.
// This is a local worksheet. It does not issue a release decision or run the candidate.
import { readFileSync } from 'node:fs'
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

export function reviewLocal(folder, proof, expectedHead) {
  if (!/^[a-f0-9]{40}$/.test(expectedHead ?? '')) throw Error('EXPECTED_COMMIT')
  const handoff = verifyLocalHandoff(folder, proof)
  const { revision } = handoff
  if (revision.head !== expectedHead) throw Error('WRONG_COMMIT')
  // The G5 source digest starts with HEAD and includes the diff and any untracked source.
  if (revision.modified || revision.sourceSha256 !== fingerprint(expectedHead)) throw Error('SOURCE_NOT_CLEAN')
  const tasks = readFileSync('openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md', 'utf8')
  const queue = readFileSync('Docs/process/evidence/oc07-local-queue.md', 'utf8')
  return { ...handoff, checksSha256: proof, openSpec: reconcileQueue(tasks, queue), releaseDecision: null }
}

if (import.meta.main) {
  const [folder, proof, expectedHead] = process.argv.slice(2)
  console.info(JSON.stringify(reviewLocal(folder, proof, expectedHead), null, 2))
}
