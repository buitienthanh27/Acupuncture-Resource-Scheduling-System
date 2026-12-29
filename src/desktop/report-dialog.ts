import { dialog, type BrowserWindow, type IpcMainInvokeEvent } from 'electron'
import { extname } from 'node:path'
import type { Host } from './host.js'
import { reportFilter, reportHost } from './report-host.js'

export function registerReports(window: BrowserWindow, host: Pick<Host, 'origin' | 'fingerprint' | 'key'>) {
  const web = window.webContents
  const reporter = reportHost(host, web)
  let running: AbortController | undefined
  function trusted(e: Pick<IpcMainInvokeEvent, 'sender' | 'senderFrame'>) {
    const url = URL.parse(e.senderFrame?.url ?? '')
    return (
      !web.isDestroyed() &&
      e.sender === web &&
      e.senderFrame === web.mainFrame &&
      url?.origin === host.origin &&
      ['/reports/daily', '/reports/pending', '/reports/kpis'].includes(url.pathname)
    )
  }
  let printing = false
  web.ipc.handle('clinic:print-blank', async (e, copies: unknown) => {
    if (
      web.isDestroyed() ||
      e.sender !== web ||
      e.senderFrame !== web.mainFrame ||
      e.senderFrame?.url !== host.origin + '/intake/print-sheet' ||
      printing ||
      typeof copies !== 'number' ||
      !Number.isInteger(copies) ||
      copies < 1 ||
      copies > 100
    )
      return 'denied'
    printing = true
    try {
      return await new Promise<string>((resolve) => {
        web.print(
          { silent: false, pageSize: 'A4', landscape: false, copies, printBackground: false },
          (success, reason) => {
            resolve(success ? 'sent' : /cancel/i.test(reason) ? 'cancelled' : 'failed')
          }
        )
      })
    } finally {
      printing = false
    }
  })
  web.ipc.on('clinic:daily-cancel', (e) => {
    if (trusted(e)) running?.abort()
  })
  web.on('did-start-navigation', (_e, _url, _inPlace, main) => {
    if (main) running?.abort()
  })
  web.once('destroyed', () => running?.abort())
  web.ipc.handle('clinic:daily-save', async (e, input: unknown) => {
    if (!trusted(e)) return 'denied'
    if (running) return 'busy'
    const parsed = reportFilter.safeParse(input)
    if (!parsed.success) return 'invalid'
    const page = URL.parse(e.senderFrame!.url)?.pathname
    const aggregate = 'kind' in parsed.data
    if (aggregate !== (page === '/reports/kpis')) return 'denied'
    const file = 'kind' in parsed.data ? 'ClinicFlow-KPI.xlsx' : 'ClinicFlow-Daily-' + parsed.data.date + '.xlsx'
    const controller = new AbortController()
    running = controller
    try {
      const result = await dialog.showSaveDialog(window, {
        title: 'Lưu báo cáo Excel',
        defaultPath: file,
        filters: [{ name: 'Excel', extensions: ['xlsx'] }]
      })
      if (result.canceled || !result.filePath || controller.signal.aborted) return 'cancelled'
      if (
        !trusted(e) ||
        URL.parse(e.senderFrame!.url)?.pathname !== page ||
        extname(result.filePath).toLowerCase() !== '.xlsx'
      )
        return 'denied'
      const { full } = await reporter.save(parsed.data, result.filePath, controller.signal)
      return aggregate || full ? 'saved' : 'filtered'
    } catch (error) {
      if (controller.signal.aborted) return 'cancelled'
      if (error instanceof Error && 'code' in error && error.code === 'EEXIST') return 'exists'
      if (error instanceof Error && error.message.includes('(422)') && error.message.includes('EXPORT_LIMIT_EXCEEDED'))
        return 'limit'
      if (error instanceof Error && error.message.includes('(409)')) return 'stale'
      return 'failed'
    } finally {
      running = undefined
    }
  })
}
