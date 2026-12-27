import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Windows only. Consume the opt-in before Chromium starts. An interrupted
// launch cannot leave a crash loop enabled, even if Electron itself dies.
export class WindowsGraphics {
  private readonly file: string
  readonly accelerated: boolean
  requested = false
  failed = false

  constructor(root: string) {
    const dir = join(root, 'Settings')
    this.file = join(dir, 'graphics.txt')
    try {
      mkdirSync(dir, { recursive: true })
      if (readFileSync(this.file, 'utf8') === 'hardware') {
        this.save(false)
        this.requested = true
      }
    } catch {
      // Missing or unreadable preferences always use the compatible path.
    }
    this.accelerated = this.requested
  }

  private save(enabled: boolean) {
    writeFileSync(this.file, enabled ? 'hardware' : 'software', 'utf8')
  }

  gpuFailure() {
    this.failed = true
    this.requested = false
  }

  cleanQuit() {
    if (this.requested && !this.failed) this.save(true)
  }
}
