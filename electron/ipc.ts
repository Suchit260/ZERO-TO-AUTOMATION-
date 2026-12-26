import { app, dialog, ipcMain, screen, type BrowserWindow } from 'electron'
import { join, basename, extname } from 'node:path'
import { readFile, stat } from 'node:fs/promises'
import { Storage, atomic } from './storage'
import { updates } from './updater'
export const origin = 'https://island.invalid'
export const resolutions = [
  '1024×768',
  '1280×720',
  '1366×768',
  '1440×900',
  '1600×900',
  '1920×1080',
  '2560×1440',
]
export function connect(win: BrowserWindow, db: Storage) {
  const wc = win.webContents
  const send = (cmd: string, data?: unknown) => {
    if (!wc.isDestroyed()) wc.send('zta:event', cmd, data)
  }
  const updater = updates(send)
  let closing = false,
    exit = false,
    ready = false,
    install = false,
    muted = true
  let mode = 'Windowed',
    resolution = ''
  const bind = (name: string, fn: (...a: any[]) => unknown) => {
    ipcMain.handle('zta:' + name, async (event, ...args) => {
      if (
        event.sender !== wc ||
        !event.senderFrame ||
        event.senderFrame !== wc.mainFrame ||
        event.senderFrame.url !== origin + '/'
      )
        throw Error('Untrusted request')
      try {
        return await fn(...args)
      } catch (e) {
        db.log('Failed ' + name + ': ' + String(e))
        throw Error('Could not complete ' + name + '. See the desktop log.')
      }
    })
  }
  const adjust = (next: string, size: string) => {
    if (!['Windowed', 'Fullscreen', 'Borderless'].includes(next) || !resolutions.includes(size)) return
    if (mode === next && resolution === size) return
    if (mode === 'Borderless') {
      win.setFullScreen(false)
    }
    if (mode === 'Fullscreen') win.setFullScreen(false)
    if (next === 'Fullscreen') win.setFullScreen(true)
    else if (next === 'Borderless') {
      win.setMenuBarVisibility(false)
      win.setFullScreen(true)
    } else {
      if (win.isFullScreen()) win.setFullScreen(false)
      if (win.isMaximized()) win.unmaximize()
      const r = screen.getDisplayMatching(win.getBounds()).workAreaSize
      const [w, h] = size.split('×').map(Number)
      win.setContentSize(Math.min(w, r.width - 16), Math.min(h, r.height - 48))
      win.center()
    }
    if (process.platform !== 'darwin') {
      win.setAutoHideMenuBar(next === 'Borderless')
      win.setMenuBarVisibility(next !== 'Borderless')
    }
    mode = next
    resolution = size
  }
  const configure = (raw: string) => {
    const s = JSON.parse(raw)?.prefs
    if (!s) return
    muted = s.muteMin !== false
    wc.setAudioMuted(muted && win.isMinimized())
    adjust(s.display, s.resolution)
    const factor = Number(s.uiScale)
    if ([0.8, 0.9, 1, 1.1, 1.2, 1.25].includes(factor)) wc.setZoomFactor(factor)
  }
  win.on('minimize', () => {
    wc.setAudioMuted(muted)
    send('minimize', true)
  })
  win.on('restore', () => {
    wc.setAudioMuted(false)
    send('minimize', false)
  })
  win.on('close', (e) => {
    if (exit || !ready || wc.isCrashed()) return
    e.preventDefault()
    if (!closing) {
      closing = true
      send('flush')
      setTimeout(() => {
        if (closing && !exit) {
          closing = false
          install = false
          dialog.showErrorBox(
            'Save pending',
            'The game has not confirmed its save. Please try closing again.',
          )
        }
      }, 12000).unref()
    }
  })
  bind('closeReady', async (ok: unknown) => {
    if (!closing) return
    if (ok !== true) {
      install = closing = false
      dialog.showErrorBox(
        'Progress not saved',
        'The window will stay open. Export your progress or check disk space.',
      )
      return
    }
    await db.flush()
    if (!closing) return
    exit = true
    if (install) updater.install()
    else win.destroy()
  })
  bind('init', () => ({ raw: db.readSettings(), update: updater.info() }))
  bind('ready', () => {
    ready = true
  })
  bind('load', (slot) => db.read(slot))
  bind('save', (slot, raw, replace) => db.write(slot, raw, replace === true))
  bind('settings', async (raw) => {
    await db.settings(raw)
    configure(raw)
  })
  bind('updates', (action: unknown) => {
    if (!['check', 'download', 'restart'].includes(String(action))) throw Error('Invalid update action')
    if (action === 'restart' && updater.info().stage === 'ready' && !closing) {
      install = true
      win.close()
    }
    return updater.run(String(action))
  })
  bind('screen', async () => {
    const data = await wc.capturePage()
    const name = 'Island-' + new Date().toISOString().replace(/[:.]/g, '-') + '.png'
    await atomic(join(db.root, 'Screenshots', name), data.toPNG())
    return name
  })
  bind('chart', async (raw: string) => {
    if (
      typeof raw !== 'string' ||
      raw.length > 3000000 ||
      !raw.startsWith('data:image/png;base64,iVBOR')
    )
      throw Error('Invalid chart')
    await atomic(
      join(db.root, 'Projects', 'chart-' + Date.now() + '.png'),
      Buffer.from(raw.split(',')[1], 'base64'),
    )
  })
  let picking = false
  async function choose<T>(fn: () => Promise<T>) {
    if (picking) return null
    picking = true
    try {
      return await fn()
    } finally {
      picking = false
    }
  }
  bind('pick', (kind: string) =>
    choose(async () => {
      if (kind !== 'json' && kind !== 'py') throw Error('Unsupported import')
      const folder = kind === 'py' ? 'Scripts' : 'Saves'
      const result = await dialog.showOpenDialog(win, {
        properties: ['openFile'],
        defaultPath: join(db.root, folder),
        filters: [{ name: kind === 'py' ? 'Python script' : 'Campaign save', extensions: [kind] }],
      })
      if (result.canceled) return null
      const [path] = result.filePaths
      const file = await stat(path)
      if (
        !file.isFile() ||
        extname(path).toLowerCase() !== '.' + kind ||
        file.size > (kind === 'py' ? 120000 : 8000000)
      )
        throw Error('Unsupported file')
      return { name: basename(path), text: (await readFile(path, 'utf8')).replace(/^\uFEFF/, '') }
    }),
  )
  bind('export', (name: string, text: string, project: boolean) =>
    choose(async () => {
      if (
        typeof name !== 'string' ||
        !/^[a-z0-9_-]{1,100}\.(json|py)$/.test(name) ||
        typeof text !== 'string' ||
        text.length > 8000000 ||
        typeof project !== 'boolean'
      )
        throw Error('Invalid export')
      const ext = extname(name),
        folder = ext === '.json' || project ? 'Projects' : 'Scripts'
      const result = await dialog.showSaveDialog(win, {
        defaultPath: join(db.root, folder, name),
        filters: [
          { name: ext === '.py' ? 'Python script' : 'Campaign save', extensions: [ext.slice(1)] },
        ],
      })
      if (result.canceled || !result.filePath) return false
      if (
        extname(result.filePath).toLowerCase() !== ext ||
        /^slot-\d+\.json$/i.test(basename(result.filePath))
      )
        throw Error('Choose a different name')
      await atomic(result.filePath, text)
      return true
    }),
  )
  return { send, isReady: () => ready }
}
