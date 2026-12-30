export type ActivitySeries = {
  from: number
  to: number
  step: number
  counts: number[]
}

export type Breakdown = { label: string; count: number; color?: string }
