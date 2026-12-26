import { freshYard, readYard, stepYard, yardCommand, steps } from './yard'
import { freshSky, skyAction, stepSky, readSky, commands } from './sky'
import {
  spaceStart,
  orbitalAction,
  tickSpace,
  spaceState,
  fieldState,
  spaceCalls,
  newSpace,
} from './space'
export const directions = steps
export type Kind =
  'grass' | 'wood' | 'stone' | 'wheat' | 'soil' | 'seed' | 'ruin' | 'home' | 'ore' | 'furnace' | 'mill'
export type Tile = { kind: Kind; wet?: boolean; growth?: number; regrow?: number }
export type Item = 'wood' | 'stone' | 'wheat' | 'ore' | 'plate' | 'bread'
export type Stocks = Record<Item, number>
export const stock = (): Stocks => ({ wood: 0, stone: 0, wheat: 0, ore: 0, plate: 0, bread: 0 })
export const upgrades = [
  {
    id: 'servo',
    name: 'Turbo treads',
    desc: 'Move twice as fast. Adds orange track guards.',
    cost: { wood: 2 },
  },
  { id: 'battery', name: 'Solar cell', desc: '150 energy and a full recharge.', cost: { stone: 3 } },
  {
    id: 'drill',
    name: 'Diamond bit',
    desc: 'Double stone and ore per strike.',
    cost: { wood: 4, stone: 4 },
  },
  {
    id: 'spray',
    name: 'Mist nozzle',
    desc: 'Automatically water every new seed.',
    cost: { wheat: 3, wood: 2 },
  },
  {
    id: 'land',
    name: 'Survey beacon',
    desc: 'Expand to 7 × 7 and uncover copper ore.',
    cost: { wood: 4, stone: 4, wheat: 2 },
  },
  {
    id: 'auto',
    name: 'Factory link',
    desc: 'Every six ticks mills and furnaces process spare wheat and ore.',
    cost: { plate: 2, bread: 1 },
  },
  {
    id: 'farm',
    name: 'Seed bank',
    desc: 'When the factory runs, ripe wheat is harvested and replanted. Water comes from your mist nozzle.',
    cost: { plate: 2, wood: 4 },
  },
  {
    id: 'rig',
    name: 'Quarry rig',
    desc: 'Drill an extra 2 ore into the factory every six ticks, even if Pip is far away.',
    cost: { plate: 3, stone: 6 },
  },
] as const
export type Mod = (typeof upgrades)[number]['id']
export const requires: Record<Mod, Mod[]> = {
  servo: [],
  battery: [],
  spray: [],
  drill: [],
  land: [],
  auto: ['land'],
  farm: ['spray', 'auto'],
  rig: ['drill', 'auto'],
}
export function prerequisite(g: Game, id: Mod) {
  if (id === 'land' && !g.repaired) return 'Repair the relay'
  const missing = requires[id].filter((k) => !g.mods.includes(k))
  if (missing.length)
    return 'Requires ' + missing.map((k) => upgrades.find((u) => u.id === k)!.name).join(' + ')
  return ''
}
export const newPlant = () => ({
  mill: true,
  furnace: true,
  streak: 0,
  history: [] as {
    tick: number
    grain: number
    ore: number
    bread: number
    plate: number
    plots?: number[]
  }[],
})
export function fresh(seed = 17) {
  const tiles: Tile[] =
    'wood grass grass stone wood grass stone grass grass grass grass grass grass wood grass grass grass wheat stone grass wood grass grass grass wood'
      .split(' ')
      .map((kind) => ({ kind: kind as Kind }))
  return {
    version: 1,
    seed,
    size: 5,
    tiles,
    x: 2,
    y: 2,
    tick: 0,
    plant: newPlant(),
    yard: freshYard(),
    sky: freshSky(),
    space: newSpace(),
    energy: 100,
    bag: stock(),
    total: stock(),
    mods: [] as Mod[],
    mission: 0,
    mode: '',
    round: 0,
    attempts: {} as Record<number, number>,
    review: {} as Record<number, { score: number; next: number }>,
    done: false,
    xp: 0,
    scanned: false,
    repaired: false,
    built: [] as Kind[],
    visited: [] as number[],
    records: {} as Record<string, number>,
    counts: {} as Record<string, number>,
    best: {} as Record<number, number>,
    hints: {} as Record<number, number>,
    errors: {} as Record<string, number>,
    portfolio: {} as Record<string, string>,
    programs: [{ name: 'main.py', code: '# Move Pip one tile to the right\nmove("east")\n' }],
    active: 0,
    plan: '',
    snapshot: 0,
  }
}
export type Game = ReturnType<typeof fresh>
export const at = (g: Game, x = g.x, y = g.y) => g.tiles[y * g.size + x]
export const capacity = (g: Game) => (g.mods.includes('battery') ? 150 : 100)
export const price = (cost: Partial<Stocks>) =>
  Object.entries(cost)
    .map(([k, v]) => v + ' ' + k)
    .join(' + ')
