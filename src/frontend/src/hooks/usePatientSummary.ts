import { createContext, useContext, useEffect, useState } from 'react'
import type { Job } from '../features/clinical/types'
import { readSummary } from '../apis/patient-summary.api'
import type { PatientSummary } from '../types/patient-summary.type'
import { ApiError } from '../utils/http'

type Scope = { viewer: string; position: string; jobs: ReadonlyMap<string, Job> }
export const SummaryScope = createContext<Scope | null>(null)

export function useSummaryJob(visitId: string, code: string) {
  const scope = useContext(SummaryScope)
  const job = scope?.jobs.get(visitId)
  return job?.patientCode === code ? job : undefined
}

type Result = { key: string; data?: PatientSummary; error?: 'blocked' | 'unavailable' }
export default function usePatientSummary(job: Job) {
  const { viewer, position } = useContext(SummaryScope)!
  const key = JSON.stringify([
    viewer,
    position,
    job.id,
    job.visitId,
    job.patientCode,
    job.patientName,
    job.visitVersion,
    job.version
  ])
  const [attempt, retry] = useState(0)
  const [result, set] = useState<Result>()
  useEffect(() => {
    const controller = new AbortController()
    void readSummary(viewer, job.id, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        if (
          data.id !== job.id ||
          data.visitId !== job.visitId ||
          data.patientCode !== job.patientCode ||
          data.position !== position ||
          data.patientName !== job.patientName
        ) {
          set({ key, error: 'blocked' })
          return
        }
        if (data.visitVersion !== job.visitVersion || data.version !== job.version) {
          set({ key, error: 'unavailable' })
          return
        }
        set({ key, data })
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          set({ key, error: e instanceof ApiError && [401, 403, 404].includes(e.status) ? 'blocked' : 'unavailable' })
      })
    return () => controller.abort()
  }, [job, key, viewer, position, attempt])
  return {
    ...(result?.key === key ? result : {}),
    retry: () => {
      set(undefined)
      retry((n) => n + 1)
    }
  }
}
