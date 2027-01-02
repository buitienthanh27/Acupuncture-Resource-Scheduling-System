import { DomainError } from '../../../domain/shared/domain-error.js'
import type { TransactionContext } from '../../../domain/shared/transaction-context.js'
import type { WorkFilter, WorkItem, WorkResult, WorkViewer } from '../../contracts/worklist.js'
import type { Candidate, WorklistReader } from '../../ports/clinical/worklist.js'

function visible(viewer: WorkViewer, row: Candidate) {
  switch (viewer.position) {
    case 'RECEPTION':
      return row.kind === 'VISIT'
    case 'DISPATCH':
      return row.kind === 'VISIT' || (row.kind === 'PHASE' && row.reminder)
    case 'DOCTOR':
      return row.kind === 'RECORD'
        ? !!viewer.employeeId &&
            viewer.mayCompleteRecord === true &&
            (!viewer.actions || viewer.actions.includes('READ_DETAIL')) &&
            row.assignee === viewer.accountId
        : row.kind === 'EXAM' && !!viewer.employeeId && viewer.employeeId === row.assignee
    case 'TECHNICIAN':
      return row.kind === 'PHASE' && !!viewer.employeeId && viewer.employeeId === row.assignee
    case 'GUIDE':
      return row.kind === 'GUIDANCE' && viewer.accountId === row.assignee
    case 'RECORDS':
      return row.kind === 'RECORD' && viewer.accountId === row.assignee
  }
}

function next(row: Candidate) {
  switch (row.kind) {
    case 'EXAM':
      return row.status === 'COMPLETED'
        ? 'Bổ sung kết quả khám'
        : row.status === 'WAITING'
          ? 'Nhận lượt khám'
          : 'Ghi nhận kết quả khám'
    case 'GUIDANCE':
      return row.status === 'ASSIGNED' ? 'Đón người bệnh' : 'Hoàn tất hướng dẫn'
    case 'RECORD':
      if (row.recordReview === 'DELIVERY') return 'Chuyển dữ liệu'
      return row.recordReview === 'WAITING'
        ? 'Chờ bác sĩ bổ sung'
        : row.recordReview === 'EXECUTION_REVIEW'
          ? 'Cần kiểm lại thủ thuật'
          : row.recordReview === 'PAPER_WAITING'
            ? 'Chờ đính chính giấy'
            : row.recordReview === 'PAPER_REVIEW'
              ? 'Cần kiểm lại giấy'
              : row.recordReview === 'ANSWERED'
                ? 'Đã có bổ sung'
                : row.recordReview === 'VERIFIED'
                  ? 'Chờ ghi ra viện'
                  : row.closedCourse === false
                    ? 'Kiểm giữa đợt'
                    : 'Đối chiếu hồ sơ'
    case 'PHASE':
      return row.status === 'PAUSED'
        ? 'Chờ xác nhận chuyên môn'
        : row.reminder
          ? 'Kiểm tra bước đến hạn'
          : row.status === 'PLANNED'
            ? row.phase === 'CLOSEOUT'
              ? 'Chờ thu máy'
              : 'Chờ bắt đầu'
            : row.phase === 'SETUP_DIRECT'
              ? 'Đang thiết lập'
              : 'Đang điều trị'
    case 'VISIT':
      return row.status === 'WAITING_INITIAL_EXAM'
        ? 'Chờ khám'
        : row.status === 'QUEUED_FOR_BED'
          ? 'Chờ điều trị'
          : 'Theo dõi lượt'
  }
}

export class ReadWorklist {
  constructor(private readonly source: WorklistReader) {}
  async execute(tx: TransactionContext, viewer: WorkViewer, filter: WorkFilter): Promise<WorkResult> {
    if (filter.summary && (!filter.id || (viewer.actions && !viewer.actions.includes('READ_DETAIL'))))
      throw new DomainError('FORBIDDEN')
    if (filter.reminders && !['TECHNICIAN', 'DISPATCH'].includes(viewer.position)) throw new DomainError('FORBIDDEN')
    const rows = await this.source.read(tx, viewer, filter)
    const items: WorkItem[] = []
    for (const row of rows) {
      if (!visible(viewer, row) || (filter.id && row.id !== filter.id) || (filter.reminders && !row.reminder)) continue
      const { id, kind, visitId, patientCode, patientName, status, version } = row
      items.push({
        id,
        kind,
        visitId,
        visitVersion: row.visitVersion,
        measured: row.measured,
        ...(filter.summary && row.summary ? { summary: row.summary } : {}),
        patientCode,
        patientName,
        status,
        version,
        next: next(row),
        services: kind === 'PHASE' || kind === 'GUIDANCE' ? row.services : [],
        ...(kind === 'RECORD' && row.closedCourse
          ? {
              pending:
                row.recordReview === 'VERIFIED'
                  ? ('DISCHARGE' as const)
                  : ['EXECUTION_REVIEW', 'PAPER_REVIEW', 'PAPER_WAITING'].includes(row.recordReview ?? '')
                    ? ('CORRECTION' as const)
                    : ('RECORD' as const)
            }
          : kind === 'PHASE' && row.unconfirmed
            ? { pending: 'TREATMENT' as const }
            : {}),
        phase: kind === 'PHASE' ? row.phase : null,
        reminder: kind === 'PHASE' && row.reminder
      })
    }
    if (filter.id && items.length !== 1) throw new DomainError('WORK_NOT_FOUND')
    return { position: viewer.position, items }
  }
}
