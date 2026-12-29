export function clientHeaders(original?: HeadersInit) {
  const headers = new Headers(original)
  if (import.meta.env.MODE === 'web') {
    headers.set('X-ClinicFlow-Protocol', '1')
    headers.set(
      'X-ClinicFlow-Dataset',
      document.querySelector<HTMLMetaElement>('meta[name="clinicflow-dataset"]')?.content ?? ''
    )
  }
  return headers
}

export function worklistEvents() {
  const path = '/api/v1/auth/events'
  if (location.protocol !== 'https:') return new EventSource(path)
  const headers = clientHeaders()
  const binding = new URLSearchParams({
    dataset: headers.get('X-ClinicFlow-Dataset') ?? '',
    protocol: headers.get('X-ClinicFlow-Protocol') ?? ''
  })
  return new EventSource(path + '?' + binding)
}
