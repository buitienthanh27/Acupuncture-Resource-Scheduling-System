// Run from a trusted copy. The expected manifest hash comes from outside the release.
import { createHash } from 'node:crypto'
import { readFileSync, lstatSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
export const digest = (data) => createHash('sha256').update(data).digest('hex')

function protect(path) {
  const stat = lstatSync(path)
  if (stat.uid !== 0 || stat.mode & 0o022 || stat.isSymbolicLink()) throw Error('KIT_PERMISSIONS')
}

export function contents(root, installed = false, deployed = false) {
  if (deployed) protect(root)
  const rows = []
  function walk(prefix) {
    for (const entry of readdirSync(join(root, prefix), { withFileTypes: true })) {
      const path = prefix + entry.name
      if (!/^[A-Za-z0-9_.-]+$/.test(entry.name)) throw Error('INVALID_FILE')
      if (deployed) protect(join(root, path))
      if (path === 'KIT.json' && entry.isFile()) continue
      if (installed && path === 'node_modules' && entry.isDirectory()) continue
      if (entry.isDirectory()) walk(path + '/')
      else if (entry.isFile()) rows.push({ path, sha256: digest(readFileSync(join(root, path))) })
      else throw Error('INVALID_ENTRY')
    }
  }
  walk('')
  return rows.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
}
export function verifyKit(root, expected, installed = false, deployed = false) {
  const file = join(root, 'KIT.json')
  if (!/^[a-f0-9]{64}$/.test(expected ?? '') || !lstatSync(file).isFile()) throw Error('KIT_PIN_REQUIRED')
  const bytes = readFileSync(file)
  if (digest(bytes) !== expected) throw Error('KIT_PIN_MISMATCH')
  const manifest = JSON.parse(bytes)
  if (JSON.stringify(contents(root, installed, deployed)) !== JSON.stringify(manifest.files))
    throw Error('KIT_FILE_MISMATCH')
  return manifest
}
if (import.meta.main) {
  const manifest = verifyKit(process.argv[2] || '.', process.argv[3])
  console.log(manifest.kind, manifest.files.length, 'files verified')
}
