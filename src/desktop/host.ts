import { fork } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

const announcement = z.object({
  port: z.number().int().min(1).max(65535),
  fingerprint: z.string().regex(/^(?:[A-F0-9]{2}:){31}[A-F0-9]{2}$/)
})

export async function startChild(unclean: boolean, entry?: string, packaged = false) {
  const execPath = packaged
    ? fileURLToPath(new URL('../../runtime/node/node.exe', import.meta.url))
    : process.env.CLINICFLOW_NODE_BINARY
  const source = packaged ? '../../scripts/windows/host.mjs' : '../backend/main.js'
  if (!execPath || (packaged && entry)) throw new Error('Use the ClinicFlow launcher')
  const env: NodeJS.ProcessEnv = packaged ? {} : { ...process.env }
  if (packaged)
    for (const key of ['SystemRoot', 'WINDIR', 'TEMP', 'TMP', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA']) {
      if (process.env[key]) env[key] = process.env[key]
    }
  const key = randomBytes(32).toString('hex')
  const child = fork(entry ?? fileURLToPath(new URL(source, import.meta.url)), [], {
    execPath,
    execArgv: packaged ? [] : ['--env-file-if-exists=.env'],
    windowsHide: true,
    env: { ...env, CLINICFLOW_LAUNCH_KEY: key, CLINICFLOW_UNCLEAN: unclean ? '1' : '0' },
    stdio: ['ignore', 'ignore', 'ignore', 'ipc']
  })
  const stopped = once(child, 'exit')
  const startup = new AbortController()
  const timer = setTimeout(() => startup.abort(), packaged ? 30_000 : 12_000)
  try {
    const [message] = await Promise.race([
      once(child, 'message', { signal: startup.signal }),
      stopped.then(() => {
        throw new Error('Host exited during startup')
      })
    ])
    const { port, fingerprint } = announcement.parse(message)
    let closing: Promise<void> | undefined
    return {
      child,
      origin: 'https://127.0.0.1:' + port,
      key,
      fingerprint,
      stop() {
        return (closing ??= (async () => {
          if (child.connected) child.send('stop')
          // A confirmed exit must not kill an in-flight PostgreSQL transaction.
          const [code] = await stopped
          if (code !== 0) throw new Error('Unclean shutdown')
        })())
      }
    }
  } catch {
    if (child.exitCode === null) child.kill()
    throw new Error('Local host failed to start')
  } finally {
    clearTimeout(timer)
    startup.abort()
  }
}

export type Host = Awaited<ReturnType<typeof startChild>>
