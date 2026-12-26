import { test, expect } from '@playwright/test'
import { workshops } from '../src/workshops'

test('boss trial and population growth with a production disruption', async ({ page: p }) => {
  await p.goto('/')
  await expect(p.locator('.ready')).toBeVisible({ timeout: 45000 })
  await p.getByTitle('Cycle execution speed').click()
  await p.getByTitle('Cycle execution speed').click()
  async function start(label: string, button: string) {
    await p.getByTitle('Open menu').click()
    await p.getByText('Game modes', { exact: true }).click()
    await p.locator('summary').filter({ hasText: label }).click()
    await p.getByText(button, { exact: true }).click()
    await expect(p.getByRole('dialog')).toHaveCount(0)
  }
  async function runCode(code: string) {
    await p.locator('.editor').click({ position: { x: 82, y: 32 } })
    await p.keyboard.press('Control+a')
    await p.evaluate((text) => {
      const clipboardData = new DataTransfer()
      clipboardData.setData('text/plain', text)
      document.activeElement!.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }),
      )
    }, code)
    await p.getByTitle('Run code').click()
    await expect(p.locator('.next')).toBeEnabled({ timeout: 30000 })
  }
  await start('Boss trials', '1 · Salvage Sweep')
  await runCode(`move("east")
for i in range(3):
    collect()
    if i<2:
        for _ in range(5): wait()
move("south")
mine()
mine()`)
  await start('Endless automation', 'Start Endless automation')
  await runCode(
    'for i,targets in enumerate(get_space()["destinations"]):\n    for j in targets: trade(i,j,1)\nfor _ in range(16): wait()',
  )
  await p.locator('.next').click()
  await expect(p.locator('.mission')).toContainText('loses one output')
  await runCode(`s = get_space()
for i in range(1,6): upgrade_base(i)
upgrade_base(s["disruption"])
for i,targets in enumerate(s["destinations"]):
    for j in targets: trade(i,j,2)
for _ in range(4): wait()
for i in range(1,6): grow_city(i)
for _ in range(16): wait()`)
  await p.locator('.next').click()
  await expect(p.locator('.mission')).toContainText('Population 3')
})

test('interactive minimap and filtering projects', async ({ page }) => {
  await page.goto('/')
  await page.getByTitle('Island map').click()
  await page.getByTitle('wood (3, 2)').click()
  await expect(page.getByRole('dialog')).toContainText('collect()')
  await page.keyboard.press('Escape')
  await page.getByTitle('Open menu').click()
  await page.getByText('Python Projects', { exact: true }).click()
  await page.getByLabel('Search projects').fill('binary search')
  await expect(page.getByText('Open lookup.py')).toBeVisible()
  await expect(page.getByText('Open battery.py')).toHaveCount(0)
})
test('local audio playback, pause and independent volumes', async ({ page }) => {
  await page.goto('/')
  await page.getByTitle('Settings').click()
  await page.getByText('Local soundtrack').click()
  // One second of silence exercises the decoder without changing the system volume.
  const data = Buffer.alloc(16044)
  data.write('RIFF')
  data.writeUInt32LE(data.length - 8, 4)
  data.write('WAVEfmt ', 8)
  data.writeUInt32LE(16, 16)
  data.writeUInt16LE(1, 20)
  data.writeUInt16LE(1, 22)
  data.writeUInt32LE(8000, 24)
  data.writeUInt32LE(16000, 28)
  data.writeUInt16LE(2, 32)
  data.writeUInt16LE(16, 34)
  data.write('data', 36)
  data.writeUInt32LE(16000, 40)
  await page
    .getByLabel('Choose local music')
    .setInputFiles({ name: 'quiet.wav', mimeType: 'audio/wav', buffer: data })
  await page.getByText('Pause music').click()
  await expect(page.locator('audio')).toHaveJSProperty('paused', true)
  await page.getByLabel('Music volume').fill('0.5')
  await expect(page.locator('audio')).toHaveJSProperty('volume', 0.5)
  await page.getByText('Resume music').click()
  await expect(page.locator('audio')).toHaveJSProperty('paused', false)
})

const solutions = [
  `seen=[]
while start in links and start not in seen:
    seen.append(start)
    start=links[start]
return seen`,
  `import bisect
i=bisect.bisect_left(sorted_sizes,cargo)
return i if i<len(sorted_sizes) else -1`,
  'return 1 + max((depth(child) for child in tree),default=-1)',
  `best=[0]+[target+1]*target
for n in range(1,target+1):
    for size in sizes:
        if n>=size: best[n]=min(best[n],1+best[n-size])
return best[-1] if best[-1]<=target else -1`,
  `import json,io
total=0
for line in io.StringIO(text):
    try: data=json.loads(line)
    except json.JSONDecodeError: continue
    if isinstance(data,dict) and type(data.get("units")) is int:
        total+=max(0,data["units"])
return total`,
  `result=[]
for n in requests:
    for i,free in enumerate(blocks):
        if free>=n:
            blocks[i]-=n
            result.append(i)
            break
    else: result.append(-1)
return result`,
  `for node in waits:
    path=set()
    while node in waits:
        if node in path: return True
        path.add(node)
        node=waits[node]
return False`,
  `owner=None
for worker,action in events:
    if action=="acquire":
        if owner is not None: return False
        owner=worker
    elif owner!=worker: return False
    elif action=="release": owner=None
return owner is None`,
]
test('supplemental programming workshops in Python', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('/')
  await expect(page.locator('.ready')).toBeVisible({ timeout: 45000 })
  for (const [i, task] of workshops.entries()) {
    await page.getByTitle('Open menu').click()
    await page.getByText('Python Projects', { exact: true }).click()
    await page.getByText('Open ' + task.name, { exact: true }).click()
    await page.locator('.editor').click({ position: { x: 80, y: 33 } })
    await page.keyboard.press('Control+a')
    await page.evaluate(
      (text) => {
        const clipboardData = new DataTransfer()
        clipboardData.setData('text/plain', text)
        document.activeElement!.dispatchEvent(
          new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }),
        )
      },
      'def ' + task.signature + ':\n    ' + solutions[i].replaceAll('\n', '\n    '),
    )
    await page.getByTitle('Run code').click()
    await expect(page.locator('.console')).toContainText('Saved ' + task.name)
  }
  expect(errors).toEqual([])
})
