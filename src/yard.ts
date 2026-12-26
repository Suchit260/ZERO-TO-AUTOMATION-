// Foundry floor. Coordinates are zero-based and commands commit one tick at a time.
export const WIDTH = 9,
  HEIGHT = 7
export const id = (x: number, y: number) => x + y * WIDTH
export const xy = (i: number) => [i % WIDTH, Math.floor(i / WIDTH)]
export const HOPPER = id(0, 1),
  PRESS = id(4, 1),
  DEPOT = id(8, 5)
export const WALLS = [
  id(2, 1),
  id(5, 3),
  id(4, 5),
  id(7, 2),
  ...Array.from({ length: 6 }, (_, y) => id(6, y)),
]
export const steps: Record<string, number[]> = {
  north: [0, -1],
  south: [0, 1],
  west: [-1, 0],
  east: [1, 0],
}
function valid(i: number) {
  return Number.isInteger(i) && i >= 0 && i < WIDTH * HEIGHT && !WALLS.includes(i)
}
function neighbor(i: number, d: string) {
  if (!Object.hasOwn(steps, d)) return -1
  const [x, y] = xy(i),
    [dx, dy] = steps[d]
  const next = id(x + dx, y + dy)
  return x + dx >= 0 && x + dx < WIDTH && valid(next) ? next : -1
}
// Keep the expansion order for the player's search replay. First discovery fixes each parent.
export function searchFloor(from: number, to: number, method: 'BFS' | 'DFS') {
  const trace: { cell: number; frontier: number[] }[] = []
  const parents = new Map<number, number>([[from, -1]])
  const open = [from]
  const path: number[] = []
  if (valid(from) && valid(to))
    while (open.length) {
      const here = method === 'BFS' ? open.shift()! : open.pop()!
      if (here === to) {
        for (let i = here; i !== -1; i = parents.get(i)!) path.unshift(i)
        trace.push({ cell: here, frontier: [...open] })
        break
      }
      for (const d of Object.keys(steps)) {
        const n = neighbor(here, d)
        if (n < 0 || parents.has(n)) continue
        parents.set(n, here)
        open.push(n)
      }
      trace.push({ cell: here, frontier: [...open] })
    }
  return { trace, path }
}
export function shortest(from: number, to: number) {
  return searchFloor(from, to, 'BFS').path.length - 1
}
export const optimum = shortest(PRESS, DEPOT)
const courier = (pos: number) => ({
  pos,
  route: [] as string[],
  loaded: false,
  steps: 0,
  delivered: 0,
  blocked: false,
})
export const freshYard = () => ({
  bots: { moss: courier(id(4, 3)), ash: courier(id(3, 2)) },
  belts: {} as Record<number, string>,
  cargo: [] as number[],
  waiting: 0,
  gears: 0,
  made: 0,
  parallel: 0,
  delivered: 0,
  conflicts: 0,
  best: 0,
  previous: 0,
  log: [] as { bot: string; steps: number; tick: number }[],
})
export type Yard = ReturnType<typeof freshYard>
export const names = ['moss', 'ash'] as const
export function connected(y: Yard) {
  const seen = new Set<number>()
  let i = HOPPER
  while (i !== PRESS) {
    if (i < 0 || seen.has(i) || !y.belts[i]) return false
    seen.add(i)
    i = neighbor(i, y.belts[i])
  }
  return true
}
export function readYard(y: Yard) {
  return {
    width: WIDTH,
    height: HEIGHT,
    walls: WALLS.map(xy),
    hopper: xy(HOPPER),
    press: xy(PRESS),
    depot: xy(DEPOT),
    connected: connected(y),
    belts: Object.entries(y.belts).map(([i, d]) => [...xy(+i), d]),
    cargo: y.cargo.map(xy),
    waiting: y.waiting,
    gears: y.gears,
    delivered: y.delivered,
    best: y.best,
    optimal: optimum,
    robots: Object.fromEntries(
      names.map((name) => {
        const b = y.bots[name]
        return [
          name,
          {
            position: xy(b.pos),
            loaded: b.loaded,
            route: [...b.route],
            blocked: b.blocked,
            delivered: b.delivered,
          },
        ]
      }),
    ),
  }
}
function checkRoute(start: number, route: unknown) {
  if (!Array.isArray(route) || route.length > 100) throw Error('Use a list with up to 100 directions.')
  let i = start
  for (const d of route) {
    if (typeof d !== 'string' || neighbor(i, d) < 0)
      throw Error(
        'Cannot travel ' +
          String(d) +
          ' from (' +
          xy(i).join(', ') +
          '). Check the map walls and edges.',
      )
    i = neighbor(i, d)
  }
}
function checkBelt(i: number, d: string) {
  if (!valid(i) || i === PRESS || i === DEPOT) throw Error('Choose an open floor tile or the hopper.')
  if (d !== 'clear' && (neighbor(i, d) < 0 || [DEPOT, HOPPER].includes(neighbor(i, d))))
    throw Error('Point the belt toward open floor or the press.')
}
export function yardCommand(y: Yard, bag: { plate: number }, cmd: string, arg: string) {
  if (cmd === 'feed') {
    if (!connected(y)) throw Error('Connect the hopper (0, 1) to the press (4, 1) with belts first.')
    if (!bag.plate) throw Error('Wait for another plate from the island furnace.')
    if (y.waiting >= 8) throw Error('The hopper holds eight plates. Let the belt clear.')
    bag.plate--
    y.waiting++
    return 'Plate loaded'
  }
  if (cmd === 'reclaim') {
    const n = y.cargo.length + y.waiting
    bag.plate += n
    y.waiting = 0
    y.cargo = []
    return 'Returned ' + n + ' plates'
  }
  const args = JSON.parse(arg)
  if (!Array.isArray(args)) throw Error('Expected a list of arguments.')
  if (cmd === 'belt') {
    const [x, z, d] = args
    if (!Number.isInteger(x) || !Number.isInteger(z) || x < 0 || x >= WIDTH || typeof d !== 'string')
      throw Error('Use belt(x, y, direction) with integer coordinates.')
    const i = id(x, z)
    checkBelt(i, d)
    if (d === 'clear') delete y.belts[i]
    else y.belts[i] = d
    return 'Belt (' + x + ', ' + z + ') ' + d
  }
  if (cmd === 'dispatch') {
    const [name, route] = args
    if (name !== 'moss' && name !== 'ash') throw Error('Choose "moss" or "ash".')
    const b = y.bots[name as (typeof names)[number]]
    checkRoute(b.pos, route)
    b.route = route
    b.blocked = false
    return name + ' · ' + route.length + ' steps assigned'
  }
  throw Error('Unknown factory command.')
}
export function stepYard(y: Yard, tick: number) {
  const notes: string[] = []
  // Use previous occupancy for deterministic back pressure, including merges and cycles.
  const busy = new Set(y.cargo)
  y.cargo = y.cargo.flatMap((i) => {
    const next = neighbor(i, y.belts[i])
    if (next < 0 || busy.has(next)) return [i]
    busy.add(next)
    if (next === PRESS) {
      y.gears++
      y.made++
      notes.push('+1 gear')
      return []
    }
    return [next]
  })
  if (y.waiting && connected(y) && !y.cargo.includes(HOPPER)) {
    y.waiting--
    y.cargo.push(HOPPER)
  }
  const bots = names.map((n) => y.bots[n])
  const targets = bots.map((b) => (b.route.length ? neighbor(b.pos, b.route[0]) : b.pos))
  // A waiting robot owns its tile. For a shared destination, alternate priority.
  if (targets[0] === targets[1]) {
    const loser = targets[0] === bots[0].pos ? 1 : targets[1] === bots[1].pos ? 0 : tick % 2
    targets[loser] = bots[loser].pos
  } else if (targets[1] === bots[0].pos && targets[0] === bots[1].pos) {
    targets[0] = bots[0].pos
    targets[1] = bots[1].pos
  }
  let moved = 0
  bots.forEach((bot, k) => {
    const move = targets[k] !== bot.pos
    bot.blocked = !move && bot.route.length > 0
    if (bot.blocked) y.conflicts++
    if (move) {
      bot.pos = targets[k]
      bot.route.shift()
      moved++
      if (bot.loaded) bot.steps++
    }
    if (bot.pos === PRESS && !bot.loaded && y.gears) {
      y.gears--
      bot.loaded = true
      bot.steps = 0
      notes.push(names[k] + ' picked up')
    }
    if (bot.pos === DEPOT && bot.loaded) {
      bot.loaded = false
      bot.delivered++
      y.delivered++
      y.previous = bot.steps
      y.best = y.best ? Math.min(y.best, bot.steps) : bot.steps
      y.log.push({ bot: names[k], steps: bot.steps, tick })
      if (y.log.length > 10) y.log.shift()
      notes.push(names[k] + ' delivered · ' + bot.steps + ' steps')
    }
  })
  if (moved === 2) y.parallel++
  return notes.join(' · ')
}
export function validateYard(y: Yard) {
  const number = (v: number) => Number.isSafeInteger(v) && v >= 0
  if (
    ![y.best, y.previous, y.parallel, y.conflicts, y.gears, y.waiting, y.delivered, y.made].every(
      number,
    ) ||
    y.waiting > 8 ||
    !Array.isArray(y.cargo) ||
    !y.cargo.every((i) => valid(i) && i !== PRESS && i !== DEPOT) ||
    new Set(y.cargo).size !== y.cargo.length ||
    y.bots.moss.pos === y.bots.ash.pos ||
    !Array.isArray(y.log) ||
    y.log.length > 10 ||
    !y.log.every((r) => number(r.steps) && number(r.tick) && names.some((n) => r.bot === n))
  )
    throw Error()
  for (const n of names) {
    const b = y.bots[n]
    if (
      !valid(b.pos) ||
      !number(b.delivered) ||
      !number(b.steps) ||
      typeof b.loaded !== 'boolean' ||
      typeof b.blocked !== 'boolean'
    )
      throw Error()
    checkRoute(b.pos, b.route)
  }
  for (const [i, d] of Object.entries(y.belts)) {
    if (String(+i) !== i || typeof d !== 'string' || d === 'clear') throw Error()
    checkBelt(+i, d)
  }
}
