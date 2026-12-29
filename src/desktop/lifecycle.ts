import { app } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { startChild } from './host.js'
import { createWindow } from './window.js'

export function takeLock() {
  if (app.requestSingleInstanceLock()) return true
  app.quit()
  return false
}

export async function launch() {
  await app.whenReady()
  const marker = path.join(app.getPath('userData'), 'clinicflow.run')
  const previous = await readFile(marker, 'utf8').catch(() => 'unknown')
  await writeFile(marker, 'running')
  const host = await startChild(previous !== 'clean', undefined, app.isPackaged)
  try {
    const window = createWindow(host)
    app.on('second-instance', () => {
      if (window.isDestroyed() || !window.isVisible()) return
      if (window.isMinimized()) window.restore()
      window.focus()
    })
    await window.loadURL(host.origin)
    let stopping: Promise<void> | undefined
    return {
      host,
      window,
      stop() {
        return (stopping ??= (async () => {
          if (!window.isDestroyed()) window.destroy()
          await host.stop()
          await writeFile(marker, 'clean')
        })())
      }
    }
  } catch (error) {
    await host.stop()
    throw error
  }
}

// Minimizing has no authority to stop the local service or change a session.
// The native menu and tray must supply an explicit decision.
export function guardExit(
  window: ReturnType<typeof createWindow>,
  stop: () => Promise<void>,
  minimize = () => window.minimize()
) {
  let leaving: Promise<void> | undefined
  window.on('close', (event) => {
    event.preventDefault()
    if (!leaving) minimize()
  })
  return (confirmed: boolean) => {
    if (!confirmed) return Promise.resolve()
    return (leaving ??= Promise.resolve().then(stop))
  }
}
