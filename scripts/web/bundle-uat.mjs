import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildInventory, verifyCandidate } from './candidate.mjs'
import { batchSha256 } from '../web-migrations.mjs'

// Only regular files on the G5 allowlist. Metadata stays beside the transferable archive.
export async function bundle(destination, revision) {
  if (!/^[0-9a-f]{40}$/.test(revision)) throw Error('EXPECTED_REVISION')
  const root = resolve(destination)
  mkdirSync(root)
  const app = resolve(root, 'app')
  const { items, ...inventory } = await buildInventory(app)
  verifyCandidate(app, inventory.sha256)
  const archive = resolve(root, 'clinicflow.tar.gz')
  execFileSync('tar', ['-czf', '../clinicflow.tar.gz', '-T', '-'], {
    cwd: app,
    input: items.map(({ path }) => path + '\n').join('')
  })
  const sha256 = createHash('sha256').update(readFileSync(archive)).digest('hex')
  const info = { revision, sha256, inventory, migrationBatch: batchSha256, items }
  writeFileSync(resolve(root, 'inventory.json'), JSON.stringify(info, null, 2) + '\n', { flag: 'wx' })
  return sha256
}

if (import.meta.main) {
  const revision = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
  if (revision !== process.argv[3] || execFileSync('git', ['status', '--porcelain']).length)
    throw Error('CLEAN_REVISION_REQUIRED')
  console.log(await bundle(process.argv[2], revision))
}
