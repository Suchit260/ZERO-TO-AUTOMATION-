// Each expedition is a finite puzzle. States, including partial solutions, can be saved.
export const worlds = ['Terra', 'Verdant', 'Frost', 'Lux', 'Atlas', 'Delta']
export const accents = ['#70e5e0', '#86df88', '#8cd1ff', '#ffc555', '#d2acff', '#62f4c3']
export const families = ['Survey', 'Ice field', 'Circuit', 'Orbital crane', 'Reservoir']
export const compass = ['north', 'east', 'south', 'west']
export type Board = {
  kind: number
  level: number
  seed: number
  width: number
  walls: number[]
  start: number
  exit: number
  samples: number[]
  pos: number
  left: number[]
  toggles: number[]
  mode: string
  stacks: number[][]
  caps: number[]
  target: number
  amount: number[]
  turns: number
  par: number
  initial: string
}
export const names = [
  [
    'First Footprint',
    'Under the Canopy',
    'Ridge Walk',
    'Beacon Pair',
    'Two Tributaries',
    'Moss Circuit',
    'The Third Sample',
    'Forest Relay',
    'Lost Expedition',
    'Valley Sweep',
    'Four Corners',
    'Green Meridian',
  ],
  [
    'Cold Start',
    'Glacier Bend',
    'Brake Point',
    'Twin Floes',
    'Blue Cavern',
    'Northern Lights',
    'Deep Freeze',
    'Hollow Spire',
    'Solar Reflection',
    'Frozen Wake',
    'Drift Compass',
    'Polar Crossing',
  ],
  [
    'A Spark',
    'Cross Current',
    'Switchboard',
    'Solar Fan',
    'Diagonal Pulse',
    'Star Cluster',
    'Edge Relay',
    'Return Current',
    'Full Spectrum',
    'Distant Echo',
    'Outer Grid',
    'The Dark Side',
  ],
  [
    'Counterweight',
    'Dock Shift',
    'Transfer Window',
    'Gravity Assist',
    'East Gantry',
    'A Narrow Margin',
    'Station Exchange',
    'Bridge Crane',
    'Night Lift',
    'Deep Stack',
    'Old Machinery',
    'Ring Station',
  ],
  [
    'Fresh Water',
    'Exact Measure',
    'The Siphon',
    'Runoff',
    'Mixed Volumes',
    'Steam Valve',
    'Mineral Spring',
    'Deep Well',
    'Brine Station',
    'Drainage Plan',
    'River Locks',
    'The Last Drop',
  ],
]
export function rng(seed: number) {
  let state = seed | 0
  return () => ((state = (Math.imul(state, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
}
export function stepIndex(i: number, d: number, w: number) {
  if (d < 0 || d > 3) return -1
  const j = i + [-w, 1, w, -1][d]
  return j >= 0 && j < w * w && Math.abs((j % w) - (i % w)) <= 1 ? j : -1
}
export function drive(b: Board, from: number, d: number) {
  let pos = from
  do {
    const j = stepIndex(pos, d, b.width)
    if (j < 0 || b.walls.includes(j)) break
    pos = j
  } while (b.kind === 1)
  return pos
}
export function pulse(b: Board, i: number) {
  const w = b.width,
    x = i % w,
    y = Math.floor(i / w)
  const ids = [i]
  const diag = b.mode === 'diagonal'
  for (const [dx, dy] of diag
    ? [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]
    : [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
    let a = x + dx,
      c = y + dy
    if (b.mode === 'wrap') {
      a = (a + w) % w
      c = (c + w) % w
    }
    if (a >= 0 && c >= 0 && a < w && c < w) ids.push(a + w * c)
  }
  return ids
}
function flip(b: Board, i: number) {
  for (const j of pulse(b, i)) {
    if (b.toggles.includes(j)) b.toggles.splice(b.toggles.indexOf(j), 1)
    else b.toggles.push(j)
  }
}
function empty(kind: number, level: number, seed: number): Board {
  return {
    kind,
    level,
    seed,
    width: 4,
    walls: [],
    start: 0,
    exit: 0,
    samples: [],
    pos: 0,
    left: [],
    toggles: [],
    mode: 'cross',
    stacks: [],
    caps: [],
    target: 0,
    amount: [],
    turns: 0,
    par: 0,
    initial: '',
  }
}
function pack(b: Board) {
  return JSON.stringify([b.pos, b.left, b.toggles, b.stacks, b.amount])
}
export function resetBoard(b: Board) {
  ;[b.pos, b.left, b.toggles, b.stacks, b.amount] = JSON.parse(b.initial)
  b.turns = 0
}
export function cleared(b: Board) {
  switch (b.kind) {
    case 0:
    case 1:
      return b.pos === b.exit && !b.left.length
    case 2:
      return !b.toggles.length
    case 3:
      return b.stacks[b.exit].length === b.target
    default:
      return b.amount.includes(b.target)
  }
}
function pour(caps: number[], amount: number[], i: number, j: number) {
  const a = amount.slice()
  const n = Math.min(i < 0 ? Infinity : a[i], j < 0 ? Infinity : caps[j] - a[j])
  if (i >= 0) a[i] -= n
  if (j >= 0) a[j] += n
  return a
}
export function play(b: Board, cmd: string, args: unknown[]) {
  const [a, c] = args as number[]
  const index = (n: number, size: number) => Number.isInteger(n) && n >= 0 && n < size
  if (cmd === 'reset_field') {
    resetBoard(b)
    return 'Field reset'
  }
  if (cleared(b)) throw Error('Field complete. Advance or reset the field.')
  if (cmd === 'rover' && b.kind < 2) {
    const next = drive(b, b.pos, compass.indexOf(String(a)))
    if (next === b.pos)
      throw Error('Blocked. Use north, east, south or west and check the wall positions.')
    b.pos = next
    b.left = b.left.filter((i) => i !== b.pos)
  } else if (cmd === 'pulse' && b.kind === 2) {
    if (!index(a, b.width) || !index(c, b.width)) throw Error('Pulse an existing column and row.')
    flip(b, a + c * b.width)
  } else if (cmd === 'lift' && b.kind === 3) {
    if (!index(a, b.width) || !index(c, b.width) || a === c) throw Error('Choose two different stacks.')
    const disk = b.stacks[a].at(-1)
    if (!disk) throw Error('The source stack is empty.')
    if (disk > (b.stacks[c].at(-1) ?? Infinity))
      throw Error('A larger ring cannot rest on a smaller one.')
    b.stacks[a].pop()
    b.stacks[c].push(disk)
  } else if (cmd === 'pour' && b.kind === 4) {
    if (a === c || ![a, c].every((n) => n === -1 || index(n, b.width)))
      throw Error('Choose distinct tanks. Use −1 for the supply or drain.')
    const after = pour(b.caps, b.amount, a, c)
    if (after.join() === b.amount.join())
      throw Error('No water moved. Check for an empty source or full destination.')
    b.amount = after
  } else throw Error('Check the field controls for this planet.')
  b.turns++
  return cleared(b)
    ? 'Field complete · ' + b.turns + ' actions'
    : cmd + ' ' + args.join(', ') + ' · step ' + b.turns
}
// Breadth-first traversal over legal moves. Used for solvability and energy targets.
export function solveBoard(b: Board) {
  if (b.kind === 2) throw Error('Circuit uses a constructive target.')
  type Node = { b: Board; path: unknown[][] }
  const q: Node[] = [{ b, path: [] }]
  const seen = new Set([pack(b)])
  for (let k = 0; k < q.length; k++) {
    const { b: s, path } = q[k]
    if (cleared(s)) return path
    const actions: unknown[][] = []
    if (s.kind < 2) {
      for (const [i, d] of compass.entries()) if (drive(s, s.pos, i) !== s.pos) actions.push([d])
    } else {
      for (let i = s.kind === 4 ? -1 : 0; i < s.width; i++)
        for (let j = s.kind === 4 ? -1 : 0; j < s.width; j++) {
          if (i === j) continue
          if (s.kind === 3 && (s.stacks[i].at(-1) ?? Infinity) >= (s.stacks[j].at(-1) ?? Infinity))
            continue
          if (s.kind === 4 && (s.amount[i] === 0 || (s.amount[j] === s.caps[j] && j >= 0))) continue
          actions.push([i, j])
        }
    }
    for (const args of actions) {
      const next = { ...s, stacks: s.stacks.map((t) => t.slice()) }
      play(next, ['rover', 'rover', '', 'lift', 'pour'][s.kind], args)
      const key = pack(next)
      if (!seen.has(key)) {
        seen.add(key)
        q.push({ b: next, path: [...path, args] })
      }
    }
  }
  return []
}
export function makeBoard(kind: number, level: number, seed: number) {
  const b = empty(kind, level, seed),
    random = rng(seed + 3571 * (level + 1) + kind * 2287)
  const pick = (n: number) => Math.floor(random() * n)
  if (kind < 2) {
    const w = (b.width = 4 + Math.floor(level / 3)),
      n = w * w
    const count = 1 + Math.floor(level / 3)
    for (let attempt = 0; attempt < 48; attempt++) {
      if (attempt === 47 && b.par) break
      const previous = b.par ? { ...b } : null
      b.walls = Array.from({ length: n }, (_, i) => i).filter(() => random() < 0.21)
      b.start = b.pos = pick(n)
      b.walls = b.walls.filter((i) => i !== b.pos)
      // Only use stops from which the start is reachable again.
      const region = (from: number) => {
        const reached = new Set([from])
        for (const pos of reached) for (let d = 0; d < 4; d++) reached.add(drive(b, pos, d))
        return reached
      }
      const choices = Array.from(region(b.pos)).filter(
        (i) => i !== b.pos && (!kind || region(i).has(b.pos)),
      )
      if (choices.length < count + 2) {
        if (previous) Object.assign(b, previous)
        continue
      }
      b.exit = choices.pop()!
      b.samples = []
      while (b.samples.length < count) b.samples.push(choices.splice(pick(choices.length), 1)[0])
      b.left = b.samples.slice()
      b.par = solveBoard(b).length
      if (b.par >= 3 + level / 2) break
    }
    if (!b.par) {
      b.width = 5
      b.start = b.pos = 0
      b.exit = 24
      b.walls = [6, 12, 18]
      b.samples = [4, 20]
      b.left = b.samples.slice()
      b.par = solveBoard(b).length
    }
  } else if (kind === 2) {
    b.width = 3 + Math.floor(level / 4)
    b.mode = [
      'cross',
      'cross',
      'cross',
      'cross',
      'diagonal',
      'diagonal',
      'wrap',
      'wrap',
      'cross',
      'diagonal',
      'wrap',
      'cross',
    ][level]
    const chosen = new Set<number>()
    while (chosen.size < level + 1) chosen.add(pick(b.width ** 2))
    for (const i of chosen) flip(b, i)
    if (!b.toggles.length) {
      flip(b, 0)
      b.par = 1
    } else b.par = chosen.size
  } else if (kind === 3) {
    b.width = [3, 3, 4, 3, 4, 3, 4, 4, 3, 4, 4, 3][level]
    b.target = 2 + Math.floor(level / 3) + (level === 11 ? 1 : 0)
    b.exit = b.width - 1
    b.stacks = Array.from({ length: b.width }, () => [])
    for (let i = b.target; i > 0; i--)
      b.stacks[level % 3 === 0 || i === b.target ? 0 : i === b.target - 1 ? 1 : pick(b.width - 1)].push(
        i,
      )
    b.par = solveBoard(b).length
  } else {
    const configs = [
      [3, 5, 2],
      [4, 7, 3],
      [5, 8, 1],
      [3, 5, 4],
      [4, 9, 6],
      [7, 11, 2],
      [5, 9, 12, 8],
      [3, 7, 11, 5],
      [7, 10, 13, 8],
      [9, 14, 6],
      [8, 13, 7],
      [8, 13, 21, 6],
    ]
    const config = configs[level]
    b.caps = config.slice(0, -1)
    b.width = b.caps.length
    b.amount = b.caps.map(() => 0)
    b.target = config.at(-1)!
    b.par = solveBoard(b).length
  }
  b.initial = pack(b)
  return b
}
export function inspectBoard(b: Board) {
  const { initial, ...state } = b
  return structuredClone(state)
}
export function customMap(rows: string[], ice: boolean) {
  const w = rows.length
  if (w < 3 || w > 8 || rows.some((row) => row.length !== w || !/^[.#SX*]+$/.test(row)))
    throw Error('Use a square 3–8 tiles wide with . # S X and *.')
  const b = empty(ice ? 1 : 0, 0, 0),
    cells = rows.join('')
  b.width = w
  b.start = b.pos = cells.indexOf('S')
  b.exit = cells.indexOf('X')
  if (b.pos < 0 || b.exit < 0 || b.pos !== cells.lastIndexOf('S') || b.exit !== cells.lastIndexOf('X'))
    throw Error('Place one S and one X.')
  for (let i = 0; i < w * w; i++) {
    if (cells[i] === '#') b.walls.push(i)
    if (cells[i] === '*') b.samples.push(i)
  }
  if (b.samples.length > 6) throw Error('Use at most six crystals.')
  b.left = b.samples.slice()
  b.par = solveBoard(b).length
  if (!b.par) throw Error('This layout cannot be solved. Check the paths and braking points.')
  b.initial = pack(b)
  return b
}
