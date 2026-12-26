import { fresh, upgrades, stock, newPlant, type Game } from './sim'
import { lessons } from './campaign'
import { freshYard, validateYard } from './yard'
import { freshSky, validateSky } from './sky'
import { newSpace, validateSpace } from './space'
import { desktop, markRecovery } from './desktop'
function migrate(g: Game) {
  g.mode ??= ''
  g.round ??= 0
  g.attempts ??= {}
  g.review ??= {}
  g.portfolio ??= {}
  g.records ??= {}
  g.plant ??= newPlant()
  g.yard ??= freshYard()
  g.space ??= newSpace()
  g.space.disruption ??= 0
  if (!g.sky) {
    g.sky = freshSky()
    g.sky.rotor = g.sky.imported = g.yard.delivered
  }
  return g
}
const db = desktop
  ? undefined
  : new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('zero-to-automation', 1)
      req.onupgradeneeded = () => req.result.createObjectStore('campaigns')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
export async function save(slot: number, g: Game, replace = false) {
  if (desktop) return desktop.save(slot, JSON.stringify(g), replace)
  const store = (await db!).transaction('campaigns', 'readwrite')
  store.objectStore('campaigns').put(g, slot)
  return new Promise<void>((resolve, reject) => {
    store.oncomplete = () => resolve()
    store.onabort = () => reject(store.error)
  })
}
export async function load(slot: number) {
  if (desktop) {
    const data = await desktop.load(slot)
    if (!data) return undefined
    if (data.recovered) markRecovery()
    return migrate(JSON.parse(data.json))
  }
  const req = (await db!).transaction('campaigns').objectStore('campaigns').get(slot)
  return new Promise<Game | undefined>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result ? migrate(req.result) : undefined)
    req.onerror = () => reject(req.error)
  })
}
export function parseSave(raw: string): Game {
  if (raw.length > 8000000) throw Error()
  const g = JSON.parse(raw)
  migrate(g)
  validateYard(g.yard)
  validateSky(g.sky)
  validateSpace(g.space, g.mission, g.seed)
  const natural = (v: unknown) => Number.isSafeInteger(v) && Number(v) >= 0
  const kinds = [
    'wood',
    'stone',
    'wheat',
    'ore',
    'soil',
    'seed',
    'grass',
    'ruin',
    'home',
    'furnace',
    'mill',
  ]
  if (
    !g ||
    g.version !== 1 ||
    ![5, 7].includes(g.size) ||
    ![g.plant.mill, g.plant.furnace].every((v) => typeof v === 'boolean') ||
    !natural(g.plant.streak) ||
    !Array.isArray(g.plant.history) ||
    g.plant.history.length > 12 ||
    !g.plant.history.every(
      (r: any) =>
        [r.tick, r.ore, r.grain, r.bread, r.plate].every(natural) &&
        (r.plots === undefined ||
          (Array.isArray(r.plots) && r.plots.length <= 49 && r.plots.every(natural))),
    ) ||
    !Array.isArray(g.tiles) ||
    g.tiles.length !== g.size ** 2 ||
    !g.tiles.every(
      (t: any) => kinds.includes(t?.kind) && natural(t.regrow ?? 0) && natural(t.growth ?? 0),
    ) ||
    ![g.x, g.y].every((v) => Number.isInteger(v) && v >= 0 && v < g.size) ||
    !Array.isArray(g.programs) ||
    !natural(g.active) ||
    !g.programs[g.active] ||
    !g.programs.every(
      (s: any) =>
        typeof s?.name === 'string' && /^[a-z0-9_]+\.py$/.test(s.name) && typeof s?.code === 'string',
    ) ||
    !Object.entries(fresh()).every(
      ([k, v]) => g[k] != null && typeof g[k] === typeof v && Array.isArray(g[k]) === Array.isArray(v),
    ) ||
    g.mode !== '' ||
    !natural(g.round) ||
    !Object.values(g.attempts).every(natural) ||
    !Object.values(g.review).every((entry: any) => natural(entry.score) && natural(entry.next)) ||
    !natural(g.mission) ||
    g.mission > lessons.length ||
    (g.mission === lessons.length && g.done) ||
    ![g.bag, g.total].every((b) => Object.keys(stock()).every((k) => natural(b[k]))) ||
    ![g.records, g.hints, g.counts, g.errors, g.best].every((b) => Object.values(b).every(natural)) ||
    !Object.values(g.portfolio).every((s) => typeof s === 'string') ||
    !g.mods.every((id: unknown) => upgrades.some((u) => id === u.id)) ||
    !g.built.every((k: string) => kinds.includes(k)) ||
    ![g.energy, g.xp, g.tick, g.snapshot].every(natural)
  )
    throw Error()
  return g
}
export function download(name: string, text: string, project = true) {
  if (desktop) {
    void desktop
      .export(name, text, project)
      .catch(() => alert('Export failed. Check the file name and destination.'))
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
let audio: AudioContext | undefined
export function sound(key: string, volume: number) {
  if (!volume) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
  const a = audio,
    now = a.currentTime
  const notes: Record<string, number[]> = {
    move: [180, 240],
    mine: [92, 57, 460],
    water: [580, 670],
    collect: [310, 470],
    win: [520, 660, 784, 1046],
    upgrade: [330, 500, 840],
    batch: [620, 925],
    error: [150, 90],
    run: [400, 520],
  }
  ;(notes[key] || [325, 475]).forEach((freq, i) => {
    const o = a.createOscillator(),
      g = a.createGain(),
      t = now + i * (key === 'win' ? 0.085 : 0.052)
    o.type = key === 'mine' ? 'square' : 'triangle'
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(freq * (key === 'move' ? 0.65 : 1.05), t + 0.08)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime((key === 'mine' ? 0.035 : 0.14) * volume, t + 0.009)
    g.gain.exponentialRampToValueAtTime(0.0001, t + (key === 'win' ? 0.36 : 0.135))
    o.connect(g)
    g.connect(a.destination)
    o.start(t)
    o.stop(t + 0.4)
  })
}
