import { expect, it, vi } from 'vitest'
import { trackOpenCourses } from '../../src/backend/application/use-cases/patients/patient-activity.js'
import type { FlowActor, CourseTrackingQuery } from '../../src/backend/application/contracts/clinical-flow.js'
import type { TrackedCourse } from '../../src/backend/application/ports/clinical/patient-identity.js'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'
import { checkActions, selectableActions, templateActions } from '../../src/backend/domain/identity/templates.js'

const action = 'TRACK_OPEN_COURSES'
const clerk: FlowActor = {
  accountId: 'quay',
  position: 'RECEPTION',
  stationId: 'browser',
  employeeId: null,
  mayCompleteRecord: false,
  mayRecordDischarge: false,
  mayCloseCourse: false,
  mayApproveResume: false,
  mayReviewCategory: false,
  mayConfirmForOther: false
}
const tx = {} as TransactionContext
const now = Date.parse('2026-12-12T00:02:00+07:00')
const range: CourseTrackingQuery = { from: '2026-12-10', to: '2026-12-12', filter: 'ALL', limit: 25 }

it('POS-16-S3 adds only an opt-in action and rejects other positions or ordinary reception before reading', async () => {
  expect(templateActions.RECEPTION).not.toContain(action)
  expect(selectableActions('RECEPTION')).toContain(action)
  for (const role of ['DISPATCH', 'DOCTOR', 'GUIDE', 'TECHNICIAN', 'RECORDS'] as const)
    expect(() => checkActions(role, [action])).toThrow('FORBIDDEN')
  const identities = { trackCourses: vi.fn() }
  for (const actor of [
    clerk,
    { ...clerk, actions: ['READ_DETAIL', 'LOOKUP'] },
    { ...clerk, position: 'DISPATCH' as const, actions: [action] }
  ])
    await expect(trackOpenCourses(tx, actor, range, identities, now)).rejects.toThrow('FORBIDDEN')
  expect(identities.trackCourses).not.toHaveBeenCalled()
})

it('POS-16-S1/S2 counts calendar days in Vietnam for both anchors and returns a stable next cursor', async () => {
  const older: TrackedCourse = {
    courseId: 'a',
    patientCode: 'BN-A',
    patientName: 'Mẫu A',
    kind: 'STARTED',
    day: '2026-12-10'
  }
  const signed: TrackedCourse = {
    courseId: 'b',
    patientCode: 'BN-B',
    patientName: 'Mẫu B',
    kind: 'NOT_STARTED',
    day: '2026-12-11'
  }
  const identities = { trackCourses: vi.fn().mockResolvedValueOnce([older, signed]).mockResolvedValueOnce([signed]) }
  const viewer = { ...clerk, actions: [action] }
  const first = await trackOpenCourses(tx, viewer, { ...range, limit: 1 }, identities, now)
  expect(first).toEqual({
    asOf: '2026-12-12',
    items: [{ ...older, days: 2 }],
    next: { day: '2026-12-10', courseId: 'a' }
  })
  const second = { ...range, filter: 'NOT_STARTED', after: first.next! } satisfies CourseTrackingQuery
  await expect(trackOpenCourses(tx, viewer, second, identities, now)).resolves.toEqual({
    asOf: '2026-12-12',
    items: [{ ...signed, days: 1 }],
    next: null
  })
  expect(identities.trackCourses).toHaveBeenLastCalledWith(tx, second, now)
  await expect(trackOpenCourses(tx, viewer, { ...range, from: '2026-12-13' }, identities, now)).rejects.toThrow(
    'INVALID_DATA'
  )
})
