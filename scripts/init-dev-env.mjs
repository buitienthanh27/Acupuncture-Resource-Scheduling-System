import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const sample = readFileSync(new URL('../.env.example', import.meta.url), 'utf8')
const local = sample.replace('<generate-locally>', randomBytes(32).toString('hex'))
try {
  writeFileSync(new URL('../.env', import.meta.url), local, { flag: 'wx', mode: 0o600 })
} catch (error) {
  if (error.code !== 'EEXIST') throw error
  console.info('Existing .env preserved')
}
