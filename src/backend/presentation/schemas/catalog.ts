import { z } from 'zod'

const string = (n: number) => z.string().trim().min(1).max(n)
export const id = z.uuid()
const positive = z.int32().positive()
const code = string(32).regex(/^[A-Z0-9_-]+$/)
export const date = z.iso.datetime({ offset: true }).transform((v) => Date.parse(v))
const skill = z.enum(['DIRECT', 'SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT'])
const admin = z.enum(['ACTIVE', 'MAINTENANCE', 'RETIRED'])
const concurrency = {
  sequence: z.enum(['FIXED', 'FLEXIBLE']).default('FIXED'),
  concurrentPairs: z.array(z.tuple([id, id])).default([])
}
const patch = { expectedVersion: positive }
export const envelope = z.strictObject({
  expectedConfigVersion: positive,
  expectedRecoveryEpoch: id,
  reason: string(255),
  data: z.unknown()
})
export const createEmployeeEnvelope = envelope.extend({
  reason: z
    .string()
    .trim()
    .max(255)
    .optional()
    .transform((value) => value || 'Tạo hồ sơ nhân viên')
})

export const bed = z.strictObject({
  code,
  name: string(100),
  kind: z.enum(['EXAM_DESK', 'TREATMENT_BED']),
  zone: string(64),
  sortOrder: z.int32()
})
export const machine = z.strictObject({
  storageZone: string(64).nullable().optional(),
  code,
  name: string(100),
  device: string(32),
  mobility: z.enum(['FIXED_TO_STATION', 'PORTABLE_POOL'])
})
export const employee = z.strictObject({
  code,
  name: string(120),
  jobTitle: string(80),
  canTreat: z.boolean(),
  canExamine: z.boolean()
})
// JSON patches omit missing fields. Keep that distinction under exactOptionalPropertyTypes.
export function defined<T extends object>(value: T) {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as {
    [P in keyof T]: Exclude<T[P], undefined>
  }
}

export const bedPatch = z
  .strictObject({
    ...patch,
    admin: admin.optional(),
    patch: bed.omit({ code: true, kind: true }).partial().transform(defined)
  })
  .transform(defined)
export const machinePatch = z
  .strictObject({ ...patch, admin: admin.optional(), patch: machine.omit({ code: true }).partial().transform(defined) })
  .transform(defined)
export const employeePatch = z
  .strictObject({
    ...patch,
    employment: z.enum(['ACTIVE', 'INACTIVE']).optional(),
    patch: employee.omit({ code: true }).partial().transform(defined)
  })
  .transform(defined)
export const duty = z.strictObject({ ...patch, targetStatus: z.enum(['ON_DUTY', 'OFF_DUTY', 'ON_BREAK']) })
export const limit = z.strictObject({ ...patch, limit: z.int32().nonnegative() })
export const swap = z
  .strictObject({ ...patch, remove: id.nullable(), install: id.nullable(), storageZone: string(64).optional() })
  .transform(defined)
export const term = z.strictObject({
  ...patch,
  procedureId: id,
  start: date,
  end: date.nullable(),
  skills: z.array(skill).min(1).max(4)
})
export const reviseTerm = z.strictObject({
  ...patch,
  procedureId: id,
  targetStart: z.number().finite(),
  replacement: z.strictObject({ skills: z.array(skill).min(1).max(4), end: date.nullable() }).nullable()
})
export const preferences = z.strictObject({
  tieBreakMode: z.enum(['CONTINUITY', 'BALANCE_LOAD']),
  waitAlertBypasses: positive,
  waitAlertMinutes: positive,
  overdueReminderMinutes: positive
})
const windows = z.array(z.strictObject({ code, start: string(5), end: string(5) }))
export const calendar = z.strictObject({
  ...patch,
  calendar: z
    .strictObject({
      timezone: z.literal('Asia/Ho_Chi_Minh'),
      transferHoldMinutes: positive.optional(),
      cutoffBeforeEndMinutes: positive,
      windows: windows.min(1),
      weekly: z
        .array(z.strictObject({ weekday: positive.max(7), windows }))
        .max(7)
        .optional(),
      exceptions: z.array(z.strictObject({ date: z.iso.date(), windows })).optional()
    })
    .transform(defined)
})

const procedure = z.strictObject({
  name: string(120),
  requiredDeviceType: string(32).nullable(),
  steps: z
    .array(
      z.strictObject({
        stepOrder: positive,
        stepKind: skill,
        durationMinutes: positive,
        allowCloseoutHandoff: z.boolean(),
        requiresDoctor: z.boolean().optional()
      })
    )
    .min(1),
  totalMinutes: positive
})
const service = z.strictObject({
  name: string(150),
  procedureIds: z.array(id).min(1),
  defaultSessions: positive.nullable(),
  ...concurrency
})
const policy = z.strictObject({
  exam: positive,
  between: positive,
  cleanup: positive,
  transition: z.int32().nonnegative(),
  move: positive,
  budgetMs: positive.min(50).max(2000),
  horizon: positive,
  candidates: positive,
  uses: positive,
  returnDays: positive,
  reviewAfter: positive,
  categoryReviewDay: positive.nullish(),
  maxOrderProcedures: positive.nullish(),
  clinicalLimitMode: z.enum(['CATEGORY', 'PROCEDURE', 'BOTH']).nullish(),
  ...concurrency
})
export const definitions = {
  procedures: z.strictObject({ code, data: procedure }),
  packages: z.strictObject({ code, data: service }),
  policies: z.strictObject({ code: z.literal('DEFAULT'), data: policy }),
  'diagnosis-codes': z.strictObject({ code: string(64), data: z.strictObject({ name: string(200) }) })
}
export const transition = z.strictObject({ code: string(64), rowVersion: positive, replaces: id.nullable() })
export const rowVersion = positive
