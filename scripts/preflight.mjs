import { readFileSync } from 'node:fs'

const { engines } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)))
if (process.versions.node !== engines.node) {
  console.error('ClinicFlow requires Node.js ' + engines.node + '. Select it locally before npm ci.')
  process.exitCode = 1
}
