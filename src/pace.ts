import { type Game, type Mod, at } from './sim'
import { families, worlds, cleared } from './frontier'
import { finale, fieldStart, tradeStart, planets } from './space'

// Capture the world once per Run. The player's edits and learning history survive a retry.
export function retryWorld(before: Game, live: Game) {
  if (
    before.mission !== live.mission ||
    live.mode !== before.mode ||
    before.xp !== live.xp ||
    live.mods.join() !== before.mods.join()
  )
    return live
  const { programs, active, plan, portfolio, hints, attempts, errors, review, records } = live
  return {
    ...structuredClone(before),
    programs,
    active,
    plan,
    portfolio,
    hints,
    attempts,
    errors,
    review,
    records,
  }
}

export const kit: Record<Mod, string> = {
  servo: 'Turbo treads · 2× speed',
  battery: 'Solar cell · 150 energy',
  spray: 'Mist nozzle · Auto-water',
  drill: 'Diamond bit · 2× ore',
  land: 'Survey beacon · 24 new tiles',
  auto: 'Factory link · 6-tick cycles',
  farm: 'Seed bank · Auto-replant',
  rig: 'Quarry rig · +2 ore per cycle',
}
export const milestones: [number, string][] = [
  [2, 'First salvage'],
  [9, 'Outfit Pip'],
  [12, 'Restore the relay'],
  [15, 'Expand the island'],
  [19, 'Power the factory'],
  [25, 'Open the foundry'],
  [33, 'Launch Skyworks'],
  [41, 'Boot the data center'],
  [46, 'Open the science lab'],
  [56, 'Train an autopilot'],
  [66, 'Reach orbit'],
  [78, 'Settle five worlds'],
  ...families.map((name, k): [number, string] => [fieldStart + 12 * (k + 1), 'Clear ' + worlds[k + 1]]),
  [finale, 'Sustain five cities'],
]
export function horizon(g: Game, pilot = 'Pip') {
  const n = Math.min(finale, g.mission + Number(g.done))
  const milestone = milestones.find(([end]) => end > n)
  if (!milestone) return '150 / 150 · Independent worlds'
  return milestone[1].replace('Pip', () => pilot) + ' · ' + (milestone[0] - n) + ' to go'
}

export function objective(g: Game, standard: string) {
  if (g.mode) return standard
  const n = g.mission,
    b = g.space.board
  if (b)
    return [
      'Collect ' +
        b.samples.length +
        ' crystal' +
        (b.samples.length === 1 ? '' : 's') +
        ' and dock on X.',
      'Stop on all ' +
        b.samples.length +
        ' ice core' +
        (b.samples.length === 1 ? '' : 's') +
        ' and finish on X.',
      'Darken the ' + b.width + ' × ' + b.width + ' grid. Pattern · ' + b.mode + '.',
      'Land all ' + b.target + ' rings on post ' + b.exit + ', smallest on top.',
      'Measure ' + b.target + ' L in any tank. Capacities · ' + b.caps.join(' / ') + '.',
    ][b.kind]
  const s = g.space
  const goals: Record<number, string> = {
    0: 'Run the first command to reach the pine.',
    1:
      at(g).kind === 'wood'
        ? 'Replace the move. Collect wood from this tree.'
        : 'Reach a pine and collect wood for new treads.',
    2: 'Mine the grey rock below the first tree.',
    3: 'Harvest the golden wheat for our first farm.',
    4: 'Plant wheat on bare soil or grass.',
    5: 'Water a seedling to start it growing.',
    6: 'Harvest a second crop. Wet seeds take 3 ticks.',
    10: 'Stock up for the relay · ' + g.total.stone + ' / 12 stone mined',
    13: 'Grow three ripe fields at once · ' + g.tiles.filter((t) => t.kind === 'wheat').length + ' / 3',
    15: 'Mine copper · ' + g.total.ore + ' / 6 ore',
    16: 'Build a furnace and craft plates · ' + g.total.plate + ' / 2',
    19: 'Total output · ' + g.total.plate + ' / 5 plates · ' + g.total.bread + ' / 4 bread',
    21: 'Replant two fields in one automatic cycle.',
    23: 'Keep every line running · ' + g.plant.streak + ' / 3 full cycles',
    24: 'Ship supplies · ' + g.bag.plate + ' / 3 plates · ' + g.bag.bread + ' / 3 bread',
    26: 'Run plates through the press · ' + g.yard.made + ' / 2 gears',
    30:
      'Deliver with both bots · Moss ' +
      g.yard.bots.moss.delivered +
      ' · Ash ' +
      g.yard.bots.ash.delivered,
    38: 'Spend 14 energy on one flight. Best · ' + (g.sky.best || '—'),
    39:
      'Reach 3 deliveries · ' +
      g.sky.delivered +
      ' made · ' +
      g.sky.log.filter((f) => f.cost === 14).length +
      ' / 2 efficient',
    76: 'Build a fleet · ' + s.ships + ' / 3 ships',
    77:
      'Upgrade every colony to level 2 · ' +
      planets.filter((i) => s.bases[i].level >= 2).length +
      ' / 5',
    [tradeStart + 7]: 'Connect every trade lane · ' + s.routes.length + ' / 10',
    148: 'Grow all cities to size two · ' + planets.filter((i) => s.bases[i].pop >= 2).length + ' / 5',
    149: 'Sustain five cities at size 2+ · ' + s.streak + ' / 12 stable cycles',
  }
  return goals[n] ?? standard
}

export function cycleInfo(g: Game) {
  const batch = g.plant.history.at(-1)
  const next = 6 - (g.tick % 6)
  const items = batch
    ? (['grain', 'ore', 'plate', 'bread'] as const)
        .filter((k) => batch[k])
        .map((k) => ({ name: k === 'grain' ? 'wheat' : k, count: batch[k] }))
    : []
  const text =
    items.map((i) => '+' + i.count + ' ' + i.name).join(' · ') ||
    (!batch ? 'First batch' : !g.plant.mill && !g.plant.furnace ? 'Lines paused' : 'Awaiting stock')
  return { next, text, items }
}

export function replayIndex(g: Game) {
  const b = g.space.board
  return !g.mode && g.mission === finale && b ? fieldStart + b.kind * 12 + b.level : null
}
// Field medals count successful solutions, not attempts or elapsed wall time.
export function fieldWin(g: Game) {
  const b = g.space.board
  const replay = replayIndex(g)
  if (g.mode || !b || (!g.done && replay === null) || !cleared(b)) return false
  const index = replay ?? g.mission
  const name = 'field-' + index
  const improved = b.turns < (g.records[name] ?? Infinity)
  g.records[name] = Math.min(g.records[name] ?? Infinity, b.turns)
  if (b.turns <= b.par) g.records['par-' + index] = 1
  return improved
}
export function medals(g: Game) {
  let stars = 0
  for (let i = fieldStart; i < tradeStart; i++) if (g.records['par-' + i]) stars++
  return stars
}
export function victory(g: Game, concept: string) {
  const b = g.space.board
  if (!b) return concept
  return (
    (b.turns <= b.par ? '★ Target met' : 'Field clear') +
    ' · ' +
    b.turns +
    ' moves · ' +
    (g.mode ? 'Target ' + b.par : medals(g) + ' / 60 stars')
  )
}
export function canChain(g: Game) {
  return (
    !g.mode &&
    g.mission >= fieldStart &&
    g.mission < tradeStart &&
    !!g.space.board &&
    g.space.board.level < 11
  )
}
