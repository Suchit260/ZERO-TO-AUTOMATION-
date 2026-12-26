import { useEffect, useRef, useState } from 'react'
import Phaser from 'phaser'
import { type Game, weather, at } from './sim'
import { bot, brush, canvas, random, rock, tree, wheat, building, type Ctx } from './pixels'
import { drawFoundry, forgeBackground } from './foundryArt'
import { WIDTH, HEIGHT } from './yard'
import { skyBackground, drawSky } from './skyArt'
import { batchBurst, equipment, machine, speech, waypoint, wildlife } from './islandLife'

type Props = {
  fps: number
  particles: boolean
  quality: string
  assistance: boolean
  game: Game
  foundry: boolean
  sky: boolean
  paint: string
  callSign: string
  trail?: Set<number>
  zoom: number
  quiet: boolean
  shake: boolean
  effect: { id: number; cmd: string; msg: string }
  select: (x: number, y: number) => void
}
function terrain(w: number, h: number, x: number, y: number, n: number, seed: number) {
  const c = canvas(w, h),
    r = brush(c),
    rnd = random(seed),
    size = n * 32
  const cx = x + size / 2,
    cy = y + size / 2
  const radius = (a: number, b: number) =>
    Math.pow(Math.abs(a - cx) / (size / 2 + 27 + 8 * Math.cos((b - y) * 0.057)), 4) +
    Math.pow(Math.abs(b - cy) / (size / 2 + 26), 4) +
    0.105 * Math.sin(a / 8 + b / 21) +
    0.09 * Math.sin(b / 6) +
    0.06 * Math.sin(a / 3) +
    0.02 * Math.sin(a + b)
  r('#176f91', 0, 0, w, h)
  for (let i = 0; i < w; i += 2)
    for (let j = 0; j < h; j += 2) {
      const d = radius(i, j)
      const bank = radius(i, j - 10)
      const water = Math.min(d, bank)
      const col =
        water > 2.45
          ? '#17668c'
          : water > 1.95
            ? '#19799b'
            : water > 1.53
              ? '#218eaa'
              : water > 1.32
                ? '#20aab3'
                : water > 1.16
                  ? '#39c8be'
                  : water > 1.08
                    ? '#96ecce'
                    : d > 1.04
                      ? '#284854'
                      : d > 1
                        ? '#74483a'
                        : d > 0.95
                          ? '#a96740'
                          : d > 0.89
                            ? '#dd9150'
                            : d > 0.82
                              ? '#f5ce77'
                              : d > 0.76
                                ? '#487f37'
                                : d > 0.64
                                  ? '#78b640'
                                  : rnd() < 0.45
                                    ? '#88bf45'
                                    : '#84bc41'
      r(col, i, j, 2, 2)
      if (d > 1.03 && bank < 1 && rnd() < 0.4) r(rnd() < 0.5 ? '#764637' : '#966044', i, j, 2, 3)
      if (water > 1.14 && rnd() < 0.055)
        r(rnd() < 0.4 ? '#81f2d880' : '#113f6b42', i, j, 2 + Math.floor(rnd() * 6), 1)
    }
  // Forested banks across the water
  for (let j = -20; j < h + 44; j += 11)
    for (let i = -10; i < w + 20; i += 14) {
      if (Math.abs(i - cx) < size / 2 + 73 && j > y - 48 && j < y + size + 60) continue
      if (
        Math.abs(i - cx) < size / 2 + 80 + Math.sin(j * 0.04) * 15 &&
        j > y - 60 + Math.sin(i * 0.055) * 11 &&
        j < y + size + 68 + Math.sin(i * 0.04) * 15
      )
        continue
      tree(c, i + rnd() * 12, j, 1 + rnd() * 0.64, i + j, rnd() < 0.5 ? 1 : 2)
    }
  for (let i = 0; i < 1800; i++) {
    const a = Math.floor(rnd() * w),
      b = Math.floor(rnd() * h)
    if (radius(a, b) > 0.75) continue
    const z = rnd()
    r(z < 0.45 ? '#64a63d' : z < 0.9 ? '#9dce47' : '#c5da54', a, b, 2 + Math.floor(rnd() * 3), 2)
    if (z > 0.88) {
      r('#447f39', a, b, 3)
      r('#5b9b34', a + 1, b - 2, 1, 2)
      r('#599538', a - 1, b - 1)
    }
    if (z < 0.055) {
      r('#357944', a, b, 2, 3)
      r(rnd() < 0.5 ? '#fff3b9' : '#ff957c', a - 1, b - 1, 3, 2)
      r('#ffe044', a, b - 1)
    }
  }
  for (let i = -2; i <= n + 1; i++) {
    tree(c, x + 8 + i * 23, y - 6 - rnd() * 10, 0.83 + rnd() * 0.65, i * 3 + 5, i % 2 ? 1 : 0)
  }
  for (let i = 0; i < n * 2; i++) {
    const a = x + (i % 2 ? size + 21 : -21) + rnd() * 8 - 4,
      b = y + i * 16 + 4
    if (rnd() < 0.85 && radius(a, b) < 1.05) tree(c, a, b, 0.78 + rnd() * 0.45, i + 1, i % 3)
  }
  for (let i = 0; i < 7; i++)
    tree(c, x + size * (i / 6), y + size + 46 + rnd() * 9, 1.1 + rnd() * 0.4, i, 1)
  r('#2e603b99', x - 2, y - 2, size + 4, size + 5)
  r('#dbed90', x - 1, y - 1, size + 2, size + 2)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const a = x + 32 * i,
        b = y + 32 * j,
        light = (i + j) % 2
      r(light ? '#93cd54' : '#81c34d', a, b, 32, 32)
      r('#d7ef815c', a, b + 1, 32)
      r('#d7ef815c', a + 1, b, 1, 32)
      r('#599c3f', a, b, 32)
      r('#599c3f', a, b, 1, 32)
      for (let q = 0; q < 30; q++) {
        const u = a + 2 + Math.floor(rnd() * 26),
          v = b + 3 + Math.floor(rnd() * 27)
        r(rnd() > 0.5 ? '#b9dd605e' : '#539e3433', u, v, Math.ceil(rnd() * 3), q % 3 ? 1 : 2)
        if (q < 3) {
          r('#72ac3a', u, v, 3)
          r('#72ac3a', u + 1, v - 2, 1, 2)
          r('#d3e867', u + 2, v - 1)
        }
        if (q === 2 && rnd() < 0.34) {
          r('#eef693', u - 1, v, 2, 2)
          r('#fffbba', u + 2, v - 2, 2, 2)
        }
      }
      for (let m = 0; m < 3; m++) {
        const u = a + 3 + Math.floor(rnd() * 24),
          v = b + 6 + Math.floor(rnd() * 22)
        r('#68ae39', u - 1, v, 5)
        r('#61a83e', u + 1, v - 2, 1, 2)
        r('#d8ea6c', u, v - 3, 1, 2)
        r('#bde862', u + 2, v - 2, 2, 1)
        if (m === 0 && rnd() < 0.51) {
          r('#518d39', u, v, 3, 2)
          r('#fdffcb', u - 1, v - 2, 3, 2)
          r('#ffca31', u, v - 1)
          r('#538c39', u + 4, v - 1, 1, 2)
          r('#ffd948', u + 3, v - 3, 2, 2)
        }
      }
      r('#e6fa9599', a - 1, b - 1, 3, 3)
    }
  for (let i = 0; i < 45; i++) {
    const a = x + (i % 2 ? size + 6 : -7) + (i % 2 ? 1 : -1) * Math.floor(rnd() * 12),
      b = y + Math.floor(rnd() * size)
    if (radius(a, b) > 0.72) continue
    r('#407b38', a - 2, b, 5, 2)
    r('#559635', a - 1, b - 2, 3, 3)
    if (i % 3 === 0) {
      r('#fff0b0', a, b - 2, 2, 3)
      r('#d54227', a - 2, b - 4, 6, 3)
      r('#ff642b', a - 1, b - 5, 4, 2)
      r('#ffe8a4', a, b - 5)
    } else {
      r('#ffd94f', a - 1, b - 4, 3, 2)
      r('#fff5ce', a - 3, b - 2, 2, 2)
      r('#fff5ce', a + 1, b - 2, 2, 2)
    }
  }
  return { img: c.canvas, radius }
}

