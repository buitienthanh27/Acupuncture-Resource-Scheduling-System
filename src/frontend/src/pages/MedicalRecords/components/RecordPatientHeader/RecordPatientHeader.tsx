import { useEffect, useRef, type ReactNode } from 'react'
import type { Job } from '../../../../features/clinical/types'
import s from '../../../../features/clinical/Clinical.module.css'
import r from '../../MedicalRecords.module.css'

export default function RecordPatientHeader({
  job,
  busy,
  back,
  children
}: {
  job: Job
  busy: boolean
  back: () => void
  children?: ReactNode
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (window.matchMedia?.('(max-width:760px)').matches && document.activeElement === document.body)
      heading.current?.focus({ preventScroll: true })
  }, [job.visitId])
  const initials = job.patientName
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
  return (
    <header className={r.patientHeader}>
      <button className={s.back} onClick={back} disabled={busy}>
        Quay lại
      </button>
      <span className={r.initials} aria-hidden='true'>
        {initials}
      </span>
      <div>
        <h2 ref={heading} tabIndex={-1}>
          {job.patientName}
        </h2>
        <small>Mã người bệnh · {job.patientCode}</small>
      </div>
      {children}
    </header>
  )
}
