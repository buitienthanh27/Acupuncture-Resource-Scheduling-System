import { useEffect, useState } from 'react'
import { deskPost } from '../apis/clinical.api'
import type { PatientActivity } from '../types/patient-activity.type'
import { deskProblem } from '../features/intake/web-desk'
import type { Session } from '../features/resources/resources'
import { ApiError } from '../utils/http'

type Range = { from: string; to: string }
type Query = Range & { offset: number }
type Response = { user: Session; patientId: string; visitId: string | undefined; query: Query } & (
  { data: PatientActivity; error?: never } | { data?: never; error: string; retry: boolean }
)

export default function usePatientActivity(
  user: Session,
  patientId: string,
  visitId: string | undefined,
  initial: Range
) {
  const [range, setRange] = useState(initial)
  const [query, setQuery] = useState<Query>({ ...initial, offset: 0 })
  const [response, setResponse] = useState<Response>()
  const changed = range.from !== query.from || range.to !== query.to
  const current =
    response?.user === user &&
    response.patientId === patientId &&
    response.visitId === visitId &&
    response.query === query
      ? response
      : undefined
  useEffect(() => {
    if (changed) return
    const controller = new AbortController()
    const source = { user, patientId, visitId, query }
    void deskPost<PatientActivity>(
      user,
      'patients/activity',
      { patientId, visitId, ...query },
      undefined,
      controller.signal
    )
      .then((data) => {
        if (!controller.signal.aborted) setResponse({ ...source, data })
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResponse({
            ...source,
            error: deskProblem(error),
            retry: !(
              error instanceof ApiError && ['FORBIDDEN', 'INVALID_DATA', 'PATIENT_UNAVAILABLE'].includes(error.code)
            )
          })
      })
    return () => controller.abort()
  }, [user, patientId, visitId, query, changed])
  function load(selected: Range = range, offset = 0) {
    setRange(selected)
    setQuery({ ...selected, offset })
  }
  function edit(next: Range) {
    if (next.from === range.from && next.to === range.to) return
    setResponse(undefined)
    setRange(next)
  }
  return {
    range,
    setRange: edit,
    load,
    changed,
    offset: query.offset,
    result: current?.data,
    note: current?.error,
    retry: current?.error && current.retry ? () => load(range, query.offset) : undefined
  }
}
