import { z } from 'zod'

// Synthetic identifiers only. No live UUID, patient name, clinical record or arbitrary metadata.
const id = z.string().regex(/^[A-Za-z][A-Za-z0-9_@-]{0,31}$/)
const synthetic = z.string().regex(/^S[1-9][0-9]{0,8}$/)
const tick = z.int().nonnegative().max(8640000000000000)
const range = { start: tick, end: tick.nullable() }
const positive = z.int32().positive()
const count = z.int32().nonnegative()
const skill = z.enum(['DIRECT', 'SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT'])
const sequence = z.enum(['FIXED', 'FLEXIBLE'])
const resource = { id, version: positive }
const item = z.strictObject({
  id,
  procedureId: id,
  versionId: id,
  device: id.nullable(),
  dependsOn: z.array(id),
  steps: z
    .array(z.strictObject({ stepKind: skill, durationMinutes: positive, allowCloseoutHandoff: z.boolean() }))
    .nonempty()
})
const visitor = z.strictObject({
  id: synthetic,
  patient: synthetic,
  windowKey: id,
  queued: tick,
  version: positive,
  courseVersion: positive,
  orderId: synthetic,
  orderVersion: positive,
  diagnosisVersion: positive,
  guard: z.enum(['ELIGIBLE', 'MISSING', 'CLINICAL_HOLD', 'OVER_LIMIT']),
  prior: z.array(id),
  previousPrimary: id.nullable(),
  bypasses: count,
  waitUntil: tick.nullable(),
  needsExam: z.boolean(),
  packageId: id,
  packageVersion: positive,
  orderFlexible: z.boolean(),
  packageFlexible: z.boolean(),
  items: z.array(item).nonempty()
})
const employee = z.strictObject({
  ...resource,
  employment: z.enum(['ACTIVE', 'INACTIVE']),
  duty: z.enum(['ON_DUTY', 'OFF_DUTY', 'ON_BREAK']),
  pending: z.enum(['OFF_DUTY', 'ON_BREAK']).nullable(),
  canTreat: z.boolean(),
  canExamine: z.boolean(),
  monitorLimit: count.nullable(),
  qualifications: z.array(
    z
      .strictObject({ ...range, procedureId: id, skills: z.array(skill).nonempty() })
      .refine((x) => x.end === null || x.end > x.start)
  )
})
const policy = z.strictObject({
  ...resource,
  exam: positive,
  between: positive,
  cleanup: positive,
  transition: count,
  move: positive,
  candidates: positive,
  horizon: positive,
  budgetMs: positive.min(50).max(2000),
  sequence,
  tieBreakMode: z.enum(['CONTINUITY', 'BALANCE_LOAD']),
  waitAlertBypasses: positive,
  waitAlertMinutes: positive
})
const snapshot = z.strictObject({
  asOf: tick,
  shiftEnd: tick,
  effectiveCutoff: tick,
  accepting: z.boolean(),
  recovery: z.literal(false),
  mode: z.literal('RECOMMEND_ONLY'),
  autoResumeRequired: z.literal(false),
  epoch: id,
  revision: z.string().regex(/^\d{1,20}$/),
  configVersion: positive,
  windowKey: id,
  policy,
  queue: z.array(visitor),
  employees: z.array(employee),
  beds: z.array(
    z.strictObject({
      ...resource,
      kind: z.enum(['TREATMENT_BED', 'EXAM_DESK']),
      admin: z.enum(['ACTIVE', 'DRAINING', 'MAINTENANCE', 'RETIRED']),
      state: z.enum(['READY', 'RESERVED', 'IN_TREATMENT', 'CLEANING'])
    })
  ),
  machines: z.array(
    z.strictObject({
      ...resource,
      device: id,
      admin: z.enum(['ACTIVE', 'MAINTENANCE', 'RETIRED']),
      mobility: z.enum(['FIXED_TO_STATION', 'PORTABLE_POOL']),
      location: id.nullable()
    })
  ),
  holds: z.array(
    z.strictObject({
      ...range,
      kind: z.enum(['BED', 'MACHINE', 'STAFF_DIRECT', 'MONITOR', 'EXAM_DESK']),
      id,
      phase: z.enum(['ACTUAL', 'PLANNED']),
      stepId: id
    })
  )
})
export const scenario = z
  .strictObject({ dataset: z.literal('SYNTHETIC'), seed: id, snapshot, horizon: tick })
  .refine(
    ({ snapshot: s, horizon: h }) =>
      h > s.asOf &&
      h <= s.shiftEnd &&
      new Set(s.queue.map((v) => v.patient)).size === s.queue.length &&
      s.queue.every(
        (v) =>
          v.windowKey === s.windowKey && v.queued <= s.asOf && new Set(v.items.map((i) => i.id)).size === v.items.length
      )
  )
