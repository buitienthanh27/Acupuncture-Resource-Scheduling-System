import LoadingSkeleton from '../../components/LoadingSkeleton'
import PatientSummaryPanel from '../../components/PatientSummaryPanel'
import BookReply from './components/BookReply'
import { CourseRecord } from '../../components/CourseRecord'
import type { Control, Detail, Job } from '../../features/clinical/types'
import { Icon } from '../../features/resources/Art'
import RecordPatientHeader from './components/RecordPatientHeader'
import LegacyEntry from './components/LegacyEntry'
import PeriodReview from './components/PeriodReview'
import RecordQueue from './components/RecordQueue'
import DayEntries from './components/DayEntries'
import s from '../../features/clinical/Clinical.module.css'
import r from './MedicalRecords.module.css'

interface Props {
  entryRefresh?: number
  jobs: Job[]
  selected: string
  target: Job | undefined
  source: Detail | undefined
  detailError: boolean
  viewer: string
  csrfToken: string
  busy: boolean
  control: Control
  draft: (dirty: boolean) => void
  pick: (id: string) => void
}

export default function MedicalRecords({
  entryRefresh,
  jobs,
  selected,
  target,
  source,
  detailError,
  viewer,
  csrfToken,
  busy,
  control,
  draft,
  pick
}: Props) {
  const matched =
    !detailError &&
    source &&
    target &&
    source.visitId === target.visitId &&
    source.visitVersion === target.visitVersion &&
    source.position === 'RECORDS'
  const current =
    matched && target.kind === 'RECORD' && source.recordId === target.id && source.recordVersion === target.version
      ? source
      : undefined
  const deliveryActions = current && target && (
    <>
      {current?.periodTarget && current.periodTarget.courseId === current.courseId && (
        <PeriodReview
          key={[viewer, current.epoch, target.id, current.courseId, current.periodTarget.patientId].join(':')}
          viewer={viewer}
          csrfToken={csrfToken}
          target={current.periodTarget}
          epoch={current.epoch}
          job={target}
          reviews={current.recordHistory?.reviews ?? []}
          refresh={current.now}
          busy={busy}
        />
      )}
      {current?.legacyTargets?.length ? (
        <LegacyEntry
          key={[viewer, current.epoch, target.id].join(':')}
          viewer={viewer}
          csrfToken={csrfToken}
          targets={current.legacyTargets}
          job={target}
          refresh={current.now}
          busy={busy}
        />
      ) : null}
    </>
  )
  return (
    <div className={s.split + ' ' + r.recordColumns} data-selected={!!target}>
      <RecordQueue jobs={jobs} selected={selected} busy={busy} pick={pick}>
        {entryRefresh !== undefined && (
          <DayEntries
            key={viewer}
            jobs={jobs}
            busy={busy}
            refresh={entryRefresh}
            viewer={viewer}
            csrfToken={csrfToken}
          />
        )}
      </RecordQueue>
      <section className={s.panel} aria-label='Chi tiết hồ sơ'>
        {!target ? (
          <div className={s.empty}>
            <Icon name='book' />
            <h2>{selected ? 'Lượt không còn trong danh sách' : 'Chọn hồ sơ'}</h2>
            <p>
              {selected
                ? 'Kiểm tra lại phân công trước khi tiếp tục.'
                : 'Chọn người bệnh để xem thông tin và bước tiếp theo.'}
            </p>
          </div>
        ) : (
          <>
            <RecordPatientHeader job={target} busy={busy} back={() => pick('')}>
              {current && !current.deliveryOnly && (
                <PatientSummaryPanel visitId={target.visitId} code={target.patientCode} />
              )}
              {!current?.deliveryOnly && deliveryActions}
            </RecordPatientHeader>
            {matched && target.kind === 'BOOK' && source.assistance?.version === target.version && source.assistance ? (
              <BookReply
                data={source}
                job={target}
                item={source.assistance}
                control={control}
                draft={draft}
                key={target.visitId + '-' + source.assistance.version}
              />
            ) : current?.deliveryOnly ? (
              <section className={r.delivery} aria-label='Chuyển dữ liệu'>
                <h3>Chuyển dữ liệu</h3>
                {current.periodTarget || current.legacyTargets?.length ? (
                  <div>{deliveryActions}</div>
                ) : (
                  <p>Chưa có thủ thuật hoàn tất để đối chiếu.</p>
                )}
                <p>Kiểm và hoàn thiện hồ sơ ở Bàn khám.</p>
              </section>
            ) : current ? (
              <CourseRecord
                key={[
                  target.visitId,
                  current.recordId,
                  current.recordVersion,
                  current.query?.id,
                  current.courseVersion,
                  current.closure?.requestReason,
                  current.closure?.reviewedAt
                ].join(':')}
                data={current}
                job={target}
                viewer={viewer}
                control={control}
                draft={draft}
              />
            ) : (
              !detailError && <LoadingSkeleton variant='detail' label='Đang tải hồ sơ…' />
            )}
          </>
        )}
      </section>
    </div>
  )
}