export default function World(props: Props) {
  const ref = useRef<HTMLDivElement>(null),
    live = useRef(props)
  live.current = props
  useEffect(() => {
    const parent = ref.current!
    let local: { x: number; y: number; scale: number; w: number; h: number } | undefined
    class Island extends Phaser.Scene {
      c!: Ctx
      bg!: ReturnType<typeof terrain>
      sprite!: Phaser.GameObjects.Image
      last = ''
      lastId = 0
      px = 64
      py = 64
      pulse = 0
      batchAt = -9999
      lastBatch = 0
      initPos = false
      robots: Record<string, number[]> = {}
      create() {
        this.sprite = this.add.image(0, 0, '__WHITE').setOrigin(0)
        this.update(0, 0)
      }
      update(time: number, dt: number) {
        if (!this.sprite || !parent.clientWidth || document.hidden) return
        const { game: g, zoom, quiet, shake, effect, foundry, sky } = live.current
        const W = parent.clientWidth,
          H = parent.clientHeight,
          n = g.size
        const top = H < 690 ? 57 : 72,
          bottom = H < 690 ? 127 : 157
        const scale = sky
          ? Math.max(0.75, Math.min(W / 390, (H - top - bottom - 55) / 255) * Math.min(zoom, 1.05))
          : foundry
            ? Math.max(0.8, Math.min(W / 330, (H - top - bottom - 46) / 258) * Math.min(zoom, 1.06))
            : Math.max(1, (Math.min(W * 0.62, H - top - bottom - 80) / (32 * n)) * zoom)
        const w = Math.floor(W / scale),
          h = Math.floor(H / scale),
          x = Math.round(w / 2 - (sky ? 11 : foundry ? WIDTH : n) * 16),
          y = Math.round((H + top - bottom) / scale / 2 - (sky ? 7 : foundry ? HEIGHT : n) * 16)
        const key = [sky, foundry, w, h, x, y, n, g.seed].join('-')
        if (this.last !== key) {
          this.last = key
          local = { x, y, w, h, scale }
          this.bg = sky
            ? skyBackground(w, h, x, y)
            : foundry
              ? forgeBackground(w, h, x, y)
              : terrain(w, h, x, y, n, g.seed)
          this.robots = {}
          this.sprite.setTexture('__WHITE')
          if (this.textures.exists('scene')) this.textures.remove('scene')
          const texture = this.textures.createCanvas('scene', w, h)!
          this.c = texture.getContext() as Ctx
          this.c.imageSmoothingEnabled = false
          this.scale.resize(w, h)
          this.sprite.setTexture('scene').setDisplaySize(w, h)
        }
        const c = this.c,
          r = brush(c),
          t = quiet ? 600 : time
        const changed = effect.id !== this.lastId
        if (changed) {
          this.lastId = effect.id
          this.pulse = time
        }
        const elapsed = effect.id ? time - this.pulse : 9999,
          impact = elapsed < 150 && ['mine', 'collect', 'build'].includes(effect.cmd)
        const batch = g.plant.history.at(-1)?.tick ?? 0
        if (batch !== this.lastBatch) {
          if (changed && batch === g.tick && effect.cmd !== 'rewind') this.batchAt = time
          this.lastBatch = batch
        }
        c.drawImage(this.bg.img, 0, 0)
        if (sky) {
          drawSky(c, g.sky, x, y, t, quiet ? 1 : 1 - Math.exp(-dt / 45), this.robots)
          return
        }
        if (foundry) {
          drawFoundry(c, g.yard, x, y, t, quiet ? 1 : 1 - Math.exp(-dt / 45), this.robots)
          return
        }
        live.current.trail?.forEach((idx) => {
          const a = x + 32 * (idx % n),
            b = y + 32 * Math.floor(idx / n)
          r('#0fae9e78', a + 1, b + 1, 31, 31)
          r('#bcffff', a + 2, b + 2, 4, 4)
        })
        if (!quiet) {
          if (live.current.quality === 'Full') wildlife(c, t, w, h, this.bg.radius)
          for (let i = 1; i < (live.current.quality === 'Full' ? 320 : 65); i++) {
            const a = (i * 47 + Math.floor(t / 350 + i)) % w,
              b = (i * 2137) % h
            const d = this.bg.radius(a, b)
            if (d > 1.18 && d < 3.6 && Math.sin(t / 490 + i * 79) > 0.23)
              r('#a2f9e394', a, b, Math.ceil(Math.sin(t / 490 + i * 79) * 5), 1)
          }
        }
        const f = quiet || !this.initPos ? 1 : 1 - Math.exp(-dt / 56)
        this.initPos = true
        this.px += (g.x * 32 - this.px) * f
        this.py += (g.y * 32 - this.py) * f
        const bx = x + Math.round(this.px),
          by = y + Math.round(this.py)
        r('#fff5ae50', bx + 1, by + 1, 31, 31)
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            const tile = at(g, i, j),
              k = tile.kind
            const here = i === g.x && j === g.y
            let a = x + i * 32 + 16,
              b = y + j * 32 + 26
            if (k === 'grass' && !tile.regrow) continue
            if (here && impact && !quiet) a += Math.round(Math.sin(t / 12) * 2)
            if (k === 'grass') {
              r('#734d30', a - 4, b - 4, 9, 5)
              r('#da9853', a - 4, b - 5, 9, 3)
              r('#ffd37c', a - 2, b - 4, 4)
              continue
            }
            c.save()
            if (here && k !== 'soil' && k !== 'seed') {
              c.globalAlpha = 0.9
              a += 8
              b -= 7
            }
            r('#3061315e', a - 10, b - 3, 22, 5)
            if (k === 'wood') tree(c, a, b, 0.94, 13 + i + j, i % 3)
            if (k === 'stone' || k === 'ore') rock(c, a, b, k === 'ore')
            if (['seed', 'soil', 'wheat'].includes(k)) {
              r('#89522c', a - 13, b - 20, 26, 21)
              for (let l = 0; l < 5; l++)
                r(tile.wet ? '#66432d' : '#c17a3a', a - 12, b - 19 + l * 4, 24, 3)
              if (k === 'wheat') wheat(c, a, b)
              if (k === 'seed')
                for (let m = 0; m < 4; m++) {
                  const u = a - 10 + (m % 2) * 16,
                    v = b - 4 - Math.floor(m / 2) * 10
                  const growth = (tile.growth || 0) * 2
                  r('#277337', u, v - growth, 4, 4 + growth)
                  r('#84cd3c', u - 1, v - 2 - growth, 3, 3 + growth / 2)
                  r('#bfec4e', u + 3, v - 1 - growth, 3, 3)
                }
            }
            if (['ruin', 'mill', 'furnace', 'home'].includes(k)) building(c, a, b, k, g.repaired, t)
            if (g.mods.includes('auto') && (k === 'mill' || k === 'furnace') && !g.plant[k]) {
              r('#263041', a - 6, b - 25, 12, 12)
              r('#ffbd50', a - 3, b - 23, 2, 8)
              r('#ffbd50', a + 1, b - 23, 2, 8)
            } else if (g.mods.includes('auto') && ['mill', 'furnace'].includes(k)) {
              r('#243b42', a - 11, b - 3, 22, 4)
              for (let q = 0; q < 6; q++)
                r(g.tick % 6 >= q ? '#69fff3' : '#287c7a', a - 10 + q * 3, b - 2, 2, 2)
              const glow = c.createRadialGradient(a, b - 8, 1, a, b - 8, 19)
              glow.addColorStop(0, '#ffcd655e')
              glow.addColorStop(1, '#ffb35200')
              c.fillStyle = glow
              c.fillRect(a - 19, b - 27, 38, 38)
            }
            if (g.mods.includes('rig') && i === 5 && j === 2) {
              r('#303540', a - 7, b - 28, 5, 19)
              r('#ffb431', a - 5, b - 26, 2, 15)
              r('#303540', a - 7, b - 28, 16, 5)
              r('#ffb431', a - 5, b - 27, 12, 2)
              r('#495567', a + 3, b - 24, 4, Math.round(11 + Math.sin(t / 150) * 3))
            }
            machine(c, g, a, b, k, t)
            c.restore()
          }
        if (live.current.assistance) waypoint(c, g, x, y, t)
        for (const dx of [0, 1])
          for (const dy of [0, 1]) {
            r('#fffca1', bx + dx * 25, by + dy * 31, 8, 2)
            r('#fffca1', bx + dx * 31, by + dy * 25, 2, 8)
          }
        const moving = Math.abs(this.px - g.x * 32) + Math.abs(this.py - g.y * 32) > 1
        r('#22503685', bx + 6, by + 23, 22, 5)
        bot(
          c,
          bx + 16,
          by + 28 + Math.sin(t / (moving ? 35 : 370)),
          Math.floor(t / 55),
          g.mods.includes('servo'),
          g.mods.includes('drill'),
          live.current.paint,
        )
        equipment(c, g, bx, by, t, moving, g.done && elapsed < 2200)
        const arrow = by - 11 + Math.round(Math.sin(t / 260) * 1.5)
        if (g.mission > 0 && !g.done) {
          for (let i = 0; i < 6; i++) r('#713e1c', bx + 11 + i, arrow - 1 + i, 11 - i * 2, 2)
          for (let i = 0; i < 5; i++)
            r(i === 0 ? '#fff389' : '#ffb927', bx + 12 + i, arrow + i, 9 - i * 2)
        }
        if (!quiet && changed && impact && shake) this.cameras.main.shake(90, 0.003)
        if (
          live.current.particles &&
          !quiet &&
          elapsed < 600 &&
          !['move', 'wait', 'rewind', 'project'].includes(effect.cmd)
        ) {
          for (let i = 0; i < 12; i++) {
            const a = i * 2.4,
              s = elapsed / 20
            r(
              i % 2 ? '#fff58b' : '#fff',
              bx + 16 + Math.cos(a) * (9 + s),
              by + 16 + Math.sin(a) * (11 + s) - s * 0.9,
              2,
              2,
            )
          }
        }
        if (live.current.particles && !quiet)
          for (let i = 0; i < 30; i++) {
            const a = (i * 971 + Math.floor(t / 90)) % w,
              b = (i * 151 + Math.sin(t / 850 + i) * 8) % h
            if (Math.sin(t / 500 + i) > 0.3) r('#fffdafa3', a, b, 2, 1)
          }
        if (weather(g) === 'rain') {
          r('#18507b45', 0, 0, w, h)
          for (let i = 0; i < 135; i++)
            r('#ddf7ff8a', (i * 73 + Math.floor(t / 42)) % w, (i * 227 + Math.floor(t / 10)) % h, 1, 4)
        }
        const dusk = Math.max(0, -Math.cos((g.tick * Math.PI) / 30))
        c.globalAlpha = dusk * 0.32
        r('#27357f', 0, 0, w, h)
        c.globalAlpha = 1
        batchBurst(c, g, x, y, time - this.batchAt, quiet || !live.current.particles)
        const first = !g.mode && g.mission === 0
        const crop = at(g)
        const about =
          effect.cmd === 'rewind' && elapsed < 1250
            ? 'Back in position!'
            : first && g.done
              ? 'My wheels work!'
              : first && g.tick === 0
                ? live.current.callSign + ' · Can you hear me?'
                : g.mission === 1 && !g.done && crop.kind === 'wood'
                  ? 'Pine underfoot!'
                  : g.mission === 1 && g.done && elapsed < 1900 && effect.cmd === 'collect'
                    ? '+4 wood · New treads?'
                    : g.mission === 2 && g.done && elapsed < 1900
                      ? 'First rock cracked!'
                      : g.mission === 11 && g.done && elapsed < 2000
                        ? 'A signal! We’re not alone.'
                        : elapsed < 1100 && effect.cmd === 'upgrade'
                          ? effect.msg
                          : elapsed < 850 && !['move', 'wait', 'project'].includes(effect.cmd)
                            ? effect.msg.split(' · ')[0].slice(0, 21)
                            : crop.kind === 'seed' && !g.mods.includes('farm')
                              ? crop.wet
                                ? 3 - (crop.growth || 0) + ' ticks to harvest'
                                : 'Soil is dry'
                              : ''
        if (about)
          speech(
            c,
            bx + 16,
            by < top / scale + 36 ? by + 51 : by - 15,
            about,
            w,
            g.done ? '#ffbd60' : undefined,
          )
      }
    }
    const engine = new Phaser.Game({
      type: Phaser.CANVAS,
      width: 320,
      height: 320,
      parent,
      scene: Island,
      backgroundColor: '#145879',
      pixelArt: true,
      banner: false,
      audio: { noAudio: true },
      fps: { target: props.fps, forceSetTimeOut: props.fps !== 60, limit: props.fps === 60 ? 60 : 0 },
      input: { mouse: false, touch: false, keyboard: false },
    })
    const click = (ev: MouseEvent) => {
      if (!local) return
      const box = parent.getBoundingClientRect()
      const a = Math.floor((((ev.clientX - box.left) * local.w) / box.width - local.x) / 32)
      const b = Math.floor((((ev.clientY - box.top) * local.h) / box.height - local.y) / 32)
      if (
        Math.min(a, b) >= 0 &&
        (live.current.sky
          ? a < 11 && b < 7
          : live.current.foundry
            ? a < WIDTH && b < HEIGHT
            : Math.max(a, b) < live.current.game.size)
      )
        live.current.select(a, b)
    }
    parent.addEventListener('click', click)
    return () => {
      engine.destroy(true)
      parent.removeEventListener('click', click)
    }
  }, [props.fps])
  const [cursor, point] = useState([0, 0])
  const [focus, show] = useState(false)
  const columns = props.sky ? 11 : props.foundry ? WIDTH : props.game.size
  const rows = props.sky ? 7 : props.foundry ? HEIGHT : props.game.size
  const cx = Math.min(cursor[0], columns - 1),
    cy = Math.min(cursor[1], rows - 1)
  return (
    <>
      <div
        className="world"
        tabIndex={0}
        role="group"
        onFocus={(e) => show(e.currentTarget.matches(':focus-visible'))}
        onBlur={() => show(false)}
        onKeyDown={(e) => {
          if (e.key.startsWith('Arrow')) {
            e.preventDefault()
            show(true)
            point([
              Math.max(
                0,
                Math.min(
                  columns - 1,
                  cx + Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
                ),
              ),
              Math.max(
                0,
                Math.min(rows - 1, cy + Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')),
              ),
            ])
          }
          if (e.key === 'Enter') props.select(cx, cy)
        }}
        ref={ref}
        aria-label={
          props.sky
            ? 'Skyworks. Click a pad or flight tile to inspect it.'
            : props.foundry
              ? 'Foundry floor. Click a tile to inspect it.'
              : "Pip's island. Click a tile to inspect it."
        }
      />
      {focus && (
        <div
          role="status"
          style={{
            position: 'absolute',
            top: 82,
            left: 18,
            padding: 9,
            borderRadius: 6,
            background: '#101622',
          }}
        >
          Arrows · {cx}, {cy} · Enter to inspect
        </div>
      )}
    </>
  )
}
