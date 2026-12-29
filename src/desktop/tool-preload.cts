// eslint-disable-next-line @typescript-eslint/no-require-imports
import electron = require('electron')
electron.contextBridge.exposeInMainWorld('clinicTools', {
  check: () => electron.ipcRenderer.invoke('tools:check'),
  choose: (kind: string) => electron.ipcRenderer.invoke('tools:choose', kind),
  verify: () => electron.ipcRenderer.invoke('tools:verify')
})
