const { test } = require('node:test')
const assert = require('node:assert/strict')
const { _electron } = require('playwright')
const { expect } = require('@playwright/test')
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os')
const { Storage } = require('../out/storage')
const { WindowsGraphics } = require('../out/graphics')
const base = path.resolve(__dirname, '..')
const profile = () => fs.mkdtempSync(path.join(os.tmpdir(), 'zta-test-'))
test('Windows acceleration is opt-in and recovers from GPU or startup failure', () => {
  const dir = profile()
  const initial = new WindowsGraphics(dir)
  assert.equal(initial.accelerated, false)
  initial.requested = true
  initial.cleanQuit()
  const normal = new WindowsGraphics(dir)
  assert.equal(normal.accelerated, true)
  normal.cleanQuit()
  const crashed = new WindowsGraphics(dir)
  assert.equal(crashed.accelerated, true)
  crashed.gpuFailure()
  assert.equal(crashed.requested, false)
  crashed.cleanQuit()
  const recovered = new WindowsGraphics(dir)
  assert.equal(recovered.accelerated, false)
  recovered.requested = true
  recovered.cleanQuit()
  assert.equal(new WindowsGraphics(dir).accelerated, true)
  // Simulate an interrupted accelerated launch with no clean quit.
  assert.equal(new WindowsGraphics(dir).accelerated, false)
  fs.writeFileSync(path.join(dir, 'Settings', 'graphics.txt'), 'invalid')
  assert.equal(new WindowsGraphics(dir).accelerated, false)
})
test('native storage rotates, recovers and protects damaged or newer files', async () => {
  const db = new Storage(profile())
  const data = (i) =>
    JSON.stringify({
      version: 1,
      mode: '',
      mission: i,
      programs: [{ name: 'main.py', code: 'pass' }],
      active: 0,
      size: 5,
      tiles: Array(25).fill({}),
      space: {},
      sky: {},
      yard: {},
      bag: {},
    })
  await Promise.all(Array.from({ length: 9 }, (_, i) => db.write(1, data(i))))
  assert.equal((await db.read(1)).json, data(8))
  assert.equal(fs.readdirSync(path.join(db.root, 'Backups')).length, 5)
  fs.writeFileSync(db.file(1), 'partial')
  const restored = await db.read(1)
  assert.equal(restored.json, data(7))
  assert.ok(restored.recovered)
  await db.write(1, restored.json)
  assert.equal((await db.read(1)).recovered, false)
  fs.writeFileSync(db.file(1), '{"format":2}')
  await assert.rejects(db.read(1))
  await assert.rejects(db.write(1, data(2)))
  assert.throws(() => db.write(28, data(1)))
  assert.throws(() => db.write(1, '{}'))
  assert.equal(fs.readFileSync(db.file(1), 'utf8'), '{"format":2}')
})
test(
  'offline desktop, native files, Python, hotkeys, close and recovery',
  { timeout: 210000 },
  async (t) => {
    const dir = profile()
    async function launch() {
      const start = Date.now()
      const app = await _electron.launch({
        args: [base, '--user-data-dir=' + dir],
        timeout: 65000,
      })
      const page = await app.firstWindow()
      page.setDefaultTimeout(15000)
      page.on('console', (m) => {
        if (m.type() === 'error') console.log(m.text().slice(0, 200))
      })
      page.on('pageerror', (e) => console.log(e.message))
      const actual = await app.evaluate(({ app }) => app.getPath('userData'))
      assert.equal(path.resolve(actual), path.resolve(dir))
      if (process.platform === 'win32') {
        const graphics = await app.evaluate(({ app, Menu }) => [
          app.isHardwareAccelerationEnabled(),
          Menu.getApplicationMenu().getMenuItemById('hardware').checked,
        ])
        assert.deepEqual(graphics, [false, false])
      }
      await page.context().setOffline(true)
      await expect(page.locator('.ready')).toBeVisible({ timeout: 45000 })
      await expect(page.getByRole('button', { name: 'Download desktop game' })).toHaveCount(0)
      console.log('Ready in', Date.now() - start, 'ms', 'development')
      return { app, page }
    }
    let app, page
    t.after(async () => {
      if (app) await app.close().catch(() => {})
    })
    ;({ app, page } = await launch())
    const env = await page.evaluate(async () => [
      crossOriginIsolated,
      typeof window.require,
      typeof desktop,
      await fetch('https://example.invalid').then(
        () => true,
        () => false,
      ),
      (await desktop.init()).update.stage,
    ])
    assert.deepEqual(env, [true, 'undefined', 'object', false, 'disabled'])
    assert.ok(
      await page.evaluate(() =>
        desktop.load(0).then(
          () => false,
          () => true,
        ),
      ),
    )
    const write = async (src) => {
      await page.locator('.editor').click({ position: { x: 90, y: 35 } })
      await page.keyboard.press('Control+a')
      await page.evaluate((s) => {
        const clipboardData = new DataTransfer()
        clipboardData.setData('text/plain', s)
        document.activeElement.dispatchEvent(
          new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }),
        )
      }, src)
    }
    const press = async (s) => page.keyboard.press(s)
    const wait = async () => expect(page.locator('.ready')).toBeVisible({ timeout: 45000 })
    const frame = await page.locator('.world canvas').screenshot()
    await press('F5')
    await expect(page.locator('.next')).toBeEnabled()
    assert.ok(!frame.equals(await page.locator('.world canvas').screenshot()))
    await page.locator('.next').click()
    await write('collect()')
    await press('Control+Enter')
    await expect(page.getByTitle('wood')).toHaveText('4')
    await wait()
    await press('Control+n')
    await expect(page.locator('.scroll .active')).toContainText('script1')
    await write('print("undo")')
    await press('Control+z')
    await expect(page.locator('.editor')).not.toContainText('undo')
    await press('Control+y')
    await expect(page.locator('.editor')).toContainText('undo')
    await write('for i in range(100): wait()')
    await press('F10')
    await expect(page.locator('.paused')).toBeVisible()
    await press('Shift+F5')
    await wait()
    await press('F5')
    await expect(page.locator('.running')).toBeVisible()
    await press('Escape')
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.locator('.paused')).toBeVisible()
    await press('Escape')
    await expect(page.locator('.running')).toBeVisible()
    await press('Shift+F5')
    await wait()
    await write('while True: pass')
    await press('F5')
    await expect(page.locator('.running')).toBeVisible()
    await press('Shift+F5')
    await wait()
    await write(
      'import numpy as np, pandas as pd, matplotlib, sqlite3\nprint("OFFLINE",int(np.array([40,2]).sum()))',
    )
    await press('F5')
    await expect(page.locator('.console')).toContainText('OFFLINE 42', { timeout: 50000 })
    await wait()
    await press('F11')
    const full = () =>
      app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen())
    await expect.poll(full).toBe(true)
    await press('F11')
    await expect.poll(full).toBe(false)
    await press('F12')
    await expect.poll(() => fs.readdirSync(path.join(dir, 'Screenshots')).length).toBe(1)
    // Stub only the native picker, preserving the IPC checks, actual disk operations and renderer flow.
    await app.evaluate(({ dialog }, dir) => {
      const path = process.getBuiltinModule('node:path')
      dialog.showSaveDialog = async (_w, o) => ({
        canceled: false,
        filePath: path.join(dir, path.basename(o.defaultPath)),
      })
      dialog.showOpenDialog = async (_w, o) => ({
        canceled: false,
        filePaths: [
          path.join(dir, o.filters[0].extensions[0] === 'py' ? 'example.py' : 'island-1.json'),
        ],
      })
    }, dir)
    await expect(page.locator('.scroll .active')).toContainText('script1')
    await press('Control+s')
    await expect.poll(() => fs.existsSync(path.join(dir, 'script1.py'))).toBe(true)
    assert.match(fs.readFileSync(path.join(dir, 'script1.py'), 'utf8'), /OFFLINE/)
    fs.writeFileSync(path.join(dir, 'example.py'), 'print("imported")')
    await press('Control+o')
    await expect(page.locator('.scroll .active')).toContainText('example.py')
    await press('F5')
    await expect(page.locator('.console')).toContainText('imported')
    await wait()
    await page.getByTitle('Open menu').click()
    await page.getByText('New game & save files').click()
    await page.getByText('Export current save').click()
    const file = path.join(dir, 'island-1.json')
    await expect.poll(() => fs.existsSync(file)).toBe(true)
    const browserSave = JSON.parse(fs.readFileSync(file, 'utf8'))
    assert.equal(browserSave.version, 1)
    assert.equal(browserSave.bag.wood, 4)
    browserSave.bag.wood = 12
    fs.writeFileSync(file, JSON.stringify(browserSave))
    page.once('dialog', (d) => d.accept())
    await page.getByText('Import into slot 1').click()
    await expect(page.getByTitle('wood')).toHaveText('12')
    await press('Control+Shift+s')
    await expect(page.getByText('Saved · Slot 1', { exact: true })).toBeVisible()
    await app.evaluate(({ app }) => app.getAppMetrics())
    await page.waitForTimeout(1100)
    const stats = await app.evaluate(({ app }) =>
      app
        .getAppMetrics()
        .map((m) => [
          m.type,
          Math.round(m.memory.workingSetSize / 1024),
          Number(m.cpu.percentCPUUsage.toFixed(2)),
        ]),
    )
    const fps = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const ctx = CanvasRenderingContext2D.prototype,
            orig = ctx.drawImage
          let n = 0
          ctx.drawImage = function (...args) {
            if (this.canvas.closest?.('.world')) n++
            return orig.apply(this, args)
          }
          setTimeout(() => {
            ctx.drawImage = orig
            resolve(n)
          }, 1000)
        }),
    )
    console.log(
      'Process, working set MiB, sampled CPU %',
      JSON.stringify(stats),
      'Canvas draws in 1s',
      fps,
    )
    await write('print("after restart")')
    await app.close()
    app = null
    ;({ app, page } = await launch())
    await expect(page.getByTitle('wood')).toHaveText('12')
    await expect(page.locator('.editor')).toContainText('after restart')
    await app.close()
    app = null
    fs.writeFileSync(path.join(dir, 'Saves', 'slot-1.json'), 'truncated')
    ;({ app, page } = await launch())
    await expect(page.locator('.console')).toContainText('Recovered your last verified backup.')
    await expect(page.getByTitle('wood')).toHaveText('4')
    if (process.platform === 'win32') {
      const result = await app.evaluate(({ app, Menu }) => {
        const item = Menu.getApplicationMenu().getMenuItemById('hardware')
        item.click()
        const selected = item.checked
        // Exercise our recovery handler without crashing a real graphics driver.
        app.emit('child-process-gone', {}, { type: 'GPU', reason: 'crashed', exitCode: 123 })
        return [selected, item.checked, item.enabled]
      })
      assert.deepEqual(result, [true, false, false])
    }
    await app.close()
    app = null
    if (process.platform === 'win32') assert.equal(new WindowsGraphics(dir).accelerated, false)
  },
)
