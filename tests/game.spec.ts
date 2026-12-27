import { test, expect, type Page } from '@playwright/test'
import { fresh, buy } from '../src/sim'
import { prepareField } from '../src/space'
import { science } from '../src/science'
import { labPrograms } from './labPrograms'
import { opening, closing, fieldProgram } from './expedition'
import { bosses, bossProjects } from '../src/modes'
const problems: string[] = []
test.beforeEach(async ({ page }) => {
  problems.length = 0
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push(msg.text())
  })
  await page.goto('/')
  await expect(page.locator('.ready')).toBeVisible({ timeout: 45000 })
})
test.afterEach(() => expect(problems).toEqual([]))
async function write(page: Page, src: string) {
  await page.locator('.editor').click({ position: { x: 85, y: 32 }, timeout: 5000 })
  await page.keyboard.press('Control+a')
  await page.evaluate((text) => {
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', text)
    document.activeElement!.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }),
    )
  }, src)
}
async function run(page: Page, src: string) {
  await write(page, src)
  await page.getByTitle('Run code', { exact: true }).click()
  await expect(page.locator('footer')).toContainText('Python ready', { timeout: 45000 })
  await expect(page.locator('.console .error')).toHaveCount(0)
}
test('keyboard access, custom keys, achievements and spaced review', async ({ page: p }) => {
  await p.getByTitle('Settings').click()
  await p.getByLabel('Run shortcut').selectOption('F7')
  await p.getByLabel('High contrast').check()
  await p.getByLabel('Pip paint').selectOption('Orchid')
  await p.keyboard.press('Escape')
  await p.keyboard.press('F7')
  await expect(p.locator('.next')).toBeVisible()
  await p.locator('div.world').focus()
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('Enter')
  await expect(p.getByRole('dialog', { name: 'Inspect Tile' })).toBeVisible()
  await p.keyboard.press('Escape')
  await p.getByTitle('Open menu').click()
  await p.getByText(/Mastery ·/).click()
  await p.getByRole('button', { name: 'collect()', exact: true }).click()
  await expect(p.getByRole('dialog')).toContainText('Correct.')
  await p.getByText('Continue review').click()
  await expect(p.getByRole('dialog')).toContainText('Review complete')
  await p.reload()
  await expect(p.locator('.app.contrast')).toBeVisible()
  await p.getByTitle('Open menu').click()
  await expect(p.getByText(/Mastery · 0/)).toBeVisible()
})
test('separate modes, editor validation, puzzle goals and campaign restoration', async ({ page: p }) => {
  const pick = async (name: string) => {
    await p.getByTitle('Open menu').click()
    await p.getByText('Game modes', { exact: true }).click()
    await p.locator('summary').filter({ hasText: name }).click()
  }
  const start = async (name: string) => {
    await pick(name)
    await p.getByText('Start ' + name, { exact: true }).click()
    await expect(p.getByRole('dialog')).toHaveCount(0)
  }
  await run(p, 'move("east")')
  await start('Sandbox')
  await expect(p.getByTitle('wood')).not.toHaveText('0')
  await start('Debugging')
  await p.getByTitle('Cycle execution speed').click()
  await p.getByTitle('Cycle execution speed').click()
  await run(p, 'belt(1,1,"north")\nfeed()\nfeed()\nfor _ in range(7): wait()')
  await expect(p.locator('.next')).toBeVisible()
  await pick('Creative')
  await p.getByLabel('Field design').fill('S##\n###\n..X')
  await p.getByText('Start Creative').click()
  await expect(p.getByRole('dialog').getByRole('alert')).toContainText('cannot be solved')
  await p.getByLabel('Field design').fill('S.*\n...\n..X')
  await p.getByText('Start Creative').click()
  await run(p, 'for d in ["east","east","south","south"]: rover(d)')
  await expect(p.locator('.next')).toBeVisible()
  await start('Puzzle')
  await expect(p.locator('.fieldCells')).toBeVisible()
  await start('Optimization')
  await expect(p.locator('.mission')).toContainText('moves or fewer')
  await start('Quick play')
  await expect(p.locator('.mission')).toContainText('QUICK PLAY')
  await pick('Boss trials')
  await p.getByText('1 · Salvage Sweep').click()
  await expect(p.locator('.mission')).toContainText('Salvage Sweep')
  await start('Endless automation')
  await run(
    p,
    'for i,targets in enumerate(get_space()["destinations"]):\n    for j in targets: trade(i,j,1)\nfor _ in range(16): wait()',
  )
  await p.locator('.next').click()
  await expect(p.locator('.mission')).toContainText('Population 2')
  await p.getByTitle('Open menu').click()
  await p.getByText('Return to campaign').click()
  await expect(p.locator('.coords')).toContainText('3, 2')
  await pick('Endless automation')
  await p.getByText('Resume Endless automation').click()
  await expect(p.locator('.mission')).toContainText('Population 2')
  await p.reload()
  await expect(p.locator('.coords')).toContainText('3, 2')
})
test('local scientific Python and chart export', async ({ page: p }) => {
  await run(
    p,
    'import numpy as np\nimport pandas as pd\nimport matplotlib.pyplot as plt\ns = pd.Series([2,4,6])\nprint("Median",np.median(s))\nplt.plot(s)\nplt.show()',
  )
  await expect(p.locator('.console')).toContainText('Median 4')
  await expect(p.getByAltText('Chart from your Python program')).toBeVisible()
  await p.screenshot({ path: '.shots/chart.png' })
  const download = p.waitForEvent('download')
  await p.getByText('Save chart as PNG').click()
  expect((await download).suggestedFilename()).toEqual('chart.png')
  await p.keyboard.press('Escape')
  await run(p, 'move("east")')
  await expect(p.locator('.coords')).toContainText('3, 2')
})
test('Python, debugger, errors, interrupt and save slots', async ({ page: p }) => {
  await run(
    p,
    'import sqlite3\ndb=sqlite3.connect(":memory:")\nprint(db.execute("SELECT 42 * 3").fetchone()[0])\ndb.close()',
  )
  await expect(p.locator('.console')).toContainText('126')
  await run(
    p,
    'import math\nprint(math.factorial(7))\na = get_inventory()\na["wood"] = 99\nprint(get_inventory()["wood"])',
  )
  await expect(p.locator('.console')).toContainText('5040')
  await expect(p.getByTitle('wood')).toHaveText('0')
  await write(p, 'move(east)')
  await p.getByTitle('Run code').click()
  await expect(p.locator('.console')).toContainText('Line 1 · NameError')
  await expect(p.locator('.console')).toContainText('quotes')
  await p.getByTitle('Clear terminal').click()
  await write(p, 'if True\n    print(1)')
  await p.getByTitle('Run code').click()
  await expect(p.locator('.console')).toContainText('SyntaxError')
  await p.getByTitle('Clear terminal').click()
  await write(p, 'while True:\n    pass')
  await p.getByTitle('Run code').click()
  await p.getByTitle('Stop', { exact: true }).click()
  await expect(p.locator('.console')).toContainText('Program stopped')
  await expect(p.locator('.ready')).toBeVisible()
  await write(p, 'amount = 41\nprint(amount + 1)')
  await p.getByTitle('Step through code').click()
  await expect(p.locator('.paused')).toBeVisible()
  await p.getByTitle('Step through code').click()
  await expect(p.locator('.debug')).toContainText('amount = 41')
  await p.getByTitle('Run code').click()
  await p.getByText('Terminal', { exact: true }).click()
  await expect(p.locator('.console')).toContainText('42')
  await run(p, 'move("east")\ncollect()\nprint(get_position(),get_energy())')
  await expect(p.locator('.console')).toContainText('(3, 2) 98')
  await p.reload()
  await expect(p.getByTitle('wood')).toHaveText('4')
  await expect(p.locator('.editor')).toContainText('collect')
  await p.getByTitle('Open menu').click()
  await p.getByText('New game & save files').click()
  await p.getByText('Slot 2').click()
  await expect(p.getByTitle('wood')).toHaveText('0')
})
test('entire island & industrial campaign in the UI', async ({ page: p }) => {
  test.setTimeout(520000)
  let chapterStep = 0
  await p.screenshot({ path: '.shots/landing.png' })
  async function finish(src?: string) {
    chapterStep++
    if (src) await run(p, src)
    await expect(p.locator('.mission')).toContainText('MISSION COMPLETE')
    if ([1, 3, 7, 9, 19, 24].includes(chapterStep))
      await p.screenshot({ path: '.shots/step' + chapterStep + '.png' })
    await p.getByRole('button', { name: 'Next', exact: true }).click()
    if (chapterStep === 9) {
      await p.getByTitle('Cycle execution speed').click()
      await p.getByTitle('Cycle execution speed').click()
    }
  }
  async function install(name: string, price: string) {
    await p.getByText('Upgrades', { exact: true }).click()
    await p.getByRole('button', { name, exact: true }).click()
    await p.getByText('Install · ' + price, { exact: true }).click()
  }
  async function buy(name: string, price: string) {
    await install(name, price)
    await finish()
  }
  await finish('move("east")')
  await finish('collect()')
  await finish('move("south")\nmine()')
  await finish('move("west")\nharvest()')
  await finish('crop="wheat"\nplant(crop)')
  await finish('water()')
  await finish('while not is_ready():\n    wait()\nharvest()')
  await finish('charge()')
  await buy('Turbo treads', '2 wood')
  await finish('scan()')
  await finish('move("east")\nfor i in range(3):\n    mine()')
  await finish(
    'for d in ["west","west","north","north","north"]:\n    move(d)\nif get_tile()=="ruin":\n    repair()',
  )
  await finish('move("east")\nbuild("home")')
  await finish(
    'def sow():\n    plant("wheat")\n    water()\nfor i in range(3):\n    move("south")\n    sow()\nwait()\nwait()',
  )
  await run(p, 'move("north")\nmove("east")\ncollect()')
  await buy('Survey beacon', '4 wood + 4 stone + 2 wheat')
  await finish('move("east")\nmove("east")\nfor i in range(4):\n    mine()')
  await finish('move("west")\nbuild("furnace")\ncraft("plate")\ncraft("plate")')
  await finish('move("south")\nmove("south")\ncollect()\nmove("north")\nbuild("mill")\ncraft("bread")')
  await install('Factory link', '2 plate + 1 bread')
  await finish('for i in range(6):\n    wait()')
  await finish(
    'move("west")\nmove("west")\nfor i in range(3):\n    harvest()\n    move("north")\nfor i in range(24):\n    wait()',
  )
  await finish(
    'charge()\npause_line("mill")\nfor i in range(2):\n    move("south")\n    plant("wheat")\n    water()\n    while not is_ready():\n        wait()\n    harvest()',
  )
  await run(p, 'move("east")\nfor _ in range(3):\n    collect()\n    for _ in range(5):\n        wait()')
  await install('Mist nozzle', '3 wheat + 2 wood')
  await install('Seed bank', '2 plate + 4 wood')
  await finish(
    'move("west")\nplant("wheat")\nmove("north")\nplant("wheat")\nfor _ in range(12):\n    wait()',
  )
  await run(p, 'move("west")\nfor i in range(4):\n    mine()')
  await install('Diamond bit', '4 wood + 4 stone')
  await run(
    p,
    'for _ in range(4):\n    move("east")\nmove("south")\nmine()\nfor _ in range(6):\n    wait()',
  )
  await p.getByText('Upgrades', { exact: true }).click()
  await p.getByRole('button', { name: 'Quarry rig', exact: true }).click()
  await p.waitForTimeout(240)
  await p.screenshot({ path: '.shots/research.png' })
  await p.getByText('Install · 3 plate + 6 stone').click()
  await finish(
    'def remaining():\n    return get_production()["next"]\nfor i in range(remaining()):\n    wait()',
  )
  await finish('start_line("mill")\nwhile get_production()["streak"] < 3:\n    wait()')
  await expect(p.getByTitle('Live production')).toHaveAccessibleName(/4 wheat.*2 ore.*1 plate.*1 bread/)
  expect(
    await p.getByTitle('Live production').evaluate((b) => b.scrollWidth <= b.clientWidth),
  ).toBeTruthy()
  await p.getByRole('button', { name: 'Inventory', exact: true }).click()
  await expect(p.locator('.batches')).toContainText('Full supply streak · 3')
  await p.locator('.chart').scrollIntoViewIfNeeded()
  await p.screenshot({ path: '.shots/batches.png' })
  await p.keyboard.press('Escape')
  await finish('ship()')
  await expect(p.getByTitle('Foundry report')).toBeVisible()
  await finish(
    'belt(0,1,"east")\nbelt(1,1,"north")\nfor x in range(1,4):\n    belt(x,0,"east")\nbelt(4,0,"south")',
  )
  await run(p, 'for _ in range(2):\n    while not get_inventory()["plate"]:\n        wait()\n    feed()')
  await p.screenshot({ path: '.shots/foundry.png' })
  if ((await p.locator('.next').count()) === 0)
    await run(p, 'while get_yard()["gears"] < 2:\n    wait()')
  await finish()
  await finish('dispatch("moss",["north"]*2)\nwait()')
  await finish(
    'dispatch("moss",["south"]*3+["west"]+["south"]*2+["east"]*5+["north","west"])\nfor _ in range(12):\n    wait()',
  )
  await finish('dispatch("moss",["north"]*2)\ndispatch("ash",["north","east"])\nwait()')
  const search = `from collections import deque
yard=get_yard()
start=tuple(yard["press"])
goal=tuple(yard["depot"])
seen={start}
q=deque([(start,[])])
while q:
    (x,y), path=q.popleft()
    if (x,y)==goal:
        break
    for d,dx,dy in [("south",0,1),("east",1,0),("west",-1,0),("north",0,-1)]:
        a,b=x+dx,y+dy
        if 0<=a<9 and 0<=b<7 and [a,b] not in yard["walls"] and (a,b) not in seen:
            seen.add((a,b))
            q.append(((a,b),path+[d]))
print("BFS",len(path))
dispatch("ash",path)
for _ in path:
    wait()`
  await finish(search)
  await expect(p.locator('.console')).toContainText('BFS 10')
  await finish()
  await p.getByTitle('Foundry report').click()
  await expect(p.getByRole('dialog')).toContainText('12 moves')
  await expect(p.getByRole('dialog')).toContainText('10 moves')
  await p.waitForTimeout(200)
  await p.screenshot({ path: '.shots/report.png' })
  await p.getByText('Route lab · compare searches').click()
  await p.getByRole('button', { name: /DFS · Stack/ }).click()
  await expect(p.locator('.lab')).toContainText('22 checks · 18 moves')
  await p.getByRole('button', { name: 'Restart', exact: true }).click()
  await p.getByRole('button', { name: 'Step', exact: true }).click()
  await expect(p.locator('.lab')).toContainText('Check 2 / 22')
  await p.getByRole('button', { name: /BFS · Queue/ }).click()
  await expect(p.locator('.lab')).toContainText('45 checks · 10 moves')
  await p.waitForTimeout(250)
  await p.screenshot({ path: '.shots/lab.png' })
  await p.keyboard.press('Escape')
  await run(
    p,
    'feed()\nfeed()\ndispatch("ash",["south"]+["west"]*5+["north"]*5)\nfor i in range(11):\n    wait()',
  )
  await p.reload()
  await expect(p.locator('.ready')).toBeVisible()
  await expect(p.getByTitle('Gears ready')).toContainText('2')
  await p.getByTitle('Cycle execution speed').click()
  await p.getByTitle('Cycle execution speed').click()
  await finish(`dispatch("moss",["south"]*3+["west"]*2+["north"]*2+["west"]+["north"]*3)
for _ in range(10):
    wait()
path=["south"]*3+["east"]+["south"]*2+["east"]*3+["north"]
dispatch("moss",path+["west"])
dispatch("ash",["east"]+path)
for i in range(12):
    wait()`)
  await expect(p.getByTitle('Rotors')).toHaveText('4')
  await finish('install("winder",2,0)\ninstall("lathe",4,0)')
  await finish('order("winder",1)\norder("lathe",1)\nfor _ in range(4): wait()')
  await finish('install("assembler",3,0)\norder("assembler",1)\nfor _ in range(4): wait()')
  await finish(
    'install("solar",6,1)\norder("winder",1)\nfor _ in range(4): wait()\norder("assembler",2)\nfor _ in range(4): wait()',
  )
  await expect(p.getByTitle('Motors')).toHaveText('3')
  await p.screenshot({ path: '.shots/sky.png' })
  await finish('launch(["east"]*10)\nwhile get_sky()["route"]: wait()')
  await p.getByTitle('Skyworks report').click()
  await expect(p.getByRole('dialog')).toContainText('30 energy')
  await p.getByText('Flight lab · compare paths').click()
  await expect(p.locator('.lab')).toContainText('14 moves · 14 energy')
  await p.getByRole('button', { name: /BFS/ }).click()
  await expect(p.locator('.lab')).toContainText('10 moves · 30 energy')
  await p.getByRole('button', { name: /A\*/ }).click()
  await p.getByRole('button', { name: 'Restart', exact: true }).click()
  await p.getByRole('button', { name: 'Step', exact: true }).click()
  await expect(p.locator('.lab')).toContainText('2 checks')
  await p.getByRole('button', { name: 'Finish', exact: true }).click()
  await p.screenshot({ path: '.shots/flight.png' })
  await p.keyboard.press('Escape')
  await finish(`from heapq import heappush, heappop
s = get_sky()
frontier = [(0, tuple(s["base"]), [])]
seen = set()
while frontier:
    cost, pos, path = heappop(frontier)
    if list(pos) == s["goal"]:
        launch(path)
        break
    if pos in seen: continue
    seen.add(pos)
    for dx,dy,d in [(0,1,"south"),(0,-1,"north"),(1,0,"east"),(-1,0,"west")]:
        x,y = pos[0]+dx, pos[1]+dy
        if 0<=x<11 and 2<=y<7 and s["costs"][y][x]:
            heappush(frontier, (cost+s["costs"][y][x],(x,y),path+[d]))
while get_sky()["route"]: wait()`)
  await finish('launch(["north"]*2+["east"]*10+["south"]*2)\nwhile get_sky()["route"]: wait()')
  await run(
    p,
    'db=open_flights()\nprint("Mean energy",db.execute("SELECT AVG(energy) FROM flights").fetchone()[0])\ndb.close()',
  )
  await expect(p.locator('.console')).toContainText('Mean energy 19.333')
  await finish('boot_center()')
  await centerRun(p, finish)
  await labRun(p)
  await spaceRun(p)
  await p.getByRole('button', { name: 'Skyworks', exact: true }).click()
  await p.getByRole('button', { name: 'Island', exact: true }).click()
  await expect(p.locator('.coords')).toContainText('5, 2')
  await expect(p.locator('.mission')).toContainText('FREE PLAY')
  await p.getByTitle('Repeat script until stopped').click()
  await write(p, 'wait()')
  await p.getByTitle('Run code').click()
  await expect(p.locator('.console')).toContainText('Routine · cycle 2')
  await p.getByTitle('Pause', { exact: true }).click()
  await expect(p.locator('.paused')).toBeVisible()
  await p.getByTitle('Stop', { exact: true }).click()
  await expect(p.locator('.ready')).toBeVisible()
  await p.screenshot({ path: '.shots/end.png' })
  await p.reload()
  await expect(p.locator('.mission')).toContainText('FREE PLAY')
})
const bufferCode = `from collections import deque
class Buffer:
    def __init__(self, capacity):
        self.capacity = capacity
        self.items = deque()
    def push(self, item):
        if len(self.items) >= self.capacity: return False
        self.items.append(item)
        return True
    def pop(self):
        if self.items: return self.items.popleft()`
