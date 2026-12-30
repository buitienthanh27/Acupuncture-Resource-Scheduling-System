import { expect, it, vi } from 'vitest'
import type { FlowActor, WorkflowChange } from '../../src/backend/application/contracts/clinical-flow.js'
import type { FlowStore, FlowVisit } from '../../src/backend/application/ports/clinical/flow.js'
import type { Identity } from '../../src/backend/application/ports/clinical/intake.js'
import type { OrderVerificationStore } from '../../src/backend/application/ports/clinical/order-verification.js'
import type { CurrentOrder, OrderDependencies } from '../../src/backend/application/ports/clinical/orders.js'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'
import { requireFlowAction } from '../../src/backend/application/use-cases/patients/visit-workflow.js'
import { OrderVerification } from '../../src/backend/application/use-cases/treatments/order-verification.js'
import { canCopyOrder, previewReuse } from '../../src/backend/application/use-cases/treatments/reuse-order.js'

const order: CurrentOrder = {
  id: 'order',
  version: 1,
  evidence: {},
  review: null,
  pairs: [],
  started: [],
  sequence: 'FIXED',
  ack: null,
  pkg: { id: 'package', code: 'PKG', name: 'Gói mẫu', version: 1, procedureIds: ['procedure'], defaultSessions: 1 },
  code: { id: 'code', code: 'C', name: 'Mã mẫu', version: 1 },
  diagnosisId: 'diagnosis',
  items: [
    { orderItemId: 'item', procedureId: 'procedure', procedureVersionId: 'method', requestedOrder: 1, dependsOn: [] }
  ]
}

it('POS-02/S3 POS-10/S1 POS-25/S2 checks the same signed order and active policy at all reuse previews', async () => {
  const tx = {} as TransactionContext
  const source = {
    visitId: 'source',
    orderId: order.id,
    diagnosisId: order.code.id,
    version: 1,
    employeeId: 'doctor',
    signerId: 'operator'
  }
  const method = { procedureId: 'procedure', id: 'method', name: 'Thủ thuật mẫu' }
  const catalog = { diagnoses: [order.code], methods: [method] }
  const readOrder = vi.fn(async () => order)
  const treatmentOptions = vi.fn(async () => catalog)
  const d = {
    orders: { readOrder },
    resources: { configuration: async () => ({ version: 2, policy: { maxOrderProcedures: 1 } }), treatmentOptions }
  } as unknown as OrderDependencies
  const preview = () => previewReuse(d, tx, source, 2)
  expect(await previewReuse(d, tx, null, 2)).toBeNull()
  expect(readOrder).not.toHaveBeenCalled()
  expect(await previewReuse(d, tx, { ...source, orderId: 'other' }, 2)).toBeNull()
  expect(await previewReuse(d, tx, source, 3)).toBeNull()
  readOrder.mockResolvedValueOnce({ ...order, items: [...order.items, { ...order.items[0]!, orderItemId: 'second' }] })
  expect(await preview()).toBeNull()
  expect(treatmentOptions).not.toHaveBeenCalled()
  treatmentOptions.mockResolvedValueOnce({ ...catalog, diagnoses: [] })
  expect(await preview()).toBeNull()
  treatmentOptions.mockResolvedValueOnce({ ...catalog, methods: [{ ...method, procedureId: 'other' }] })
  expect(await preview()).toBeNull()
  treatmentOptions.mockResolvedValueOnce({ ...catalog, methods: [{ ...method, id: 'next-version' }] })
  expect(await preview()).toBeNull()
  expect(await preview()).toEqual({ sourceOrderId: order.id, sourceVersion: 1, services: [method.name] })
})

it('POS-10-S1 copies an eligible version and rejects a prior review, authorized pair or stale history', () => {
  expect(canCopyOrder(order, 1)).toBe(true)
  expect(canCopyOrder(order, 2)).toBe(false)
  expect(canCopyOrder({ ...order, pairs: [['a', 'b']] }, 1)).toBe(false)
  expect(canCopyOrder({ ...order, evidence: { historyChanged: true } }, 1)).toBe(false)
  expect(canCopyOrder({ ...order, items: [{ ...order.items[0]!, dependsOn: ['a'] }] }, 1)).toBe(false)
  expect(
    canCopyOrder(
      {
        ...order,
        review: {
          patientId: 'patient',
          visitId: 'visit',
          primaryCode: 'C',
          catalogId: 'code',
          historyRevision: 'revision',
          actor: 'doctor',
          decision: 'CONTINUE',
          reason: 'Đối chiếu',
          source: 'Sổ',
          reviewedAt: 1
        }
      },
      1
    )
  ).toBe(false)
})

it('POS-10-S2/S3 verifies the displayed version and resolves only with permission in this position', async () => {
  const tx = {} as TransactionContext
  const clinic = {} as OrderDependencies
  const flow = {} as FlowStore
  const store = {
    current: vi.fn(async () => ({ id: 'verify', version: 2 })),
    finish: vi.fn()
  } as unknown as OrderVerificationStore
  const request = {
    action: 'RESOLVE_ORDER_VERIFICATION',
    visitId: 'visit',
    visitVersion: 1,
    verificationId: 'verify',
    verificationVersion: 1,
    decision: 'EXAM',
    reason: 'Thiếu căn cứ',
    key: 'key',
    expectedRecoveryEpoch: 'epoch',
    expectedConfigVersion: 1
  } satisfies WorkflowChange
  const doctor: FlowActor = {
    position: 'DOCTOR',
    accountId: 'doctor',
    stationId: 'station',
    employeeId: 'employee',
    actions: ['READ_DETAIL', 'VERIFY_EXTERNAL_ORDER'],
    mayCompleteRecord: false,
    mayRecordDischarge: false,
    mayCloseCourse: false,
    mayApproveResume: false,
    mayReviewCategory: false,
    mayConfirmForOther: false
  }
  expect(() => requireFlowAction({ ...doctor, position: 'DISPATCH' }, request)).toThrow('FORBIDDEN')
  expect(() => requireFlowAction({ ...doctor, actions: ['READ_DETAIL', 'SIGN_ORDER'] }, request)).toThrow('FORBIDDEN')
  expect(() => requireFlowAction(doctor, { ...request, decision: 'SIGN' })).toThrow('FORBIDDEN')
  const service = new OrderVerification(clinic, flow, store)
  const visit = { visitId: 'visit', version: 1, state: 'PENDING_EXTERNAL', sessionId: null } as FlowVisit
  await expect(service.resolve(tx, doctor, visit, {} as Identity, request)).rejects.toThrow('STALE_REVISION')
  expect(store.finish).not.toHaveBeenCalled()
})
