import { useMemo } from 'react'
import { useOutletContext } from 'react-router'
import { readWorkbook } from '../../apis/workbook.api'
import { downloadBlob } from '../../utils/download'
import { ApiError } from '../../utils/http'
import type { Session } from '../../types/session.type'
import type { Filter } from './Tables'
import type { KpiFilter } from './Kpis'
import type { DischargeFilter } from '../../types/discharge.type'

export function useReportWriter() {
  const user = useOutletContext<Session>()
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
          const { file: blob } = await readWorkbook('reports/' + file + '.xlsx?' + params, user, controller.signal)
          if (controller.signal.aborted) return 'cancelled'
          const filename = daily
            ? 'ClinicFlow-Daily-' + filter.date + '.xlsx'
            : 'status' in filter
              ? 'ClinicFlow-Discharges-' + filter.from + '-' + filter.to + '.xlsx'
              : 'ClinicFlow-KPI.xlsx'
          downloadBlob(blob, filename)
          // The browser cannot attest a durable save. Never acknowledge a daily export here.
          return 'download'
        } catch (error) {
          if (error instanceof ApiError) {
            if ([401, 403].includes(error.status)) return 'denied'
            if (error.status === 413) return 'limit'
            if (error.status === 409) return 'stale'
          }
          return controller.signal.aborted ? 'cancelled' : 'failed'
        } finally {
          pending = undefined
        }
      }
    }
  }, [user])
}
