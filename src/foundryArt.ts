import { canvas, random, brush, bitmap, type Ctx } from './pixels'
import { WIDTH, HEIGHT, xy, id, WALLS, HOPPER, PRESS, DEPOT, steps, names, type Yard } from './yard'

const dark = '#101827',
  copper = '#ff9744',
  gold = '#ffcf54',
  aqua = '#60f1f2'
export const paint = { moss: '#51eacb', ash: '#ffa34f' }
const turns: Record<string, number> = { east: 0, south: 1, west: 2, north: 3 }
function stripes(c: Ctx, x: number, y: number, n: number) {
  const r = brush(c)
  r('#273444', x, y, n, 4)
  for (let i = 0; i < n - 6; i += 8) for (let j = 0; j < 4; j++) r('#edab3e', x + i + 3 - j, y + j, 4)
}
function gear(c: Ctx, x: number, y: number) {
  const r = brush(c)
  r(dark, x - 5, y - 5, 11, 11)
  r(gold, x - 4, y - 4, 9, 9)
  r(gold, x - 2, y - 7, 5, 15)
  r(gold, x - 7, y - 2, 15, 5)
  r('#bf6525', x - 3, y - 3, 7, 7)
  r(dark, x - 2, y - 2, 5, 5)
  r('#fff19d', x - 4, y - 4, 9, 1)
}
export function forgeBackground(w: number, h: number, x: number, y: number) {
  const c = canvas(w, h),
    r = brush(c),
    rnd = random(303)
  const end = x + WIDTH * 32,
    bottom = y + HEIGHT * 32
  r('#162237', 0, 0, w, h)
  // Lower floor, conduits and blast channels.
  for (let i = 0; i < w; i += 19) {
    r('#23324a', i, 0, 17, h)
    r('#2d4057', i, 0, 2, h)
    for (let j = 0; j < h; j += 23) r('#141f33', i + 3, j, 11, 3)
  }
  for (const a of [x - 40, end + 14]) {
    r('#080f1e', a - 5, 0, 36, h)
    for (let i = 0; i < 26; i++) {
      const d = Math.abs(i - 13)
      r(d < 6 ? '#ffd342' : d < 10 ? '#ff8722' : '#bd4524', a + i, 0, 1, h)
    }
    for (let i = 0; i < h; i += 2) r(i % 4 ? '#ffed83' : '#e95d27', a + rnd() * 20, i, 2, 4)
    for (let j = y - 60; j < h; j += 93) {
      r(dark, a - 7, j, 40, 25)
      r('#495775', a - 7, j + 2, 40, 18)
      r('#687995', a - 7, j + 2, 40, 2)
      stripes(c, a - 6, j + 5, 38)
      for (let k = 0; k < 5; k++) r('#2a3850', a - 4 + k * 7, j + 11, 4, 7)
    }
  }
  for (const b of [y - 33, bottom + 17]) {
    r(dark, x - 14, b - 3, end - x + 28, 22)
    for (let i = 0; i < 2; i++) {
      r('#68403f', x - 14, b + i * 8, end - x + 28, 7)
      r('#ae5740', x - 14, b + i * 8, end - x + 28, 4)
      r('#f49654', x - 14, b + i * 8, end - x + 28, 1)
    }
    for (let i = x - 7; i < end + 5; i += 47) {
      r('#283143', i, b - 3, 10, 21)
      r('#647392', i + 1, b - 3, 3, 21)
      r('#98a8c4', i + 1, b - 3, 1, 21)
    }
  }
  r('#101825', x - 13, y - 14, end - x + 26, bottom - y + 26)
  r('#425271', x - 2, y - 2, end - x + 4, bottom - y + 4)
  c.font = 'bold 8px monospace'
  c.textAlign = 'center'
  for (let j = 0; j < HEIGHT; j++)
    for (let i = 0; i < WIDTH; i++) {
      const a = x + i * 32,
        b = y + j * 32
      const k = id(i, j)
      if (j === 0) {
        c.fillStyle = '#a9bed8'
        c.fillText(String(i), a + 16, y - 5)
      }
      if (i === 0) {
        c.fillStyle = '#a9bed8'
        c.fillText(String(j), x - 7, b + 19)
      }
      r('#1e293c', a, b, 32, 32)
      r((i + j) % 2 ? '#435777' : '#3b506d', a + 1, b + 1, 30, 30)
      r('#647998', a + 2, b + 1, 28, 1)
      r('#2c405a', a + 1, b + 29, 30, 2)
      for (const dx of [3, 27])
        for (const dy of [3, 26]) {
          r('#263852', a + dx, b + dy, 2, 2)
          r('#7589a1', a + dx, b + dy)
        }
      if (rnd() > 0.72) for (let v = 0; v < 4; v++) r('#324662', a + 10, b + 10 + v * 3, 12)
      if (WALLS.includes(k)) {
        r('#1a2537', a, b, 32, 32)
        r('#111a29', a + 1, b + 1, 30, 30)
        r('#52617a', a + 2, b + 1, 28, 24)
        r('#7e8e9f', a + 3, b + 1, 26, 2)
        r('#293448', a + 5, b + 6, 22, 15)
        for (let v = 0; v < 5; v++) r('#121f30', a + 7 + v * 4, b + 7, 2, 13)
        stripes(c, a + 1, b + 23, 30)
        r('#ff7451', a + 23, b + 3, 4, 2)
      }
      if ([PRESS, DEPOT, HOPPER].includes(k)) {
        const tone = k === PRESS ? copper : k === DEPOT ? '#99ef86' : aqua
        r(dark, a, b, 32, 32)
        r(tone, a + 1, b + 1, 30, 30)
        r('#1c2a40', a + 2, b + 2, 28, 28)
        if (k === HOPPER) {
          for (let l = 0; l < 3; l++) {
            r('#5e7183', a + 7, b + 5 + 5 * l, 17, 5)
            r('#b7d4e5', a + 7, b + 5 + 5 * l, 16, 3)
          }
        } else if (k === DEPOT) {
          r('#65976b', a + 7, b + 6, 18, 14)
          r('#b0ec82', a + 7, b + 6, 18, 3)
          r('#213648', a + 13, b + 11, 6, 3)
        } else {
          r('#732f31', a + 5, b + 3, 22, 17)
          r('#ff6b27', a + 9, b + 6, 14, 14)
          r('#ffd14b', a + 11, b + 8, 10, 11)
          gear(c, a + 16, b + 12)
        }
        c.font = 'bold 8px monospace'
        c.fillStyle = tone
        c.fillText(k === HOPPER ? 'IN' : k === PRESS ? 'PRESS' : 'OUT', a + 16, b + 28)
      }
    }
  return { img: c.canvas, radius: () => 0 }
}
export function drawFoundry(
  c: Ctx,
  yard: Yard,
  x: number,
  y: number,
  t: number,
  lerp: number,
  pos: Record<string, number[]>,
) {
  const r = brush(c)
  for (let i = 0; i < 44; i++) {
    const a = (i % 2 === 0 ? x - 27 : x + WIDTH * 32 + 27) + Math.sin(t / 580 + i) * 12
    const b = y + HEIGHT * 32 - ((i * 23 + t / 34) % 240)
    r(i % 3 ? '#ffdd69' : '#fffdb5', a, b, 1, 2)
  }
  const origin = (i: number) => {
    const [a, b] = xy(i)
    return [x + 32 * a + 16, y + 32 * b + 16]
  }
  for (const [key, d] of Object.entries(yard.belts)) {
    const i = Number(key),
      [a, b] = origin(i)
    c.save()
    c.translate(a, b)
    c.rotate((turns[d] * Math.PI) / 2)
    if (i !== HOPPER) {
      r('#122235', -16, -10, 32, 21)
      for (let q = -15; q <= 15; q += 5) r('#334556', q, -7, 3, 15)
      r('#8399a6', -16, -10, 32, 2)
      r('#657797', -16, 8, 32, 2)
      for (let q = 0; q < 2; q++) {
        const offset = ((Math.floor(t / 58) + q * 14) % 28) - 14
        for (let l = 0; l < 6; l++) {
          r(aqua, offset - Math.abs(l - 3), l * 2 - 5, 2, 2)
        }
      }
    } else for (let l = 0; l < 9; l++) r(aqua, 14 - Math.abs(l - 4), l - 4, 2)
    c.restore()
  }
  for (const i of yard.cargo) {
    const [a, b] = origin(i)
    r('#1b2438', a - 7, b - 6, 15, 12)
    r('#758da7', a - 6, b - 4, 13, 8)
    r('#e8f9ff', a - 6, b - 4, 13, 5)
  }
  for (const name of names) {
    const bot = yard.bots[name],
      color = paint[name]
    const [tx, ty] = origin(bot.pos)
    let a = tx,
      b = ty
    for (const d of bot.route) {
      const [u, v] = steps[d]
      for (let q = 1; q <= 4; q++) r(color, a + u * q * 8 - 1, b + v * q * 8 - 1, 3, 3)
      a += u * 32
      b += v * 32
    }
    const p = (pos[name] ??= [tx, ty])
    p[0] += (tx - p[0]) * lerp
    p[1] += (ty - p[1]) * lerp
    const xx = Math.round(p[0]),
      yy = Math.round(p[1])
    r('#1122369f', xx - 11, yy + 6, 22, 6)
    bitmap(
      c,
      xx - 10,
      yy - 11,
      [
        '    xxxxxxxxxxxx    ',
        '   xwwwwwwwwwwwwx   ',
        '  xaaaaaaaaaaaaaax  ',
        '  xaaaxxxxxxxxaaax  ',
        ' xxaxxxxxxxxxxxxaxx ',
        ' xwaxxxxxxxxxxxxawx ',
        ' xwaxxxwwxxxwwxxawx ',
        ' xwaxxxwwxxxwwxxawx ',
        ' xwaxxxwwxxxwwxxawx ',
        ' xxaxxxxxxxxxxxxaxx ',
        '  xaaaaaaaaaaaaaax  ',
        '  xxbbbbbbbbbbbbxx  ',
        ' xbbxaaaaaaaaaaxbbx ',
        ' xwwxaaaaawwaaaxwwx ',
        ' xbbxbbbbbbbbbbxbbx ',
        '  xxbbbbbbbbbbbbxx  ',
        '   xxxxxxxxxxxxxx   ',
        '   xbbbxx  xxbbbx   ',
        '   xxxxx    xxxxx   ',
      ],
      { x: dark, w: '#fff9d7', a: color, b: '#58647f' },
    )
    if (bot.loaded) gear(c, xx + 9, yy - 9)
    if (bot.blocked) {
      r('#ff745d', xx - 3, yy - 18, 6, 10)
      r(dark, xx - 1, yy - 17, 2, 5)
      r(dark, xx - 1, yy - 11, 2, 2)
    }
  }
}
