import { brush, canvas, random, type Ctx } from './pixels'
import { columns, costs, coords, destination, hangar, machines, type Sky } from './sky'

const ink = '#161c37',
  steel = '#58678c',
  light = '#acbcdc',
  gold = '#ffba51',
  mint = '#70ffdc'
function label(c: Ctx, x: number, y: number, text: string, color = '#dee9ff') {
  c.font = 'bold 10px monospace'
  c.textAlign = 'center'
  c.fillStyle = color
  c.fillText(text, x, y)
}
export function skyBackground(w: number, h: number, x: number, y: number) {
  const c = canvas(w, h),
    r = brush(c),
    rand = random(545)
  const sky = ['#182447', '#273660', '#3d497a', '#585182', '#945d89', '#c57889', '#fdad84', '#ffcf92']
  sky.forEach((color, i) => r(color, 0, (i * h) / 8, w, Math.ceil(h / 8) + 1))
  for (let i = 0; i < 95; i++) r('#fff8bf99', rand() * w, rand() * h * 0.42, 2, 1)
  for (let i = 0; i < 48; i++) {
    const a = rand() * w,
      b = rand() * h
    r('#ffe5e434', a - 35, b, 80, 5)
    r('#ffe5e434', a, b - 5, 34, 5)
    r('#ffe5e434', a - 60, b + 5, 88, 2)
  }
  for (let i = 0; i < w; i += 16) {
    const k = h * 0.68 + rand() * h * 0.22
    r('#594876', i, k, 17, h)
    for (let j = 4; j < 60; j += 8) if (rand() < 0.66) r('#ffc37a', i + 4, k + j, 5, 3)
  }
  for (let i = 0; i < w; i += 24) {
    const k = h * 0.79 + rand() * h * 0.16
    r('#2e3056', i, k, 25, h)
    r('#2e3056', i + 4, k - 8, 9, 8)
    for (let j = 0; j < 3; j++) r('#917492', i + 3 + j * 6, k + 5, 4, 4)
  }
  c.translate(x, y)
  r(ink, -5, -5, 362, 236)
  r('#97a2bf', -3, -3, 358, 229)
  r('#232a44', -2, -1, 356, 225)
  costs.forEach((row, b) =>
    row.forEach((cost, a) => {
      const i = a + b * columns
      c.save()
      c.translate(a * 32, b * 32)
      if (b < 2) {
        r('#7080a3', 0, 0, 31, 30)
        r('#444e6e', 0, 2, 31, 28)
        r('#343e59', 3, 4, 25, 23)
        for (const j of [2, 27]) for (const k of [2, 26]) r(light, j, k, 2, 2)
        r(steel, 12, 15, 8, 2)
        r(steel, 15, 12, 2, 8)
      } else {
        r(cost === 5 ? '#aa5755' : '#375273', 0, 0, 31, 31)
        r(cost === 5 ? '#773e50' : (a + b) % 2 ? '#2b4261' : '#2c4566', 0, 1, 31, 30)
        if (!cost) {
          for (let j = 0; j < 7; j++) {
            r(ink, 13 - j * 2, 1 + j * 4, 5 + j * 4, 5)
            r(steel, 14 - j * 2, 3 + j * 4, 3 + j * 2, 4)
            if (j < 3) r(light, 14 - j * 2, 3 + j * 4, 3 + j * 4, 4)
          }
        } else if (cost === 5) {
          for (let j = 0; j < 4; j++) {
            r(gold, 15 - j * 2, 4 + j * 3, 6, 3)
            r('#ff9951', 15 - j * 2, 14 + j * 3, 5, 3)
          }
          r(gold, 9, 13, 12, 3)
          label(c, 26, 28, '5', '#ffe3ad')
        } else {
          r('#547295', 13, 15, 4, 1)
          r('#547295', 17, 14, 2, 1)
          if (i === hangar || i === destination) {
            r(ink, 0, 0, 31, 31)
            r(i === hangar ? gold : mint, 1, 1, 29, 29)
            r(ink, 2, 2, 27, 27)
            label(c, 16, 26, i === hangar ? 'BASE' : 'DATA')
          }
        }
      }
      c.restore()
    }),
  )
  for (let i = 0; i < 11; i++) label(c, 16 + 32 * i, -9, String(i))
  for (let i = 0; i < 7; i++) label(c, -11, 19 + 32 * i, String(i))
  return { img: c.canvas, radius: () => 0 }
}

