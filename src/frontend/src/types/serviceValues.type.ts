export type Period = { from: string; to: string }
export type Kind = 'EXAM' | 'PROCEDURE' | 'MACHINE'
export type Rate = {
  id: string
  kind: Kind
  target: string | null
  version: number
  from: number
  until: number | null
  amountVnd: string
}
export type Rule = { mode: 'A' | 'C'; phases: Record<string, string>; version: number }
export type Config = ({ type: 'RATE' } & Omit<Rate, 'until' | 'id'>) | ({ type: 'POLICY' } & Rule)
export type Adjustment = {
  sourceId?: string
  priceId: string
  version: number
  type: 'FILL' | 'CORRECT'
  from: number
  until: number
  amountVnd: string
}
export type Impact = Period & { id: string; count: number; deltaVnd: string }
export type Preview = {
  token: string
  count: number
  beforeVnd: string
  afterVnd: string
  deltaVnd: string
  affected: Impact[]
}
type Totals = { count: number; missing: number; priced: number; knownVnd: string }
export type Values = {
  snapshotId: string
  revision: string
  asOf: number
  pending: Impact[]
  book: { targets: { id: string | null; kind: Kind; name: string }[]; rates: Rate[]; policy: Rule }
  report: Period & {
    totals: Totals
    byKind: Record<Kind, Totals>
    days: { day: string; totals: Totals }[]
    methods: { service: string; totals: Totals }[]
    people?: { employeeId: string; examVnd: string; procedureVnd: string; totalVnd: string }[]
    unassignedVnd?: string
    details: {
      day: string
      id: string
      service: string
      amountVnd: string | null
      people?: string[]
      held?: { priceStart: number; start: number; procedureId: string }
      recipients?: string[]
    }[]
    changes: {
      day: string
      actor: string
      service: string
      beforeVnd: string | null
      afterVnd: string
      reason: string | null
    }[]
  }
}
