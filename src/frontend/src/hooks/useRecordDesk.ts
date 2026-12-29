import { useEffect, useState } from 'react'
import { readRecordDesk } from '../apis/record-desk.api'
import type { RecordDesk } from '../types/record-desk.type'

export default function useRecordDesk() {
  const [desk, show] = useState<RecordDesk>()
  const [failed, fail] = useState(false)
  const [revision, reset] = useState(0)
  useEffect(() => {
    const request = new AbortController()
    void readRecordDesk(AbortSignal.any([request.signal, AbortSignal.timeout(12000)]))
      .then((data) => {
        if (!request.signal.aborted) show(data)
      })
      .catch(() => {
        if (!request.signal.aborted) fail(true)
      })
    return () => request.abort()
  }, [revision])
  return {
    desk,
    failed,
    retry: () => {
      fail(false)
      reset((n) => n + 1)
    }
  }
}
