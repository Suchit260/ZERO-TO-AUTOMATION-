import type { Game } from './sim'
import { at } from './sim'
import { brush, bitmap, type Ctx } from './pixels'

const night = '#112339',
  snow = '#fffbdf',
  mint = '#63ffdc',
  sun = '#ffb64c'
export function wildlife(
  c: Ctx,
  t: number,
  w: number,
  h: number,
  radius: (x: number, y: number) => number,
) {
  const r = brush(c)
  for (let i = 0; i < 7; i++) {
    const u = Math.floor(t / 100 + i * 13),
      x = Math.round(w * (i % 2 ? 0.935 : 0.065) + Math.sin(i + t / 3400) * 9)
    const y = (i * 111 + u) % Math.max(1, h)
    if (radius(x, y) < 1.12) continue
    const a = Math.round(Math.sin(t / 220 + i))
    r('#0b5e78aa', x, y, 3, 7)
    r('#0b5e78aa', x - 1 + a, y - 2, 5, 2)
    r('#8cf4ec99', x, y + 2, 1, 2)
    if (i % 2) r('#b2fbfcbb', x + 5, y - 8 + a, 2, 1)
  }
  for (let i = 0; i < 3; i++) {
    const x = Math.floor((t / 65 - i * 15 + 2 * w) % (w + 100)) - 24
    const y = Math.floor(h * 0.34 + Math.sin(t / 2300) * 17 + (i % 2) * 9)
    if (radius(x, y) < 0.97) continue
    const wing = Math.round(Math.sin(t / 170 + i) * 2)
    for (const side of [-1, 1]) {
      r('#143f5e77', x + side * 3, y + 14, 3, 1)
      r(snow, x + side * 2, y - 1, 3, 1)
      r(snow, x + side * 4, y - 1 + wing, 2, 1)
    }
    r(snow, x, y, 3, 2)
    r(sun, x + 3, y, 1, 1)
  }
}

export function waypoint(c: Ctx, g: Game, x: number, y: number, time: number) {
  if (g.mode || g.done || g.mission > 5) return
  let cell = -1
  if (g.mission === 0) cell = 2 * g.size + 3
  else if (g.mission === 1 && at(g).kind !== 'wood')
    cell = g.tiles.findIndex((tile, i) => tile.kind === 'wood' && i === 2 * g.size + 3)
  else if (g.mission === 2) cell = 3 * g.size + 3
  else if (g.mission === 3) cell = g.tiles.findIndex((t) => t.kind === 'wheat')
  else if (g.mission === 5) cell = g.tiles.findIndex((t) => t.kind === 'seed')
  if (cell < 0 || cell === g.y * g.size + g.x) return
  const r = brush(c),
    a = x + (cell % g.size) * 32,
    b = y + Math.floor(cell / g.size) * 32
  const color = Math.sin(time / 240) < -0.1 ? '#fffeb3' : '#ffe46f'
  for (const i of [0, 1])
    for (const j of [0, 1]) {
      r(night, a + i * 23, b + j * 29, 9, 3)
      r(night, a + i * 29, b + j * 23, 3, 9)
      r(color, a + 1 + i * 22, b + 1 + j * 28, 8, 2)
      r(color, a + 1 + i * 28, b + 1 + j * 22, 2, 8)
    }
  const off = Math.round(Math.sin(time / 220) * 2)
  bitmap(
    c,
    a + 12,
    b - 11 + off,
    ['xxxxxxxxx', 'xyyyyyyyx', ' xyyyyyx ', '  xyyyx  ', '   xyx   ', '    x    '],
    { x: night, y: color },
  )
}

export function equipment(
  c: Ctx,
  g: Game,
  x: number,
  y: number,
  t: number,
  moving: boolean,
  cheer: boolean,
) {
  const r = brush(c),
    has = (k: Game['mods'][number]) => g.mods.includes(k)
  if (has('servo')) {
    for (const j of [4, 24]) {
      r(night, x + j, y + 18, 6, 11)
      r(sun, x + j + 1, y + 19, 4, 9)
      for (let q = 0; q < 3; q++)
        r(night, x + j + 1, y + 19 + q * 3 + (moving ? Math.floor(t / 40) % 2 : 0), 4, 1)
      if (moving) r('#ffcc74', x + j, y + 30, 4, 2)
    }
  }
  if (has('battery')) {
    r(night, x + 3, y + 6, 5, 11)
    r('#56b7ff', x + 4, y + 7, 3, 9)
    for (let i = 0; i < 3; i++) r('#204d91', x + 4, y + 8 + i * 3, 3, 1)
  }
  if (has('spray')) {
    r(night, x + 24, y + 8, 5, 4)
    r('#53d9ff', x + 25, y + 9, 5, 2)
    if (at(g).kind === 'seed')
      for (let i = 0; i < 3; i++) r('#8ceeff', x + 27 - i * 4, y + 13 + ((t / 75 + i * 4) % 12), 2, 2)
  }
  if (has('drill'))
    bitmap(
      c,
      x + 23,
      y + 18,
      ['xxxxxx   ', 'xwwaaxx  ', 'xaaaabxx ', ' xbbbbaxx', '  xaaaax ', '   xxxx  '],
      { x: night, w: snow, a: '#64ebff', b: '#428aaf' },
    )
  if (has('auto')) r(mint, x + 13, y + 21, 6, 2)
  if (cheer) {
    r('#0a1626', x + 12, y + 12, 10, 4)
    for (const i of [12, 17]) {
      r(mint, x + i, y + 13, 4, 1)
      r(mint, x + i + 1, y + 12, 2, 1)
    }
    bitmap(
      c,
      x + 22,
      y - 6 + Math.sin(t / 165),
      [' xx xx ', 'xffffffx', 'xfwfffx', ' xfffx ', '  xfx  ', '   x   '],
      { x: night, f: '#ff657e', w: snow },
    )
  } else if (g.energy <= 12) {
    for (const i of [13, 18]) r(sun, x + i, y + 13, 2, 2)
  }
}

