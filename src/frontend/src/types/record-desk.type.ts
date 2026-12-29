export interface RecordDesk {
  dedicated: boolean
  version: number
  epoch: string
  pending: { id: string; visitId: string; version: number; code: string; missing: boolean }[]
  current: { id: string; name: string }[]
  targets: { id: string; name: string }[]
}
