import type { PatientSummary } from '../types/patient-summary.type'
import { request } from '../utils/http'

export function readSummary(viewer: string, job: string, signal: AbortSignal) {
  return request<PatientSummary>('worklist/' + encodeURIComponent(job) + '/summary', {
    headers: { 'X-ClinicFlow-Viewer': viewer },
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)])
  })
}
