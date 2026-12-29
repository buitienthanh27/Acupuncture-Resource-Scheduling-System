import { clientHeaders } from '../account/client'
import { useMemo } from 'react'
import type { Filter } from './Tables'
import type { KpiFilter } from './Kpis'
import type { DischargeFilter } from '../../types/discharge.type'

const xlsx = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export function useReportWriter() {
  return useMemo(() => {
    if (import.meta.env.MODE !== 'web') {
      const desktop = window.clinicReports
      return (
        desktop && {
          cancel: () => desktop.cancel(),
          save: (filter: Filter | KpiFilter | DischargeFilter) =>
            'status' in filter ? Promise.resolve('denied') : desktop.save(filter)
        }
      )
    }
    let pending: AbortController | undefined
    return {
      cancel() {
        pending?.abort()
      },
      async save(filter: Filter | KpiFilter | DischargeFilter) {
        if (pending) return 'busy'
        const controller = new AbortController()
        pending = controller
        try {
          const daily = 'date' in filter
          const file = daily ? 'daily-executions' : 'status' in filter ? 'discharges' : 'kpis'
          const params = new URLSearchParams(daily ? { date: filter.date } : { from: filter.from, to: filter.to })
          if ('status' in filter) params.set('status', filter.status)
          if (daily && filter.employeeId) params.set('employeeId', filter.employeeId)
          if (daily && filter.procedureId) params.set('procedureId', filter.procedureId)
          const response = await fetch('/api/v1/reports/' + file + '.xlsx?' + params, {
            cache: 'no-store',
            credentials: 'same-origin',
            headers: clientHeaders(),
            signal: controller.signal
          })
          if (response.status === 401) window.dispatchEvent(new Event('clinicflow-expired'))
          if ([401, 403].includes(response.status)) return 'denied'
          if (response.status === 413) return 'limit'
          if (response.status === 409) return 'stale'
          if (!response.ok || response.headers.get('Content-Type')?.split(';')[0] !== xlsx) return 'failed'
          const blob = await response.blob()
          if (controller.signal.aborted) return 'cancelled'
          const link = document.createElement('a')
          link.href = URL.createObjectURL(blob)
          link.download = daily
            ? 'ClinicFlow-Daily-' + filter.date + '.xlsx'
            : 'status' in filter
              ? 'ClinicFlow-Discharges-' + filter.from + '-' + filter.to + '.xlsx'
              : 'ClinicFlow-KPI.xlsx'
          try {
            link.click()
          } finally {
            window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
          }
          // The browser cannot attest a durable save. Never acknowledge a daily export here.
          return 'download'
        } catch {
          return controller.signal.aborted ? 'cancelled' : 'failed'
        } finally {
          pending = undefined
        }
      }
    }
  }, [])
}
