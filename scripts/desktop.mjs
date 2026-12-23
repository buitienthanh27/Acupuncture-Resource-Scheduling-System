import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const smoke = process.argv.includes('--smoke')
const demo = process.argv.includes('--demo')
const verify = process.argv.includes('--verify-demo')
const entry = path.resolve(demo ? 'scripts/demo/main.mjs' : smoke ? 'tests/desktop/smoke.mjs' : 'dist/desktop/main.js')
if (!existsSync('dist/frontend/index.html') || !existsSync('dist/backend/main.js') || !existsSync(entry)) {
  console.error('Run npm run build:desktop first.')
  process.exit(1)
}
const electron = createRequire(import.meta.url)('electron')
const profile = path.resolve('tmp', demo ? (verify ? 'demo-check' : 'demo-three-roles') : smoke ? 'oc01-smoke' : 'oc01-dev')
// The renderer and Electron launcher do not need the backend environment.
const env = { CLINICFLOW_NODE_BINARY: process.execPath }
for (const name of ['SystemRoot', 'WINDIR', 'ComSpec', 'TEMP', 'TMP', 'LOCALAPPDATA', 'APPDATA',
  'USERPROFILE', 'PATH', 'HOME', 'DISPLAY', 'XDG_RUNTIME_DIR', 'LANG']) {
  if (process.env[name]) env[name] = process.env[name]
}
const child = spawn(electron, [entry, '--user-data-dir=' + profile, ...(verify ? ['--verify-demo'] : [])], {
  // Hiding the Windows process also suppresses the first BrowserWindow.show().
  stdio: 'inherit', env, windowsHide: smoke || verify,
})
child.on('error', () => { console.error('Run npm run desktop:install first.'); process.exitCode = 1 })
child.on('exit', code => { process.exitCode = code ?? 1 })
