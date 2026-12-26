// Pixel art is drawn at native resolution, then nearest-neighbour scaled.
export type Ctx = CanvasRenderingContext2D
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  return ctx
}
export function brush(c: Ctx) {
  return (color: string, x: number, y: number, w = 1, h = 1) => {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), w, h)
  }
}
const ink = '#172438'
export function bitmap(c: Ctx, x: number, y: number, rows: string[], colors: Record<string, string>) {
  const r = brush(c)
  rows.forEach((row, j) =>
    [...row].forEach((v, i) => {
      if (colors[v]) r(colors[v], x + i, y + j)
    }),
  )
}
export function bot(
  c: Ctx,
  x: number,
  y: number,
  phase = 0,
  servo = false,
  drill = false,
  paint = '#ff9026',
) {
  const r = brush(c)
  const shade = '#879bb0',
    white = '#fffae4',
    orange = paint,
    lit = '#ffcf58'
  r(ink, x + 4, y - 27, 2, 7)
  r(ink, x + 3, y - 28, 4, 4)
  r(orange, x + 4, y - 27, 2, 2)
  const p = {
    x: ink,
    w: white,
    o: orange,
    y: lit,
    s: shade,
    b: '#32485b',
    a: '#41fdf0',
    t: '#ccdedf',
    r: '#b34d28',
    m: '#0a1626',
  }
  bitmap(
    c,
    x - 10,
    y - 22,
    [
      '    xxxxxxxxxxxx    ',
      '  xxwwwwwwwwwwwwxx  ',
      ' xwwwwwwwwwwwwwwwtx ',
      ' xwttxxxxxxxxxxxxtx ',
      'xxwtbmmmmmmmmmmmbtxx',
      'xywxbmmmmmmmmmmmbxox',
      'xowxbmmmaammmaambxox',
      'xowxbmmmaammmaambxrx',
      'xrwxbmmmaammmaambxrx',
      ' xwtbmmmmmmmmmmmbtx ',
      ' xtttxxxxxxxxxxxxtx ',
      '  xssttttttttttssx  ',
      '   xxxxxxxxxxxxxx   ',
      '  xxxtwwwwwwwwtxxx  ',
      ' xyyxtwoooooywtxoox ',
      ' xooxtworrrowwtxrrx ',
      ' xssxstttttttssxb bx',
      ' xxx xxxxxxxxxx xxx ',
      '    xbbbsxxsbbbx    ',
      '    xxxxxxxxxxxx    ',
    ],
    p,
  )
  if (servo) {
    r(orange, x - 5, y - 4, 4, 1)
    r(orange, x + 2, y - 4, 4, 1)
  }
  if (drill) for (let i = 0; i < 4; i++) r(i % 2 ? shade : ink, x + 8 + i, y - 8 + i, 4 - i, 2)
  if (phase % 90 > 86) r('#0a1626', x - 4, y - 16, 10, 2)
}
export function tree(c: Ctx, x: number, y: number, s = 1, seed = 3, variant = 0) {
  const rnd = random(seed * 519 + 33),
    r = brush(c)
  const cols = [
    ['#103d39', '#155644', '#1c7850', '#329551', '#60b94e', '#9dd950', '#d0e85e'],
    ['#123b3b', '#155146', '#14684c', '#208655', '#3fa957', '#74c952', '#9cda62'],
    ['#143e42', '#155045', '#1c7251', '#299455', '#48ad4f', '#82cd49', '#a6dc4e'],
  ][variant % 3]
  const rect = (i: number, dx: number, dy: number, w: number, h: number) =>
    r(cols[i], x + dx * s, y + dy * s, Math.ceil(w * s), Math.ceil(h * s))
  r('#21473b69', x - 10 * s, y - 3 * s, Math.round(23 * s), Math.ceil(5 * s))
  r('#1d3934', x - 4 * s, y - 10 * s, Math.ceil(8 * s), Math.ceil(10 * s))
  r('#814335', x - 3 * s, y - 9 * s, Math.ceil(6 * s), Math.ceil(8 * s))
  r('#bf723a', x - 2 * s, y - 7 * s, Math.ceil(2 * s), Math.ceil(6 * s))
  for (let tier = 0; tier < 3; tier++) {
    const rad = 13 - tier * 2,
      top = -23 - tier * 6,
      ht = 18 - tier * 2
    for (let j = 0; j < ht; j++) {
      const w = Math.max(1, Math.round((j / ht) * rad) + (j % 4 === 3 ? 1 : 0))
      rect(0, -w, top + j, w * 2, 3)
    }
    for (let j = 0; j < ht; j++) {
      const w = Math.max(0, Math.round((j / ht) * rad) - 1)
      for (let i = -w; i <= w; i++) {
        let band =
          4.3 +
          tier * 0.54 -
          (i + w) * 0.105 -
          j * 0.09 +
          Math.sin((i + j * 0.33) * 1.25) * 0.5 +
          rnd() * 0.6
        if (j >= ht - 2) band -= 0.9
        rect(Math.max(1, Math.min(6, Math.floor(band))), i, top + j + 1, 1, 1)
      }
    }
    for (let i = -rad + 2; i <= rad - 2; i += 3) {
      const h = Math.floor(rnd() * 3) + 1
      rect(0, i, top + ht, 3, h + 1)
      rect(1, i, top + ht - 1, 3, h + 1)
      rect(i < 0 ? 3 : 2, i, top + ht - 2, 2, h + 1)
    }
    for (let i = 0; i < rad; i++) {
      const j = Math.floor(rnd() * (ht - 4)) + 2,
        dx = Math.floor((rnd() - 0.68) * j)
      rect(Math.min(6, dx < 0 ? 5 + (i % 2) : 4), dx, top + j, 2, 2)
    }
  }
}
const rockColors = { x: '#263c46', s: '#465675', b: '#627790', l: '#96acbd', w: '#dbe5db', a: '#bacece' }
export function rock(c: Ctx, x: number, y: number, ore = false) {
  bitmap(
    c,
    x - 12,
    y - 16,
    [
      '         xxxxxx         ',
      '       xxwwwwaax        ',
      '      xwwaaallllx       ',
      '     xwaaaallllbbx      ',
      '     xwallllllbbsx      ',
      '    xalllllbbbbbsx      ',
      '   xxlllbxxbbbbbbsxxx   ',
      '  xwwxxxxaaxbbbsxxawwx  ',
      ' xwaaaalxlbbxssxwalllbx ',
      ' xwalllbxllbxxxallllbbx ',
      'xalllllbbsxxaaxllbbbsxx ',
      'xllbbbbbbsxallbxbbssx  ',
      'xbbbbbbssxlllbbsxxxx   ',
      ' xsssssxxbbbbsxx   xxx ',
      '  xxxxx  xxxxx   xxlbx ',
      '   xbx            xxx  ',
    ],
    ore ? { ...rockColors, l: '#d2673c', w: '#ffdf71', a: '#ff9843', b: '#a44c3a' } : rockColors,
  )
}
export function wheat(c: Ctx, x: number, y: number, small = false) {
  const r = brush(c)
  for (let i = 0; i < (small ? 1 : 12); i++) {
    const X = x + (small ? 0 : (i % 4) * 6 - 9 + (Math.floor(i / 4) % 2) * 2),
      Y = y - Math.floor((11 - i) / 4) * (small ? 0 : 3)
    const h = small ? 14 : 11 + ((i * 7) % 4)
    r('#924528', X - 1, Y - h, 3, h)
    r('#ffba21', X, Y - h, 1, h)
    for (let j = 0; j < 3; j++) {
      const a = Y - h + j * 3
      r('#ac5520', X - 3, a, 3, 4)
      r('#ac5520', X + 1, a - 1, 3, 4)
      r('#ffb319', X - 2, a, 2, 3)
      r('#ffe340', X + 1, a - 1, 2, 3)
      r('#fff38a', X - 2, a, 2, 1)
      r('#fff38a', X + 1, a - 1, 2, 1)
    }
    r('#ffe339', X - 1, Y - h - 2, 3, 3)
    r('#fff487', X, Y - h - 2)
  }
}
export function sprite(key: string) {
  const c = canvas(24, 24)
  if (key === 'wood')
    bitmap(
      c,
      1,
      3,
      [
        '             xxxx',
        '           xxllloxx',
        '         xxllbaarrox',
        '       xxllbboorrrox',
        '     xxllbboorrrdddx',
        '   xxllbaoorrrdddx',
        '  xlllloorrrdddxx',
        ' xllalaorrdddxx',
        'xlaaaalarddxx',
        'xlarraalaxx',
        'xlarlaalax',
        'xlaarraalx',
        ' xlaaaalx',
        '  xllllx',
        '   xxxx',
      ],
      {
        x: '#472133',
        l: '#ffd178',
        a: '#ed974a',
        b: '#b25230',
        o: '#c66b37',
        r: '#914030',
        d: '#6c3030',
      },
    )
  if (key === 'stone' || key === 'ore') rock(c, 12, 20, key === 'ore')
  if (key === 'wheat') {
    c.translate(12, 12)
    c.rotate(0.55)
    wheat(c, 0, 9, true)
  }
  if (key === 'energy')
    bitmap(
      c,
      5,
      1,
      [
        '        yyy',
        '       yyy',
        '      yyy',
        '     yyyy',
        '    yyyy',
        '   yyyy',
        '  yyyyy',
        ' yyyyyyyyyyyy',
        'yyyyyyyyyyyy',
        'oooooyyyyyy',
        '     yyyyy',
        '    yyyyy',
        '    yyyy',
        '   yyyy',
        '   yyy',
        '  yyy',
        '  yy',
        '  y',
      ],
      { y: '#ffe154', o: '#ef9625' },
    )
  if (key === 'bot') bot(c, 12, 24)
  if (key === 'flag')
    bitmap(
      c,
      3,
      2,
      [
        'ww',
        'wwyyyyyy',
        'wwyyyyyyyyyyyy',
        'wwyoooooyyyyyy',
        'wwooooooooooo',
        'wwoooooooooo',
        'wworrrrrooooo',
        'wwrrrrrroooooo',
        'ww      rrrrrr',
        'ww',
        'ww',
        'ww',
        'ww',
        'ww',
        'ww',
        'ww',
        'ww',
        'ww',
      ],
      { w: '#dee7f3', o: '#ff802e', y: '#ffc141', r: '#ce4e1a' },
    )
  if (key === 'bread' || key === 'plate')
    bitmap(
      c,
      3,
      8,
      [
        '   aaaaaaaaaaa',
        '  awwwwwwwwwwwb',
        ' awwwwwwwwwwwbb',
        'awwwwwwwwwwwbbb',
        'abbbbbbbbbbbbbb',
        'bbbbbbbbbbbbbb',
        'bbbbbbbbbbbbb',
      ],
      key === 'bread' ? { a: '#ffc854', w: '#f4a62e', b: '#b45432' } : rockColors,
    )
  return c.canvas.toDataURL()
}
export function building(c: Ctx, x: number, y: number, k: string, on: boolean, t: number) {
  const r = brush(c)
  if (k === 'ruin') {
    r(ink, x - 10, y - 6, 20, 6)
    r('#628093', x - 9, y - 5, 18, 3)
    r(ink, x - 6, y - 25, 12, 21)
    r('#49627a', x - 5, y - 24, 10, 20)
    r('#90acbc', x - 5, y - 24, 3, 20)
    const light = on ? '#6cffa0' : '#4ee9ff'
    r(light, x - 2, y - 21, 5, 7)
    r(light, x - 1, y - 14, 2, 8)
    r(light, x - 3, y - 30 + Math.sin(t / 400) * 2, 6, 3)
    return
  }
  r(ink, x - 12, y - 16, 24, 16)
  r('#cec6a5', x - 11, y - 14, 22, 11)
  r('#694432', x - 4, y - 10, 8, 10)
  for (let i = 0; i < 12; i++) {
    r(ink, x - i - 3, y - 27 + i, i * 2 + 6, 3)
    r(k === 'furnace' ? '#69778c' : '#cd5331', x - i - 2, y - 26 + i, i * 2 + 4, 1)
  }
  r('#ffe680', x + 6, y - 10, 3, 4)
  r('#fff1ad', x - 9, y - 10, 3, 4)
  if (k === 'mill') {
    c.save()
    c.translate(x, y - 16)
    c.rotate(t / 600)
    for (let i = 0; i < 4; i++) {
      r('#744231', -2, 0, 4, 14)
      r('#fff3ce', -1, 3, 3, 10)
      c.rotate(Math.PI / 2)
    }
    c.restore()
  }
  if (k === 'furnace') {
    r('#ff812e', x - 3, y - 6, 6, 5)
    r('#ffe857', x - 2, y - 3, 4, 2)
    r(ink, x + 6, y - 30, 6, 13)
  }
}
