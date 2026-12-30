import { useEffect, useState } from 'react'
import { readClinical } from '../apis/clinical.api'
import type { Stamp } from '../features/clinical/types'

const fallback = {}
export default function useClinicalRead<T extends Stamp>(
  user: { id: string; position?: string | null },
  url: string,
  revision: object | undefined,
  tick: number,
  messages: Record<string, string> = fallback
) {
  const scope = user.id + '/' + user.position
  const [snap, set] = useState<{
    scope: string
    url: string
    revision: object
    tick: number
    data?: T
    error?: string
  }>()
  useEffect(() => {
    if (!url || !revision) return
    let valid = true
    const controller = new AbortController()
    void readClinical<T>(url, user.id, controller.signal)
      .then((data) => {
        if (data.position !== user.position) throw new Error()
        if (valid) set({ scope, url, revision, tick, data })
      })
      .catch((e) => {
        if (valid)
          set({
            scope,
            url,
            revision,
            tick,
            error: messages[e.code] ?? 'Chưa tải được dữ liệu. Kiểm tra kết nối và thử lại.'
          })
      })
    return () => {
      valid = false
      controller.abort()
    }
  }, [user.id, user.position, url, revision, tick, messages, scope])
  return url && revision && snap?.scope === scope && snap.url === url
    ? { ...snap, refreshing: snap.revision !== revision || snap.tick !== tick }
    : undefined
}
