import { startHost } from './bootstrap/startup.js'
import { settings } from './config/settings.js'

async function main() {
  const key = process.env.CLINICFLOW_LAUNCH_KEY
  const launch = key && process.send ? { key, unclean: process.env.CLINICFLOW_UNCLEAN !== '0' } : undefined
  const host = await startHost(settings(process.env), launch)
  const stop = async () => {
    await host.close()
    if (process.connected) process.disconnect()
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  if (launch) {
    process.once('disconnect', stop)
    process.on('message', (message) => {
      if (message === 'stop') void stop()
    })
    if (!process.connected) await stop()
    else process.send?.({ port: host.port, fingerprint: host.fingerprint })
  } else {
    console.info('ClinicFlow API on http://127.0.0.1:' + host.port)
  }
}

main().catch(() => {
  console.error('ClinicFlow could not start. Check local configuration and port.')
  if (process.connected) process.disconnect()
  process.exitCode = 1
})
