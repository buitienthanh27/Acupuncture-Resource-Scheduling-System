export function healthUrl(development: boolean, configured?: string) {
  if (!development) return '/health/live'
  const origin = configured ?? 'http://127.0.0.1:3210'
  const url = URL.parse(origin)
  if (
    !url ||
    url.origin !== origin ||
    !['http:', 'https:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1'].includes(url.hostname)
  ) {
    throw new Error('Invalid development origin')
  }
  return origin + '/health/live'
}

export async function healthy(signal: AbortSignal) {
  const url = import.meta.env.DEV ? healthUrl(true, import.meta.env.CLINICFLOW_PUBLIC_API_ORIGIN) : '/health/live'
  const response = await fetch(url, { signal, cache: 'no-store', credentials: 'omit', redirect: 'error' })
  if (!response.ok) return false
  const payload: unknown = await response.json()
  return typeof payload === 'object' && payload !== null && 'status' in payload && payload.status === 'healthy'
}
