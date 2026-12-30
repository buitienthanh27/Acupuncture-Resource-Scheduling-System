import { clientHeaders } from '../features/account/client'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly fields: string[] = []
  ) {
    super(code)
  }
}

let renewal: Promise<boolean> | undefined
function renew() {
  async function rotate() {
    const options = {
      headers: clientHeaders(),
      cache: 'no-store' as const,
      credentials: 'same-origin' as const,
      signal: AbortSignal.timeout(10000)
    }
    const proof = await fetch('/api/v1/auth/csrf', options)
    if (!proof.ok) return false
    const { csrfToken } = await proof.json()
    if (!csrfToken) return false
    return (
      await fetch('/api/v1/auth/refresh', {
        ...options,
        method: 'POST',
        headers: clientHeaders({ 'X-CSRF-Token': csrfToken })
      })
    ).ok
  }
  // Serialize rotations across tabs as well as concurrent requests within one tab.
  return (renewal ??= (navigator.locks ? navigator.locks.request('clinicflow-session', rotate) : rotate()).finally(
    () => {
      renewal = undefined
    }
  ))
}

export async function requestResponse(path: string, init: RequestInit = {}): Promise<Response> {
  const send = () =>
    fetch('/api/v1/' + path, {
      credentials: 'same-origin',
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
      ...init,
      ...(import.meta.env.MODE === 'web' ? { headers: clientHeaders(init.headers) } : {})
    })
  let response = await send()
  // This marker is only set before dispatch. Never retry an ambiguous command or replace its CSRF proof.
  if (
    import.meta.env.MODE === 'web' &&
    response.status === 401 &&
    response.headers.get('X-ClinicFlow-Renew') === '1' &&
    (await renew())
  )
    response = await send()
  if (!response.ok) {
    if (
      response.status === 401 &&
      !['auth/login', 'auth/owner/recover', 'auth/change-password', 'auth/owner/recovery-code', 'auth/me'].includes(
        path
      )
    )
      window.dispatchEvent(new Event('clinicflow-expired'))
    const payload = await response.json().catch(() => null)
    const code = payload?.error?.code
    if (
      import.meta.env.MODE === 'web' &&
      ['WRONG_CLINIC', 'STATION_NOT_AUTHORIZED', 'INCOMPATIBLE_PROTOCOL'].includes(code)
    )
      window.dispatchEvent(new CustomEvent('clinicflow-endpoint', { detail: code }))
    const details = payload?.error?.details
    const fields = Array.isArray(details)
      ? details.flatMap((item) => (typeof item?.field === 'string' ? [item.field] : []))
      : []
    throw new ApiError(response.status, payload?.error?.code ?? 'UNAVAILABLE', fields)
  }
  return response
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await requestResponse(path, init)
  if (response.status === 204) return undefined as T
  return response.json()
}
