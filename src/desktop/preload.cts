// Electron sandbox loads this .cts entry as CommonJS under verbatimModuleSyntax.
// eslint-disable-next-line @typescript-eslint/no-require-imports
import electron = require('electron')

electron.contextBridge.exposeInMainWorld('clinicReports', {
  save: (filter: unknown) => electron.ipcRenderer.invoke('clinic:daily-save', filter),
  cancel: () => electron.ipcRenderer.send('clinic:daily-cancel')
})

electron.contextBridge.exposeInMainWorld('clinicPaper', {
  printBlank: (copies: number) => electron.ipcRenderer.invoke('clinic:print-blank', copies)
})
