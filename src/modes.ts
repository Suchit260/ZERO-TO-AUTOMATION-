import { buy, fresh, upgrades, type Game } from './sim'
import { makeBoard, cleared, customMap, resetBoard, names, worlds, rng } from './frontier'
import { finale, planets } from './space'
import { fieldTips } from './spaceLessons'
import type { Lesson } from './campaign'

export const modes = [
  'Campaign',
  'Sandbox',
  'Endless automation',
  'Puzzle',
  'Optimization',
  'Debugging',
  'Creative',
  'Quick play',
  'Boss trials',
]
export const modeHelp = [
  'Continue your settlement and the full campaign.',
  'A separate island with upgrades, supplies and all sites unlocked.',
  'Supply five growing cities. Sustain each population target for four cycles, then expand again.',
  'Pick a planet and practice a fresh field.',
  'Finish within the field’s move target. Reset and improve your script.',
  'Repair a broken conveyor program and get the press working.',
  'Draw a custom field and choose a rover drive system.',
  'A short rover challenge on a new map each day.',
  'Optional independent challenges across the nine eras.',
]
export const saveKey = (slot: number, g: Game) => slot + 3 * Math.max(0, modes.indexOf(g.mode))
export const bossProjects: Record<number, string[]> = {
  5: ['scheduler.py', 'couriers.py'],
  6: ['harvest_csv.py', 'power_plot.py'],
  7: ['forecast.py', 'recall.py', 'autopilot.py'],
}
const passedProjects = (g: Game) => bossProjects[g.round].every((name) => g.portfolio[name])
export const bosses: [string, string, (g: Game) => boolean][] = [
  [
    'Salvage Sweep',
    'Gather 12 wood and 12 stone before recharging.',
    (g) => g.total.wood >= 12 && g.total.stone >= 12 && !g.counts.charge,
  ],
  [
    'Market Day',
    'Harvest three times and leave two wet seedlings growing.',
    (g) => (g.counts.harvest ?? 0) >= 3 && g.tiles.filter((t) => t.kind === 'seed' && t.wet).length >= 2,
  ],
  ['The Long Line', 'Make six gears using a working conveyor.', (g) => g.yard.made >= 6],
  [
    'Dual Control',
    'Deliver a gear with each courier.',
    (g) => !!g.yard.bots.moss.delivered && !!g.yard.bots.ash.delivered,
  ],
  ['Clear Skies', 'Assemble a motor and deliver it for 14 energy.', (g) => g.sky.best === 14],
  ['Control Room', 'Pass the scheduling and cooperative courier projects.', passedProjects],
  ['Research Brief', 'Pass the CSV audit and load profile projects.', passedProjects],
  ['Flight School', 'Pass the forecast, recall and autopilot projects.', passedProjects],
  [
    'Off World',
    'Keep five colonies supplied automatically for ten cycles.',
    (g) => g.space.streak >= 10,
  ],
]
export function modeLesson(g: Game): Lesson | undefined {
  const b = g.space.board
  if (g.mode === 'Sandbox') return undefined
  if (g.mode === 'Boss trials') {
    const [title, goal, test] = bosses[g.round]
    const progress: Record<number, string> = {
      0: g.counts.charge
        ? 'Recharge used. Retry the trial with your code intact.'
        : g.total.wood + '/12 wood · ' + g.total.stone + '/12 stone · No recharging.',
      1:
        (g.counts.harvest ?? 0) +
        '/3 harvests · ' +
        g.tiles.filter((t) => t.kind === 'seed' && t.wet).length +
        '/2 wet seedlings · Sync both plots.' +
        (!g.mods.includes('farm') ? ' Upgrades available.' : ''),
      2: 'Run the conveyor · ' + g.yard.made + ' / 6 gears pressed',
      3: 'Deliver one each · Moss ' + g.yard.bots.moss.delivered + ' · Ash ' + g.yard.bots.ash.delivered,
      4: 'Deliver a motor for 14 energy · Best ' + (g.sky.best || '—'),
      8: 'Supply five colonies · ' + g.space.streak + ' / 10 stable cycles',
    }
    return [
      title,
      bossProjects[g.round]
        ? goal +
          ' · ' +
          bossProjects[g.round].filter((n) => g.portfolio[n]).length +
          ' / ' +
          bossProjects[g.round].length
        : (progress[g.round] ?? goal),
      test,
      goal,
      'Combine tools without a prescribed solution.',
      'Check available APIs or Python Projects.',
      'PLAN → RUN → MEASURE → REVISE',
      '',
    ]
  }
  if (g.mode === 'Debugging')
    return [
      'Backwards Belt',
      'Repair the supplied script and press two plates.',
      (g) => g.yard.made >= 2,
      'A conveyor points back at the hopper.',
      'Trace a cycle by collecting visited positions.',
      'Check the tile at (1, 1) and inspect the floor above it.',
      'FOLLOW belts from hopper → FIX direction → FEED twice',
      'belt(1, 1, "____")',
    ]
  if (g.mode === 'Endless automation')
    return [
      'Population ' + (g.round + 1),
      'Sustain size ' +
        (g.round + 1) +
        ' on every world for four cycles.' +
        (g.space.disruption ? ' ' + worlds[g.space.disruption] + ' loses one output per cycle.' : ''),
      (g) => g.space.autonomy > g.round && g.space.streak >= 4,
      'Meet both import demands for every city.',
      'Forecast demand before raising population.',
      'Upgrade local output. Set each trade rate to the target, then grow all fed cities.',
      'EXPAND → MATCH routes → GROW → WAIT',
      'for i, targets in enumerate(get_space()["destinations"]):\n    for j in targets: trade(i,j,____)',
    ]
  if (!b) return
  const [goal, concept, plan, pseudo, partial] = fieldTips[b.kind]
  return [
    g.mode === 'Creative' ? 'Custom expedition' : names[b.kind][b.level],
    g.mode === 'Optimization' ? 'Solve in ' + b.par + ' moves or fewer. Reset to retry.' : goal,
    (g) =>
      !!g.space.board &&
      cleared(g.space.board) &&
      (g.mode !== 'Optimization' || g.space.board.turns <= g.space.board.par),
    goal,
    concept,
    plan,
    pseudo,
    partial,
  ]
}
export function modeGame(mode: string, seed: number, kind = 0, level = 0, layout = '', ice = false) {
  const g = fresh(seed)
  g.mode = mode
  g.mission = finale
  g.repaired = true
  g.scanned = true
  g.counts.ship = 1
  for (const k of Object.keys(g.bag) as (keyof Game['bag'])[]) g.bag[k] = 500
  for (const u of upgrades) buy(g, u.id)
  g.built = ['home', 'furnace', 'mill']
  g.tiles[1] = { kind: 'home' }
  g.tiles[2] = { kind: 'furnace' }
  g.tiles[5] = { kind: 'mill' }
  if (mode === 'Boss trials') {
    g.round = level
    if (level === 1) {
      g.mods = g.mods.filter((id) => id !== 'farm')
    }
    if (level === 4) g.sky.rotor = 3
    if (level >= 5 && level <= 7) g.programs[0].code = '# Open Python Projects in the main menu.\n'
  }
  if (mode === 'Sandbox' || mode === 'Endless automation') {
    g.space.ships = 5
    for (const i of planets) g.space.bases[i].pop = g.space.bases[i].level = 1
    g.programs[0].code =
      mode === 'Sandbox'
        ? 'print(get_inventory())\n'
        : '# Build a supply network. Open Manual for routes.\nprint(get_space()["destinations"])\n'
  }
  if (mode === 'Quick play' || mode === 'Optimization' || mode === 'Puzzle') {
    g.space.board = makeBoard(kind, level, seed)
  }
  if (mode === 'Creative') g.space.board = customMap(layout.trim().split(/\r?\n/), ice)
  if (g.space.board) g.programs[0].code = '# Check your field before moving.\nprint(get_field())\n'
  if (mode === 'Debugging') {
    g.yard.belts = { 9: 'east', 10: 'west', 1: 'east', 2: 'east', 3: 'east', 4: 'south' }
    g.programs[0].code =
      '# Why does the hopper loop?\nbelt(1, 1, "west")\nfeed()\nfeed()\nfor _ in range(7): wait()\n'
  }
  return g
}
export function modeView(g: Game) {
  const boss = g.mode === 'Boss trials'
  return {
    orbit:
      !!g.space.board ||
      g.mode === 'Endless automation' ||
      (boss && g.round === 8) ||
      (!g.mode && g.mission >= 66),
    sky: boss ? g.round === 4 : !g.mode && g.mission >= 33,
    foundry: boss ? [2, 3].includes(g.round) : g.mode === 'Debugging' || (!g.mode && !!g.counts.ship),
  }
}
export function morePractice(g: Game) {
  const b = g.space.board
  if (g.mode === 'Endless automation') {
    g.round++
    g.space.disruption = 1 + Math.floor(rng(g.seed + 7919 * g.round)() * 5)
    g.space.streak = g.space.autonomy = 0
  } else if (b) {
    if (g.mode === 'Creative') resetBoard(b)
    else g.space.board = makeBoard(b.kind, Math.min(11, b.level + 1), b.seed + 1)
    g.round++
  }
  g.done = false
  g.snapshot = g.tick
  g.hints[finale] = 0
}
