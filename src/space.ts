import { worlds, makeBoard, play, inspectBoard, type Board } from './frontier'
export const spaceStart = 66,
  fieldStart = 78,
  tradeStart = 138,
  finale = 150
export const products = ['', 'food', 'water', 'power', 'alloy', 'oxygen']
export const planets = [1, 2, 3, 4, 5]
export const destinations = (i: number) => [(i % 5) + 1, ((i + 1) % 5) + 1]
export const suppliers = (i: number) => planets.filter((n) => destinations(n).includes(i))
const base = () => ({
  level: 0,
  pop: 0,
  stock: [0, 0, 0, 0, 0, 0],
  received: [0, 0, 0, 0, 0, 0],
  fed: false,
})
export function newSpace() {
  return {
    hull: 0,
    engine: 0,
    ships: 0,
    bases: worlds.map(base),
    routes: [] as { from: number; to: number; units: number }[],
    cycles: 0,
    streak: 0,
    disruption: 0,
    board: null as Board | null,
    autonomy: 0,
  }
}
export type Space = ReturnType<typeof newSpace>
export const outputRate = (s: Space, i: number) =>
  Math.max(0, s.bases[i].level * 2 - Number(s.disruption === i && i !== 0))
export function prepareField(s: Space, index: number, seed: number) {
  if (index >= fieldStart && index < tradeStart)
    s.board = makeBoard(Math.floor((index - fieldStart) / 12), (index - fieldStart) % 12, seed)
  else s.board = null
}
export function spaceState(s: Space, tick: number) {
  return structuredClone({
    ...s,
    board: undefined,
    worlds,
    products,
    output: worlds.map((_, i) => outputRate(s, i)),
    next: 4 - (tick % 4),
    destinations: worlds.map((_, i) => (i ? destinations(i) : [])),
  })
}
export function fieldState(s: Space) {
  if (!s.board) throw Error('Land on a field mission first.')
  return inspectBoard(s.board)
}
export function tickSpace(s: Space, tick: number) {
  if (!s.ships || tick % 4) return
  s.cycles++
  for (const [i, b] of s.bases.entries())
    if (i) b.stock[i] = Math.min(Number.MAX_SAFE_INTEGER, b.stock[i] + outputRate(s, i))
  const supplied = worlds.map(() => new Set<number>())
  for (const r of s.routes) {
    const source = s.bases[r.from],
      dest = s.bases[r.to]
    const n = Math.min(r.units, source.stock[r.from])
    source.stock[r.from] -= n
    dest.stock[r.from] = Math.min(Number.MAX_SAFE_INTEGER, dest.stock[r.from] + n)
    dest.received[r.from] += n
    if (n >= dest.pop) supplied[r.to].add(r.from)
  }
  for (const i of planets) {
    const b = s.bases[i]
    b.fed = !!b.pop && suppliers(i).every((k) => b.stock[k] >= b.pop)
    if (b.fed) for (const k of suppliers(i)) b.stock[k] -= b.pop
  }
  const stable = planets.every(
    (i) =>
      s.bases[i].fed &&
      supplied[i].size === 2 &&
      s.routes.filter((r) => r.from === i).reduce((v, r) => v + r.units, 0) <= outputRate(s, i),
  )
  s.streak = stable ? s.streak + 1 : 0
  s.autonomy = stable ? Math.min(...planets.map((i) => s.bases[i].pop)) : 0
}
export const spaceCalls = [
  'fabricate',
  'settle',
  'upgrade_base',
  'transfer',
  'trade',
  'grow_city',
  'pulse',
  'rover',
  'lift',
  'pour',
  'reset_field',
]
export function orbitalAction(
  s: Space,
  bag: { plate: number; bread: number },
  cmd: string,
  arg: string,
) {
  const args = JSON.parse(arg)
  if (!Array.isArray(args)) throw Error('Supply an argument list.')
  if (['rover', 'pulse', 'lift', 'pour', 'reset_field'].includes(cmd)) {
    if (!s.board) throw Error('No field is active.')
    return play(s.board, cmd, args)
  }
  const [i, j, n] = args
  const charge = (p: number, b: number) => {
    if (bag.plate < p || bag.bread < b)
      throw Error(
        'Need ' + p + ' plates and ' + b + ' bread. Check island automation or wait for a cycle.',
      )
    bag.plate -= p
    bag.bread -= b
  }
  if (cmd === 'fabricate') {
    if (i === 'ship') {
      if (!s.hull || !s.engine) throw Error('Build a hull and engine first.')
      s.hull--
      s.engine--
      s.ships++
    } else if (i === 'hull' || i === 'engine') {
      charge(i === 'hull' ? 2 : 1, 0)
      if (i === 'hull') s.hull++
      else s.engine++
    } else throw Error('Choose hull, engine or ship.')
    return i + ' built'
  }
  if (!planets.includes(i)) throw Error('Choose a planet number from 1 to 5.')
  const b = s.bases[i]
  if (cmd === 'settle') {
    if (!s.ships) throw Error('Fabricate a ship first.')
    if (b.level) throw Error('Colony already founded.')
    charge(0, 1)
    b.level = 1
    b.pop = 1
    return worlds[i] + ' settled'
  }
  if (!b.level) throw Error('Settle ' + worlds[i] + ' first.')
  if (cmd === 'upgrade_base') {
    charge(1, 0)
    b.level++
    return worlds[i] + ' output ' + outputRate(s, i)
  }
  if (cmd === 'grow_city') {
    if (b.pop >= b.level) throw Error('Upgrade local production first.')
    if (!b.fed) throw Error('Supply both imports for a cycle before growing.')
    b.pop++
    s.streak = s.autonomy = 0
    return worlds[i] + ' population ' + b.pop
  }
  if (!destinations(i).includes(j) || !s.bases[j].level)
    throw Error('Choose a settled destination from ' + destinations(i).join(' or ') + '.')
  if (!Number.isSafeInteger(n) || n < 0) throw Error('Choose a nonnegative whole number.')
  if (cmd === 'transfer') {
    if (!n || n > b.stock[i]) throw Error('Choose a positive amount in local stock.')
    b.stock[i] -= n
    s.bases[j].stock[i] = Math.min(Number.MAX_SAFE_INTEGER, s.bases[j].stock[i] + n)
    s.bases[j].received[i] += n
    return n + ' ' + products[i] + ' delivered'
  }
  if (cmd !== 'trade') throw Error('Unknown orbital command.')
  const updated = s.routes.filter((r) => r.from !== i || r.to !== j)
  if (n && updated.length >= s.ships * 2)
    throw Error(
      'Each ship supports two routes. Build another ship or cancel an existing route with zero.',
    )
  if (n) updated.push({ from: i, to: j, units: n })
  s.routes = updated
  s.streak = s.autonomy = 0
  return worlds[i] + ' → ' + worlds[j] + ' · ' + n + ' per cycle'
}
export function validateSpace(s: Space, mission: number, seed: number) {
  const natural = (n: number) => Number.isSafeInteger(n) && n >= 0
  if (
    ![s.ships, s.engine, s.hull, s.cycles, s.streak, s.autonomy, s.disruption].every(natural) ||
    s.disruption > 5 ||
    !Array.isArray(s.bases) ||
    s.bases.length !== 6 ||
    !s.bases.every(
      (b) =>
        [b.level, b.pop].every(natural) &&
        b.pop <= b.level &&
        typeof b.fed === 'boolean' &&
        [b.stock, b.received].every((a) => Array.isArray(a) && a.length === 6 && a.every(natural)),
    ) ||
    !Array.isArray(s.routes) ||
    s.routes.length > 2 * s.ships ||
    s.routes.some(
      (r) =>
        !planets.includes(r.from) ||
        !destinations(r.from).includes(r.to) ||
        !natural(r.units) ||
        r.units === 0,
    ) ||
    new Set(s.routes.map((r) => r.from + ',' + r.to)).size !== s.routes.length
  )
    throw Error('Invalid colonies')
  const b = s.board
  // In free play the player can select an earlier field without changing campaign progress.
  if (mission === finale && b) {
    if (!natural(b.kind) || b.kind > 4 || !natural(b.level) || b.level > 11)
      throw Error('Invalid replay')
    mission = fieldStart + b.kind * 12 + b.level
  }
  if (mission < fieldStart || mission >= tradeStart) {
    if (b) throw Error('Unexpected expedition')
    return
  }
  const k = Math.floor((mission - fieldStart) / 12),
    l = (mission - fieldStart) % 12
  const source = makeBoard(k, l, seed)
  if (!b || !natural(b.turns)) throw Error('Missing field')
  for (const key of Object.keys(source) as (keyof Board)[]) {
    if (
      !['left', 'toggles', 'stacks', 'amount', 'turns', 'pos'].includes(key) &&
      JSON.stringify(source[key]) !== JSON.stringify(b[key])
    )
      throw Error('Invalid field layout')
  }
  const valid = (i: number) => natural(i) && i < b.width ** 2 && !b.walls.includes(i)
  if (
    !valid(b.pos) ||
    !b.left.every((i) => b.samples.includes(i)) ||
    !b.toggles.every(valid) ||
    b.stacks.length !== source.stacks.length ||
    !b.stacks.every((stack) => stack.every((v, i) => natural(v) && v && (!i || v < stack[i - 1]))) ||
    b.stacks.flat().sort().join() !== source.stacks.flat().sort().join() ||
    b.amount.length !== source.caps.length ||
    !b.amount.every((n, i) => natural(n) && n <= b.caps[i])
  )
    throw Error('Invalid field state')
}