async function centerRun(p: Page, finish: (src?: string) => Promise<void>) {
  await expect(p.locator('.center')).toContainText('Buffer(capacity)')
  await p.screenshot({ path: '.shots/center.png' })
  await finish(bufferCode)
  await finish(`class Drone:
    def __init__(self, energy):
        self.energy = energy
    def fly(self, steps):
        if steps > self.energy: return False
        self.energy -= steps
        return True
class Freighter(Drone):
    def fly(self, steps):
        return super().fly(2*steps)`)
  await finish(
    'def totals(db):\n    return db.execute("SELECT bot,SUM(units) FROM deliveries GROUP BY bot ORDER BY 2 DESC,1 ASC").fetchall()',
  )
  await finish(scheduleProgram)
  await finish('def courier(shared):\n    while shared:\n        yield shared.popleft()')
  await expect(p.locator('.console')).toContainText('Ash picked B')
}
const scheduleProgram = `def schedule(jobs):
    pending=list(enumerate(jobs))
    t=0
    result=[]
    while pending:
        t=max(t,min(j[1] for _,j in pending))
        duration,i,j=min((j[2],i,j) for i,j in pending if j[1]<=t)
        pending.remove((i,j))
        t+=duration
        result.append(j[0])
    return result`
async function labRun(p: Page) {
  expect(science.length).toBe(labPrograms.length)
  for (const [i, task] of science.entries()) {
    await test.step(task.fn, async () => {
      await expect(p.locator('.center')).toContainText(task.signature)
      await run(p, task.template.replace('pass', labPrograms[i].replaceAll('\n', '\n    ')))
      if (task.mode === 'plot') {
        await expect(p.getByAltText('Chart from your Python program')).toBeVisible()
        await p.keyboard.press('Escape')
      }
      if (i === 11) await p.screenshot({ path: '.shots/ai.png' })
      await expect(p.locator('.next')).toBeVisible()
      await p.locator('.next').click()
    })
  }
}
async function spaceRun(p: Page) {
  const next = async (code: string) => {
    if (!(await p.locator('.next').count())) await run(p, code)
    await p.locator('.next').click({ timeout: 12000 })
  }
  for (const cmd of opening) await next(cmd)
  for (let k = 0; k < 5; k++)
    for (let i = 0; i < 12; i++) {
      if (i === 4) await p.screenshot({ path: '.shots/field' + k + '.png' })
      await test.step('field ' + k + '/' + i, () => next(fieldProgram(k, i, 17)))
    }
  for (const cmd of closing) await next(cmd)
  await expect(p.locator('.mission')).toContainText('FREE PLAY')
  await expect(p.locator('.planet.supplied .colony')).toHaveCount(5)
  await expect(p.locator('.planet .baseLevel')).toHaveText(['L2', 'L2', 'L2', 'L2', 'L2'])
  await p.screenshot({ path: '.shots/civilization.png' })
}
test('orbital construction, expeditions, trade and autonomous cities', async ({ page: p }) => {
  test.setTimeout(360000)
  const g = fresh()
  g.mission = 65
  g.done = true
  g.counts.ship = 1
  g.bag.plate = 80
  g.bag.bread = 30
  await importSlot(p, g)
  await p.getByTitle('Cycle execution speed').click()
  await p.getByTitle('Cycle execution speed').click()
  await p.locator('.next').click()
  await spaceRun(p)
})
test('science and AI missions with an offline interpreter', async ({ page: p, context }) => {
  const g = fresh()
  g.mission = 45
  g.done = true
  g.counts.ship = 1
  await importSlot(p, g)
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await p.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await p.locator('.next').click()
  await labRun(p)
})
test('data center progression, failed checks, persistence and portfolio', async ({ page: p }) => {
  const g = fresh()
  g.mission = 40
  g.counts.ship = 1
  g.sky.delivered = 3
  g.repaired = true
  await importSlot(p, g)
  await run(p, 'boot_center()')
  await p.locator('.next').click()
  await p.getByTitle('Run code').click()
  await expect(p.locator('.console')).toContainText('AssertionError')
  await expect(p.locator('.next')).toHaveCount(0)
  await p.getByTitle('Clear terminal').click()
  await run(p, bufferCode)
  await p.reload()
  await expect(p.locator('.ready')).toBeVisible()
  await expect(p.locator('.center')).toContainText('1 / 5 online')
  await expect(p.locator('.workCard .centerHead')).toContainText('Saved · ')
  await expect(p.locator('.caseTrack i:not(.pass)')).toHaveCount(0)
  await centerRun(p, async (src) => {
    if (src !== bufferCode) await run(p, src!)
    await p.locator('.next').click()
  })
  await p.getByTitle('Open menu').click()
  await p.getByText('Python Projects', { exact: true }).click()
  await expect(p.getByText('Export passing version')).toHaveCount(5)
})
test('terminal input and independent project checks', async ({ page: p }) => {
  await write(p, 'name = input("Name?")\nprint("Welcome", name)')
  await p.getByTitle('Run code').click()
  await p.getByLabel('Name?').fill('Pip')
  await p.getByRole('button', { name: 'Enter', exact: true }).click()
  await expect(p.locator('.console')).toContainText('Welcome Pip')
  await p.getByTitle('Clear terminal').click()
  await p.getByTitle('Open menu').click()
  await p.getByText('Python Projects', { exact: true }).click()
  await p.getByText('Open battery.py').click()
  await run(p, 'def trips(energy, cost):\n    return energy // cost if cost > 0 else 0')
  await expect(p.locator('.console')).toContainText('All 5 checks passed!')
  await expect(p.locator('.console')).toContainText('Saved battery.py')
  await expect(p.locator('.console')).not.toContainText('Finished · 0 actions')
  const exportFile = p.waitForEvent('download')
  await p.getByRole('button', { name: 'Export battery.py' }).click()
  expect((await exportFile).suggestedFilename()).toBe('battery.py')
  await p.reload()
  await p.getByTitle('Open menu').click()
  await p.getByText('Python Projects', { exact: true }).click()
  await expect(p.getByText('Export passing version')).toBeVisible()
})
test('cached production game works offline', async ({ page: p, context }) => {
  test.skip(!!process.env.SKIP_CACHE, 'Requires a production preview server')
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await p.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await p.reload()
  await expect(p.locator('.ready')).toBeVisible()
  await run(
    p,
    'import sqlite3\nprint(sqlite3.connect(":memory:").execute("SELECT 50+5").fetchone()[0])\nmove("east")',
  )
  await expect(p.locator('.console')).toContainText('55')
  await expect(p.locator('.coords')).toContainText('3, 2')
})
test('pre-automation save resumes at Grain Reserve and production controls persist', async ({
  page: p,
}) => {
  const g = fresh()
  g.repaired = true
  g.scanned = true
  g.mission = 20
  g.xp = 1000
  g.bag = { wood: 6, stone: 7, wheat: 7, plate: 4, bread: 3, ore: 5 }
  buy(g, 'land')
  buy(g, 'auto')
  const { plant, yard, ...legacy } = g
  await p.getByTitle('Open menu').click()
  await p.getByText('New game & save files').click()
  p.once('dialog', (d) => d.accept())
  await p.locator('input[type=file]').setInputFiles({
    name: 'legacy.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(legacy)),
  })
  await expect(p.locator('.mission')).toContainText('Grain Reserve')
  await run(p, 'pause_line("mill")')
  await expect(p.locator('.mission')).toContainText('MISSION COMPLETE')
  await p.reload()
  await expect(p.locator('.ready')).toBeVisible()
  await run(p, 'print(get_production()["mill"])')
  await expect(p.locator('.console')).toContainText('False')
})
test('sorting and shortest-path portfolio files run without game commands', async ({ page: p }) => {
  async function open(name: string) {
    await p.getByTitle('Open menu').click()
    await p.getByText('Python Projects', { exact: true }).click()
    await p.getByText('Open ' + name + '.py').click()
  }
  await open('dispatch')
  await run(
    p,
    'def schedule(jobs):\n    return [j[0] for j in sorted(jobs, key=lambda j: (-j[1],j[2]))]',
  )
  await expect(p.locator('.console')).toContainText('All 4 checks passed!')
  await open('routes')
  await run(
    p,
    `from collections import deque
def distance(rows):
    start=next((x,y) for y,r in enumerate(rows) for x,c in enumerate(r) if c=="S")
    q=deque([(start,0)])
    seen={start}
    while q:
        (x,y),d=q.popleft()
        if rows[y][x]=="G":
            return d
        for u,v in [(x+1,y),(x-1,y),(x,y+1),(x,y-1)]:
            if 0<=u<len(rows[0]) and 0<=v<len(rows) and rows[v][u]!="#" and (u,v) not in seen:
                seen.add((u,v))
                q.append(((u,v),d+1))
    return -1`,
  )
  await expect(p.locator('.console')).toContainText('All 5 checks passed!')
})
test('survey score, JSON round trip and restore', async ({ page: p }) => {
  await p.getByTitle('Cycle execution speed').click()
  await p.getByTitle('Cycle execution speed').click()
  await run(p, 'for _ in range(2):\n    move("north")\n    move("west")')
  await p.getByTitle('Open menu').click()
  await p.getByText('Island Survey', { exact: true }).click()
  await p.getByText('Track next run').click()
  await run(
    p,
    'for row in range(5):\n    for col in range(4):\n        move("east" if row % 2 == 0 else "west")\n    if row < 4:\n        move("south")',
  )
  await expect(p.locator('.console')).toContainText('Full survey! 24 moves')
  await p.getByTitle('Open menu').click()
  await p.getByText('New game & save files').click()
  const pending = p.waitForEvent('download')
  await p.getByText('Export current save').click()
  const file = await pending
  await p.getByText('Slot 2').click()
  await expect(p.locator('.coords')).toContainText('2, 2')
  await p.getByTitle('Open menu').click()
  await p.getByText('New game & save files').click()
  p.once('dialog', (d) => d.accept())
  await p.locator('input[type=file]').setInputFiles(await file.path())
  await expect(p.locator('.coords')).toContainText('4, 4')
  await p.reload()
  await expect(p.locator('.coords')).toContainText('4, 4')
})
test('desktop downloads stay accessible and link to the published installers', async ({ page: p }) => {
  const open = p.getByRole('navigation').getByRole('button', { name: 'Download desktop game' })
  const dialog = p.getByRole('dialog', { name: 'Download desktop game' })
  const release = 'https://github.com/Suchit260/ZERO-TO-AUTOMATION-/releases'
  for (const width of [320, 390, 768, 800, 960, 1024, 1201, 1280, 1366, 1920]) {
    await p.setViewportSize({ width, height: 768 })
    await expect(open).toBeInViewport({ ratio: 1 })
    expect(
      await p.locator('header').evaluate((h) => h.scrollWidth <= h.clientWidth + 1),
      String(width),
    ).toBe(true)
  }
  await open.click()
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('unsigned')
  const files = [
    'Setup-1.0.1-x64.exe',
    'Portable-1.0.1-x64.exe',
    '1.0.1-universal.dmg',
    '1.0.1-x86_64.AppImage',
    '1.0.1-amd64.deb',
  ]
  expect(
    await dialog.locator('a[download]').evaluateAll((links) => links.map((a) => a.getAttribute('href'))),
  ).toEqual(files.map((file) => release + '/download/v1.0.1/Zero-To-Automation-' + file))
  await expect(dialog.getByRole('link', { name: /Release notes/ })).toHaveAttribute(
    'href',
    release + '/tag/v1.0.1',
  )
  await p.keyboard.press('Escape')
  await expect(open).toBeFocused()
  await p.setViewportSize({ width: 360, height: 640 })
  await p.getByTitle('Open menu').click()
  await p.getByRole('dialog').getByRole('button', { name: 'Download desktop game' }).click()
  await expect(dialog.getByRole('link', { name: /Download for Windows/ })).toBeInViewport()
  expect(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true)
})
test('desktop layouts, panels and Python export', async ({ page: p }) => {
  for (const [width, height] of [
    [1024, 768],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(300)
    for (const selector of [
      'header',
      '.mission',
      '.controls',
      '.files',
      '.paneTabs',
      '.hud',
      'footer',
    ]) {
      expect(
        await p.locator(selector).evaluate((e) => e.clientWidth >= e.scrollWidth - 1),
        selector + ' at ' + width,
      ).toBeTruthy()
    }
  }
  await p.getByText('Hint', { exact: true }).click()
  for (let i = 2; i <= 5; i++) await p.getByText('Reveal hint ' + i).click()
  await expect(p.getByRole('dialog')).toContainText('move("___")')
  await p.keyboard.press('Escape')
  await p.getByTitle('New script').click()
  await write(p, 'print(583)')
  const file = p.waitForEvent('download')
  await p.getByTitle('Export Python file').click()
  expect((await file).suggestedFilename()).toBe('script1.py')
  await p.getByText('Plan', { exact: true }).click()
  await p.locator('.pane textarea').fill('Plan one')
  await p.waitForTimeout(400)
  await p.reload()
  await p.getByText('Plan', { exact: true }).click()
  await expect(p.locator('.pane textarea')).toHaveValue('Plan one')
})

async function importSlot(p: Page, data: unknown) {
  await p.getByTitle('Open menu').click()
  await p.getByText('New game & save files').click()
  p.once('dialog', (d) => d.accept())
  await p.locator('input[type=file]').setInputFiles({
    name: 'save.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  })
  await expect(p.getByRole('dialog')).toHaveCount(0)
}
test('rewinding a bad experiment keeps player edits and restores the previous world', async ({
  page: p,
}) => {
  await p.getByTitle('Settings').click()
  await p.getByLabel('Robot call sign').fill('Orbit')
  await p.keyboard.press('Escape')
  await write(p, 'move("south")\nharvest()\ncollect()')
  await p.getByTitle('Run code').click()
  await expect(p.locator('.retryPrompt')).toContainText('Rewind')
  await expect(p.getByTitle('wheat')).toHaveText('2')
  await expect(p.locator('.coords')).toContainText('Orbit')
  await p.screenshot({ path: '.shots/experiment.png' })
  await write(p, 'print("kept edits")\nmove("east")')
  await p.getByTitle('Rewind run').click()
  await expect(p.getByTitle('wheat')).toHaveText('0')
  await expect(p.locator('.coords')).toContainText('2, 2')
  await p.getByTitle('Run code').click()
  await expect(p.locator('.console')).toContainText('kept edits')
  await expect(p.locator('.next')).toBeEnabled()
  await expect(p.getByTitle('Rewind run')).toHaveCount(0)
  await p.keyboard.press('Alt+Enter')
  await expect(p.locator('.mission')).toContainText('Timber!')
  await p.reload()
  await expect(p.locator('.coords')).toContainText('Orbit')
  await expect(p.locator('.mission')).toContainText('Timber!')
})
test('series uses the same Python program until an incomplete field and preserves stars', async ({
  page: p,
}) => {
  const g = fresh()
  g.mission = 126
  g.repaired = true
  g.counts.ship = 1
  prepareField(g.space, g.mission, g.seed)
  await importSlot(p, g)
  await write(p, 'pour(-1,1)\npour(1,0)')
  await p.getByRole('button', { name: 'Run series' }).click()
  await expect(p.locator('.mission')).toContainText('The Siphon')
  await expect(p.locator('.retryPrompt')).toContainText('Series stopped')
  await expect(p.getByRole('button', { name: 'Run series' })).toBeEnabled()
  await expect(p.locator('.orbStats')).toContainText('2 moves')
  await expect(p.locator('.next')).toHaveCount(0)
  await p.screenshot({ path: '.shots/series.png' })
  await p.getByTitle('Rewind run').click()
  await expect(p.locator('.orbStats')).toContainText('0 moves')
  await p.reload()
  await p.locator('.objective').click()
  await expect(p.getByRole('dialog')).toContainText('2 / 60 field stars')
})
test('a blocked series does not advance, and a planet boundary stops the runner', async ({
  page: p,
}) => {
  const g = fresh()
  g.mission = 136
  g.repaired = true
  g.counts.ship = 1
  prepareField(g.space, g.mission, g.seed)
  await importSlot(p, g)
  await write(p, 'pour(0, 0)')
  await p.getByRole('button', { name: 'Run series' }).click()
  await expect(p.locator('.console')).toContainText('distinct tanks')
  await expect(p.locator('.mission')).toContainText('River Locks')
  await p.getByTitle('Clear terminal').click()
  await p.getByTitle('Cycle execution speed').click()
  await p.getByTitle('Cycle execution speed').click()
  await write(
    p,
    'if get_field()["level"] == 10:\n    ' +
      fieldProgram(4, 10, 17).replaceAll('\n', '\n    ') +
      '\nelse:\n    ' +
      fieldProgram(4, 11, 17).replaceAll('\n', '\n    '),
  )
  await p.getByRole('button', { name: 'Run series' }).click()
  await expect(p.locator('.mission')).toContainText('The Last Drop')
  await expect(p.locator('.next')).toBeEnabled()
  await expect(p.getByRole('button', { name: 'Run series' })).toHaveCount(0)
  await expect(p.locator('.console .error')).toHaveCount(0)
})
test('free play replays keep the best field without a second XP payout', async ({ page: p }) => {
  const g = fresh()
  g.mission = 150
  g.xp = 7500
  g.repaired = true
  g.counts.ship = 1
  g.programs = [
    { name: 'network.py', code: 'print("home")' },
    { name: 'tanks.py', code: 'pour(-1,1)\npour(1,0)' },
  ]
  await importSlot(p, g)
  await p.locator('.objective').click()
  await p.getByTitle('Fresh Water', { exact: true }).click()
  await p.getByTitle('Run code').click()
  await expect(p.locator('.mission')).toContainText('★ Target met')
  await p.reload()
  await expect(p.locator('.mission')).toContainText('1 / 60')
  await p.getByTitle('Reset field').click()
  await run(p, 'pour(-1,0)\npour(0,-1)\npour(-1,1)\npour(1,0)')
  await p.getByText('Leave field').click()
  await expect(p.locator('.mission')).toContainText('FREE PLAY')
  await p.getByTitle('Run code').click()
  await expect(p.locator('.console')).toContainText('home')
  await p.locator('.objective').click()
  await expect(p.getByTitle('Fresh Water · Best 2')).toContainText('★')
  await expect(p.getByRole('dialog')).toContainText('7500 XP')
  await p.screenshot({ path: '.shots/replay.png' })
})
test('all nine boss trials are winnable and retain their medals', async ({ page: p }) => {
  test.setTimeout(180000)
  const belt =
    'belt(0,1,"east")\nbelt(1,1,"north")\nfor x in range(1,4): belt(x,0,"east")\nbelt(4,0,"south")\n'
  const tasks: Record<number, string> = {
    0: 'move("east")\nfor _ in range(3):\n    collect()\n    for i in range(5): wait()\nmove("south")\nmine()\nmine()',
    1: 'move("south")\nfor i in range(3):\n    while not is_ready(): wait()\n    harvest()\n    plant("wheat")\nmove("north")\nplant("wheat")',
    2: belt + 'for i in range(6): feed()\nwhile get_yard()["gears"] < 6: wait()',
    3:
      belt +
      'feed()\nfeed()\nfor _ in range(9): wait()\ndispatch("moss",["north"]*2)\nwait()\npath=["south"]*3+["east"]+["south"]*2+["east"]*3+["north"]\ndispatch("moss",path+["west"])\ndispatch("ash",["north","east"]+path)\nfor _ in range(14): wait()',
    4: 'install("winder",2,0)\ninstall("lathe",4,0)\ninstall("assembler",3,0)\norder("winder",1)\norder("assembler",1)\nfor _ in range(8): wait()\nlaunch(["north"]*2+["east"]*10+["south"]*2)\nfor _ in range(15): wait()',
    8: 'for i in range(5):\n    for part in ["hull","engine","ship"]: fabricate(part)\n    settle(i+1)\nfor i,targets in enumerate(get_space()["destinations"]):\n    for j in targets: trade(i,j,1)\nfor _ in range(44): wait()',
  }
  await p.getByTitle('Cycle execution speed').click()
  await p.getByTitle('Cycle execution speed').click()
  await p.getByTitle('Open menu').click()
  await p.getByText('Game modes', { exact: true }).click()
  for (const [i, [name]] of bosses.entries())
    await test.step(name, async () => {
      await p.locator('summary').filter({ hasText: 'Boss trials' }).click()
      await p.getByText(i + 1 + ' · ' + name, { exact: true }).click()
      await expect(p.locator('.mission')).toContainText(name)
      if (i === 0) {
        await run(p, 'charge()\nprint("retry me")')
        await p.getByText('Retry trial').click()
        await expect(p.locator('.mission')).toContainText('No recharging')
        await expect(p.locator('.editor')).toContainText('retry me')
      }
      if (tasks[i]) await run(p, tasks[i])
      else
        for (const file of bossProjects[i]) {
          await p.getByTitle('Open ' + file, { exact: true }).click()
          const k = science.findIndex((s) => s.name === file)
          await run(
            p,
            k >= 0
              ? science[k].template.replace('pass', labPrograms[k].replaceAll('\n', '\n    '))
              : file === 'scheduler.py'
                ? scheduleProgram
                : 'def courier(shared):\n    while shared: yield shared.popleft()',
          )
          if (science[k]?.mode === 'plot') await p.keyboard.press('Escape')
        }
      if (i === 1) {
        await expect(p.locator('.mission')).toContainText('1/2 wet seedlings')
        await p.getByText('Upgrades', { exact: true }).click()
        await p.getByRole('button', { name: 'Seed bank', exact: true }).click()
        await p.getByText('Install · 2 plate + 4 wood').click()
        await run(p, 'for _ in range(12): wait()')
      }
      await expect(p.locator('.next')).toBeVisible()
      await p.locator('.next').click()
    })
  await p.locator('summary').filter({ hasText: 'Boss trials' }).click()
  await expect(p.getByText('9 / 9 trials cleared')).toBeVisible()
})
test('Skyworks compact view, legacy migration, launch error and flight recovery', async ({
  page: p,
}) => {
  const g = fresh()
  g.mission = 33
  g.counts.ship = 1
  g.repaired = true
  g.yard.delivered = 4
  g.bag.plate = 4
  const { sky, ...legacy } = g
  await p.setViewportSize({ width: 1024, height: 768 })
  await importSlot(p, legacy)
  await expect(p.getByTitle('Rotors')).toHaveText('4')
  await p.getByTitle('Cycle execution speed').click()
  await p.getByTitle('Cycle execution speed').click()
  await run(
    p,
    'install("winder",2,0)\ninstall("lathe",4,0)\ninstall("assembler",3,0)\norder("winder",1)\norder("assembler",1)\nfor _ in range(4): wait()',
  )
  await p.screenshot({ path: '.shots/sky-small.png' })
  await write(p, 'launch(["east","east","north"])')
  await p.getByTitle('Run code').click()
  await expect(p.locator('.console')).toContainText('Invalid flight')
  await expect(p.getByTitle('Motors')).toHaveText('1')
  await p.getByTitle('Clear terminal').click()
  await run(p, 'launch(["east"]*10)')
  await p.reload()
  await expect(p.locator('.ready')).toBeVisible()
  await expect(p.getByTitle('Production and flights')).toContainText('Kite 9')
  await p.getByTitle('Cycle execution speed').click()
  await p.getByTitle('Cycle execution speed').click()
  await run(p, 'while get_sky()["route"]: wait()\nprint(get_sky()["best"])')
  await expect(p.getByTitle('Production and flights')).toContainText('✓ 1')
  await p.getByRole('button', { name: 'Foundry', exact: true }).click()
  await expect(p.getByTitle('Delivered gears')).toHaveText('4')
  await p.getByRole('button', { name: 'Skyworks', exact: true }).click()
  await expect(p.getByTitle('Motors')).toHaveText('0')
})
test('foundry errors, jams, collisions and controls on a compact desktop', async ({ page: p }) => {
  const g = fresh()
  g.repaired = true
  g.mission = 25
  g.counts.ship = 1
  g.bag = { wood: 6, stone: 7, wheat: 7, plate: 4, bread: 3, ore: 5 }
  buy(g, 'land')
  await p.setViewportSize({ width: 1024, height: 768 })
  await p.getByTitle('Open menu').click()
  await p.getByText('New game & save files').click()
  p.once('dialog', (d) => d.accept())
  await p.locator('input[type=file]').setInputFiles({
    name: 'foundry.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(g)),
  })
  await expect(p.getByTitle('Foundry report')).toBeVisible()
  await p.getByTitle('Cycle execution speed').click()
  await p.getByTitle('Cycle execution speed').click()
  await write(p, 'dispatch("moss",["east"])')
  await p.getByTitle('Run code').click()
  await expect(p.locator('.console')).toContainText('Check the map walls and edges')
  await p.getByTitle('Clear terminal').click()
  await run(p, 'dispatch("ash",["east"])\ndispatch("moss",["north"])')
  await expect(p.getByTitle('Inspect couriers')).toContainText('!')
  await run(p, 'dispatch("ash",["east"])\nprint(get_yard()["robots"]["moss"]["position"])')
  await expect(p.locator('.console')).toContainText('[4, 2]')
  await run(
    p,
    'belt(0,1,"east")\nbelt(1,1,"north")\nfor x in range(1,4):\n    belt(x,0,"east")\nbelt(4,0,"south")\nfeed()\nbelt(1,1,"clear")\nwait()',
  )
  await expect(p.getByTitle('Island plates')).toHaveText('3')
  await run(p, 'reclaim()')
  await expect(p.getByTitle('Island plates')).toHaveText('4')
  await p.getByTitle('Inspect couriers').click()
  await expect(p.getByRole('dialog')).toContainText('Belt incomplete')
  await p.keyboard.press('Escape')
  await p.getByTitle('Zoom out').click()
  await p.getByTitle('Reset zoom').click()
  await p.getByTitle('Expand world').click()
  await p.getByTitle('Expand world').click()
  await p.screenshot({ path: '.shots/compact.png' })
})
test('one independent survey program clears daily, puzzle and optimization maps', async ({
  page: p,
}) => {
  test.setTimeout(90000)
  const program = `from collections import deque
f=get_field()
w=f['width']
q=deque([(f['pos'],frozenset(f['left']),[])])
seen=set()
while q:
    pos,left,path=q.popleft()
    if (pos,left) in seen: continue
    seen.add((pos,left))
    if not left and pos==f["exit"]:
        for direction in path: rover(direction)
        break
    for dx,dy,d in [(1,0,"east"),(-1,0,"west"),(0,1,"south"),(0,-1,"north")]:
        x,y=pos%w+dx,pos//w+dy
        target=y*w+x
        if 0<=x<w and 0<=y<w and target not in f["walls"]:
            q.append((target,left-{target},path+[d]))`
  await p.getByTitle('Cycle execution speed').click()
  await p.getByTitle('Cycle execution speed').click()
  for (const mode of ['Quick play', 'Puzzle', 'Optimization']) {
    await p.getByTitle('Open menu').click()
    await p.getByText('Game modes', { exact: true }).click()
    await p.locator('summary').filter({ hasText: mode }).click()
    await p.getByText('Start ' + mode, { exact: true }).click()
    await run(p, program)
    await expect(p.locator('.mission')).toContainText('Target met')
    await expect(p.locator('.next')).toBeEnabled()
  }
})
test('sandbox experiments and two independent inventory projects', async ({ page: p }) => {
  await p.getByTitle('Open menu').click()
  await p.getByText('Game modes', { exact: true }).click()
  await p.locator('summary').filter({ hasText: 'Sandbox' }).click()
  await p.getByText('Start Sandbox').click()
  await run(
    p,
    'start=get_inventory()["plate"]\nfor i in range(6): wait()\nassert get_inventory()["plate"]==start+1',
  )
  for (const [name, src] of [
    ['budget', 'def balance(start,expenses): return start-sum(expenses)'],
    [
      'restock',
      'def restock(stock,targets): return {k:v-stock.get(k,0) for k,v in targets.items() if v>stock.get(k,0)}',
    ],
  ]) {
    await p.getByTitle('Open menu').click()
    await p.getByText('Python Projects', { exact: true }).click()
    await p.getByText('Open ' + name + '.py', { exact: true }).click()
    await run(p, src)
    await expect(p.locator('.projectPrize')).toContainText('Export ' + name + '.py')
  }
})
