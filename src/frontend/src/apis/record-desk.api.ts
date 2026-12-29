import type { RecordDesk } from '../types/record-desk.type'
import { request } from '../utils/http'

const path = 'system/record-desk'
export const readRecordDesk = (signal: AbortSignal) => request<RecordDesk>(path, { signal })

export function changeRecordDesk(
  csrfToken: string,
  desk: RecordDesk,
  selected: Record<string, string>,
  repair: boolean
) {
  const confirmed = desk.pending
    .filter((job) => !repair || job.missing)
    .map(({ id, visitId, version }) => ({ id, visitId, version, recipientId: selected[id] }))
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken, 'Idempotency-Key': crypto.randomUUID() },
    body: JSON.stringify({
      expectedRecoveryEpoch: desk.epoch,
      expectedConfigVersion: desk.version,
      dedicated: repair ? desk.dedicated : !desk.dedicated,
      confirmed
    })
  })
}
