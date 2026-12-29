import { pino, type DestinationStream } from 'pino'

export function createLogger(destination?: DestinationStream) {
  const fields = [
    'password',
    'secret',
    'token',
    'cookie',
    'authorization',
    'connectionString',
    'CLINICFLOW_DB_PASSWORD',
    'DATABASE_URL',
    'err',
    'stack',
    'launchKey'
  ]
  return pino(
    {
      base: null,
      redact: { paths: [...fields.flatMap((key) => [key, '*.' + key]), 'req.headers', 'req.body'], remove: true }
    },
    destination
  )
}
