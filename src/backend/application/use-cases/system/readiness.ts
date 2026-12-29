export type Probe = (signal: AbortSignal) => Promise<boolean>

export async function withinBudget(probe: Probe, ms: number, parent?: AbortSignal) {
  if (ms <= 0 || parent?.aborted) return false
  const controller = new AbortController()
  const cancel = () => controller.abort()
  parent?.addEventListener('abort', cancel, { once: true })
  const timer = setTimeout(cancel, ms)
  try {
    const aborted = new Promise<false>((resolve) =>
      controller.signal.addEventListener('abort', () => resolve(false), { once: true })
    )
    return await Promise.race([aborted, probe(controller.signal)])
  } catch {
    return false
  } finally {
    clearTimeout(timer)
    parent?.removeEventListener('abort', cancel)
  }
}
