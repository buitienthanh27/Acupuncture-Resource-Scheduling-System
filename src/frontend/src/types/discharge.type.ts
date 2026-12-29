export type DischargeFilter = { from: string; to: string; status: 'ALL' | 'WAITING' | 'DISCHARGED' }
export type DischargeCourse = {
  courseId: string
  courseNo: number
  patientCode: string
  patientName: string
  birthYear: number | null
  admitted: string
  checked: string
  checkedTime: string
  checkedBy: string | null
  discharged: string | null
  dischargedTime: string | null
  recordedBy: string | null
  doctor: string | null
  completed: number
  total: number | null
  diagnosis: string | null
  secondary: string[]
}
