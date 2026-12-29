import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import type { Sample } from '../../../domain/identity/operations.js'

const number = z.number().int().nonnegative()
const signal = z.enum(['UP', 'DOWN', 'UNKNOWN'])
const incident = z
  .object({
    since: number,
    last: number,
    firstAlert: number.optional(),
    acknowledged: z.boolean(),
    sent: number.max(3)
  })
  .refine((x) => x.since <= x.last)
  .optional()
const schema = z.object({
  datasetId: z.uuid(),
  epoch: z.uuid(),
  asOf: number,
  app: signal,
  postgres: signal,
  backup: signal,
  offsite: signal,
  wal: signal,
  walAt: number.nullable(),
  disk: z.object({ freeBytes: number.nullable(), requiredBytes: number.nullable(), missing: z.boolean() }),
  maintenance: z
    .object({ start: number, end: number })
    .refine((x) => x.start < x.end)
    .nullable(),
  incidents: z.object({
    app: incident,
    postgres: incident,
    backup: incident,
    offsite: incident,
    wal: incident,
    disk: incident
  }),
  generations: z
    .array(
      z
        .object({
          completedAt: number,
          verifiedAt: number.nullable(),
          size: number,
          uploaded: z.boolean(),
          catchUp: z.boolean()
        })
        .refine((x) => !x.verifiedAt || x.verifiedAt >= x.completedAt)
    )
    .max(500)
})
export class OperationalStatusReader {
  constructor(private readonly directory?: string) {}
  async read(dataset: string, epoch: string, now: number): Promise<Sample | null> {
    if (!this.directory) return null
    try {
      const path = join(this.directory, 'status.json')
      if ((await stat(path)).size > 256 * 1024) return null
      const data = schema.parse(JSON.parse(await readFile(path, 'utf8')))
      if (
        data.datasetId !== dataset ||
        data.epoch !== epoch ||
        data.asOf > now ||
        (data.walAt ?? 0) > data.asOf ||
        data.generations.some((g) => Math.max(g.completedAt, g.verifiedAt ?? 0) > data.asOf)
      )
        return null
      const incidents: Sample['incidents'] = {}
      for (const k of ['app', 'postgres', 'backup', 'offsite', 'wal', 'disk'] as const) {
        const source = data.incidents[k]
        if (source && source.last <= data.asOf) incidents[k] = source
      }
      return { ...data, incidents }
    } catch {
      return null
    }
  }
}

import type { PoolClient } from 'pg'
import type { TransactionContext } from '../../../domain/shared/transaction-context.js'
export class IncidentLog {
  constructor(private readonly resolve: (tx: TransactionContext) => PoolClient) {}
  async acknowledged(tx: TransactionContext, epoch: string, channel: string, since: number) {
    return !!(
      await this.resolve(tx).query(
        `SELECT 1 FROM audit_logs WHERE action_code='OPS_ACKNOWLEDGED'
      AND after_state->>'epoch'=$1 AND after_state->>'code'=$2 AND after_state->>'start'=$3 LIMIT 1`,
        [epoch, channel, String(since)]
      )
    ).rowCount
  }
}
