// The top two rows hold the factory. Below them, flight costs are paid on entry.
export const columns = 11,
  rows = 7,
  hangar = 44,
  destination = 54
export const costs = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1],
  [1, 1, 1, 5, 5, 5, 5, 5, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
]
export const coords = (i: number) => [i % columns, Math.floor(i / columns)]
export const terrainCost = (i: number) => costs[Math.floor(i / columns)]?.[i % columns] ?? 0
const offsets: Record<string, number> = { east: 1, north: -columns, south: columns, west: -1 }
function adjacent(i: number, d: string) {
  if (!Object.hasOwn(offsets, d)) return -1
  const j = i + offsets[d]
  return terrainCost(j) && Math.abs((j % columns) - (i % columns)) <= 1 ? j : -1
}
export type Method = 'BFS' | 'Dijkstra' | 'A*'
export function flightSearch(method: Method) {
  const distance = new Map([[hangar, 0]])
  const parent = new Map<number, number>()
  const open = new Set([hangar])
  const trace: { cell: number; frontier: number[]; score: number }[] = []
  const path: number[] = []
  function priority(i: number) {
    const [x, y] = coords(i)
    return distance.get(i)! + (method === 'A*' ? 10 - x + Math.abs(y - 4) : 0)
  }
  while (open.size) {
    const here = [...open].reduce((a, b) => (priority(a) <= priority(b) ? a : b))
    open.delete(here)
    if (here === destination) {
      for (let i: number | undefined = here; i !== undefined; i = parent.get(i)) path.unshift(i)
    } else
      for (const d of Object.keys(offsets)) {
        const next = adjacent(here, d)
        if (next < 0) continue
        const cost = distance.get(here)! + (method === 'BFS' ? 1 : terrainCost(next))
        if (cost < (distance.get(next) ?? Infinity)) {
          distance.set(next, cost)
          parent.set(next, here)
          open.add(next)
        }
      }
    trace.push({ cell: here, frontier: [...open], score: distance.get(here)! })
    if (path.length) break
  }
  return { path, trace, cost: path.slice(1).reduce((n, i) => n + terrainCost(i), 0) }
}
export const flights = {
  BFS: flightSearch('BFS'),
  Dijkstra: flightSearch('Dijkstra'),
  'A*': flightSearch('A*'),
}
export const ideal = flights.Dijkstra.cost
export const machines = ['winder', 'lathe', 'assembler', 'solar'] as const
export type Machine = (typeof machines)[number]
const lines = ['winder', 'lathe', 'assembler'] as const
export const freshSky = () => ({
  pads: { winder: -1, lathe: -1, assembler: -1, solar: -1 },
  queue: { winder: 0, lathe: 0, assembler: 0 },
  coil: 0,
  rotor: 0,
  motor: 0,
  turned: 0,
  wound: 0,
  made: 0,
  imported: 0,
  double: 0,
  pos: hangar,
  route: [] as number[],
  returning: false,
  charge: 0,
  delivered: 0,
  best: 0,
  log: [] as { tick: number; cost: number; moves: number }[],
  moves: 0,
  last: [] as string[],
  booted: false,
})
export type Sky = ReturnType<typeof freshSky>
export function linked(s: Sky) {
  const p = s.pads
  return (
    p.assembler >= 0 &&
    [p.winder, p.lathe].every(
      (i) =>
        i >= 0 &&
        Math.abs((i % columns) - (p.assembler % columns)) +
          Math.abs(Math.floor(i / columns) - Math.floor(p.assembler / columns)) ===
          1,
    )
  )
}
export function readSky(s: Sky, tick: number) {
  return {
    ...s,
    pads: Object.fromEntries(machines.map((k) => [k, s.pads[k] < 0 ? null : coords(s.pads[k])])),
    queue: { ...s.queue },
    position: coords(s.pos),
    route: s.route.map(coords),
    last: [...s.last],
    log: s.log.map((r) => ({ ...r })),
    costs: costs.map((row) => [...row]),
    linked: linked(s),
    power: s.pads.solar >= 0 ? 4 : 2,
    next: 4 - (tick % 4),
    ideal,
    base: coords(hangar),
    goal: coords(destination),
  }
}
export const commands = ['install', 'order', 'launch', 'boot_center']
export function skyAction(s: Sky, cmd: string, arg: string) {
  if (cmd === 'boot_center') {
    if (s.delivered < 3) throw Error('Deliver three motors to power the data center.')
    if (s.booted) throw Error('The data center is already online.')
    s.booted = true
    return 'Data center online'
  }
  const args = JSON.parse(arg)
  if (!Array.isArray(args)) throw Error('Expected an argument list.')
  if (cmd === 'install') {
    const [kind, x, y] = args
    if (!machines.includes(kind)) throw Error('Choose winder, lathe, assembler or solar.')
    if (!Number.isInteger(x) || x < 0 || x >= columns || ![0, 1].includes(y))
      throw Error('Choose a factory pad in rows 0–1, columns 0–10.')
    const i = x + y * columns
    if (Object.values(s.pads).includes(i)) throw Error('Pad occupied. Choose a free pad.')
    s.pads[kind as Machine] = i
    return kind + ' installed at (' + x + ', ' + y + ')'
  }
  if (cmd === 'order') {
    const [kind, n] = args
    if (!lines.includes(kind) || s.pads[kind as Machine] < 0)
      throw Error('Install the winder, lathe or assembler first.')
    if (!Number.isInteger(n) || n < 0 || n > 50)
      throw Error('Choose an integer from 0 to 50. Zero cancels a queue.')
    s.queue[kind as keyof Sky['queue']] = n
    return kind + ' · ' + n + ' queued'
  }
  if (cmd !== 'launch') throw Error('Unknown command.')
  if (s.route.length)
    throw Error('Kite is in flight. Watch get_sky()["route"] and wait until it is empty.')
  if (s.motor < 1) throw Error('Assemble a motor before launch.')
  if (!args.length || args.length > 80) throw Error('Supply a list of 1–80 directions.')
  let i = hangar
  const path: number[] = []
  for (const d of args) {
    if (typeof d !== 'string' || adjacent(i, d) < 0)
      throw Error('Invalid flight from (' + coords(i).join(', ') + '). Avoid tiles marked 0.')
    i = adjacent(i, d)
    path.push(i)
  }
  if (i !== destination)
    throw Error('Finish at the data center (10, 4). Flight ends at (' + coords(i).join(', ') + ').')
  s.route = path
  s.charge = 0
  s.moves = 0
  s.motor--
  return 'Kite launched'
}
export function stepSky(s: Sky, bag: { plate: number }, gears: number, tick: number) {
  const notices: string[] = []
  if (gears > s.imported) {
    s.rotor += gears - s.imported
    s.imported = gears
  }
  if (tick % 4 === 0) {
    s.last = []
    let power = s.pads.solar < 0 ? 2 : 4
    for (const k of ['winder', 'lathe'] as const) {
      if (s.queue[k] && bag.plate > 0) {
        s.queue[k]--
        bag.plate--
        power--
        s.last.push(k)
        if (k === 'winder') {
          s.coil += 2
          s.wound += 2
          notices.push('+2 coils')
        } else {
          s.rotor++
          s.turned++
          notices.push('+1 rotor')
        }
      }
    }
    const batch = Math.min(power, linked(s) ? 2 : 1, s.rotor, s.coil, s.queue.assembler)
    if (batch) {
      s.queue.assembler -= batch
      s.coil -= batch
      s.rotor -= batch
      s.motor += batch
      s.made += batch
      s.last.push('assembler')
      if (batch === 2) s.double++
      notices.push('+' + batch + ' motor' + (batch === 2 ? 's' : ''))
    }
  }
  if (s.route.length) {
    s.pos = s.route.shift()!
    if (!s.returning) {
      s.charge += terrainCost(s.pos)
      s.moves++
      if (!s.route.length) {
        s.delivered++
        s.best = s.best ? Math.min(s.best, s.charge) : s.charge
        s.log.push({ tick, cost: s.charge, moves: s.moves })
        if (s.log.length > 12) s.log.shift()
        s.returning = true
        // Empty flights cruise above the storm layer on a fixed recovery lane.
        s.route = Array.from({ length: 10 }, (_, k) => destination - k - 1)
        notices.push('Motor delivered · ' + s.charge + ' energy')
      }
    } else if (!s.route.length) {
      s.returning = false
      notices.push('Kite ready')
    }
  }
  return notices.join(' · ')
}
export function validateSky(s: Sky) {
  const natural = (n: number) => Number.isSafeInteger(n) && n >= 0
  if (
    !s ||
    ![
      s.rotor,
      s.coil,
      s.motor,
      s.turned,
      s.wound,
      s.made,
      s.double,
      s.imported,
      s.delivered,
      s.best,
      s.charge,
      s.moves,
    ].every(natural) ||
    typeof s.booted !== 'boolean' ||
    typeof s.returning !== 'boolean' ||
    !Array.isArray(s.log) ||
    s.log.length > 12 ||
    !s.log.every((r) => natural(r.tick) && natural(r.moves) && natural(r.cost)) ||
    !Array.isArray(s.last) ||
    !s.last.every((k) => machines.some((m) => m === k)) ||
    !lines.every((k) => natural(s.queue[k]) && s.queue[k] <= 50) ||
    !machines.every((k) => s.pads[k] === -1 || (natural(s.pads[k]) && s.pads[k] < 22)) ||
    !natural(s.pos) ||
    !terrainCost(s.pos) ||
    !Array.isArray(s.route) ||
    s.route.length > 80
  )
    throw Error('Invalid Skyworks save')
  const pads = machines.map((k) => s.pads[k]).filter((i) => i >= 0)
  if (new Set(pads).size !== pads.length) throw Error('Overlapping machines')
  let i = s.pos
  for (const j of s.route) {
    if (!natural(j) || !Object.keys(offsets).some((d) => adjacent(i, d) === j))
      throw Error('Invalid drone path')
    i = j
  }
  if (i !== (s.returning || !s.route.length ? hangar : destination)) throw Error('Invalid destination')
}
