// Rehearse the exact generated archive OUTSIDE the working tree. No access to local node_modules.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { digest, verifyKit } from '../../deploy/production/verify.mjs'
import { packFresh } from './pack-fresh.mjs'

export async function rehearseKit(destination, exercise) {
  const cwd = process.cwd()
  const output = resolve(destination)
  const meta = await packFresh(output)
  const archive = join(output, meta.archive)
  assert.equal(digest(readFileSync(archive)), meta.sha256)
  // Check the tar headers themselves. An extracting user's umask can hide a packaging regression.
  const modes = execFileSync('tar', ['-tvzf', archive], { encoding: 'utf8' })
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(/\s+/)[0])
  assert.equal(modes.filter((mode) => mode.startsWith('-')).length, meta.files + 1)
  assert.ok(
    modes.every((mode) => mode === 'drwxr-xr-x' || mode === '-rw-r--r--'),
    'Unexpected install kit permissions'
  )
  const tmp = realpathSync(tmpdir())
  const folder = mkdtempSync(join(tmp, 'cf-package-'))
  const app = join(folder, 'clinicflow')
  try {
    execFileSync('tar', ['-xzf', archive, '-C', folder])
    const manifest = verifyKit(app, meta.manifest)
    assert.equal(manifest.kind, 'rehearsal')
    assert.throws(() => verifyKit(app, '0'.repeat(64)), /PIN_MISMATCH/)
    assert.ok(!manifest.files.some((f) => /\.(env|key|pem|pfx)$|\/demo\/|^tests\//.test(f.path)))
    const entry = join(app, 'dist/web/index.html')
    const html = readFileSync(entry)
    writeFileSync(entry, Buffer.concat([html, Buffer.from('!')]))
    assert.throws(() => verifyKit(app, meta.manifest), /FILE_MISMATCH/)
    writeFileSync(entry, html)
    verifyKit(app, meta.manifest)
    const args = [
      'ci',
      '--omit=dev',
      '--ignore-scripts',
      '--no-audit',
      '--no-fund',
      '--prefer-offline',
      '--fetch-retries=1'
    ]
    const npm =
      process.platform === 'win32'
        ? [process.execPath, join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js')]
        : ['npm']
    const { NODE_PATH, ...env } = process.env
    execFileSync(npm[0], [...npm.slice(1), ...args], {
      cwd: app,
      env,
      windowsHide: true,
      stdio: 'inherit',
      timeout: 120000
    })
    verifyKit(app, meta.manifest, true)
    process.chdir(app)
    const load = (name) => import(pathToFileURL(join(app, 'scripts/web', name + '.mjs')).href)
    await exercise({ ...(await load('install-fresh')), ...(await load('uat')) })
    console.log('Verified extracted rehearsal kit', meta)
  } finally {
    process.chdir(cwd)
    if (
      dirname(folder) === tmp &&
      /^cf-package-[a-zA-Z0-9]{6}$/.test(basename(folder)) &&
      realpathSync(folder) === folder
    )
      rmSync(folder, { recursive: true, maxRetries: 3 })
  }
}
