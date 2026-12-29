import { z } from 'zod'
import { id } from './catalog.js'

const name = z.string().trim().normalize().min(1).max(128)
const notes = z.string().trim().max(1000)
const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9_-]{1,32}$/)
const target = { id, version: z.int32().positive() }
export const conditionChange = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('approvePair'),
    groupId: id,
    machineVersionId: id,
    directVersionId: id,
    allowSameEmployee: z.boolean(),
    previousId: id.nullable()
  }),
  z.strictObject({ kind: z.literal('retirePair'), id }),
  z.strictObject({ kind: z.literal('group'), code, name, notes }),
  z.strictObject({ kind: z.literal('detail'), groupId: id, code, name, notes }),
  z.strictObject({ kind: z.literal('editDetail'), ...target, groupId: id, name, notes, active: z.boolean() }),
  z.strictObject({ kind: z.literal('room'), code, name, notes }),
  z.strictObject({ kind: z.literal('editRoom'), ...target, name, notes }),
  z.strictObject({ kind: z.literal('remove'), ...target, entity: z.enum(['group', 'detail', 'room']) }),
  z.strictObject({ kind: z.literal('update'), ...target, name, notes, active: z.boolean() }),
  z.strictObject({ kind: z.literal('withdraw'), ...target }),
  z.strictObject({
    kind: z.literal('publish'),
    ...target,
    template: z.strictObject({
      fields: z.array(name),
      sessions: z.int32().positive().nullable(),
      notes,
      procedures: z.array(id).min(1),
      diagnoses: z.array(id)
    })
  })
])
