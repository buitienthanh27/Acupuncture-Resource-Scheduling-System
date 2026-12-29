import { app, BrowserWindow } from 'electron'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { launch, takeLock, guardExit } from '../../dist/desktop/lifecycle.js'
import { createWindow } from '../../dist/desktop/window.js'
import { startChild } from '../../dist/desktop/host.js'

async function check() {
  app.on('window-all-closed', () => {})
  const runtime = await launch()
  const { host, window } = runtime
  const web = window.webContents
  try {
    const status = await web.executeJavaScript(`(async () => {
      for (let i = 0; i < 80; i++) {
        const state = document.querySelector('main')?.dataset.connection
        if (state && state !== 'checking') return state
        await new Promise(resolve => setTimeout(resolve, 50))
      }
    })()`)
    assert.equal(status, 'connected')
    assert.equal(await web.executeJavaScript("document.querySelector('h1').textContent"), 'Đã kết nối')
    assert.equal(
      await web.executeJavaScript(`document.fonts.ready.then(() =>
      [...document.fonts].some(font => font.family.includes('Be Vietnam Pro') && font.status === 'loaded')
      && document.querySelector('header img').naturalWidth > 0)`),
      true
    )
    assert.equal(await web.executeJavaScript("typeof require + ':' + typeof process"), 'undefined:undefined')
    assert.equal(await web.executeJavaScript('location.origin'), host.origin)
    assert.equal(await web.executeJavaScript("fetch('/api/v1/system/startup').then(r => r.status)"), 200)
    assert.equal(await web.executeJavaScript("fetch('/openapi/v1.json').then(r => r.status)"), 404)
    console.info('PASS HTTPS, React health, launch session and renderer isolation')
    const foreign = new BrowserWindow({ show: false, webPreferences: { session: web.session, sandbox: true } })
    try {
      await assert.rejects(foreign.loadURL(host.origin), /ERR_BLOCKED_BY_CLIENT|ERR_ABORTED/)
    } finally {
      foreign.destroy()
    }
    const invalid = createWindow({ ...host, fingerprint: 'incorrect' })
    try {
      await assert.rejects(invalid.loadURL(host.origin), /ERR_CERT|ERR_FAILED/)
    } finally {
      invalid.destroy()
    }
    console.info('PASS untrusted webContents and mismatched certificate rejected')
    const same = once(app, 'second-instance', { signal: AbortSignal.timeout(10_000) })
    const second = spawn(
      process.execPath,
      [fileURLToPath(import.meta.url), '--user-data-dir=' + app.getPath('userData'), '--second'],
      {
        stdio: 'ignore',
        windowsHide: true
      }
    )
    const [, [code]] = await Promise.all([same, once(second, 'exit')])
    assert.equal(code, 0)
    assert.equal(host.child.exitCode, null)
    assert.equal(await web.executeJavaScript("fetch('/health/live').then(r => r.status)"), 200)
    console.info('PASS second launch refused, original host alive')
    await assert.rejects(
      startChild(false, fileURLToPath(new URL('failed-host.mjs', import.meta.url))),
      /failed to start/
    )
    console.info('PASS failed child detected')
    let calls = 0
    const exit = guardExit(window, () => {
      calls++
      return runtime.stop()
    })
    window.show()
    const minimized = once(window, 'minimize', { signal: AbortSignal.timeout(5000) })
    window.close()
    await minimized
    assert.equal(window.isDestroyed(), false)
    assert.equal(window.isMinimized(), true)
    assert.equal(host.child.exitCode, null)
    await exit(false)
    assert.equal(calls, 0)
    window.restore()
    assert.equal(await web.executeJavaScript("fetch('/health/live').then(r => r.status)"), 200)
    await Promise.all([exit(true), exit(true)])
    assert.equal(calls, 1)
    assert.equal(host.child.exitCode, 0)
    console.info('PASS X minimizes, cancelled exit keeps host, confirmed exit drains once')
  } finally {
    await runtime.stop()
  }
  const listener = createServer()
  listener.listen(Number(new URL(host.origin).port), '127.0.0.1')
  await once(listener, 'listening')
  listener.close()
  await delay(20)
  console.info('PASS host exited, port released')
}

if (takeLock()) {
  if (process.argv.includes('--second')) app.exit(2)
  else {
    const timeout = setTimeout(() => {
      console.error('Desktop smoke timed out')
      app.exit(1)
    }, 45_000)
    check()
      .then(() => {
        clearTimeout(timeout)
        app.exit(0)
      })
      .catch((error) => {
        console.error(error.message, error.stack?.split('\n')[1])
        app.exit(1)
      })
  }
}
