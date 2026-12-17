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
  const host = await startChild(previous !== 'clean')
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
      host, window,
      stop() {
        return stopping ??= (async () => {
          if (!window.isDestroyed()) window.destroy()
          await host.stop()
          await writeFile(marker, 'clean')
        })()
      },
    }
  } catch (error) {
    await host.stop()
    throw error
  }
}