export function drawSky(
  c: Ctx,
  s: Sky,
  x: number,
  y: number,
  t: number,
  ease: number,
  positions: Record<string, number[]>,
) {
  const r = brush(c)
  c.save()
  c.translate(x, y)
  const blink = Math.floor(t / 360) % 2
  machines.forEach((k) => {
    if (s.pads[k] < 0) return
    const [a, b] = coords(s.pads[k])
    c.save()
    c.translate(a * 32, b * 32)
    r(ink, 2, 3, 28, 26)
    r(steel, 4, 4, 24, 15)
    r(light, 4, 4, 24, 2)
    r(ink, 6, 7, 20, 11)
    const live = k === 'solar' || s.last.includes(k)
    const pulse = live ? blink : 0
    if (k === 'solar') {
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 2; i++) r(j === pulse ? '#7adeff' : '#537bdf', 7 + j * 6, 8 + i * 5, 5, 4)
    } else if (k === 'winder') {
      for (let j = 0; j < 5; j++) r(j % 2 === pulse ? '#ffd491' : '#e6814a', 8 + j * 3, 8, 3, 9)
    } else if (k === 'assembler') {
      r('#db795e', 10, 11 + pulse, 12, 5)
      r(gold, 8, 7 + pulse * 2, 16, 3)
      r(mint, 15, 14 + pulse, 3, 2)
    } else {
      r(light, 8, 11, 16, 3)
      r('#69c6e6', 12 + pulse * 3, 8, 6, 9)
      r('#cef4ff', 13 + pulse * 3, 9, 2, 4)
    }
    label(
      c,
      16,
      27,
      { winder: 'WIND', lathe: 'TURN', assembler: 'MAKE', solar: 'SUN' }[k],
      live ? mint : light,
    )
    c.restore()
  })
  for (const i of s.route) {
    const [a, b] = coords(i)
    r(s.returning ? light : mint, 14 + 32 * a, 14 + 32 * b, 4, 4)
  }
  for (let j = 0; j < 3; j++) {
    r(steel, 326, 132 + j * 4, 19, 3)
    r(s.booted ? mint : s.delivered > j ? gold : '#242a40', 328, 133 + j * 4, 10, 1)
    r(blink ? gold : light, 342, 133 + j * 4, 2, 1)
  }
  const target = coords(s.pos).map((n) => n * 32)
  const p = (positions.kite ??= target)
  target.forEach((n, j) => (p[j] += (n - p[j]) * ease))
  c.translate(Math.round(p[0]), Math.round(p[1]) + Math.round(Math.sin(t / 260)))
  r(ink, 6, 6, 19, 6)
  r(ink, 9, 4, 13, 12)
  for (const j of [5, 25]) {
    r(ink, j - 2, 3, 5, 7)
    r(light, j - 4 + blink, 2, 9 - 2 * blink, 2)
    r(mint, j - 1, 5, 3, 2)
  }
  r(gold, 10, 5, 11, 9)
  r('#fff1c9', 11, 5, 9, 2)
  r(ink, 11, 8, 9, 4)
  r(mint, 13, 9, 5, 2)
  if (s.route.length && !s.returning) {
    r(ink, 10, 15, 11, 7)
    r('#ff9459', 11, 16, 9, 5)
    r(gold, 15, 16, 2, 5)
  }
  c.restore()
}
