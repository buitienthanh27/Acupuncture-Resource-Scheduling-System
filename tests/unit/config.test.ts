import { expect, it } from 'vitest'
import { settings } from '../../src/backend/config/settings.js'
import { createLogger } from '../../src/backend/common/logging.js'

it('accepts a specific local origin and never falls through to ambient PG credentials', () => {
  expect(settings({ PGHOST: 'remote' }).db).toBeUndefined()
  expect(settings({}).spaOrigin).toBe('http://127.0.0.1:5173')
  for (const SPA_ORIGIN of ['*', 'https://example.org', 'http://localhost/a', 'file:///a', 'http://u@localhost']) {
    expect(() => settings({ SPA_ORIGIN })).toThrow('Invalid local configuration')
  }
  expect(() => settings({ CLINICFLOW_DB_PASSWORD: 'excluded' })).toThrow('Incomplete database configuration.')
})

it('redacts credentials, raw errors and request data from Pino', () => {
  let output = ''
  const log = createLogger({
    write: (value) => {
      output += value
    }
  })
  const secret = 'test-sensitive-value'
  log.error(
    {
      password: secret,
      db: { password: secret },
      err: new Error(secret),
      req: { headers: { authorization: secret }, body: { name: secret } },
      connectionString: secret
    },
    'failure'
  )
  expect(output).toContain('failure')
  expect(output).not.toContain(secret)
})
