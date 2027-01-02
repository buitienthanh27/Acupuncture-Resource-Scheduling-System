// Times are UTC milliseconds. Durations in approved catalog versions are minutes.
export const minute = 60_000
export type Skill = 'DIRECT' | 'SETUP_DIRECT' | 'MACHINE_RUN' | 'CLOSEOUT'
export interface Interval {
  start: number
  end: number | null
}
export interface Qualification extends Interval {
  procedureId: string
  skills: readonly Skill[]
}
export interface Employee {
  id: string
  version: number
  employment: 'ACTIVE' | 'INACTIVE'
  duty: 'ON_DUTY' | 'OFF_DUTY' | 'ON_BREAK'
  pending: 'OFF_DUTY' | 'ON_BREAK' | null
  monitorLimit: number | null
  canTreat: boolean
  canExamine: boolean
  acceptsExam?: boolean
  hours?: { start: number; end: number }
  qualifications: readonly Qualification[]
}
export interface Bed {
  id: string
  version: number
  admin: 'ACTIVE' | 'DRAINING' | 'MAINTENANCE' | 'RETIRED'
  kind: 'EXAM_DESK' | 'TREATMENT_BED'
  state: 'READY' | 'RESERVED' | 'IN_TREATMENT' | 'CLEANING'
}
export interface Machine {
  id: string
  version: number
  admin: 'ACTIVE' | 'MAINTENANCE' | 'RETIRED'
  device: string
  mobility: 'FIXED_TO_STATION' | 'PORTABLE_POOL'
  location: string | null
}
export interface Hold extends Interval {
  kind: 'BED' | 'MACHINE' | 'STAFF_DIRECT' | 'MONITOR' | 'EXAM_DESK'
  id: string
  phase: 'ACTUAL' | 'PLANNED'
  stepId: string
  transfer?: boolean
  examination?: boolean
}
export interface OrderItem {
  id: string
  procedureId: string
  versionId: string
  device: string | null
  dependsOn: readonly string[]
  steps: readonly {
    stepKind: Skill
    durationMinutes: number
    allowCloseoutHandoff: boolean
    requiresDoctor?: boolean | undefined
  }[]
}
export interface Program {
  packageId: string
  packageVersion: number
  items: readonly OrderItem[]
  orderFlexible: boolean
  packageFlexible: boolean
}
export interface ManualChoice {
  visit: string
  bed: string
  employee: string | null
  machine: string | null
  monitor: string | null
  closer: string | null
  mover: string | null
}
export interface Demand extends Program {
  manual?: ManualChoice
  // Only a signed pair of order items can enable MACHINE_RUN with DIRECT.
  runWithDirect?: readonly [string, string]
  allowSameEmployee?: boolean
  id: string
  patient: string
  windowKey: string
  queued: number
  version: number
  courseVersion: number
  orderId: string
  orderVersion: number
  diagnosisVersion: number
  // Compiled from source evidence inside the server. Never accepted from the desk.
  guard: 'ELIGIBLE' | 'MISSING' | 'CLINICAL_HOLD' | 'OVER_LIMIT'
  prior: readonly string[]
  previousPrimary: string | null
  bypasses: number
  waitUntil: number | null
  needsExam: boolean
}
export interface Policy {
  id: string
  version: number
  exam: number
  between: number
  cleanup: number
  transition: number
  move: number
  candidates: number
  horizon: number
  budgetMs: number
  sequence?: 'FIXED' | 'FLEXIBLE'
  tieBreakMode: 'CONTINUITY' | 'BALANCE_LOAD'
  waitAlertBypasses: number
  waitAlertMinutes: number
}
export interface Stamp {
  epoch: string
  revision: string
  configVersion: number
  windowKey: string
}
export interface Snapshot extends Stamp {
  asOf: number
  shiftEnd: number
  originalEnd?: number
  effectiveCutoff: number
  accepting: boolean
  recovery: boolean
  mode: 'RECOMMEND_ONLY' | 'AUTO_ASSIGN'
  autoResumeRequired: boolean
  policy: Policy
  employees: readonly Employee[]
  beds: readonly Bed[]
  machines: readonly Machine[]
  holds: readonly Hold[]
  queue: readonly Demand[]
}
export interface Part {
  item: string
  kind: Skill | 'MOVE' | 'EXAM'
  employee: string
  equipment: string | null
  start: number
  end: number
  busyUntil: number
  deskUntil?: number
}
export interface Placement {
  visit: string
  bed: string
  start: number
  treatmentEnd: number
  release: number
  parts: Part[]
}
export type Schedule = readonly Placement[]
export interface Budget {
  candidates: number
  budgetMs: number
}
export interface Score {
  completedWithinH: number
  waitingCost: number
  priorServiceMatches: number
  previousPrimaryMatches: number
  cohesion: number
  loadVector: number[]
  key: string
}
export type Stop =
  'BEST_FOUND' | 'CANDIDATE_LIMIT' | 'BEST_FOUND_TIME_LIMIT' | 'NO_FEASIBLE_PLAN_WITHIN_BUDGET' | 'CANCELLED'
export interface Result {
  schedule: Schedule
  score: Score
  horizon: number
  exploredCount: number
  termination: Stop
  skipped: { visit: string; reason: string }[]
}
export const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
export const cohort = (s: Snapshot) =>
  s.queue
    .filter((v) => v.windowKey === s.windowKey && v.queued <= s.asOf)
    .sort((a, b) => a.queued - b.queued || byId(a, b))
export const onlineEnd = (s: Snapshot) => Math.min(s.shiftEnd, s.asOf + s.policy.horizon * minute)
// Parts stay in prescription order even when a direct step runs before machine closeout.
export function insertedStep(parts: readonly Part[]) {
  return parts.findIndex((part, index) => {
    if (part.kind !== 'DIRECT') return false
    const close = parts[index - 1]
    return close?.kind === 'CLOSEOUT' && part.start < close.end
  })
}
