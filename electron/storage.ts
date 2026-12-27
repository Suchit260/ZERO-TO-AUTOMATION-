import { mkdirSync, existsSync, readFileSync } from 'node:fs'
import { open, rename, unlink, readFile, appendFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID, createHash } from 'node:crypto'

export const folders = [
  'Saves',
  'Scripts',
  'Settings',
  'Backups',
  'Screenshots',
  'Projects',
  'Logs',
] as const
export async function atomic(file: string, data: string | Buffer) {
  const tmp = file + '.' + randomUUID() + '.tmp'
  const h = await open(tmp, 'wx', 0o600)
  try {
    try {
      await h.writeFile(data)
      await h.sync()
    } finally {
      await h.close()
    }
    await rename(tmp, file)
  } catch (e) {
    await unlink(tmp).catch(() => {})
    throw e
  }
}
function checksum(text: string) {
  return createHash('sha256').update(text).digest('hex')
}
export function validateGame(data: string, slot: number) {
  if (typeof data !== 'string' || data.length > 8000000) throw Error('Save too large')
  const g = JSON.parse(data)
  const modes = [
    '',
    'Sandbox',
    'Endless automation',
    'Puzzle',
    'Optimization',
    'Debugging',
    'Creative',
    'Quick play',
    'Boss trials',
  ]
  if (
    !g ||
    g.version !== 1 ||
    g.mode !== modes[Math.floor((slot - 1) / 3)] ||
    !Number.isInteger(g.mission) ||
    g.mission < 0 ||
    g.mission > 150 ||
    !Array.isArray(g.tiles) ||
    ![5, 7].includes(g.size) ||
    g.tiles.length !== g.size ** 2 ||
    !Array.isArray(g.programs) ||
    !g.programs[g.active] ||
    !g.programs.every((p: any) => typeof p?.code === 'string' && /^[a-z0-9_]+\.py$/.test(p?.name)) ||
    !g.space ||
    !g.bag ||
    !g.yard ||
    !g.sky
  )
    throw Error('Invalid game data')
}
function key(slot: number) {
  if (!Number.isInteger(slot) || slot < 1 || slot > 27) throw Error('Invalid slot')
  return 'slot-' + slot
}
function unpack(raw: string, slot: number) {
  const o = JSON.parse(raw)
  if (Number.isInteger(o?.format) && o.format > 1)
    throw new RangeError('This save requires a newer version')
  if (o?.format !== 1 || o.slot !== slot || typeof o.json !== 'string' || checksum(o.json) !== o.digest)
    throw Error('Invalid save')
  validateGame(o.json, slot)
  return o.json as string
}
export class Storage {
  private tail = Promise.resolve()
  private stamps = new Map<number, number>()
  private blocked = new Set<number>()
  private recovered = new Set<number>()
  constructor(readonly root: string) {
    for (const dir of folders) mkdirSync(join(root, dir), { recursive: true })
  }
  log(message: string) {
    void appendFile(
      join(this.root, 'Logs', 'desktop.log'),
      new Date().toISOString() + ' ' + message.slice(0, 300) + '\n',
    ).catch(() => {})
  }
  file(slot: number) {
    return join(this.root, 'Saves', key(slot) + '.json')
  }
  backup(slot: number, i: number) {
    return join(this.root, 'Backups', key(slot) + '-' + i + '.json')
  }
  private enqueue<T>(work: () => Promise<T>) {
    const run = this.tail.then(work)
    this.tail = run.then(
      () => {},
      () => {},
    )
    return run
  }
  flush() {
    return this.tail
  }
  read(slot: number) {
    return this.enqueue(async () => {
      let found = false
      for (const file of [
        this.file(slot),
        ...Array.from({ length: 5 }, (_, i) => this.backup(slot, i)),
      ]) {
        let raw: string
        try {
          raw = await readFile(file, 'utf8')
        } catch (e: any) {
          if (e.code === 'ENOENT') continue
          throw e
        }
        found = true
        try {
          const json = unpack(raw, slot)
          if (file !== this.file(slot)) {
            this.recovered.add(slot)
            this.log('Recovered ' + key(slot) + ' from a verified backup')
          }
          return { json, recovered: this.recovered.has(slot) }
        } catch (e) {
          if (e instanceof RangeError) {
            this.blocked.add(slot)
            throw e
          }
        }
      }
      if (found) {
        this.blocked.add(slot)
        throw Error('No valid backup. Existing files are protected.')
      }
      return null
    })
  }
  write(slot: number, json: string, replace = false) {
    const file = this.file(slot)
    validateGame(json, slot)
    return this.enqueue(async () => {
      if (this.blocked.has(slot)) throw Error('Slot protected')
      const raw = JSON.stringify({ format: 1, slot, json, digest: checksum(json) })
      let old = ''
      try {
        old = await readFile(file, 'utf8')
      } catch (e: any) {
        if (e.code !== 'ENOENT') throw e
      }
      if (old === raw) return
      if (old) {
        try {
          const previous = JSON.parse(unpack(old, slot)),
            next = JSON.parse(json)
          if (
            replace ||
            Date.now() - (this.stamps.get(slot) || 0) > 60000 ||
            next.tick < previous.tick ||
            next.mission !== previous.mission ||
            next.seed !== previous.seed
          ) {
            for (let i = 4; i > 0; i--) {
              const prev = this.backup(slot, i - 1)
              if (existsSync(prev)) await atomic(this.backup(slot, i), await readFile(prev))
            }
            await atomic(this.backup(slot, 0), old)
            this.stamps.set(slot, Date.now())
          }
        } catch (e) {
          if (!this.recovered.has(slot) || e instanceof RangeError) throw e
          await atomic(join(this.root, 'Backups', key(slot) + '-damaged-' + Date.now() + '.json'), old)
        }
      } else if (!existsSync(this.backup(slot, 0))) await atomic(this.backup(slot, 0), raw)
      await atomic(file, raw)
      this.recovered.delete(slot)
    })
  }
  readSettings() {
    try {
      return readFileSync(join(this.root, 'Settings', 'preferences.json'), 'utf8')
    } catch {
      return '{}'
    }
  }
  settings(raw: string) {
    if (typeof raw !== 'string' || raw.length > 16000 || !JSON.parse(raw)?.prefs)
      throw Error('Invalid settings')
    return this.enqueue(() => atomic(join(this.root, 'Settings', 'preferences.json'), raw))
  }
}
