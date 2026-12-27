// Test a shipped binary without depending on Electron's development-only Node loader.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { chromium, expect } = require('@playwright/test')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { setTimeout: delay } = require('node:timers/promises')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zta-pkg-'))
const executable =
  process.env.ZTA_TEST_EXE || path.resolve('release/win-unpacked/ZERO TO AUTOMATION.exe')
async function boot(check) {
  const start = Date.now()
  const log = path.join(profile, 'Logs', 'desktop.log')
  const existing = fs.existsSync(log) ? fs.statSync(log).size : 0
  const proc = spawn(
    executable,
    [
      '--user-data-dir=' + profile,
      '--remote-debugging-port=0',
      '--host-resolver-rules=MAP * ~NOTFOUND',
      '--proxy-server=http://127.0.0.1:1',
    ],
    {
      windowsHide: true,
      stdio: ['ignore', 'ignore', 'pipe'],
    },
  )
  let output = '',
    page,
    browser
  proc.stderr.on('data', (b) => (output += b))
  const closed = once(proc, 'exit')
  try {
    await Promise.race([
      closed.then(([code]) => {
        throw Error(`Game exited before startup (${code}): ${output.slice(-1200)}`)
      }),
      expect
        .poll(
          () => {
            if (proc.exitCode !== null) return true
            return (
              fs.existsSync(log) &&
              fs.readFileSync(log).subarray(existing).toString().includes('Booted ') &&
              /DevTools listening on ws:/.test(output)
            )
          },
          { timeout: 65000 },
        )
        .toBeTruthy(),
    ])
    const endpoint = output.match(/DevTools listening on (ws:\/\/[^\s]+)/)[1]
    browser = await chromium.connectOverCDP(endpoint, { timeout: 30000 })
    const ctx = browser.contexts()[0]
    page = ctx.pages().find((p) => p.url() === 'https://island.invalid/')
    assert.ok(page, 'local packaged game opened')
    await ctx.setOffline(true)
    assert.equal(await page.evaluate(() => navigator.onLine), false)
    await expect(page.locator('.ready')).toBeVisible({ timeout: 45000 })
    console.log('Packaged ready', Date.now() - start, 'ms')
    await check(page)
  } finally {
    if (page && !page.isClosed()) await page.evaluate(() => window.close()).catch(() => {})
    if (browser) await browser.close().catch(() => {})
    if (!page && proc.exitCode === null) proc.kill()
    await Promise.race([
      closed,
      delay(15000, null, { ref: false }).then(() => {
        proc.kill()
        throw Error('Did not close safely')
      }),
    ])
  }
  assert.equal(proc.exitCode, 0)
  assert.doesNotMatch(output, /GPU process exited unexpectedly|GPU exit |GPU process isn't usable/i)
  if (process.platform === 'win32') {
    const sessionLog = fs.readFileSync(log).subarray(existing).toString()
    assert.match(sessionLog, /Windows rendering: software/)
    assert.doesNotMatch(sessionLog, /GPU exit|Renderer exit/)
  }
}
test(
  'installed game boots, runs offline, saves, relaunches and restores a backup',
  { timeout: 240000 },
  async () => {
    const file = path.join(profile, 'Saves', 'slot-1.json')
    await boot(async (page) => {
      const env = await page.evaluate(async () => [
        crossOriginIsolated,
        typeof window.require,
        (await desktop.init()).update.stage,
      ])
      assert.deepEqual(env, [true, 'undefined', 'disabled'])
      await page.keyboard.press('F5')
      await expect(page.locator('.next')).toBeEnabled()
      await page.locator('.next').click()
      await page.locator('.editor').click({ position: { x: 90, y: 32 } })
      await page.keyboard.press('Control+a')
      await page.keyboard.insertText(
        'collect()\nimport numpy, sqlite3, pandas, matplotlib\nprint("packaged",int(numpy.sum([5,6])))',
      )
      await page.keyboard.press('Control+Enter')
      await expect(page.locator('.console')).toContainText('packaged 11', { timeout: 60000 })
      await expect(page.getByTitle('wood')).toHaveText('4')
      await page.keyboard.press('F12')
      await expect.poll(() => fs.readdirSync(path.join(profile, 'Screenshots')).length).toBe(1)
    })
    assert.equal(JSON.parse(JSON.parse(fs.readFileSync(file, 'utf8')).json).bag.wood, 4)
    await boot(async (page) => {
      await expect(page.getByTitle('wood')).toHaveText('4')
      await expect(page.locator('.editor')).toContainText('numpy')
    })
    fs.writeFileSync(file, 'truncated')
    await boot(async (page) => {
      await expect(page.locator('.console')).toContainText('Recovered your last verified backup.')
      await expect(page.locator('.world canvas')).toBeVisible()
    })
  },
)
