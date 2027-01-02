import { useState } from 'react'
import { keyText, type Job } from '../features/clinical/types'

const filters = [
  { id: 'all', label: 'Tất cả trạng thái', values: [] },
  { id: 'delivery', label: 'Chuyển dữ liệu', values: ['Chuyển dữ liệu'] },
  { id: 'draft', label: 'Nhập nháp theo sổ', values: ['Nhập nháp theo sổ'] },
  { id: 'review', label: 'Đối chiếu hồ sơ', values: ['Đối chiếu hồ sơ', 'Đã có bổ sung'] },
  { id: 'reply', label: 'Chờ bác sĩ bổ sung', values: ['Chờ bác sĩ bổ sung'] },
  { id: 'paper', label: 'Đính chính giấy', values: ['Chờ đính chính giấy', 'Cần kiểm lại giấy'] },
  { id: 'execution', label: 'Cần kiểm lại thủ thuật', values: ['Cần kiểm lại thủ thuật'] },
  { id: 'discharge', label: 'Chờ ghi ra viện', values: ['Chờ ghi ra viện'] }
] as const

export default function useRecordQueue(jobs: readonly Job[]) {
  const [search, change] = useState('')
  const [filter, choose] = useState('all')
  const [backlog, toggle] = useState<'all' | 'pending'>('all')
  const choice = filters.find((item) => item.id === filter) ?? filters[0]
  const states: readonly string[] = choice.values
  const keyword = keyText(search)
  const visible = jobs.filter(
    (job) =>
      (backlog !== 'pending' || !!job.pending) &&
      (!states.length || states.includes(job.next)) &&
      (!keyword || keyText(job.patientName + ' ' + job.patientCode).includes(keyword))
  )
  return {
    pending: jobs.filter((job) => job.pending).length,
    backlog,
    toggle,
    search,
    change,
    filter,
    choose,
    visible,
    filters,
    reset: () => {
      change('')
      choose('all')
      toggle('all')
    }
  }
}
