import { expect, it } from 'vitest'
import { workflowAccess } from '../../src/backend/domain/identity/workflow.js'
import { readMigration } from '../migrations.js'

const defaults = { qr: true, drafts: true, history: true, simulation: true, services: true, allocation: true }

it('POS-24-S1/S2 starts with six independent switches and lets authorized staff finish assigned work', async () => {
  const schema = await readMigration('061_web_configuration')
  for (const field of ['qr', 'record_drafts', 'history_import', 'simulation', 'service_values', 'allocation'])
    expect(schema).toContain(field + '_enabled boolean NOT NULL DEFAULT true')
  const all = workflowAccess(defaults)
  expect(Object.values(all).every(Boolean)).toBe(true)
  expect(workflowAccess({ ...defaults, drafts: false })).toEqual({ ...all, createDraft: false })
  for (const field of ['qr', 'history', 'simulation'])
    expect(workflowAccess({ ...defaults, [field]: false })).toEqual({ ...all, [field]: false })
})

it.each([
  [false, false, false, false],
  [false, true, false, false],
  [true, false, true, false],
  [true, true, true, true]
])(
  'POS-24-S3/S4 services=%s allocation=%s limits visibility without altering the saved configuration',
  (services, allocation, viewServices, viewAllocation) => {
    const saved = Object.freeze({ ...defaults, services, allocation })
    expect(workflowAccess(saved)).toMatchObject({ viewServices, viewAllocation, finishAssignedDraft: true })
    expect(saved).toEqual({ ...defaults, services, allocation })
  }
)
