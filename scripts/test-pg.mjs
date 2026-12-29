import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const env = process.env
if (env.CLINICFLOW_TEST_DB !== 'clinicflow_test' || env.CLINICFLOW_DB_NAME !== env.CLINICFLOW_TEST_DB ||
    env.CLINICFLOW_DB_USER !== 'clinicflow_dev' || !env.CLINICFLOW_DB_PASSWORD || !env.CLINICFLOW_DB_PORT) {
  console.error('Not Run: explicit isolated clinicflow_test configuration required. See README.')
  process.exitCode = 2
} else {
  const cli = fileURLToPath(new URL('../node_modules/vitest/vitest.mjs', import.meta.url))
  const result = spawnSync(process.execPath, [cli, 'run', '--exclude=tmp/**', 'tests/integration'], { stdio: 'inherit' })
  process.exitCode = result.status ?? 1
}
