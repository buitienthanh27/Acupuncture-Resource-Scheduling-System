export type CourseMap = { id: string; row: number; courseId: string | null; status: 'ACTIVE' | 'COMPLETED' }
export interface Mapping {
  employeeId: string
  data: CourseMap[]
  steps: { row: number; employeeId: string }[]
}
interface PastVisit {
  row: number
  line: number
  ref: string
  course: string
  code: string
  version: number
  retired: boolean
  source: string
  duplicate: boolean
  people: { id: string; code: string }[]
  primary: string
  items: { method: string; ref: string; version: number; start: number; end: number; outcome: string }[]
}
export interface Group {
  group: string
  token: string
  code: string
  name: string
  source: string
  existing: boolean
  unresolved: boolean
  rows: number
  problems: { line: number; field: string; code: string; length?: number; limit?: number }[]
  pending: number
  visits: PastVisit[]
  courses: {
    ref: string
    row: number
    total: number
    prior: number
    after: number
    over: number
    linked: string | null
    packageId: string | null
    status: string | null
  }[]
  available: { id: string; number: number; total: number; completed: number; packageId: string; status: string }[]
  methods: { code: string; before: number; after: number; last: number; alternative: number | null }[]
  consecutiveBefore: number
  consecutiveAfter: number
  verified: Mapping | null
}
export interface ImportPreview {
  file?: string
  actorId: string
  configVersion: number
  epoch: string
  groups: Group[]
  policy: { uses: number; days: number; reviewAfter: number }
  packages: { id: string; code: string; name: string; version: number }[]
  reviewers: { id: string; code: string; name: string }[]
}
export interface ImportDecision {
  group: string
  token: string
  acknowledgeOverrun: boolean
  mapping?: Mapping
}

export type HistoryCommand = {
  key: string
  operation: 'confirm' | 'verify'
  data: {
    file: string
    reason: string
    expectedRecoveryEpoch: string
    expectedConfigVersion: number
    decisions: ImportDecision[]
  }
}
export type HistoryResult = { results: { group: string; status: string }[] }
