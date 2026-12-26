import { act, sensors, type Game } from './sim'
import { projects } from './projects'
export type Trace = { line: number; stack: string[]; values: Record<string, string> }
export type Status = 'loading' | 'ready' | 'running' | 'paused' | 'failed'
export type Tone = 'ok' | 'error' | 'info' | 'plain' | 'warn'
export const tips: Record<string, string> = {
  SyntaxError: 'Check for matching quotes and parentheses. A loop, if or def header needs a colon.',
  IndentationError: 'Indent the lines inside a loop, function or if block by four spaces.',
  NameError:
    'Python needs a known name. Check spelling, capitalization and quotes around text like "east".',
  TypeError: 'Check the inputs. move needs one direction in quotes, while mine() takes no inputs.',
  ValueError: 'The type fits but the value does not. Print the value before using it.',
  IndexError: 'Indexes start at 0. Print len(your_list) and subtract 1 to find the last index.',
  KeyError: 'That key is missing. Print the dictionary keys with .keys() before looking it up.',
  ZeroDivisionError: 'Check the divisor before dividing. Use if divisor != 0 to skip zero.',
  RecursionError: 'Add a stopping condition before the function calls itself again.',
  ImportError: 'This local interpreter includes the core Python library. Check the module name.',
  ModuleNotFoundError: 'Check spelling. NumPy, Pandas, Matplotlib and SQLite are bundled locally.',
}
type Hooks = {
  state: (s: Status) => void
  log: (s: string, t?: Tone) => void
  trace: (t: Trace) => void
  action: (cmd: string, msg: string) => void
  game: () => Game
  speed: () => number
  finish: (error?: string, line?: number, success?: boolean) => void
  checked: (file: string, passed: number) => void
  input: (prompt: string) => void
  passed: (file: string, code: string) => void
  plot: (png: string) => void
}
export class Engine {
  status: Status = 'loading'
  private worker?: Worker
  private gate!: Int32Array
  private bytes!: Uint8Array
  private timer = 0
  private watchdog = 0
  private pending?: () => void
  private stepping = false
  private actions = 0
  private lines = 0
  private scanned = 0
  private repeat = false
  private cycle = 0
  private waits = 0
  private science = false
  private startingScript = false
  private script = { code: '', name: '', checks: '' }
  private readonly hooks: Hooks
  constructor(hooks: Hooks) {
    this.hooks = hooks
    this.boot()
  }
  private set(s: Status) {
    this.status = s
    this.hooks.state(s)
  }
  boot(science = false) {
    this.destroy()
    this.science = science
    this.startingScript = science
    if (!crossOriginIsolated) {
      this.fail('Open on localhost with cross-origin isolation enabled.')
      return
    }
    this.set(science ? 'running' : 'loading')
    const buffer = new SharedArrayBuffer(65536)
    this.gate = new Int32Array(buffer, 0, 2)
    this.bytes = new Uint8Array(buffer, 8)
    const w = (this.worker = new Worker('/runtime.js'))
    w.onmessage = ({ data }) => {
      if (this.worker === w) this.receive(data.type, data.payload)
    }
    w.onerror = (e) => this.fail(e.message || 'Python worker unavailable.')
    this.watchdog = window.setTimeout(
      () => this.fail('Interpreter failed to load. Reload to retry.'),
      45000,
    )
    w.postMessage({ init: buffer, science })
  }
  private fail(message: string) {
    this.destroy()
    this.hooks.log(message, 'error')
    this.set('failed')
  }
  destroy() {
    this.worker?.terminate()
    this.worker = undefined
    clearTimeout(this.watchdog)
    clearTimeout(this.timer)
    this.pending = undefined
  }
  run(code: string, name: string, step = false, repeat = false) {
    if (this.status !== 'ready' || !code.trim()) return
    if (code.length > 30000) {
      this.hooks.log('Limit this file to 30,000 characters.', 'warn')
      return
    }
    this.set('running')
    this.stepping = step
    const project = projects.find((p) => p.name === name)
    this.script = { code, name, checks: project ? JSON.stringify(project) : '' }
    this.repeat = repeat && !project
    this.actions = this.lines = this.scanned = this.cycle = 0
    this.waits = 0
    this.hooks.log('Running ' + name + '…', 'info')
    if (!this.science && /\b(numpy|pandas|matplotlib)\b/.test(code)) {
      this.hooks.log('Loading local science libraries…', 'info')
      this.boot(true)
      return
    }
    this.arm()
    this.worker!.postMessage(this.script)
  }
  private arm() {
    clearTimeout(this.watchdog)
    this.watchdog = window.setTimeout(
      () => this.stop('Time limit reached. Check for a loop that never stops.'),
      4000,
    )
  }
  stop(message = 'Program stopped.') {
    this.hooks.log(message, 'warn')
    this.hooks.finish()
    this.boot()
  }
  pause() {
    if (this.status === 'running') this.set('paused')
  }
  answer(value: string) {
    this.reply(value.slice(0, 1000))
  }
  resume(step = false) {
    if (this.status !== 'paused') return
    this.stepping = step
    this.set('running')
    const next = this.pending
    this.pending = undefined
    next?.()
  }
  private reply(answer: unknown, delay = 0) {
    const wake = () => {
      if (this.status === 'paused') {
        this.pending = wake
        return
      }
      const bytes = new TextEncoder().encode(JSON.stringify(answer))
      this.bytes.set(bytes)
      this.gate[1] = bytes.length
      this.arm()
      Atomics.store(this.gate, 0, 1)
      Atomics.notify(this.gate, 0)
    }
    if (delay) this.timer = window.setTimeout(wake, delay)
    else wake()
  }
  private receive(type: string, payload: any) {
    if (type === 'plot') {
      if (typeof payload === 'string' && payload.length < 3000000 && payload.startsWith('iVBOR'))
        this.hooks.plot(payload)
      return
    }
    if (type === 'out') {
      this.hooks.log(String(payload))
      return
    }
    clearTimeout(this.watchdog)
    if (type === 'ready') {
      if (this.startingScript) {
        this.startingScript = false
        this.arm()
        this.worker!.postMessage(this.script)
        return
      }
      this.set('ready')
      return
    }
    if (type === 'input') {
      this.hooks.input(String(payload))
      return
    }
    if (type === 'fatal') {
      this.fail(String(payload).slice(0, 300))
      return
    }
    if (type === 'end') {
      if (payload) {
        const [name, reason, line] = payload
        this.hooks.log('Line ' + line + ' · ' + name + ' — ' + reason, 'error')
        if (tips[name]) this.hooks.log(tips[name], 'warn')
        this.hooks.finish(name, line)
      } else {
        if (this.script.checks) this.hooks.passed(this.script.name, this.script.code)
        else
          this.hooks.log(
            'Finished · ' + this.actions + ' actions · ' + this.lines + ' lines executed',
            'ok',
          )
        if (this.repeat && this.actions) {
          const restart = () => {
            if (this.status === 'paused') {
              this.pending = restart
              return
            }
            this.hooks.log('Routine · cycle ' + (++this.cycle + 1), 'info')
            this.actions = this.lines = this.scanned = 0
            this.arm()
            this.worker!.postMessage(this.script)
          }
          this.timer = window.setTimeout(restart, 700 / this.hooks.speed())
          return
        }
        if (this.repeat) this.hooks.log('Routine ended because this cycle had no robot actions.', 'warn')
        this.hooks.finish(undefined, undefined, true)
      }
      this.set('ready')
      return
    }
    try {
      const decoded = JSON.parse(payload)
      if (type === 'checked' && this.script.checks && Number.isInteger(decoded)) {
        this.hooks.checked(this.script.name, decoded)
        this.reply(null)
        return
      }
      if (type === 'line') {
        if (++this.lines > 5000) {
          this.stop('5,000 line limit. Check your loop condition or split the work.')
          return
        }
        const [line, stack, values] = decoded
        if (this.stepping || this.lines < 200 || this.lines % 50 === 0 || this.status === 'paused')
          this.hooks.trace({ line, stack, values })
        if (this.stepping) this.pause()
        this.reply(null)
        return
      }
      if (type !== 'call' || !Array.isArray(decoded)) throw Error('Invalid command')
      const [cmd, arg = ''] = decoded
      if (typeof cmd !== 'string' || typeof arg !== 'string') throw Error('Expected a text argument.')
      const g = this.hooks.game()
      if (Object.hasOwn(sensors, cmd)) {
        const value = sensors[cmd](g, arg)
        if (this.scanned++ < 6) this.hooks.log(cmd + ' → ' + JSON.stringify(value).slice(0, 95), 'info')
        this.reply({ value })
        return
      }
      if (++this.actions > 500) {
        this.stop('500 action limit. Run a smaller batch.')
        return
      }
      const { msg, result } = act(g, cmd, arg)
      this.hooks.action(cmd, msg)
      this.waits = cmd === 'wait' ? this.waits + 1 : 0
      const duration =
        this.waits > 2 && !this.stepping ? 125 : cmd === 'move' && g.mods.includes('servo') ? 225 : 450
      this.reply({ value: result }, duration / this.hooks.speed())
    } catch (e) {
      this.reply({ error: (e as Error).message })
    }
  }
}
