import { isAbsolute } from 'node:path'
import { z } from 'zod'

const port = z.coerce.number().int().min(1).max(65535)
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CLINICFLOW_OPS_DIRECTORY: z.string().refine(isAbsolute).optional(),
  CLINICFLOW_EXPORT_MAX_ROWS: z.coerce.number().int().min(1).max(1048575).optional(),
  PORT: port.default(3210),
  SPA_ORIGIN: z
    .url()
    .refine((value) => {
      const url = URL.parse(value)
      return (
        url?.origin === value &&
        ['http:', 'https:'].includes(url.protocol) &&
        ['127.0.0.1', 'localhost'].includes(url.hostname)
      )
    })
    .default('http://127.0.0.1:5173'),
  CLINICFLOW_DB_PORT: port.default(55438),
  CLINICFLOW_DB_NAME: z
    .string()
    .regex(/^[a-zA-Z0-9_]+$/)
    .optional(),
  CLINICFLOW_DB_USER: z
    .string()
    .regex(/^[a-zA-Z0-9_]+$/)
    .optional(),
  CLINICFLOW_DB_PASSWORD: z
    .string()
    .min(1)
    .refine((v) => v !== '<generate-locally>')
    .optional()
})

export function settings(env: NodeJS.ProcessEnv) {
  const parsed = envSchema.safeParse(env)
  if (!parsed.success) throw new Error('Invalid local configuration. Check .env.example.')
  const {
    NODE_ENV,
    PORT,
    SPA_ORIGIN,
    CLINICFLOW_DB_PORT,
    CLINICFLOW_DB_NAME: database,
    CLINICFLOW_DB_USER: user,
    CLINICFLOW_DB_PASSWORD: password
  } = parsed.data
  const db =
    database && user && password
      ? { host: '127.0.0.1' as const, port: CLINICFLOW_DB_PORT, database, user, password }
      : undefined
  if (!db && (database || user || password)) throw new Error('Incomplete database configuration.')
  return {
    ...(parsed.data.CLINICFLOW_OPS_DIRECTORY ? { opsDirectory: parsed.data.CLINICFLOW_OPS_DIRECTORY } : {}),
    mode: NODE_ENV,
    port: PORT,
    spaOrigin: SPA_ORIGIN,
    db,
    ...(parsed.data.CLINICFLOW_EXPORT_MAX_ROWS ? { exportMaxRows: parsed.data.CLINICFLOW_EXPORT_MAX_ROWS } : {})
  }
}

export type Settings = ReturnType<typeof settings>
