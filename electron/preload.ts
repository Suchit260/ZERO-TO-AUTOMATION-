import { contextBridge, ipcRenderer } from 'electron'
// The renderer receives data and named actions only. Never expose IPC events, paths or a generic invoke.
const call = (method: string, ...args: unknown[]) => ipcRenderer.invoke('zta:' + method, ...args)
contextBridge.exposeInMainWorld('desktop', {
  load: (slot: number) => call('load', slot),
  save: (slot: number, json: string, replace: boolean) => call('save', slot, json, replace),
  settings: (raw: string) => call('settings', raw),
  init: () => call('init'),
  pick: (kind: string) => call('pick', kind),
  export: (name: string, text: string, project: boolean) => call('export', name, text, project),
  screen: () => call('screen'),
  chart: (data: string) => call('chart', data),
  updates: (action: string) => call('updates', action),
  ready: () => call('ready'),
  closeReady: (ok: boolean) => call('closeReady', ok),
  listen: (fn: (cmd: string, data: unknown) => void) => {
    const receive = (_: Electron.IpcRendererEvent, cmd: string, data: unknown) => fn(cmd, data)
    ipcRenderer.on('zta:event', receive)
    return () => ipcRenderer.removeListener('zta:event', receive)
  },
})
