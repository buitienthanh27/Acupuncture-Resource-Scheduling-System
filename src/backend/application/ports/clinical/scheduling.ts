import type { Course, Visit } from '../../../domain/clinical/intake.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { Hold } from '../../../domain/scheduling/model.js'
import type { ReadSnapshotContext, ReadSnapshotRunner } from '../../../domain/shared/read-snapshot-runner.js'
import type { ManualChoice, Program, Result, Snapshot } from '../../../domain/scheduling/model.js'
import type { Profile, forecast } from '../../../domain/scheduling/forecast.js'
import type { metrics } from '../../../domain/scheduling/simulation.js'

export interface Inputs {
  reviewAt?: number | null
  snapshot: Snapshot
  programs: readonly Program[]
  categoryNotices?: { visitId: string; status: 'DUE' | 'UNKNOWN'; day: number | null }[]
}
export interface Reader {
  runner: ReadSnapshotRunner
  read(context: ReadSnapshotContext): Promise<Inputs>
}
export type Job =
  | { type: 'evaluate'; snapshot: Snapshot; manual?: ManualChoice; programs?: readonly Program[] }
  | { type: 'forecast'; snapshot: Snapshot; profile: Profile | null; programs: readonly Program[] }
  | { type: 'simulate'; snapshot: Snapshot; horizon: number }
export type Output =
  | { type: 'evaluate'; result: Result; earlier?: string[] }
  | { type: 'forecast'; result: ReturnType<typeof forecast> }
  | { type: 'simulate'; result: Result; metrics: ReturnType<typeof metrics> }
export interface Executor {
  run(job: Job, signal: AbortSignal): Promise<Output>
}
export interface SchedulingDeps {
  reader: Reader
  executor: Executor
  require(
    actor: string,
    permission: 'board:read' | 'dispatch:evaluate' | 'capacity:forecast' | 'simulations:run'
  ): Promise<void>
  digest(data: string): string
}

export interface Waiting {
  visit: Visit
  course: Course
  waitUntil: number | null
  review: boolean
  prior: string[]
  previousPrimary: string | null
}
export interface LiveSession {
  id: string
  visit: string
  bed: string
  version: number
  source: string
  status: string
  start: number
  finish: number
  primary: string
  employees: string[]
  contact: boolean
  review: boolean
}
export interface ClinicalReader {
  reviewAt(tx: Tx): Promise<number | null>
  active(tx: Tx): Promise<LiveSession[]>
  holds(tx: Tx, asOf: number, omitSession?: string): Promise<Hold[]>
  waiting(tx: Tx, key: string, allocated?: string): Promise<Waiting[]>
}

export interface Selection {
  revision: string
  windowKey: string
  mode: Snapshot['mode']
  asOf: number
  expected: { visit: string; version: number; courseVersion: number; orderId: string; orderVersion: number }[]
  schedule: Result['schedule']
  source: 'RECOMMENDED_APPROVED' | 'MANUAL_OVERRIDE'
  exceptions: { earlier: string; later: string; reason: string }[]
}
export interface Assignment {
  plan: Result['schedule'][number]
  demand: Snapshot['queue'][number]
  policy: Snapshot['policy']
  reviewed?: { revision: string; configVersion: number; epoch: string }
  source: Selection['source'] | 'AUTO_ASSIGN'
  actor: string | null
  reason: string
  bypasses: { earlier: string; reason: string }[]
}
export interface ReservedGroup {
  session: string
  plan: Assignment['plan']
  source: string
  orderId: string
  orderVersion: number
  policyId: string
  unstarted: boolean
  noContact: boolean
}
export interface AllocationPort {
  lockOverdue(
    tx: Tx,
    now: number
  ): Promise<{ session: string; bed: string; employees: string[]; machines: string[]; steps: string[] }[]>
  invalidate(tx: Tx, session: string, steps: string[], at: number): Promise<void>
  reserved(tx: Tx, session: string, version: number, visit: string): Promise<ReservedGroup>
  replace(
    tx: Tx,
    plan: Assignment['plan'],
    session: string,
    departed: string,
    replacement: string,
    verifier: string,
    reason: string,
    at: number
  ): Promise<void>
  lock(tx: Tx, visits: readonly Waiting[]): Promise<void>
  reserve(tx: Tx, input: Assignment): Promise<string>
  wait(tx: Tx, visit: string, until: number, actor: string, reason: string): Promise<void>
}