export function machine(c: Ctx, g: Game, a: number, b: number, k: string, t: number) {
  const r = brush(c)
  if (g.mods.includes('farm') && (k === 'seed' || k === 'wheat')) {
    r(night, a - 13, b - 7, 5, 8)
    r('#72fc94', a - 12, b - 6, 3, 4)
    r('#75e6ff', a - 9, b - 5, 3, 2)
  }
  if (g.mods.includes('auto') && (k === 'furnace' || k === 'mill') && g.plant[k]) {
    for (let i = 0; i < 4; i++) {
      const phase = (t / 86 + i * 4) % 16
      if (k === 'furnace')
        r(phase < 9 ? '#ffc955' : '#ff9345', a + 6 + Math.sin(i + phase / 2) * 2, b - 22 - phase, 2, 2)
      else r(snow, a - 8 + i * 5, b - 12 + Math.sin(t / 155 + i) * 4, 2, 1)
    }
  }
  if (k === 'ruin' && g.repaired) {
    const p = Math.floor(t / 140) % 10
    r(mint, a - 1, b - 30, 3, 3)
    for (const i of [-1, 1]) r('#91fff5', a + i * (2 + p), b - 30 - p / 2, 1, 4)
  }
  if (k === 'home') {
    for (let i = 0; i < 3; i++) {
      const u = (t / 120 + i * 6) % 18
      r('#fff8dc90', a + 8 + Math.sin(u / 4) * 3, b - 21 - u, 3, 2)
    }
  }
}

export function batchBurst(c: Ctx, g: Game, x: number, y: number, age: number, quiet: boolean) {
  const batch = g.plant.history.at(-1)
  if (!batch || age > 900) return
  const r = brush(c)
  c.save()
  c.globalAlpha = quiet ? 1 : Math.min(1, (900 - age) / 220)
  const rise = quiet ? 0 : Math.floor(age / 65)
  g.tiles.forEach((tile, i) => {
    const isRig = i === 2 * g.size + 5 && batch.ore > 0
    const grain = batch.plots?.includes(i)
    const item = isRig
      ? 'ore'
      : tile.kind === 'mill' && batch.bread
        ? 'bread'
        : tile.kind === 'furnace' && batch.plate
          ? 'plate'
          : grain
            ? 'grain'
            : null
    if (!item) return
    const tint = { ore: '#ff9961', grain: '#fee06c', plate: '#83e2ff', bread: '#ffca86' }[item]
    const a = x + (i % g.size) * 32,
      b = y + Math.floor(i / g.size) * 32
    const label = item === 'ore' || item === 'grain' ? '+2' : '+1'
    r(night, a + 1, b + 2 - rise, 22, 11)
    r(tint, a + 3, b + 5 - rise, 5, 5)
    r(snow, a + 3, b + 5 - rise, 3, 1)
    c.fillStyle = tint
    c.font = 'bold 8px monospace'
    c.textAlign = 'left'
    c.fillText(label, a + 10, b + 10 - rise)
    if (!quiet)
      for (let j = 0; j < 6; j++)
        r(
          tint,
          a + 16 + Math.cos(j * 1.05) * (9 + age / 55),
          b + 14 + Math.sin(j * 1.05) * (9 + age / 55),
          2,
          2,
        )
  })
  c.restore()
}
export function speech(c: Ctx, center: number, b: number, text: string, width: number, accent = mint) {
  const r = brush(c)
  c.save()
  c.font = 'bold 8px monospace'
  const size = Math.ceil(c.measureText(text).width / 2) + 6
  const a = Math.max(size + 2, Math.min(width - size - 2, center))
  r(night, a - size, b - 13, 2 * size, 15)
  r(night, center - 3, b, 7, 4)
  r(night, center - 1, b + 4, 3, 2)
  r(accent, a - size + 2, b - 12, 2 * size - 4, 1)
  c.fillStyle = snow
  c.textAlign = 'center'
  c.fillText(text, a, b - 3)
  c.restore()
}
