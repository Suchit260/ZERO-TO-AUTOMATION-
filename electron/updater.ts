import { app } from 'electron'
import { autoUpdater } from 'electron-updater'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
export function updates(send: (type: string, state: unknown) => void) {
  // The packager sets this flag only when signing is mandatory. Require the pinned publisher in the feed config too.
  const metadata = JSON.parse(readFileSync(join(app.getAppPath(), 'package.json'), 'utf8'))
  const enabled = Boolean(
    app.isPackaged &&
    process.platform === 'win32' &&
    !process.env.PORTABLE_EXECUTABLE_FILE &&
    metadata.signedUpdates === true &&
    /publisherName:\s*\S/.test(readFileSync(join(process.resourcesPath, 'app-update.yml'), 'utf8')),
  )
  let stage = enabled ? 'idle' : 'disabled',
    message = enabled
      ? 'Ready to check GitHub Releases.'
      : 'Updates unavailable. This build has no verified installer channel.',
    notes = ''
  const info = () => ({ stage, message, notes, version: app.getVersion() })
  function status(s: string, m: string) {
    stage = s
    message = m
    send('update', info())
  }
  if (enabled) {
    autoUpdater.autoDownload = false
    autoUpdater.autoInstallOnAppQuit = false
    autoUpdater.allowDowngrade = false
    autoUpdater.allowPrerelease = false
    autoUpdater.on('error', () =>
      status('idle', 'Update unavailable. Check your connection or try again later.'),
    )
    autoUpdater.on('update-not-available', () => status('idle', 'You are up to date.'))
    autoUpdater.on('update-available', (u) => {
      notes = (
        typeof u.releaseNotes === 'string'
          ? u.releaseNotes
          : (u.releaseNotes || []).map((n) => n.note).join('\n')
      )
        .replace(/<[^>]+>/g, '')
        .slice(0, 4000)
      status('available', 'Version ' + u.version + ' available.')
    })
    autoUpdater.on('download-progress', (p) =>
      status('downloading', 'Downloading · ' + Math.floor(p.percent) + '%'),
    )
    autoUpdater.on('update-downloaded', () =>
      status('ready', 'Verified update ready. Restart when convenient.'),
    )
  }
  return {
    info,
    run(action: string) {
      if (!enabled) return info()
      if (action === 'check' && stage === 'idle') {
        status('checking', 'Checking for updates…')
        void autoUpdater
          .checkForUpdates()
          .catch(() => status('idle', 'Cannot reach updates. Play offline and retry later.'))
      } else if (action === 'download' && stage === 'available') {
        status('downloading', 'Starting download…')
        void autoUpdater
          .downloadUpdate()
          .catch(() => status('idle', 'Update could not be verified or downloaded.'))
      }
      return info()
    },
    install() {
      if (enabled && stage === 'ready') autoUpdater.quitAndInstall(false, true)
    },
  }
}