export function canPay(g: Game, cost: Partial<Stocks>) {
  return Object.entries(cost).every(([k, v]) => g.bag[k as Item] >= v)
}
function spend(g: Game, cost: Partial<Stocks>) {
  if (!canPay(g, cost)) throw Error('Gather ' + price(cost) + ' first.')
  for (const [k, v] of Object.entries(cost)) g.bag[k as Item] -= v
}
export function buy(g: Game, id: Mod) {
  const spec = upgrades.find((s) => s.id === id)!
  if (g.mods.includes(id)) throw Error('Already installed.')
  const missing = prerequisite(g, id)
  if (missing) throw Error(missing + ' first.')
  spend(g, spec.cost)
  g.mods.push(id)
  if (id === 'battery') g.energy = 150
  if (id === 'land') {
    let seed = g.seed
    const tiles: Tile[] = []
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 7; x++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        tiles.push(
          x < 5 && y < 5
            ? at(g, x, y)
            : {
                kind:
                  x === 5 && y === 2
                    ? 'ore'
                    : (['ore', 'grass', 'wood', 'stone', 'grass'] as Kind[])[seed % 5],
              },
        )
      }
    g.visited = g.visited.map((n) => Math.floor(n / 5) * 7 + (n % 5))
    g.size = 7
    g.tiles = tiles
  }
}
const delta = (d: string) => {
  if (!Object.hasOwn(directions, d)) throw Error('Use "north", "east", "south" or "west" in quotes.')
  return directions[d]
}
function blocked(g: Game, dir: string) {
  const [dx, dy] = delta(dir)
  return Math.min(g.x + dx, g.y + dy) < 0 || Math.max(g.x + dx, g.y + dy) >= g.size
}
export const sensors: Record<string, (g: Game, a: string) => unknown> = {
  get_space: (g) => {
    if (g.mission < spaceStart) throw Error('Complete Autopilot Trial first.')
    return spaceState(g.space, g.tick)
  },
  get_field: (g) => fieldState(g.space),
  get_position: (g) => [g.x, g.y],
  get_energy: (g) => g.energy,
  get_inventory: (g) => ({ ...g.bag }),
  get_tile: (g) => at(g).kind,
  get_resource: (g) => (['wheat', 'stone', 'wood', 'ore'].includes(at(g).kind) ? at(g).kind : null),
  is_ready: (g) => at(g).kind === 'wheat',
  is_watered: (g) => !!at(g).wet,
  is_empty: (g) => !at(g).regrow && ['soil', 'grass'].includes(at(g).kind),
  is_blocked: blocked,
  get_weather: (g) => weather(g),
  get_production: (g) => ({
    ...g.plant,
    history: g.plant.history.map((row) => ({ ...row })),
    next: 6 - (g.tick % 6),
  }),
  get_yard: (g) => {
    if (!g.counts.ship) throw Error('Ship the foundry supplies in mission 25 first.')
    return readYard(g.yard)
  },
  get_sky: (g) => {
    if (g.mission < 33) throw Error('Finish Rush Order to open Skyworks.')
    return readSky(g.sky, g.tick)
  },
  get_distance: (g) => Math.abs(g.x - 2) + Math.abs(g.y - 2),
  get_map: (g) =>
    Array.from({ length: g.size }, (_, y) =>
      g.tiles.slice(y * g.size, (y + 1) * g.size).map((t) => t.kind),
    ),
}
export function weather(g: Game) {
  return g.tick % 80 >= 65 ? 'rain' : 'sunny'
}
function gain(g: Game, k: Item, n: number) {
  g.bag[k] += n
  g.total[k] += n
  return '+' + n + ' ' + k
}
function tick(g: Game) {
  g.tick++
  if (g.mission >= spaceStart) tickSpace(g.space, g.tick)
  let extra = ''
  const cycle = g.tick % 6 === 0 && g.mods.includes('auto')
  const batch = { tick: g.tick, grain: 0, ore: 0, bread: 0, plate: 0, plots: [] as number[] }
  if (cycle && g.mods.includes('rig')) {
    extra += ' ' + gain(g, 'ore', 2)
    batch.ore = 2
  }
  for (const [index, t] of g.tiles.entries()) {
    if (t.regrow && --t.regrow === 0) t.kind = 'wood'
    if (t.kind === 'seed') {
      if (weather(g) === 'rain') t.wet = true
      if (t.wet && (t.growth = (t.growth || 0) + 1) >= 3) Object.assign(t, { kind: 'wheat', wet: false })
    }
    if (cycle && g.mods.includes('farm') && t.kind === 'wheat') {
      Object.assign(t, { kind: 'seed', growth: 0, wet: true })
      batch.plots.push(index)
      batch.grain += 2
    }
  }
  if (batch.grain) extra += ' ' + gain(g, 'wheat', batch.grain)
  if (cycle && g.plant.furnace && g.built.includes('furnace') && g.bag.ore >= 2) {
    batch.plate = 1
    g.bag.ore -= 2
    extra += ' ' + gain(g, 'plate', 1)
  }
  if (cycle && g.plant.mill && g.built.includes('mill') && g.bag.wheat >= 2) {
    batch.bread = 1
    g.bag.wheat -= 2
    extra += ' ' + gain(g, 'bread', 1)
  }
  if (extra) g.counts.automated = (g.counts.automated || 0) + 1
  if (cycle) {
    g.plant.history.push(batch)
    if (g.plant.history.length > 12) g.plant.history.shift()
    g.plant.streak = batch.grain && batch.ore && batch.plate && batch.bread ? g.plant.streak + 1 : 0
  }
  if (g.counts.ship) {
    const notices = stepYard(g.yard, g.tick)
    if (notices) extra += ' · ' + notices
    const factory = stepSky(g.sky, g.bag, g.yard.delivered, g.tick)
    if (factory) extra += ' · ' + factory
  }
  return extra
}
export function act(g: Game, cmd: string, arg = '') {
  const tile = at(g)
  const k = tile.kind
  const pos = g.y * g.size + g.x
  const energy = [
    'charge',
    'wait',
    'belt',
    'feed',
    'reclaim',
    'dispatch',
    ...commands,
    ...spaceCalls,
  ].includes(cmd)
    ? 0
    : cmd === 'mine'
      ? 3
      : 1
  if (g.energy < energy) throw Error('Battery low. Use charge() anywhere to refuel.')
  let msg = '',
    result: unknown = null
  const place = (kind: Kind) => {
    if (!sensors.is_empty(g, '')) throw Error('Find open grass or soil. Try get_map().')
    g.tiles[pos] = { kind }
    return at(g)
  }
  if (spaceCalls.includes(cmd)) {
    if (g.mission < spaceStart) throw Error('Complete Autopilot Trial first.')
    msg = orbitalAction(g.space, g.bag, cmd, arg)
  } else
    switch (cmd) {
      case 'install':
      case 'order':
      case 'launch':
      case 'boot_center':
        if (g.mission < 33 || !g.counts.ship) throw Error('Finish Rush Order to open Skyworks.')
        msg = skyAction(g.sky, cmd, arg)
        break
      case 'belt':
      case 'feed':
      case 'dispatch':
      case 'reclaim':
        if (!g.counts.ship) throw Error('Unlock the foundry with ship() in mission 25 first.')
        msg = yardCommand(g.yard, g.bag, cmd, arg)
        break
      case 'pause_line':
      case 'start_line':
        if (!g.mods.includes('auto')) throw Error('Install the factory link to manage production.')
        if (arg !== 'mill' && arg !== 'furnace') throw Error('Choose "mill" or "furnace".')
        g.plant[arg] = cmd === 'start_line'
        msg = arg + (g.plant[arg] ? ' online' : ' paused')
        break
      case 'ship':
        if (g.mission < 24)
          throw Error('Complete the automation chapter up to the supply shipment first.')
        if (g.counts.ship) throw Error('Your foundry is already online.')
        spend(g, { plate: 3, bread: 3 })
        msg = 'Foundry supplied!'
        break
      case 'move': {
        if (blocked(g, arg)) throw Error('Map edge. Check is_blocked("' + arg + '") before moving.')
        const [dx, dy] = delta(arg)
        g.x += dx
        g.y += dy
        msg = 'Moved ' + arg + ' → (' + g.x + ', ' + g.y + ')'
        break
      }
      case 'collect':
        if (k !== 'wood') throw Error('Stand on a tree to collect wood. Trees grow back in 5 ticks.')
        g.tiles[pos] = { kind: 'grass', regrow: 6 }
        msg = gain(g, 'wood', 4)
        break
      case 'mine':
        if (k !== 'stone' && k !== 'ore')
          throw Error('Move onto a grey rock or copper deposit before mining.')
        msg = gain(g, k, g.mods.includes('drill') ? 6 : 3)
        break
      case 'dig':
        place('soil')
        msg = 'Soil tilled'
        break
      case 'plant':
        if (arg !== 'wheat') throw Error('Try plant("wheat"). Seeds are free.')
        place('seed').wet = g.mods.includes('spray')
        msg = 'Planted wheat'
        break
      case 'water':
        if (k !== 'seed') throw Error('Only seedlings need water. Plant wheat on an empty tile first.')
        tile.wet = true
        msg = 'Watered seedling'
        break
      case 'harvest':
        if (k !== 'wheat')
          throw Error('Wait for golden wheat. Try is_ready(). Wet seeds grow in 3 ticks.')
        g.tiles[pos] = { kind: 'soil' }
        msg = gain(g, 'wheat', 2)
        break
      case 'charge':
        g.energy = capacity(g)
        msg = 'Battery full'
        break
      case 'wait':
        msg = 'One tick passed'
        break
      case 'scan':
      case 'explore':
        if (!g.scanned) {
          g.scanned = true
          const target = g.tiles.find((t) => !t.regrow && ['soil', 'grass'].includes(t.kind))
          if (!target) {
            g.scanned = false
            throw Error('Harvest a field to expose the buried relay.')
          }
          Object.assign(target, { kind: 'ruin', regrow: 0 })
        }
        result = sensors.get_map(g, '')
        msg =
          'Relay located at (' +
          (g.tiles.findIndex((t) => t.kind === 'ruin') % g.size) +
          ', ' +
          Math.floor(g.tiles.findIndex((t) => t.kind === 'ruin') / g.size) +
          ')'
        break
      case 'repair':
        if (k !== 'ruin') throw Error('Use scan() and move to the glowing relay.')
        if (!g.repaired) spend(g, { stone: 2 })
        g.repaired = true
        msg = 'Relay online'
        break
      case 'build': {
        if (!['home', 'furnace', 'mill'].includes(arg))
          throw Error('Choose "home", "mill" or "furnace".')
        if (!sensors.is_empty(g, '')) throw Error('Build on open grass or soil.')
        if (arg !== 'home' && g.size === 5) throw Error('Install the survey beacon first.')
        if (g.built.includes(arg as Kind)) throw Error('Already built. Look at get_map().')
        spend(g, arg === 'home' ? { wood: 2, stone: 2 } : arg === 'mill' ? { wood: 3 } : { stone: 4 })
        place(arg as Kind)
        g.built.push(arg as Kind)
        msg = arg + ' built'
        break
      }
      case 'craft':
        if (k === 'mill' && arg === 'bread') {
          spend(g, { wheat: 2 })
          msg = gain(g, 'bread', 1)
        } else if (k === 'furnace' && arg === 'plate') {
          spend(g, { ore: 2 })
          msg = gain(g, 'plate', 1)
        } else throw Error('Craft "plate" at a furnace or "bread" at a mill.')
        break
      default:
        throw Error('Unknown action.')
    }
  g.energy -= energy
  g.counts[cmd] = (g.counts[cmd] || 0) + 1
  if (!g.visited.includes(g.y * g.size + g.x)) g.visited.push(g.y * g.size + g.x)
  return { msg: msg + tick(g), result }
}
