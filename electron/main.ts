import { app, BrowserWindow, Menu, session, dialog, shell } from 'electron'
import { join, extname } from 'node:path'
import { readFile } from 'node:fs/promises'
import { Storage } from './storage'
import { connect, origin } from './ipc'
import { WindowsGraphics } from './graphics'

app.setName('ZERO TO AUTOMATION')
app.setAppUserModelId('io.github.suchit260.zerotoautomation')
app.enableSandbox()
let graphics: WindowsGraphics | undefined
let graphicsLog: ((message: string) => void) | undefined
if (!app.requestSingleInstanceLock()) app.quit()
else {
  if (process.platform === 'win32') {
    graphics = new WindowsGraphics(app.getPath('userData'))
    if (!graphics.accelerated) app.disableHardwareAcceleration()
    app.on('child-process-gone', (_, details) => {
      if (details.type !== 'GPU' || details.reason === 'clean-exit') return
      graphics!.gpuFailure()
      const item = Menu.getApplicationMenu()?.getMenuItemById('hardware')
      if (item) {
        item.checked = false
        item.enabled = false
        item.label = 'GPU stopped — software rendering on next launch'
      }
      const report = `GPU exit ${details.reason} ${details.exitCode}`
      graphicsLog?.(report)
      console.error(report)
    })
    app.on('will-quit', () => {
      try {
        graphics!.cleanQuit()
      } catch {
        console.error('Could not persist hardware acceleration preference')
      }
    })
  }
  void app
    .whenReady()
    .then(start)
    .catch((e) => {
      if (graphics) graphics.requested = false
      dialog.showErrorBox('Launch failed', String(e))
      app.quit()
    })
}
app.on('window-all-closed', () => app.quit())
const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.ttf': 'font/ttf',
  '.whl': 'application/octet-stream',
  '.zip': 'application/zip',
}
const csp =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self'; media-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'"
async function start() {
  const root = join(app.getAppPath(), 'game')
  const db = new Storage(app.getPath('userData'))
  if (graphics) {
    graphicsLog = (message) => db.log(message)
    if (graphics.failed) db.log('GPU exit during startup')
  }
  const ses = session.defaultSession
  ses.setPermissionRequestHandler((_w, _p, cb) => cb(false))
  ses.setPermissionCheckHandler(() => false)
  ses.on('will-download', (e) => e.preventDefault())
  // Resolve only packaged resources. There is no listening socket, remote URL fallback or local file protocol.
  ses.protocol.handle('https', async (req) => {
    const u = new URL(req.url),
      name = u.pathname === '/' ? 'index.html' : u.pathname.slice(1)
    if (
      u.origin !== origin ||
      req.method !== 'GET' ||
      !/^([a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_+.-]+$/.test(name) ||
      !mime[extname(name)]
    )
      return new Response(null, { status: 403 })
    try {
      const data = await readFile(join(root, name))
      return new Response(new Uint8Array(data), {
        headers: {
          'Content-Type': mime[extname(name)],
          'X-Content-Type-Options': 'nosniff',
          'Cross-Origin-Opener-Policy': 'same-origin',
          'Cross-Origin-Embedder-Policy': 'require-corp',
          'Cross-Origin-Resource-Policy': 'same-origin',
          'Content-Security-Policy':
            name === 'runtime.js'
              ? "default-src 'none'; script-src 'self' 'unsafe-eval'; connect-src 'self'; worker-src 'none'"
              : csp,
        },
      })
    } catch {
      db.log('Missing asset ' + name)
      return new Response(null, { status: 404 })
    }
  })
  ses.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*', 'file://*/*'] },
    (d, cb) => cb({ cancel: !d.url.startsWith(origin + '/') }),
  )
  const win = new BrowserWindow({
    width: 1366,
    height: 825,
    minWidth: 960,
    minHeight: 680,
    backgroundColor: '#10151f',
    title: 'ZERO TO AUTOMATION',
    icon: join(root, 'robot.png'),
    show: false,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      webSecurity: true,
      webviewTag: false,
      allowRunningInsecureContent: false,
      backgroundThrottling: true,
      spellcheck: false,
      devTools: !app.isPackaged,
      preload: join(__dirname, 'preload.js'),
    },
  })
  app.on('second-instance', () => {
    if (win.isMinimized()) win.restore()
    win.focus()
  })
  const wc = win.webContents
  wc.on('page-title-updated', (e) => e.preventDefault())
  wc.setWindowOpenHandler(() => ({ action: 'deny' }))
  wc.on('will-navigate', (e) => e.preventDefault())
  wc.on('will-attach-webview', (e) => e.preventDefault())
  wc.on('render-process-gone', (_, details) => {
    db.log('Renderer exit ' + details.reason)
    if (!win.isDestroyed()) wc.reload()
  })
  wc.on('console-message', (d) => {
    if (d.level === 'error' && d.sourceId.startsWith(origin)) db.log(d.message)
  })
  const { send } = connect(win, db)
  const action = (
    label: string,
    cmd: string,
    accelerator?: string,
  ): Electron.MenuItemConstructorOptions => ({ label, accelerator, click: () => send(cmd) })
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...(process.platform === 'darwin' ? [{ role: 'appMenu' as const }] : []),
      {
        label: 'Game',
        submenu: [
          action('Save progress', 'manual', 'CmdOrCtrl+Shift+S'),
          action('Save slots and transfers', 'slots'),
          action('Settings', 'settings', 'CmdOrCtrl+,'),
          action('Pause menu', 'pause'),
          { type: 'separator' },
          { role: 'quit' },
        ],
      },
      {
        label: 'Script',
        submenu: [
          action('New script', 'new', 'CmdOrCtrl+N'),
          action('Open Python…', 'open', 'CmdOrCtrl+O'),
          action('Save Python as…', 'script', 'CmdOrCtrl+S'),
          { type: 'separator' },
          { role: 'undo' },
          { role: 'redo', accelerator: 'CmdOrCtrl+Y' },
          { role: 'cut' },
          { role: 'copy' },
          { role: 'paste' },
          { role: 'selectAll' },
        ],
      },
      {
        label: 'View',
        submenu: [
          action('Toggle fullscreen', 'fullscreen', 'F11'),
          ...(graphics
            ? [
                {
                  id: 'hardware',
                  label: 'Hardware acceleration (restart required)',
                  type: 'checkbox' as const,
                  enabled: !graphics.failed,
                  checked: graphics.requested,
                  click: (item: Electron.MenuItem) => {
                    graphics!.requested = item.checked
                  },
                },
              ]
            : []),
          action('Take screenshot', 'shot', 'F12'),
          { label: 'Open data folder', click: () => void shell.openPath(db.root) },
        ],
      },
      {
        label: 'Help',
        submenu: [
          action('Field guide', 'guide'),
          action('Offline handbook', 'manualDoc'),
          action('Updates', 'settings'),
        ],
      },
    ]),
  )
  wc.on('before-input-event', (e, key) => {
    if (key.type !== 'keyDown' || key.alt) return
    const mod = key.control || key.meta
    const command = mod
      ? (
          {
            s: key.shift ? 'manual' : 'script',
            o: 'open',
            n: 'new',
            y: 'redo',
            z: key.shift ? 'redo' : 'undo',
            enter: 'run',
          } as Record<string, string>
        )[key.key.toLowerCase()]
      : ({ F11: 'fullscreen', F12: 'shot', Escape: 'pause' } as Record<string, string>)[key.key]
    if (command) {
      e.preventDefault()
      if (!key.isAutoRepeat || command === 'undo' || command === 'redo') send(command)
    } else if (/^F([245789]|10)$/.test(key.key)) {
      e.preventDefault()
      if (!key.isAutoRepeat) send(key.shift && key.key === 'F5' ? 'stop' : 'binding', key.key)
    }
  })
  win.once('ready-to-show', () => win.show())
  await win.loadURL(origin + '/')
  db.log('Booted ' + app.getVersion())
  if (graphics)
    db.log('Windows rendering: ' + (graphics.accelerated ? 'hardware requested' : 'software'))
}
