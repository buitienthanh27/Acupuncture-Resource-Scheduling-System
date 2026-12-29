import type { Router, RequestHandler } from 'express'
import { z } from 'zod'
import type { ExecuteTreatment, Command } from '../../application/use-cases/treatments/execution.js'

export function registerExecution(router: Router, auth: RequestHandler, json: RequestHandler, api: ExecuteTreatment) {
  const id = z.uuid(),
    version = z.int32().positive(),
    note = z.string().trim().min(1).max(500)
  function register(path: string, kind: Command['kind'], shape: z.ZodRawShape = {}, effective = true) {
    const data = z.strictObject({
      visitId: id,
      bedId: id,
      expectedSessionVersion: version,
      ...(effective ? { effectiveAt: z.int().positive().optional() } : {}),
      ...shape
    })
    const schema = z.strictObject({ reason: note, expectedConfigVersion: version, expectedRecoveryEpoch: id, data })
    router.post('/sessions/:sessionId/' + path, auth, json, async (req, res) => {
      const key = id.parse(req.header('Idempotency-Key'))
      const { expectedConfigVersion, expectedRecoveryEpoch: epoch, reason, data } = schema.parse(req.body)
      const params = z.record(z.string(), id).parse(req.params)
      res.json(
        await api.execute({ actor: res.locals.actor, epoch, reason, key, expectedConfigVersion }, {
          kind,
          ...params,
          ...data
        } as Command)
      )
    })
  }
  const bed = 'bed-segments/:reservationId/',
    step = 'steps/:stepId/',
    move = 'moves/:moveId/'
  register(bed + 'contact', 'CONTACT')
  register(bed + 'verify-unused', 'VERIFY_UNUSED', {}, false)
  register(bed + 'vacate', 'VACATE', { startCleanup: z.boolean().optional(), employeeId: id.optional() })
  register(bed + 'start-cleanup', 'START_CLEANUP', { employeeId: id })
  register(bed + 'reassign-cleanup', 'REASSIGN_CLEANUP', { employeeId: id })
  register(bed + 'confirm-cleanup', 'CONFIRM_OLD')
  register('confirm-cleanup', 'CONFIRM_CLEANUP', { reservationId: id })
  register(step + 'start', 'START', { employeeId: id, revalidate: z.literal(true).optional() })
  register(step + 'complete', 'COMPLETE', { employeeId: id })
  register(step + 'pause', 'PAUSE', { employeeId: id })
  register(step + 'resume-approval', 'APPROVE_RESUME', { pauseId: id, employeeId: id, source: note }, false)
  register(step + 'resume', 'RESUME', { pauseId: id, employeeId: id })
  register(step + 'handoff', 'HANDOFF', { employeeId: id, recipientId: id })
  register(step + 'ack-overdue', 'ACK', { alarmId: note }, false)
  register(move + 'start', 'START_MOVE', { employeeId: id, machineId: id })
  register(move + 'complete', 'COMPLETE_MOVE', { employeeId: id, machineId: id })
  register('incidents', 'INCIDENT', {
    incident: z.enum(['BED', 'MACHINE', 'MONITOR', 'CLEANER']),
    stepId: id.optional(),
    machineId: id.optional(),
    employeeId: id.optional(),
    reservationId: id.optional()
  })
  register('swap-machine', 'SWAP', { machineId: id, replacementId: id, stepId: id })
  register(
    'transfer-approval',
    'TRANSFER_APPROVAL',
    { targetBedId: id, targetVersion: version, incidentId: id, employeeId: id, source: note },
    false
  )
  register('transfer-bed', 'TRANSFER', {
    targetBedId: id,
    targetVersion: version,
    incidentId: id,
    employeeId: id,
    replacementId: id.optional()
  })
  register(
    'amend-order',
    'AMEND',
    {
      orderVersion: version,
      employeeId: id,
      source: note,
      appendVersionIds: z.array(id),
      removeItemIds: z.array(id).optional()
    },
    false
  )
  register(
    'corrections',
    'CORRECT',
    { stepId: id, segmentId: id, employeeId: id, start: z.int().positive(), end: z.int().positive(), evidence: note },
    false
  )
  register('finish-treatment', 'FINISH')
  register('interrupt', 'INTERRUPT', { decision: z.enum(['PRESERVE', 'COUNT']) })
}
