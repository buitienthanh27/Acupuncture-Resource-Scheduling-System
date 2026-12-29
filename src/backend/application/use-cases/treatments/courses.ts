import { assertCourseCanClose } from '../../../domain/clinical/course-closure.js'
import { nextSession, requireFact } from '../../../domain/clinical/intake.js'
import type { Identity } from '../../ports/clinical/intake.js'
import type { DeskDependencies } from '../../ports/clinical/desk.js'
import { execute, current, status, type VisitTarget, type Target } from '../patients/desk-actions.js'

export class AcknowledgeCourseOverrun {
  constructor(private readonly d: DeskDependencies) {}
  execute(user: Identity, input: VisitTarget & { completed: number; total: number }) {
    return execute(this.d, user, input, 'COURSE_OVERRUN_ACK', 'course:ack-overrun', async ({ repo, course, visit }) => {
      const v = current(input, visit)
      const progress = nextSession(course)
      requireFact(
        progress.completed === input.completed && progress.total === input.total && progress.over > 0,
        'STALE_REVISION'
      )
      requireFact(
        [
          'WAITING_INITIAL_EXAM',
          'IN_INITIAL_EXAM',
          'PENDING_EXTERNAL',
          'PENDING_ORDER_DETAILS',
          'QUEUED_FOR_BED'
        ].includes(v.state),
        'NOT_WAITING'
      )
      return async (state) => {
        requireFact(state.windowKey === v.windowKey, 'OUTSIDE_WINDOW')
        await repo.acknowledge(v, course, user.actor, state.now, user.reason)
        return { ...status(v), version: v.version + 1, ...progress }
      }
    })
  }
}

export class CloseCourse {
  constructor(private readonly d: DeskDependencies) {}
  execute(user: Identity, input: Target) {
    return execute(this.d, user, input, 'COURSE_CLOSED', 'course:close', async ({ repo, course, visit }) => {
      assertCourseCanClose(course.status, visit ? 'VISIT' : await repo.closureBlock(course.id))
      return async (state) => {
        await repo.close(course, user.actor, state.now)
        return {
          courseId: course.id,
          completed: course.completed,
          total: course.total,
          version: course.version + 1,
          status: 'COMPLETED',
          at: state.now,
          actor: user.actor
        }
      }
    })
  }
}
