import express from 'express'
import { z } from 'zod'
import { positions } from '../../domain/identity/positions.js'
import type { ListTemplates, ManageTemplate } from '../../application/use-cases/identity/templates.js'

export function templateRouter(list: ListTemplates, change: ManageTemplate) {
  const router = express.Router({ strict: true, caseSensitive: true })
  const json = express.json({ limit: '8kb' })
  const fields = { name: z.string().trim().min(1).max(80), actions: z.array(z.string().min(1).max(50)).max(50) }
  const expectedVersion = z.int32().positive()
  router.get('/role-templates', async (_req, res) => res.json(await list.execute(res.locals.hash)))
  router.post('/role-templates', json, async (req, res) => {
    const input = z.strictObject({ ...fields, position: z.enum(positions) }).parse(req.body)
    res.status(201).json(await change.execute(res.locals.hash, { kind: 'create', ...input }))
  })
  router.patch('/role-templates/:id', json, async (req, res) => {
    const input = z.strictObject({ ...fields, expectedVersion }).parse(req.body)
    res.json(await change.execute(res.locals.hash, { kind: 'update', id: z.uuid().parse(req.params.id), ...input }))
  })
  router.delete('/role-templates/:id', json, async (req, res) => {
    const input = z.strictObject({ expectedVersion }).parse(req.body)
    res.json(await change.execute(res.locals.hash, { kind: 'stop', id: z.uuid().parse(req.params.id), ...input }))
  })
  router.post('/role-templates/:id/assign', json, async (req, res) => {
    const input = z
      .strictObject({ expectedVersion, userId: z.uuid(), expectedUserVersion: expectedVersion })
      .parse(req.body)
    res.json(await change.execute(res.locals.hash, { kind: 'assign', id: z.uuid().parse(req.params.id), ...input }))
  })
  return router
}
