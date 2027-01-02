import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, constants } from 'node:fs'
import { resolve, dirname, join } from 'node:path'
import { buildInventory } from './candidate.mjs'
import { batchSha256 } from '../web-migrations.mjs'
import { contents, digest, verifyKit } from '../../deploy/production/verify.mjs'

// Separate from CI -> synthetic UAT. An uncommitted rehearsal can never be approved for service.
export async function packFresh(destination, candidate = false) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  const revision = git('rev-parse', 'HEAD')
  const clean = !git('status', '--porcelain')
  if (candidate && (!clean || git('branch', '--show-current') !== 'main')) throw Error('CLEAN_MAIN_REQUIRED')
  const root = resolve(destination)
  mkdirSync(root)
  const app = join(root, 'clinicflow')
  const inventory = await buildInventory(app)
  for (const file of [
    'scripts/web/install-fresh.mjs',
    'scripts/web/site.mjs',
    'deploy/production/prepare.sql',
    'deploy/production/README.md',
    'deploy/production/verify.mjs',
    'deploy/production/clinicflow.service',
    'deploy/production/pg_hba.conf.example',
    'deploy/production/stream.conf.example'
  ]) {
    mkdirSync(dirname(join(app, file)), { recursive: true })
    copyFileSync(file, join(app, file), constants.COPYFILE_EXCL)
  }
  const kit = {
    kind: candidate ? 'candidate' : 'rehearsal',
    baseRevision: revision,
    clean,
    migrationBatch: batchSha256,
    appSha256: inventory.sha256,
    files: contents(app)
  }
  const bytes = Buffer.from(JSON.stringify(kit, null, 2) + '\n')
  writeFileSync(join(app, 'KIT.json'), bytes, { flag: 'wx' })
  const manifest = digest(bytes)
  verifyKit(app, manifest)
  const archive = 'clinicflow-' + kit.kind + '.tar.gz'
  if (process.platform === 'win32') {
    // Windows bsdtar otherwise records 0777/0666, even for a read-only deployment.
    const entries = ['#mtree', './clinicflow type=dir mode=0755']
    const directories = new Set()
    for (const { path } of [...kit.files, { path: 'KIT.json' }]) {
      const parts = path.split('/')
      let dir = 'clinicflow'
      for (const part of parts.slice(0, -1)) {
        dir += '/' + part
        if (!directories.has(dir)) entries.push('./' + dir + ' type=dir mode=0755')
        directories.add(dir)
      }
      entries.push('./clinicflow/' + path + ' type=file mode=0644 contents=clinicflow/' + path)
    }
    execFileSync('tar', ['-czf', archive, '@-'], { cwd: root, input: entries.join('\n') + '\n' })
  } else {
    execFileSync('tar', ['--mode=u=rwX,go=rX', '-czf', archive, 'clinicflow'], { cwd: root })
  }
  const sha256 = digest(readFileSync(join(root, archive)))
  writeFileSync(join(root, 'SHA256SUMS'), sha256 + '  ' + archive + '\n' + manifest + '  clinicflow/KIT.json\n', {
    flag: 'wx'
  })
  return { kind: kit.kind, files: kit.files.length, archive, sha256, manifest }
}
if (import.meta.main) {
  const [directory, mode] = process.argv.slice(2)
  if (!directory || !['--rehearse', '--candidate'].includes(mode)) throw Error('OUTPUT_AND_MODE_REQUIRED')
  console.info(await packFresh(directory, mode === '--candidate'))
}
