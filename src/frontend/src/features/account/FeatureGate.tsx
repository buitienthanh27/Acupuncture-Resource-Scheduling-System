import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useEffect, useState, type ReactNode } from 'react'
import { worklistEvents } from './client'
import { Link } from 'react-router'
import { request } from '../resources/api'
import { type Features, FeaturesContext, useFeatures } from '../../hooks/useFeatures'

export function FeatureGate({ children, watch }: { children: ReactNode; watch: boolean }) {
  const [features, change] = useState<Features>()
  const [failed, fail] = useState(false)
  useEffect(() => {
    if (import.meta.env.MODE !== 'web') return
    let live = true,
      seq = 0
    const sync = () => {
      const id = ++seq
      void request<Features>('system/features')
        .then((next) => {
          if (live && id === seq) {
            change((prior) =>
              prior?.simulation === next.simulation &&
              prior?.history === next.history &&
              prior?.services === next.services &&
              prior?.allocation === next.allocation
                ? prior
                : next
            )
            fail(false)
          }
        })
        .catch(() => {
          if (live && id === seq) fail(true)
        })
    }
    sync()
    // Notifications invalidate feature visibility only. Editors keep their original version until an explicit reload.
    const stream = watch
      ? location.protocol === 'https:'
        ? worklistEvents()
        : new EventSource('/api/v1/events/station-board')
      : undefined
    if (stream) {
      stream.onmessage = (e) => {
        const type = JSON.parse(e.data).type
        if (type === 'ready' || type === 'invalidate' || type === 'resync_required') sync()
      }
      stream.onerror = () => window.dispatchEvent(new Event('clinicflow-check-session'))
    }
    const t = window.setInterval(sync, 30000)
    window.addEventListener('focus', sync)
    window.addEventListener('clinicflow-settings', sync)
    return () => {
      live = false
      stream?.close()
      window.clearInterval(t)
      window.removeEventListener('focus', sync)
      window.removeEventListener('clinicflow-settings', sync)
    }
  }, [watch])
  if (import.meta.env.MODE !== 'web') return children
  return <FeaturesContext.Provider value={features ?? { failed }}>{children}</FeaturesContext.Provider>
}

// Once the editor has mounted, a remote change must not silently destroy a draft.
// The server still checks the current setting on each request.
export function FeaturePage({ name, children }: { name: keyof Features; children: ReactNode }) {
  const features = useFeatures()
  const allowed = features[name]
  const [opened, setOpened] = useState(!!allowed)
  useEffect(() => {
    if (allowed) setOpened(true)
  }, [allowed])
  if (opened || allowed) return children
  return (
    <main style={{ padding: 24, fontFamily: 'Be Vietnam Pro,Segoe UI,sans-serif' }}>
      <h1>
        {allowed === false ? (
          'Chức năng đã tắt'
        ) : features.failed ? (
          'Chưa tải được cấu hình'
        ) : (
          <LoadingSkeleton variant={name === 'simulation' ? 'form' : 'list'} label='Đang kiểm tra quyền…' />
        )}
      </h1>
      <Link to='/board'>Về điều phối</Link>
    </main>
  )
}
