export type PatientActivity = {
  items: {
    visitId: string
    day: string
    status: string
    arrivedAt: number
    discharge: { courseNo: number; at: number; by: string | null } | null
    exam: { name: string | null; start: number; end: number | null } | null
    procedures: {
      executionId: string
      name: string
      status: 'COMPLETED' | 'INTERRUPTED'
      participants: { name: string; role: string; start: number; end: number }[]
    }[]
  }[]
  hasMore: boolean
}
