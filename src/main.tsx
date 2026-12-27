import { useState, useEffect, useRef, useReducer, type ReactNode } from 'react'
import { desktop, desktopDefaults, restoreDesktop, updateInfo, recovered, ocean } from './desktop'
import { DesktopSettings } from './DesktopOptions'
import { DesktopDownloads } from './DesktopDownloads'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  Undo2,
  Trophy,
  BookOpen,
  Check,
  ChevronDown,
  Download,
  FastForward,
  Flag,
  FolderOpen,
  Repeat2,
  Lightbulb,
  MapPin,
  Maximize2,
  Menu,
  Minimize2,
  Minus,
  NotebookPen,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Settings2,
  SkipForward,
  Square,
  Sun,
  CloudRain,
  Moon,
  Terminal,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
  Backpack,
  Scan,
  Bug,
  Expand,
  ChevronsUp,
  Save,
} from 'lucide-react'
import {
  type Game,
  type Item,
  type Mod,
  upgrades,
  canPay,
  capacity,
  weather,
  at,
  fresh,
  buy,
  prerequisite,
} from './sim'
import { advance, api, evaluate, lessons, describe } from './campaign'
import { Engine, type Status, type Trace, type Tone } from './engine'
import { load, save, parseSave, download, sound } from './store'
import { projects, starter } from './projects'
import { assignments, centerStart, chapter } from './operations'
import { Center } from './Center'
import { Orbit, SpaceManual } from './Orbit'
import { spaceStart, fieldStart, tradeStart, finale, prepareField } from './space'
import { families, resetBoard, cleared, worlds } from './frontier'
import { orbitAPI } from './spaceLessons'
import {
  modeView,
  modeLesson,
  modes,
  saveKey,
  morePractice,
  bossProjects,
  bosses,
  modeGame,
} from './modes'
import { Modes } from './ModePicker'
import { Mastery, due, badges } from './Mastery'
import { Research, Batches } from './Research'
import { FactoryHUD, FactoryStatus, Report, YardTile } from './Foundry'
import Editor from './Editor'
import { SearchLab } from './SearchLab'
import World from './World'
import { SkyHUD, SkyStatus, SkyTile, SkyReport, FlightLab } from './Skyworks'
import { skyAPI } from './skyLessons'
import { Pixel, Brand } from './Brand'
import '@fontsource/space-grotesk/latin-500.css'
import '@fontsource/space-grotesk/latin-600.css'
import '@fontsource/space-grotesk/latin-700.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-600.css'
import './styles.css'
import './pace.css'
import {
  canChain,
  cycleInfo,
  fieldWin,
  horizon,
  kit,
  medals,
  objective,
  retryWorld,
  victory,
  replayIndex,
} from './pace'

const pad = (v: number) => String(v).padStart(2, '0')
const fieldFiles = ['survey', 'ice', 'circuit', 'crane', 'tanks']
const defaults = {
  ...desktopDefaults,
  volume: 0.55,
  muted: false,
  quiet: matchMedia('(prefers-reduced-motion: reduce)').matches,
  shake: true,
  suggest: true,
  font: 16,
  reminder: false,
  contrast: false,
  callSign: 'Pip',
  music: 0.25,
  runKey: 'F5',
  stepKey: desktop ? 'F10' : 'F8',
  paint: '#ff9026',
}
type Panel =
  | 'Download desktop game'
  | 'Offline handbook'
  | 'Main Menu'
  | 'Settings'
  | 'Foundry report'
  | 'Skyworks report'
  | 'Flight lab'
  | 'Python chart'
  | 'Space manual'
  | 'Game modes'
  | 'Mastery'
  | 'Route lab'
  | 'Inventory'
  | 'Upgrades'
  | 'Field Guide'
  | 'Mission Log'
  | 'Mission Help'
  | 'Inspect Tile'
  | 'Island map'
  | 'Save Files'
  | 'Python Projects'
  | 'Island Survey'
type Log = [string, Tone]
const initial: Log[] = [
  ['Pip connected. Systems online.', 'ok'],
  ['Pip › We survived the crash! Press Run Code to move me.', 'plain'],
]
function Btn({
  title,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { title: string }) {
  return (
    <button title={title} aria-label={title} {...props}>
      {children}
    </button>
  )
}
function PythonIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" aria-label="Python">
      <path fill="#68adf3" d="M6 6V4Q6 1 12 1T18 4V9Q18 12 15 12H9Q5 12 5 16V18H4Q1 18 1 12T4 7H12V6Z" />
      <path
        fill="#ffda5e"
        transform="rotate(180 12 12)"
        d="M6 6V4Q6 1 12 1T18 4V9Q18 12 15 12H9Q5 12 5 16V18H4Q1 18 1 12T4 7H12V6Z"
      />
      <circle cx="9" cy="3.6" r="1" fill="#111" />
      <circle cx="15" cy="20.4" r="1" fill="#111" />
    </svg>
  )
}
let firstSlot = Number(localStorage.pipSlot) || 1
function App({ start }: { start: Game }) {
  const game = useRef(start),
    g = game.current
  const [, redraw] = useReducer((i) => i + 1, 0)
  const [slot, setSlot] = useState(firstSlot)
  const [savedModes, setSavedModes] = useState<number[]>([])
  const [wins, setWins] = useState<number[]>([])
  const [session, setSession] = useState(0)
  const [slots, setSlots] = useState<(Game | undefined)[]>([])
  const [prefs, setPrefs] = useState<typeof defaults>(() => ({
    ...defaults,
    ...JSON.parse(localStorage.pipSettings || '{}'),
    ...(!desktop ? { execution: 1 } : {}),
  }))
  const [panel, setPanel] = useState<Panel | null>(null),
    [note, setNote] = useState(''),
    [query, setQuery] = useState('')
  const [tile, setTile] = useState([0, 0])
  const pilot = prefs.callSign.trim() || 'Pip'
  const [logs, logChange] = useState<Log[]>(() => {
    const greeting: Log[] = start.tick ? [initial[0], ['Welcome back, engineer.', 'plain']] : initial
    return greeting.map(([msg, t]) => [msg.replace('Pip', () => pilot), t])
  })
  const trail = useRef(new Set<number>())
  const moves = useRef(0)
  const [foundry, setFoundry] = useState(modeView(start).foundry)
  const [skyView, setSkyView] = useState(modeView(start).sky)
  const [orbit, setOrbit] = useState(modeView(start).orbit)
  const skyReport = () => setPanel('Skyworks report')
  const report = () => setPanel('Foundry report')
  const [survey, setSurvey] = useState(false)
  const [trace, setTrace] = useState<Trace>()
  const history = useRef<(Trace & { tick: number; x: number; y: number })[]>([])
  const [past, setPast] = useState(-1)
  const [repeat, setRepeat] = useState(false)
  const [prompt, setPrompt] = useState<string | null>(null)
  const frame = past < 0 ? undefined : history.current[past]
  const debug = frame || trace
  const [bad, setBad] = useState(0)
  const [status, setStatus] = useState<Status>('loading')
  const [plot, setPlot] = useState('')
  const music = useRef<HTMLAudioElement>(null)
  const [track, setTrack] = useState('')
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (music.current) {
      music.current.volume = prefs.music * prefs.master
      music.current.muted = prefs.muted
    }
  }, [prefs.music, prefs.muted, prefs.master])
  const [update, setUpdate] = useState(updateInfo)
  const [handbook, setHandbook] = useState('')
  const [banner, setBanner] = useState('')
  useEffect(() => {
    if (!banner) return
    const id = setTimeout(() => setBanner(''), 3800)
    return () => clearTimeout(id)
  }, [banner])
  useEffect(() => {
    if (!desktop || prefs.muted || !prefs.ambient || !prefs.master) return
    const waves = ocean()
    waves.level(prefs.ambient * prefs.master)
    return () => waves.stop()
  }, [prefs.ambient, prefs.master, prefs.muted])
  useEffect(
    () => () => {
      if (track) URL.revokeObjectURL(track)
    },
    [track],
  )
  const [showSite, setShowSite] = useState(false)
  const [pos, setPos] = useState({ lineNumber: 1, column: 1 })
  const [tab, setTab] = useState('Terminal'),
    [shrink, fold] = useState(false)
  const speed = prefs.execution
  const [minimized, setMinimized] = useState(false)
  const menuPaused = useRef(false)
  const [zoom, setZoom] = useState(1)
  const [effect, setEffect] = useState({ id: 0, cmd: '', msg: '' })
  const checkpoint = useRef<Game | null>(null)
  const [chain, showChain] = useState(false)
  const series = useRef(false)
  function setChain(on: boolean) {
    series.current = on
    showChain(on)
  }
  const [reportCard, setReportCard] = useState<{ file: string; passed: number; failed: boolean }>()
  const [newKit, setNewKit] = useState<Mod>()
  const [savedProject, setSavedProject] = useState('')
  const [recovery, setRecovery] = useState('')
  const waitCount = useRef(0)
  const [full, setFull] = useState<'world' | 'code' | ''>('')
  const [split, setSplit] = useState(55)
  const [confirm, setConfirm] = useState(false)
  const engine = useRef<Engine | null>(null),
    output = useRef<HTMLDivElement>(null)
  const busy = status === 'running' || status === 'paused'
  const program = g.programs[g.active],
    mission = g.mode ? modeLesson(g) : lessons[g.mission]
  const project = projects.find((p) => p.name === program.name)
  const bossFile =
    g.mode === 'Boss trials' ? bossProjects[g.round]?.find((n) => !g.portfolio[n]) : undefined
  const cycle = cycleInfo(g)
  const replay = replayIndex(g)
  const replayWon = replay !== null && !!g.space.board && cleared(g.space.board)
  const undo = checkpoint.current
  const canUndo =
    !busy &&
    status === 'ready' &&
    undo &&
    undo.tick !== g.tick &&
    undo.xp === g.xp &&
    undo.mission === g.mission
  const assignment = assignments[g.mission - centerStart]
  const lab = assignment && chapter(assignment)
  const level = 1 + Math.floor(g.xp / 150)
  const muted = prefs.muted ? 0 : prefs.volume * prefs.master
  const live = useRef({ muted, slot, speed })
  live.current = { muted, slot, speed }
  const savedTimer = useRef(0)
  const autoInterval = useRef(prefs.interval)
  autoInterval.current = prefs.interval
  const switching = useRef(false)
  function persist() {
    if (switching.current) return
    clearTimeout(savedTimer.current)
    savedTimer.current = 0
    void save(saveKey(live.current.slot, game.current), game.current).catch(() =>
      log('Save failed. Export your progress from the menu.', 'error'),
    )
  }
  function schedule() {
    if (desktop && savedTimer.current) return
    clearTimeout(savedTimer.current)
    savedTimer.current = window.setTimeout(persist, desktop ? autoInterval.current * 1000 : 250)
  }
  function log(s: string, t: Tone = 'plain') {
    logChange((l) => [...l.slice(-179), [s, t]])
  }
  function rewind() {
    if (!canUndo || !undo) return
    game.current = retryWorld(undo, g)
    checkpoint.current = null
    setChain(false)
    history.current = []
    setTrace(undefined)
    setPast(-1)
    setBad(0)
    trail.current.clear()
    setRecovery('')
    setEffect((old) => ({ id: old.id + 1, cmd: 'rewind', msg: 'Rewound' }))
    log('Back at tick ' + undo.tick + '. Your edits are intact.', 'ok')
    persist()
    redraw()
  }
  function feedback(cmd: string, msg: string) {
    if (cmd === 'move' && trail.current.size) {
      const world = game.current
      moves.current++
      trail.current.add(world.y * world.size + world.x)
      if (trail.current.size === world.size ** 2) {
        const last = world.records[world.size] || Infinity
        world.records[world.size] = Math.min(last, moves.current)
        log(
          'Full survey! ' +
            moves.current +
            ' moves · best ' +
            world.records[world.size] +
            '. Minimum possible from a corner: ' +
            (world.size ** 2 - 1) +
            '.',
          'ok',
        )
        trail.current.clear()
        setSurvey(false)
        sound('win', live.current.muted)
      }
    }
    if (cmd === 'ship') {
      setFoundry(true)
      setSurvey(false)
      setZoom(1)
    }
    const won = evaluate(game.current)
    const record = fieldWin(game.current)
    if (record && !won) log('Personal best · ' + victory(game.current, ''), 'ok')
    setEffect((old) => ({ id: old.id + 1, cmd, msg }))
    const waiting = cmd === 'wait'
    if (won || record || !waiting || msg.includes('delivered'))
      sound(won || record ? 'win' : cmd, live.current.muted)
    else if (
      waiting &&
      game.current.mods.includes('auto') &&
      game.current.tick % 6 === 0 &&
      msg.includes('+')
    )
      sound('batch', live.current.muted * 0.55)
    if (waiting && msg === 'One tick passed') {
      const n = ++waitCount.current
      logChange((old) => [
        ...old.slice(-179, n > 1 && old.at(-1)?.[0].startsWith('Waiting · ') ? -1 : undefined),
        ['Waiting · ' + n + ' tick' + (n === 1 ? '' : 's'), 'plain'],
      ])
    } else {
      waitCount.current = 0
      log(msg.replace(/^One tick passed /, 'Batch · '), 'plain')
    }
    if (won) {
      if (game.current.mode === 'Boss trials') game.current.records['boss-' + game.current.round] = 1
      log('Mission complete! +50 XP', 'ok')
      const award = badges(game.current).find(([, end]) => end === game.current.mission + 1)
      if (award) log('Title earned · ' + award[2], 'ok')
    }
    if (desktop && !won && cmd !== 'upgrade') schedule()
    else persist()
  }
  useEffect(() => {
    persist()
    engine.current = new Engine({
      plot: (png) => {
        setPlot('data:image/png;base64,' + png)
        setPanel('Python chart')
      },
      state: (s) => {
        setStatus(s)
        if (s === 'failed') {
          setPrompt(null)
          setChain(false)
        }
      },
      log,
      checked: (file, passed) => setReportCard({ file, passed, failed: false }),
      game: () => game.current,
      speed: () => live.current.speed,
      input: (s) => {
        setTab('Terminal')
        fold(false)
        setPrompt(s || 'Enter a value')
      },
      passed: (file, src) => {
        game.current.portfolio[file] = src
        setSavedProject(file)
        feedback('project', 'Saved ' + file + ' to your portfolio.')
      },
      trace: (t) => {
        const { tick, x, y } = game.current
        history.current.push({ ...t, tick, x, y })
        if (history.current.length > 100) history.current.shift()
        setTrace(t)
        setPast(-1)
      },
      action: feedback,
      finish: (error, line, success) => {
        setPrompt(null)
        if (series.current && success) {
          if (!game.current.done)
            setRecovery('Series stopped · Target missed. Adjust your program or reset the field.')
          else if (!canChain(game.current)) log('Planet complete · Series finished.', 'ok')
        }
        if (!success || !game.current.done || !canChain(game.current)) setChain(false)
        if (error) {
          const cur = game.current
          setReportCard((old) => (old ? { ...old, failed: true } : old))
          if (!cur.done && cur.tick !== (checkpoint.current?.tick ?? cur.tick))
            setRecovery('Rewind restores the world. Your code stays.')
          else if (!cur.done && cur.mission < 15)
            setRecovery('Nothing lost. Check line ' + (line || 1) + ' and try again.')
          cur.errors[error] = (cur.errors[error] || 0) + 1
          setBad(line || 1)
          sound('error', live.current.muted)
          setTab('Terminal')
          fold(false)
        }
        persist()
      },
    })
    window.addEventListener('pagehide', persist)
    return () => {
      engine.current?.destroy()
      window.removeEventListener('pagehide', persist)
    }
  }, [])
  useEffect(() => {
    localStorage.pipSettings = JSON.stringify(prefs)
    if (desktop)
      void desktop
        .settings(JSON.stringify({ slot, prefs }))
        .catch(() => setBanner('Settings could not be saved.'))
  }, [prefs, slot])
  useEffect(() => {
    if (!desktop) return
    void desktop.ready()
    if (prefs.autoCheck && updateInfo?.stage === 'idle') void desktop.updates('check')
    if (recovered) log('Recovered your last verified backup.', 'warn')
  }, [])
  useEffect(() => {
    if (!panel && !minimized && menuPaused.current) {
      if (engine.current?.status === 'paused') engine.current.resume()
      menuPaused.current = false
    }
  }, [panel, minimized])
  useEffect(() => {
    if (!desktop) return
    const bridge = desktop
    async function saveNow() {
      if (switching.current) throw Error()
      clearTimeout(savedTimer.current)
      savedTimer.current = 0
      await save(saveKey(slot, g), g)
      await bridge.settings(JSON.stringify({ slot, prefs }))
    }
    function pauseForMenu() {
      if (engine.current?.status === 'running') {
        engine.current.pause()
        menuPaused.current = true
      }
    }
    async function command(cmd: string, data: unknown) {
      switch (cmd) {
        case 'flush':
          setChain(false)
          pauseForMenu()
          try {
            await saveNow()
            await bridge.closeReady(true)
          } catch {
            menuPaused.current = false
            await bridge.closeReady(false)
          }
          break
        case 'manual':
          await saveNow()
          setBanner('Saved · Slot ' + slot)
          break
        case 'update': {
          const info = data as typeof updateInfo
          setUpdate(info)
          if (info && ['available', 'ready'].includes(info.stage))
            setBanner(info.message + ' Open Settings.')
          break
        }
        case 'minimize':
          setMinimized(!!data)
          if (data) {
            pauseForMenu()
            persist()
          }
          break
        case 'pause':
          setChain(false)
          if (panel) setPanel(null)
          else {
            pauseForMenu()
            setPanel('Main Menu')
          }
          break
        case 'settings':
          pauseForMenu()
          setPanel('Settings')
          break
        case 'guide':
          pauseForMenu()
          setPanel('Field Guide')
          break
        case 'manualDoc':
          pauseForMenu()
          setHandbook(await (await fetch('/manual.txt')).text())
          setPanel('Offline handbook')
          break
        case 'slots':
          pauseForMenu()
          setPanel('Save Files')
          break
        case 'fullscreen':
          options('display', prefs.display === 'Windowed' ? 'Fullscreen' : 'Windowed')
          break
        case 'shot':
          setBanner('Saved in Screenshots · ' + (await bridge.screen()))
          break
        case 'script':
          if (await bridge.export(program.name, program.code, false)) setBanner('Python file saved.')
          break
        case 'stop':
          setChain(false)
          menuPaused.current = false
          if (busy) engine.current?.stop()
          break
        case 'run':
          if (!panel) run()
          break
        case 'binding':
          if (!panel && data === prefs.runKey) run()
          if (!panel && data === prefs.stepKey) step()
          break
        case 'redo':
        case 'undo':
          if (document.activeElement?.closest('.editor'))
            window.dispatchEvent(new CustomEvent('zta-edit', { detail: cmd }))
          else document.execCommand(cmd)
          break
        case 'open':
        case 'new': {
          if (busy || panel) {
            setBanner('Close the menu and stop the current run first.')
            return
          }
          if (cmd === 'new') {
            switchFile(g.programs.length)
            return
          }
          const file = await bridge.pick('py')
          if (!file || game.current !== g || engine.current?.status !== 'ready') return
          if (file.text.length > 30000) {
            setBanner('Script exceeds 30,000 characters.')
            return
          }
          const base =
            file.name
              .slice(0, -3)
              .toLowerCase()
              .replace(/[^a-z0-9_]/g, '_')
              .slice(0, 70) || 'imported'
          let name = base + '.py',
            i = 1
          while (g.programs.some((p) => p.name === name)) name = base + '_' + i++ + '.py'
          g.programs.push({ name, code: file.text })
          switchFile(g.programs.length - 1)
          break
        }
      }
    }
    const invoke = (cmd: string, data?: unknown) => {
      void command(cmd, data).catch(() => setBanner('Action failed. Check disk space and file type.'))
    }
    const off = bridge.listen(invoke)
    // Some keyboard layouts and automation drivers deliver DOM keys without native accelerators.
    const capture = (e: KeyboardEvent) => {
      if (e.altKey || e.defaultPrevented) return
      const action =
        e.ctrlKey || e.metaKey
          ? (
              {
                s: e.shiftKey ? 'manual' : 'script',
                o: 'open',
                n: 'new',
                y: 'redo',
                z: e.shiftKey ? 'redo' : 'undo',
                enter: 'run',
              } as Record<string, string>
            )[e.key.toLowerCase()]
          : e.shiftKey && e.key === 'F5'
            ? 'stop'
            : e.key === prefs.stepKey || e.key === prefs.runKey
              ? 'binding'
              : ({ F11: 'fullscreen', F12: 'shot', Escape: 'pause' } as Record<string, string>)[e.key]
      if (action) {
        e.preventDefault()
        e.stopImmediatePropagation()
        if (!e.repeat || action === 'undo' || action === 'redo') invoke(action, e.key)
      }
    }
    window.addEventListener('keydown', capture, true)
    return () => {
      off()
      window.removeEventListener('keydown', capture, true)
    }
  })
  useEffect(() => {
    if (output.current) output.current.scrollTop = output.current.scrollHeight
  }, [logs, tab, shrink])
  useEffect(() => {
    if (panel === 'Save Files')
      void Promise.all([1, 2, 3].map(load))
        .then(setSlots)
        .catch(() => setNote('A save is damaged. Original files are protected.'))
    if (panel === 'Game modes')
      void Promise.all(modes.map((_, i) => load(slot + 3 * i))).then((list) => {
        setSavedModes(list.flatMap((v, i) => (v ? [i] : [])))
        const prior = list[modes.indexOf('Boss trials')]
        setWins(
          bosses.flatMap((_, i) =>
            prior?.records['boss-' + i] || (prior?.done && prior.round === i) ? [i] : [],
          ),
        )
      })
  }, [panel])
  useEffect(() => {
    setNote('')
    setQuery('')
    setConfirm(false)
    if (!panel) return
    const previous = document.activeElement as HTMLElement | null
    const dialog = document.querySelector<HTMLElement>('.modal')
    dialog?.focus()
    return () => previous?.focus()
  }, [panel])
  useEffect(() => {
    if (!prefs.reminder) return
    const timer = setInterval(
      () => log('30 minutes on the island. A good point for a stretch!', 'info'),
      1800000,
    )
    return () => clearInterval(timer)
  }, [prefs.reminder])
  useEffect(() => {
    if (!newKit) return
    const timer = setTimeout(() => setNewKit(undefined), 2800)
    return () => clearTimeout(timer)
  }, [newKit])
  useEffect(() => {
    if (!chain || status !== 'ready' || panel || minimized) return
    if (!g.done || !canChain(g) || !orbit || project) {
      setChain(false)
      return
    }
    const timer = setTimeout(() => {
      if (!series.current || engine.current?.status !== 'ready' || !program.code.trim()) {
        setChain(false)
        return
      }
      next()
      run(false, true)
    }, 900)
    return () => clearTimeout(timer)
  }, [chain, status, panel, orbit, g.done, g.mission, project, minimized])
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (panel && e.key === 'Tab') {
        const items = [
          ...document.querySelectorAll<HTMLElement>(
            '.modal :is(button,input,select,summary,textarea,a[href]):not(:disabled)',
          ),
        ].filter((el) => el.getClientRects().length)
        if (items.length) {
          const idx = items.indexOf(document.activeElement as HTMLElement)
          if (idx < 0 || (e.shiftKey ? idx === 0 : idx === items.length - 1)) {
            e.preventDefault()
            items[e.shiftKey ? items.length - 1 : 0].focus()
          }
        }
      }
      if (e.key === 'Escape') {
        setChain(false)
        if (panel) setPanel(null)
        else if (full) setFull('')
        else if (busy) engine.current?.stop()
        else setPanel('Main Menu')
      }
      if (e.altKey && e.key === 'Enter' && !panel && !busy && g.done) {
        e.preventDefault()
        setChain(false)
        next()
      }
      if (e.key === prefs.stepKey && !panel) {
        e.preventDefault()
        step()
      }
      if (e.key === prefs.runKey && !panel) {
        e.preventDefault()
        run()
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })
  function run(single = false, acrossFields = false) {
    const e = engine.current!
    if (e.status === 'paused') {
      e.resume(single)
      return
    }
    if (e.status === 'failed') {
      e.boot()
      return
    }
    if (e.status !== 'ready') return
    setChain(acrossFields)
    waitCount.current = 0
    setSavedProject('')
    setRecovery('')
    history.current = []
    setPast(-1)
    moves.current = 0
    trail.current = new Set([g.y * g.size + g.x])
    setTrace(undefined)
    setBad(0)
    setTab(single ? 'Debugger' : 'Terminal')
    fold(false)
    if (!program.code.trim()) {
      log('Type a command first. Open the guide for ideas.', 'info')
      return
    }
    sound('run', muted)
    setReportCard(project ? { file: program.name, passed: 0, failed: false } : undefined)
    if (
      !project &&
      (!checkpoint.current ||
        checkpoint.current.tick !== g.tick ||
        checkpoint.current.mission !== g.mission)
    )
      checkpoint.current = structuredClone(g)
    if (!g.done && mission) g.attempts[g.mission] = (g.attempts[g.mission] || 0) + 1
    persist()
    e.run(program.code, program.name, single, repeat && !single && !acrossFields && g.repaired)
  }
  function step() {
    setTab('Debugger')
    fold(false)
    if (status === 'running') engine.current?.pause()
    else run(true)
  }
  function switchFile(i: number) {
    setChain(false)
    setRecovery('')
    setSavedProject('')
    setReportCard(undefined)
    checkpoint.current = null
    if (i === g.programs.length) g.programs.push({ name: 'script' + i + '.py', code: '' })
    history.current = []
    setPast(-1)
    setRepeat(false)
    setSurvey(false)
    g.active = i
    setBad(0)
    setTrace(undefined)
    setPos({ lineNumber: 1, column: 1 })
    redraw()
    persist()
    requestAnimationFrame(() =>
      document.querySelector('.scroll .active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
    )
  }
  async function openSave(i: number, chosen: Game) {
    if (switching.current) return
    switching.current = true
    clearTimeout(savedTimer.current)
    savedTimer.current = 0
    if (busy) engine.current?.stop()
    try {
      if (desktop || slot !== i || chosen.mode !== game.current.mode)
        await save(saveKey(slot, game.current), game.current)
      if (chosen.mode === 'Boss trials') {
        const prior = await load(saveKey(i, chosen))
        bosses.forEach((_, id) => {
          if (prior?.records['boss-' + id] || (prior?.done && prior.round === id))
            chosen.records['boss-' + id] = 1
        })
      }
      await save(saveKey(i, chosen), chosen, true)
    } catch {
      setNote('Could not write the save. Make sure browser storage is available.')
      return
    } finally {
      switching.current = false
    }
    game.current = chosen
    checkpoint.current = null
    setChain(false)
    setNewKit(undefined)
    setSavedProject('')
    setRecovery('')
    setReportCard(undefined)
    setPlot('')
    setShowSite(false)
    setFoundry(modeView(chosen).foundry)
    setSkyView(modeView(chosen).sky)
    setOrbit(modeView(chosen).orbit)
    localStorage.pipSlot = i
    live.current.slot = i
    setSlot(i)
    setSession((v) => v + 1)
    history.current = []
    setPast(-1)
    setRepeat(false)
    setSurvey(false)
    setTrace(undefined)
    setBad(0)
    setZoom(1)
    setPanel(null)
    setTab('Terminal')
    setEffect({ id: 0, cmd: '', msg: '' })
    logChange([
      ['Slot ' + i + ' connected.', 'ok'],
      [pilot + ' ready for commands!', 'plain'],
    ])
  }
  function install(id: Mod) {
    try {
      buy(g, id)
      checkpoint.current = null
      setNewKit(id)
      if (id === 'land') {
        trail.current.clear()
        setSurvey(false)
      }
      feedback('upgrade', 'Installed ' + upgrades.find((s) => s.id === id)!.name)
      setPanel(null)
      setZoom(1)
    } catch (e) {
      setNote((e as Error).message)
    }
  }
  function openProject(p: (typeof projects)[number]) {
    setShowSite(false)
    let i = g.programs.findIndex((s) => s.name === p.name)
    if (i < 0) i = g.programs.push({ name: p.name, code: starter(p) }) - 1
    switchFile(i)
    setPanel(null)
    setTab('Terminal')
    fold(false)
    log(p.brief, 'info')
  }
  function replayField(index: number | null) {
    if (busy || g.mode || g.mission !== finale) return
    prepareField(g.space, index ?? finale, g.seed)
    const filename = g.space.board ? fieldFiles[g.space.board.kind] + '.py' : 'network.py'
    const i = g.programs.findIndex((p) => p.name === filename)
    if (i < 0) g.programs.push({ name: filename, code: '' })
    switchFile(i < 0 ? g.programs.length - 1 : i)
    setOrbit(true)
    setPanel(null)
    log(
      index === null
        ? 'Back in orbit.'
        : 'Replay · ' + lessons[index][0] + ' · Your best score stays saved.',
      'info',
    )
  }
  function next() {
    checkpoint.current = null
    setRecovery('')
    setShowSite(false)
    if (g.mode) {
      if (['Debugging', 'Boss trials', 'Quick play'].includes(g.mode)) {
        setPanel('Game modes')
        return
      }
      morePractice(g)
      setOrbit(true)
      persist()
      redraw()
      log(modeLesson(g)?.[1] || '', 'info')
      return
    }
    advance(g)
    persist()
    redraw()
    sound('run', muted)
    if (!g.space.board && g.mission < finale) log(objective(g, lessons[g.mission][1]), 'info')
    const task = assignments[g.mission - centerStart]
    if (task) {
      openProject(task)
      return
    }
    if (g.mission >= spaceStart) {
      setOrbit(true)
      setSurvey(false)
      const field = g.space.board
      const file =
        (field ? fieldFiles[field.kind] : g.mission >= tradeStart ? 'network' : 'shipyard') + '.py'
      if (g.mission === spaceStart || g.mission === tradeStart || field?.level === 0) {
        let i = g.programs.findIndex((s) => s.name === file)
        if (i < 0)
          i =
            g.programs.push({
              name: file,
              code: field
                ? '# Inspect the field, then write your solution.\nprint(get_field())\n'
                : '# Open Manual for orbital controls.\nprint(get_space()["ships"])\n',
            }) - 1
        switchFile(i)
      }
      if (g.mission === finale)
        log(pilot + ' › From one pine tree to five cities. We made it, engineer!', 'ok')
      else if (field?.level === 0 || g.mission === spaceStart || g.mission === tradeStart)
        log(
          field
            ? 'New planet. Read get_field() to build one solver for all 12 fields.'
            : 'Open Manual for the colony ledger and commands.',
          'info',
        )
      return
    }
    if (g.mission === 1)
      log(pilot + ' › I keep my position. Replace the move and look up collect in Guide.', 'plain')
    if (g.mission === 12) log('Relay online · Repeat unlocked.', 'ok')
    if (g.mission === 25) {
      setFoundry(true)
      log('Foundry online! Route a conveyor from IN to PRESS. Click any tile to inspect it.', 'ok')
    }
    if (g.mission === 33) {
      setSkyView(true)
      setSurvey(false)
      setZoom(1)
      log(
        'Welcome to Skyworks! Click a pad to inspect it. Open Skyworks for recipes and flight records.',
        'ok',
      )
    }
    if ([8, 14, 19].includes(g.mission))
      log('Ready to try ordinary Python? Open Python Projects from the menu.', 'ok')
  }
  const hint = g.hints[g.mission] || 0
  function more() {
    g.hints[g.mission] = Math.min(5, hint + 1)
    redraw()
    persist()
  }
  function options<K extends keyof typeof defaults>(key: K, value: (typeof defaults)[K]) {
    setPrefs({ ...prefs, [key]: value })
  }
  const inv = (
    <div className="stock">
      {(Object.keys(g.bag) as Item[])
        .filter((k) => g.size > 5 || !['ore', 'bread', 'plate'].includes(k))
        .map((k) => (
          <div className="row" key={k}>
            <Pixel name={k} size={35} />
            <strong>{k}</strong>
            <b>{g.bag[k]}</b>
            <small>{g.total[k]} gathered</small>
          </div>
        ))}
    </div>
  )
  function dialog(): ReactNode {
    switch (panel) {
      case 'Mastery':
        return (
          <Mastery
            g={g}
            save={() => {
              persist()
              redraw()
            }}
            practice={openProject}
          />
        )
      case 'Game modes':
        return (
          <Modes
            g={g}
            saved={savedModes}
            wins={wins}
            choose={(game) => openSave(slot, game)}
            resume={async (id) => {
              const previous = await load(slot + 3 * id)
              if (previous) await openSave(slot, previous)
            }}
          />
        )
      case 'Space manual':
        return <SpaceManual s={g.space} />
      case 'Offline handbook':
        return <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{handbook}</pre>
      case 'Python chart':
        return (
          <>
            <img
              style={{ width: '100%', height: 'auto' }}
              alt="Chart from your Python program"
              src={plot}
            />
            {desktop ? (
              <button
                className="wide"
                onClick={() =>
                  desktop!
                    .chart(plot)
                    .then(() => setNote('Chart saved in Projects.'))
                    .catch(() => setNote('Chart export failed.'))
                }
              >
                Save chart as PNG
              </button>
            ) : (
              <a className="wide" href={plot} download="chart.png">
                Save chart as PNG
              </a>
            )}
          </>
        )
      case 'Download desktop game':
        return !desktop && <DesktopDownloads />
      case 'Main Menu':
        return (
          <>
            <div className="hero">
              <Pixel name="bot" size={68} />
              <Brand />
            </div>
            <p>
              Stranded on a living island, you have a damaged console and one little robot. Teach {pilot}{' '}
              to build a settlement, one Python program at a time.
            </p>
            <button className="primary wide" onClick={() => setPanel(null)}>
              <Play /> Resume game
            </button>
            {!desktop && (
              <button className="wide" onClick={() => setPanel('Download desktop game')}>
                <Download /> Download desktop game
              </button>
            )}
            <button className="wide" disabled={busy} onClick={() => setPanel('Game modes')}>
              Game modes
            </button>
            {!g.mode && (
              <button className="wide" disabled={busy} onClick={() => setPanel('Mastery')}>
                Mastery · {due(g).length} due for review
              </button>
            )}
            {g.mode && (
              <button
                className="wide"
                disabled={busy}
                onClick={async () => {
                  const campaign = await load(slot)
                  if (campaign) await openSave(slot, campaign)
                }}
              >
                Return to campaign
              </button>
            )}
            <button className="wide" onClick={() => setPanel('Save Files')}>
              <FolderOpen /> New game & save files
            </button>
            {assignment && (
              <button
                className="wide"
                onClick={() => {
                  setShowSite(!showSite)
                  setPanel(null)
                }}
              >
                {showSite ? 'Return to assignment' : 'Visit work sites'}
              </button>
            )}
            <button className="wide" onClick={() => setPanel('Mission Log')}>
              <Flag /> Mission log
            </button>
            <button className="wide" onClick={() => setPanel('Island Survey')}>
              <Scan /> Island Survey
            </button>
            <button className="wide" onClick={() => setPanel('Python Projects')}>
              <PythonIcon /> Python Projects
            </button>
            <button className="wide" onClick={() => setPanel('Settings')}>
              <Settings2 /> Settings
            </button>
            <button
              className="wide"
              onClick={() => {
                if (document.fullscreenElement) void document.exitFullscreen()
                else void document.documentElement.requestFullscreen()
                setPanel(null)
              }}
            >
              <Expand /> Toggle fullscreen
            </button>
            <p className="muted">
              Slot {slot} · Autosaves locally · {g.tick} ticks
            </p>
          </>
        )
      case 'Island Survey':
        return (
          <>
            <h3>
              Optional challenge · {g.size} × {g.size}
            </h3>
            <p>
              Write one program that visits every tile in as few moves as possible. The starting tile
              counts. Repeated visits cost energy and add moves without expanding your survey.
            </p>
            <p>
              From a corner, a perfect route takes {g.size ** 2 - 1} moves. Compare that with{' '}
              {2 * (g.size ** 2 - 1)} moves for a route that retraces every step.
            </p>
            <p>Best on this island size · {g.records[g.size] || 'No completed route yet'}</p>
            <button
              className="wide primary"
              disabled={busy || !!project}
              onClick={() => {
                setFoundry(false)
                setSkyView(false)
                setSurvey(!survey)
                setOrbit(false)
                setPanel(null)
                setRepeat(false)
                trail.current.clear()
                moves.current = 0
              }}
            >
              {busy
                ? 'Stop the program first'
                : project
                  ? 'Select a robot script first'
                  : survey
                    ? 'Hide survey tracker'
                    : 'Track next run'}
            </button>
            <p>
              Each run begins a new survey from {pilot}’s current position. The tracker leaves the
              campaign running.
            </p>
          </>
        )
      case 'Python Projects':
        return (
          <>
            <p>
              Practice away from the island using ordinary Python. Run Code checks your work against
              several inputs and saves successful work to your portfolio.
            </p>
            <input
              type="search"
              aria-label="Search projects"
              placeholder="Find projects or concepts…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <p>
              {Object.keys(g.portfolio).length} of {projects.length} saved to your portfolio
            </p>
            {projects
              .filter((p) =>
                (p.name + ' ' + p.signature + ' ' + p.brief + ' ' + p.note)
                  .toLowerCase()
                  .includes(query.trim().toLowerCase()),
              )
              .map((p) => (
                <section key={p.name}>
                  <code>{p.signature}</code>
                  <p>{p.brief}</p>
                  <details>
                    <summary>Hint</summary>
                    <p>{p.note}</p>
                  </details>
                  <button className="wide" disabled={busy} onClick={() => openProject(p)}>
                    {busy ? 'Stop the current program first' : 'Open ' + p.name}
                  </button>
                  {g.portfolio[p.name] && (
                    <button className="wide" onClick={() => download(p.name, g.portfolio[p.name])}>
                      <Download /> Export passing version
                    </button>
                  )}
                </section>
              ))}
          </>
        )
      case 'Settings':
        return (
          <>
            {desktop && (
              <DesktopSettings
                p={prefs}
                change={(key, value) => setPrefs({ ...prefs, [key]: value })}
                info={update}
                busy={busy || chain}
                postpone={() => setPanel(null)}
              />
            )}
            <label>
              Robot call sign
              <input
                maxLength={10}
                value={prefs.callSign}
                placeholder="Pip"
                onChange={(e) => options('callSign', e.target.value)}
              />
            </label>
            <label>
              Pip paint
              <select value={prefs.paint} onChange={(e) => options('paint', e.target.value)}>
                <option value="#ff9026">Copper</option>
                <option value="#63ecd2">Sea glass</option>
                <option value="#db98ff">Orchid</option>
                <option value="#f9ee68">Lemon</option>
              </select>
            </label>
            <label>
              Effects volume
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={prefs.volume}
                onChange={(e) => options('volume', +e.target.value)}
                onPointerUp={() => sound('run', muted)}
              />
            </label>
            <details>
              <summary>Local soundtrack</summary>
              <p>Choose a track for this session. Playback loops on this device.</p>
              <input
                type="file"
                accept="audio/*"
                aria-label="Choose local music"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const url = URL.createObjectURL(file)
                  setTrack(url)
                  music.current!.src = url
                  void music
                    .current!.play()
                    .catch(() => setNote('Could not play this file. Choose a supported audio format.'))
                }}
              />
              {track && (
                <button
                  className="wide"
                  onClick={() => {
                    if (playing) music.current?.pause()
                    else void music.current?.play().catch(() => setNote('Unable to play this file.'))
                  }}
                >
                  {playing ? 'Pause music' : 'Resume music'}
                </button>
              )}
              <label>
                Music volume
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={prefs.music}
                  onChange={(e) => options('music', +e.target.value)}
                />
              </label>
            </details>
            <label>
              Editor font · {prefs.font}px
              <input
                type="range"
                min={13}
                max={23}
                value={prefs.font}
                onChange={(e) => options('font', +e.target.value)}
              />
            </label>
            {(
              [
                ['muted', 'Mute sounds'],
                ['quiet', 'Reduce motion'],
                ['contrast', 'High contrast'],
                ['shake', 'Impact shake'],
                ['suggest', 'Code suggestions'],
                ['reminder', '30-minute break reminders'],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={(e) => options(key, e.target.checked)}
                />
              </label>
            ))}
            {(['runKey', 'stepKey'] as const).map((k) => (
              <label key={k}>
                {k === 'runKey' ? 'Run shortcut' : 'Step shortcut'}
                <select value={prefs[k]} onChange={(e) => options(k, e.target.value)}>
                  {['F2', 'F4', 'F5', 'F7', 'F8', 'F9', ...(desktop ? ['F10'] : [])].map((key) => (
                    <option disabled={key === prefs[k === 'runKey' ? 'stepKey' : 'runKey']} key={key}>
                      {key}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <p>
              Ctrl + Enter or {prefs.runKey} to run · {prefs.stepKey} to step ·{' '}
              {desktop ? 'Shift + F5 to stop · Esc to pause' : 'Esc to close or stop'}
            </p>
          </>
        )
      case 'Save Files':
        return (
          <>
            <p>Switch between three local campaigns. Empty slots begin a new island.</p>
            {desktop && (
              <button
                className="wide"
                onClick={() =>
                  save(saveKey(slot, g), g)
                    .then(() => setNote('Progress saved.'))
                    .catch(() => setNote('Save failed.'))
                }
              >
                Save progress now
              </button>
            )}
            {slots.map((s, i) => (
              <button
                key={i}
                className="wide"
                onClick={() =>
                  i + 1 === slot && !g.mode
                    ? setPanel(null)
                    : openSave(i + 1, s || fresh(Math.floor(Math.random() * 100000)))
                }
              >
                <Save /> Slot {i + 1} ·{' '}
                {s ? 'Level ' + (1 + Math.floor(s.xp / 150)) + ' · ' + s.xp + ' XP' : 'Start new'}{' '}
                {i + 1 === slot && !g.mode && '· Current'}
              </button>
            ))}
            {g.mode ? (
              <p>Return to your campaign to import or export a campaign save.</p>
            ) : (
              <>
                <button
                  className="wide"
                  onClick={() => download('island-' + slot + '.json', JSON.stringify(g))}
                >
                  <Download /> Export current save
                </button>
                {desktop ? (
                  <button
                    className="wide"
                    onClick={async () => {
                      try {
                        const file = await desktop!.pick('json')
                        if (!file) return
                        const next = parseSave(file.text)
                        if (window.confirm('Replace current slot with this save?'))
                          await openSave(slot, next)
                      } catch {
                        setNote('Invalid or incompatible save file.')
                      }
                    }}
                  >
                    <Upload /> Import into slot {slot}
                  </button>
                ) : (
                  <label className="wide import">
                    <Upload /> Import into slot {slot}
                    <input
                      type="file"
                      accept=".json"
                      hidden
                      onChange={async (e) => {
                        try {
                          const f = e.target.files?.[0]
                          if (!f) return
                          const next = parseSave(await f.text())
                          if (window.confirm('Replace current slot with this save?'))
                            openSave(slot, next)
                        } catch {
                          setNote('Invalid or incompatible save file.')
                        }
                      }}
                    />
                  </label>
                )}
              </>
            )}
            {!g.mode &&
              (confirm ? (
                <button className="wide danger" onClick={() => openSave(slot, fresh())}>
                  Confirm erase & restart slot {slot}
                </button>
              ) : (
                <button className="wide" onClick={() => setConfirm(true)}>
                  <RefreshCw /> Restart current slot
                </button>
              ))}
          </>
        )
      case 'Skyworks report':
        return (
          <>
            <button className="wide" onClick={() => setPanel('Flight lab')}>
              Flight lab · compare paths
            </button>
            <SkyReport g={g} />
          </>
        )
      case 'Flight lab':
        return (
          <>
            <FlightLab />
            <button className="wide" onClick={skyReport}>
              Back to Skyworks report
            </button>
          </>
        )
      case 'Foundry report':
        return (
          <>
            <button className="wide" onClick={() => setPanel('Route lab')}>
              Route lab · compare searches
            </button>
            <Report g={g} />
          </>
        )
      case 'Route lab':
        return (
          <>
            <SearchLab />
            <button className="wide" onClick={report}>
              Back to foundry report
            </button>
          </>
        )
      case 'Inventory':
        return (
          <>
            {g.counts.ship > 0 && (
              <button className="wide" onClick={report}>
                Foundry report
              </button>
            )}
            {inv}
            <h3>Robot</h3>
            <p>
              {pilot} · {g.energy} / {capacity(g)} energy · ({g.x}, {g.y}) · {describe(g)}
            </p>
            <p>
              {upgrades
                .filter((u) => g.mods.includes(u.id))
                .map((u) => u.name)
                .join(' · ') || 'Stock components'}
            </p>
            <h3>Settlement</h3>
            <p>
              Day {1 + Math.floor(g.tick / 60)} · {weather(g)} · {g.size} × {g.size} tiles · {g.tick}{' '}
              ticks · {g.built.join(', ') || 'No buildings yet'}
            </p>
            {g.mods.includes('auto') && <Batches g={g} />}
            <button className="wide" onClick={() => setPanel('Upgrades')}>
              <ChevronsUp /> View upgrades
            </button>
          </>
        )
      case 'Upgrades':
        return <Research g={g} busy={busy} install={install} />
      case 'Mission Log':
        return (
          <>
            <p>
              Engineer level {level} · {g.xp} XP · {Object.keys(g.best).length} missions complete
            </p>
            <strong>{horizon(g, pilot)}</strong>
            <p>{medals(g)} / 60 field stars · Earn a star for finishing within the move target.</p>
            {!g.mode && g.mission === finale && (
              <>
                <h3>Field replays</h3>
                {families.map((name, k) => (
                  <section key={name}>
                    <strong>
                      {worlds[k + 1]} · {name}
                    </strong>
                    <div className="replays">
                      {Array.from({ length: 12 }, (_, level) => {
                        const i = fieldStart + 12 * k + level
                        const record = g.records['field-' + i]
                        return (
                          <button
                            key={i}
                            disabled={busy}
                            onClick={() => replayField(i)}
                            title={lessons[i][0] + (record ? ' · Best ' + record : '')}
                            className={g.records['par-' + i] ? 'starred' : ''}
                          >
                            {g.records['par-' + i] ? '★ ' : ''}
                            {level + 1}
                          </button>
                        )
                      })}
                    </div>
                  </section>
                ))}
              </>
            )}
            {g.mission < lessons.length && (
              <button
                className="wide"
                onClick={() =>
                  document.querySelector('.modal .now')?.scrollIntoView({ block: 'center' })
                }
              >
                Jump to current mission
              </button>
            )}
            {lessons.map(([name, goal], i) => (
              <section key={i} className={i === g.mission ? 'now' : ''}>
                <h3>
                  {pad(i + 1)} · {name} {g.best[i] !== undefined && '✓'}
                </h3>
                {i <= g.mission && <p>{goal}</p>}
                {g.best[i] !== undefined && (
                  <small>
                    {g.records['par-' + i] ? '★ ' : ''}
                    {g.records['field-' + i]
                      ? g.records['field-' + i] + ' moves'
                      : assignments[i - centerStart]
                        ? 'Checks passed'
                        : g.best[i] + ' ticks'}{' '}
                    · {g.hints[i] || 0} hints · +50 XP
                  </small>
                )}
              </section>
            ))}
          </>
        )
      case 'Mission Help':
        return (
          mission && (
            <>
              <h3>{mission[0]}</h3>
              {g.mission >= 33 && g.mission < 41 && (
                <>
                  <button className="wide" onClick={skyReport}>
                    Skyworks report
                  </button>
                  <button className="wide" onClick={() => setPanel('Flight lab')}>
                    Flight lab · compare paths
                  </button>
                </>
              )}
              {g.mission >= 28 && g.mission < 33 && (
                <button className="wide" onClick={() => setPanel('Route lab')}>
                  Route lab · compare searches
                </button>
              )}
              <p>
                {mission[1]}{' '}
                {assignment
                  ? assignment.target
                  : g.space.board
                    ? 'Aim for ' + g.space.board.par + ' moves.'
                    : 'Try to finish in ' +
                      (g.mission < 6 ? 3 : g.mission === 149 ? 60 : g.mission >= 20 ? 36 : 12) +
                      ' ticks. Take as many as you need.'}
              </p>
              {mission.slice(3, 3 + hint).map((s, i) => (
                <section key={i}>
                  <strong>
                    {['Objective', 'Python concept', 'Plan', 'Pseudocode', 'Fill in the blanks'][i]}
                  </strong>
                  {i === 4 ? <pre>{String(s)}</pre> : <p>{String(s)}</p>}
                </section>
              ))}
              {hint < 5 && (
                <button className="wide primary" onClick={more}>
                  <Lightbulb /> Reveal hint {hint + 1} of 5
                </button>
              )}
              <button
                className="wide"
                onClick={() => {
                  setPanel(null)
                  setTab('Plan')
                  fold(false)
                }}
              >
                Write my own plan <ArrowRight />
              </button>
              <button className="wide" onClick={() => setPanel('Field Guide')}>
                Look up commands
              </button>
            </>
          )
        )
      case 'Field Guide':
        return (
          <>
            {g.mission >= spaceStart && (
              <button className="wide" onClick={() => setPanel('Space manual')}>
                Space manual
              </button>
            )}
            <details>
              <summary>Analysis and charts</summary>
              <p>
                NumPy, Pandas, SQLite and Matplotlib run locally. Call plt.show() in a regular script to
                view and save your chart. Use open_flights() to query recent Skyworks deliveries.
              </p>
              <pre>{'import matplotlib.pyplot as plt\nplt.plot([3, 1, 4])\nplt.show()'}</pre>
            </details>
            <p>
              Replace the editor text with your commands. Run executes the whole file from {pilot}’s
              current tile. Map coordinates count from (0, 0) in the top left.
            </p>
            {g.counts.ship > 0 && (
              <details open={foundry && !skyView && !orbit}>
                <summary>Foundry routing</summary>
                <p>
                  Both robots move one step per action. dispatch replaces a route and advances a tick
                  immediately. Use wait() to keep moving. Each gear is collected at the press and
                  unloaded at the depot. Robots can follow one another but cannot share a tile or swap
                  positions.
                </p>
                <pre>
                  {
                    'yard = get_yard()\nfor name, bot in yard["robots"].items():\n    print(name, bot["position"])'
                  }
                </pre>
                <p>
                  Use a list of directions. A tuple of coordinates works as a dictionary key. Convert a
                  list to a tuple before adding it to a set.
                </p>
                <button className="wide" onClick={report}>
                  View foundry report
                </button>
              </details>
            )}
            {g.repaired && (
              <p>
                Repeat runs your file again from {pilot}’s new position. Each cycle starts with fresh
                variables. Include a robot action, use charge() when low and press Stop to finish.
              </p>
            )}
            <details>
              <summary>New to Python? Open the field manual</summary>
              <p>
                Type a function name followed by parentheses. The text inside quotes is an input. Use one
                command per line. Lines starting with # are notes.
              </p>
              <pre>{'direction = "north"\nmove(direction)\nprint(get_position())'}</pre>
              <p>
                A loop repeats the indented lines. An if statement runs them only when its test is true.
              </p>
              <pre>{'for i in range(3):\n    if not is_blocked("west"):\n        move("west")'}</pre>
              <p>Define your own commands with def. Call the new function by name.</p>
              <pre>{'def report():\n    print(get_energy())\n\nreport()'}</pre>
              <p>
                Once you can do that, try a plain Python project. Calculate total spending from a list of
                prices using a loop. Export the file and run it with Python on your computer.
              </p>
            </details>
            <p>
              Use input("Name?") to read a line of text from the terminal. Use int() to convert a number
              from text.
            </p>
            <button className="wide" onClick={() => setPanel('Python Projects')}>
              Try independent Python projects
            </button>
            <input
              className="search"
              value={query}
              placeholder="Search commands…"
              onChange={(e) => setQuery(e.target.value)}
            />
            {Object.entries(api)
              .sort(([a], [b]) =>
                orbit
                  ? Number(b in orbitAPI) - Number(a in orbitAPI)
                  : skyView
                    ? Number(b in skyAPI) - Number(a in skyAPI)
                    : foundry
                      ? Number(['belt', 'get_yard', 'dispatch', 'reclaim', 'feed'].includes(b)) -
                        Number(['belt', 'get_yard', 'dispatch', 'reclaim', 'feed'].includes(a))
                      : 0,
              )
              .filter(([k, v]) => (k + v).toLowerCase().includes(query.toLowerCase()))
              .map(([k, v]) => (
                <section key={k}>
                  <code>{k + v.split('|')[0]}</code>
                  <p>{v.split('|')[1]}</p>
                </section>
              ))}
          </>
        )
      case 'Island map': {
        const symbols = {
          grass: '·',
          wood: 'W',
          stone: 'S',
          wheat: 'G',
          soil: '_',
          ore: 'O',
          furnace: 'F',
          mill: 'M',
          ruin: 'R',
          home: 'H',
          seed: '+',
        }
        return (
          <>
            <p>
              {pilot} is at ({g.x}, {g.y}). Choose a cell to inspect it.
            </p>
            <div className="minimap" style={{ gridTemplateColumns: 'repeat(' + g.size + ',1fr)' }}>
              {g.tiles.map((t, i) => {
                const x = i % g.size,
                  y = Math.floor(i / g.size),
                  here = g.x === x && g.y === y
                return (
                  <button
                    className={here ? 'here' : t.kind}
                    key={i}
                    title={t.kind + ' (' + x + ', ' + y + ')'}
                    onClick={() => {
                      setTile([x, y])
                      setPanel('Inspect Tile')
                    }}
                  >
                    {here ? 'Pip' : symbols[t.kind]}
                  </button>
                )
              })}
            </div>
            <p>W wood · S stone · G grain · O ore · + seed</p>
            <p>R relay · H home · M mill · F furnace</p>
            <p>
              Explored {g.visited.length} / {g.tiles.length} tiles
            </p>
          </>
        )
      }
      case 'Inspect Tile': {
        if (skyView)
          return (
            <>
              <SkyTile s={g.sky} x={tile[0]} y={tile[1]} />
              <button className="wide" onClick={skyReport}>
                Skyworks report
              </button>
            </>
          )
        if (foundry)
          return (
            <>
              <YardTile y={g.yard} x={tile[0]} z={tile[1]} />
              <button className="wide" onClick={report}>
                Foundry report
              </button>
            </>
          )
        const [x, y] = tile,
          t = at(g, x, y)
        const kinds = {
          grass: 'Free to plant or build.',
          soil: 'Ready for planting.',
          wood: 'Use collect() to gather wood.',
          stone: 'Use mine() for stone.',
          ore: 'Use mine() for ore.',
          wheat: 'Ready to harvest().',
          seed: t.wet ? 'Growing. Advance time with wait().' : 'Water this seed with water().',
          ruin: g.repaired ? 'Relay active.' : 'Repair this relay with repair().',
          home: 'Your shelter.',
          mill: 'Craft bread here.',
          furnace: 'Craft plate here.',
        }
        return (
          <>
            <h3>
              {t.kind} · ({x}, {y})
            </h3>
            <p>{t.regrow ? 'A tree will regrow in ' + t.regrow + ' ticks.' : kinds[t.kind]}</p>
            <p>
              {pilot} is at ({g.x}, {g.y}).{' '}
              {x === g.x && y === g.y
                ? 'You are here.'
                : 'Travel ' +
                  [
                    x !== g.x && Math.abs(x - g.x) + (x < g.x ? ' west' : ' east'),
                    y !== g.y && Math.abs(y - g.y) + (y < g.y ? ' north' : ' south'),
                  ]
                    .filter(Boolean)
                    .join(' and ') +
                  '.'}
            </p>
            <button className="wide" onClick={() => setPanel('Field Guide')}>
              <BookOpen /> Open guide
            </button>
          </>
        )
      }
    }
  }
  const dayTime = g.tick % 60
  return (
    <div
      className={'app ' + (prefs.quiet ? 'quiet ' : '') + (prefs.contrast ? 'contrast' : '')}
      style={{ '--split': split + '%' } as React.CSSProperties}
    >
      <audio ref={music} loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <header>
        <Btn className="logo" title="Main menu" onClick={() => setPanel('Main Menu')}>
          <Pixel name="bot" size={43} />
          <Brand />
        </Btn>
        <div className="level" title={g.xp + ' XP'}>
          <b>LV. {pad(level)}</b>
          <div>
            <i style={{ width: (g.xp % 150) / 1.5 + '%' }} />
          </div>
        </div>
        {!g.mode && (
          <button className="horizon" onClick={() => setPanel('Mission Log')}>
            <Trophy size={16} />
            <span>{horizon(g, pilot)}</span>
          </button>
        )}
        <nav>
          <button onClick={() => setPanel('Inventory')}>
            <Backpack /> Inventory
          </button>
          <button onClick={() => setPanel('Upgrades')}>
            <ChevronsUp /> Upgrades
            {upgrades.some(
              (u) => !g.mods.includes(u.id) && canPay(g, u.cost) && !prerequisite(g, u.id),
            ) && <i className="ping" />}
          </button>
          {!desktop && (
            <Btn
              title="Download desktop game"
              className="download-game"
              aria-haspopup="dialog"
              onClick={() => setPanel('Download desktop game')}
            >
              <Download aria-hidden="true" />
              <span>Download</span>
            </Btn>
          )}
          <span className="divider" />
          <Btn title={prefs.muted ? 'Unmute' : 'Mute'} onClick={() => options('muted', !prefs.muted)}>
            {prefs.muted ? <VolumeX /> : <Volume2 />}
          </Btn>
          <Btn title="Settings" onClick={() => setPanel('Settings')}>
            <Settings2 />
          </Btn>
          <Btn title="Open menu" onClick={() => setPanel('Main Menu')}>
            <Menu />
          </Btn>
        </nav>
      </header>
      <main className={full}>
        <article>
          {assignment && !showSite ? (
            <Center
              results={reportCard?.file === assignment.name ? reportCard : undefined}
              exportFile={() => download(assignment.name, g.portfolio[assignment.name])}
              key={assignment.name}
              task={assignment}
              portfolio={g.portfolio}
              active={program.name}
              busy={busy}
              open={() => openProject(assignment)}
            />
          ) : orbit ? (
            <Orbit
              disabled={status !== 'ready' || !!project || !program.code.trim()}
              chain={chain}
              sector={
                canChain(g) || chain
                  ? () => {
                      if (chain) {
                        setChain(false)
                        return
                      }
                      setRepeat(false)
                      setChain(true)
                      if (!g.done) run(false, true)
                    }
                  : undefined
              }
              g={g}
              busy={busy}
              quiet={prefs.quiet}
              restart={() => {
                checkpoint.current = null
                setRecovery('')
                if (g.space.board) resetBoard(g.space.board)
                redraw()
                persist()
              }}
              back={() => {
                setOrbit(false)
                setSkyView(true)
              }}
              guide={() => setPanel('Space manual')}
            />
          ) : (
            <>
              <World
                fps={desktop ? prefs.fps : 40}
                particles={prefs.particles}
                assistance={prefs.assistance}
                quality={prefs.quality}
                callSign={pilot}
                game={g}
                paint={prefs.paint}
                foundry={foundry}
                sky={skyView}
                trail={survey ? trail.current : undefined}
                effect={effect}
                shake={prefs.shake}
                quiet={prefs.quiet}
                zoom={zoom}
                select={(x, y) => {
                  setTile([x, y])
                  setPanel('Inspect Tile')
                }}
              />
              {skyView ? (
                <SkyHUD g={g} report={skyReport} />
              ) : foundry ? (
                <FactoryHUD g={g} report={report} />
              ) : (
                <div className="hud">
                  <button className="energy" onClick={() => setPanel('Inventory')}>
                    <Pixel name="energy" size={26} />
                    <span>
                      <b>{g.energy}</b>
                      <em> / {capacity(g)}</em>
                    </span>
                    <div>
                      <i style={{ width: (g.energy / capacity(g)) * 100 + '%' }} />
                    </div>
                  </button>
                  {(g.mods.includes('auto') && !g.mode
                    ? (['plate', 'bread', 'wheat'] as const)
                    : (['wood', 'stone', 'wheat'] as const)
                  ).map((k) => (
                    <Btn key={k} title={k} onClick={() => setPanel('Inventory')}>
                      <Pixel name={k} size={30} />
                      {g.bag[k]}
                    </Btn>
                  ))}
                  {g.mods.includes('auto') ? (
                    <button
                      className="factoryPulse"
                      onClick={() => setPanel('Inventory')}
                      title="Live production"
                      aria-label={cycle.text + ' · Next batch in ' + cycle.next + ' ticks'}
                    >
                      <span key={g.plant.history.at(-1)?.tick}>
                        {cycle.items.length
                          ? cycle.items.map((item) => (
                              <span key={item.name}>
                                <Pixel name={item.name} size={19} />+{item.count}
                              </span>
                            ))
                          : cycle.text}
                      </span>
                      <b>{cycle.next}t</b>
                      <i>
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                          <em key={i} className={i <= 6 - cycle.next ? 'lit' : ''} />
                        ))}
                      </i>
                    </button>
                  ) : (
                    <div className="day">
                      {weather(g) === 'rain' ? (
                        <CloudRain />
                      ) : dayTime > 15 && dayTime < 45 ? (
                        <Moon />
                      ) : (
                        <Sun />
                      )}{' '}
                      Day {pad(1 + Math.floor(g.tick / 60))}
                    </div>
                  )}
                </div>
              )}
              <div className="tools">
                {assignment && showSite && (
                  <button className="switchSite" onClick={() => setShowSite(false)}>
                    Lab
                  </button>
                )}
                {g.mission >= spaceStart && (
                  <button
                    className="switchSite"
                    onClick={() => {
                      setOrbit(true)
                      setSurvey(false)
                    }}
                  >
                    Orbit
                  </button>
                )}
                {skyView ? (
                  <SkyStatus g={g} report={skyReport} />
                ) : foundry ? (
                  <FactoryStatus y={g.yard} report={report} />
                ) : (
                  <button
                    className="coords mapToggle"
                    title="Island map"
                    onClick={() => setPanel('Island map')}
                  >
                    <MapPin size={16} /> <span className="callSign">{pilot}</span>
                    {g.x}, {g.y}
                  </button>
                )}
                {!!g.counts.ship && (
                  <button
                    className="switchSite"
                    onClick={() => {
                      setFoundry(!skyView && !foundry)
                      setSkyView(false)
                      setSurvey(false)
                      setZoom(1)
                    }}
                  >
                    {skyView || foundry ? 'Island' : 'Foundry'}
                  </button>
                )}
                {g.mission >= 33 && (
                  <button
                    className="switchSite"
                    onClick={() => {
                      setSkyView(!skyView)
                      setFoundry(skyView)
                      setSurvey(false)
                      setZoom(1)
                    }}
                  >
                    {skyView ? 'Foundry' : 'Skyworks'}
                  </button>
                )}
                {survey && (
                  <button className="tracker" onClick={() => setPanel('Island Survey')}>
                    {trail.current.size}/{g.size ** 2} · {moves.current} moves
                  </button>
                )}
                <div>
                  <Btn
                    title="Zoom out"
                    disabled={zoom <= 0.7}
                    onClick={() => setZoom((z) => Math.max(0.7, z - 0.1 * prefs.sensitivity))}
                  >
                    <Minus />
                  </Btn>
                  <Btn title="Reset zoom" onClick={() => setZoom(1)}>
                    <Scan />
                  </Btn>
                  <Btn
                    title="Zoom in"
                    disabled={zoom >= (skyView || foundry ? 1.05 : 1.3)}
                    onClick={() =>
                      setZoom((z) =>
                        Math.min(skyView || foundry ? 1.1 : 1.3, z + 0.1 * prefs.sensitivity),
                      )
                    }
                  >
                    <Plus />
                  </Btn>
                </div>
                <Btn title="Expand world" onClick={() => setFull(full ? '' : 'world')}>
                  {full ? <Minimize2 /> : <Maximize2 />}
                </Btn>
              </div>
            </>
          )}
          {newKit && (
            <div className="kitFlash" role="status" key={newKit}>
              <Check size={17} />
              {kit[newKit]}
            </div>
          )}
          <div aria-live="polite" className={'mission ' + (g.done || replayWon ? 'done' : '')}>
            <button
              className="objective"
              onClick={() => setPanel(g.mode ? 'Game modes' : 'Mission Log')}
            >
              <div className="flag">
                {g.done || replayWon ? <Check /> : <Pixel name="flag" size={35} />}
              </div>
              <div>
                <strong>
                  {replay !== null
                    ? 'FIELD REPLAY · ' + medals(g) + ' / 60 ★'
                    : g.done
                      ? 'MISSION COMPLETE  ·  +50 XP'
                      : g.mode
                        ? g.mode.toUpperCase()
                        : mission
                          ? g.mission < 15
                            ? 'MISSION ' + pad(g.mission + 1) + ' / 15'
                            : g.mission < 25
                              ? 'AUTOMATION ' + pad(g.mission - 14) + ' / 10'
                              : g.mission < 33
                                ? 'FOUNDRY ' + pad(g.mission - 24) + ' / 08'
                                : lab
                                  ? lab.name.toUpperCase() +
                                    ' ' +
                                    pad(lab.index) +
                                    ' / ' +
                                    pad(lab.group.length)
                                  : g.mission < spaceStart
                                    ? 'SKYWORKS ' + pad(g.mission - 32) + ' / 08'
                                    : (g.space.board
                                        ? families[g.space.board.kind].toUpperCase()
                                        : g.mission < fieldStart
                                          ? 'SHIPYARD'
                                          : 'NETWORK') +
                                      ' · ' +
                                      (g.mission + 1) +
                                      ' / ' +
                                      finale
                          : 'FREE PLAY'}
                </strong>
                <h2>
                  {replay !== null
                    ? lessons[replay][0]
                    : mission?.[0] || (g.mode ? 'Open Workshop' : 'Civilization Online')}
                </h2>
                <span>
                  {replay !== null
                    ? replayWon
                      ? victory(g, '')
                      : objective(g, '')
                    : g.done
                      ? victory(g, mission?.[4] || '')
                      : (mission && objective(g, mission[1])) ||
                        (g.mode
                          ? 'All sites unlocked. Click here for game modes.'
                          : pilot +
                            ' · ' +
                            Object.keys(g.portfolio).length +
                            ' projects · ' +
                            medals(g) +
                            ' / 60 stars · Replay fields here.')}
                </span>
              </div>
            </button>
            {replay !== null && (
              <button className="hint" disabled={busy} onClick={() => replayField(null)}>
                Leave field
              </button>
            )}
            {mission &&
              (g.done ? (
                <button
                  className="primary next"
                  title="Next · Alt + Enter"
                  disabled={busy || chain}
                  onClick={() => {
                    setChain(false)
                    next()
                  }}
                >
                  Next <ArrowRight />
                </button>
              ) : g.mode === 'Boss trials' ? (
                g.round === 0 && !!g.counts.charge ? (
                  <button
                    className="hint"
                    disabled={busy}
                    onClick={() => {
                      const trial = modeGame(g.mode, g.seed, 0, g.round)
                      trial.programs = g.programs
                      trial.active = g.active
                      trial.plan = g.plan
                      trial.portfolio = g.portfolio
                      void openSave(slot, trial)
                    }}
                  >
                    Retry trial
                  </button>
                ) : bossFile && program.name !== bossFile ? (
                  <button
                    className="hint"
                    disabled={busy}
                    title={'Open ' + bossFile}
                    onClick={() => openProject(projects.find((p) => p.name === bossFile)!)}
                  >
                    Open task
                  </button>
                ) : null
              ) : (
                <button
                  className="hint"
                  style={prefs.hintPolicy === 'Hidden' ? { display: 'none' } : undefined}
                  onClick={() => {
                    if (
                      prefs.hintPolicy === 'Ask first' &&
                      !window.confirm('Reveal a hint for this mission?')
                    )
                      return
                    if (!hint) more()
                    setPanel('Mission Help')
                  }}
                >
                  <Lightbulb /> Hint
                </button>
              ))}
          </div>
        </article>
        <div
          className="handle"
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              setSplit(Math.max(38, Math.min(66, (e.clientX / window.innerWidth) * 100)))
          }}
          onDoubleClick={() => setSplit(55)}
        />
        <aside>
          <div className="files">
            <div className="scroll">
              {g.programs.map((p, i) => (
                <button
                  key={i}
                  className={i === g.active ? 'active' : ''}
                  disabled={busy && g.active !== i}
                  onClick={() => switchFile(i)}
                >
                  <PythonIcon />
                  {p.name}
                </button>
              ))}
              <Btn title="New script" disabled={busy} onClick={() => switchFile(g.programs.length)}>
                <Plus />
              </Btn>
            </div>
            <button className="guide" onClick={() => setPanel('Field Guide')}>
              <BookOpen /> Guide
            </button>
            <Btn title="Export Python file" onClick={() => download(program.name, program.code, false)}>
              <Download />
            </Btn>
            <Btn title="Expand editor" onClick={() => setFull(full ? '' : 'code')}>
              {full ? <Minimize2 /> : <Maximize2 />}
            </Btn>
          </div>
          <Editor
            preferences={prefs}
            key={session + '-' + g.active}
            code={program.code}
            cursor={setPos}
            onEdit={(s) => {
              program.code = s
              setBad(0)
              setPast(-1)
              schedule()
            }}
            run={() => run()}
            lock={busy}
            font={prefs.font}
            suggest={prefs.suggest}
            line={bad || frame?.line || (busy ? trace?.line : undefined)}
            bad={!!bad}
          />
          <div className="controls">
            <Btn
              title="Run code"
              className="primary run"
              onClick={() => run()}
              disabled={status === 'loading' || status === 'running'}
            >
              <Play fill="currentColor" />
              {status === 'paused' ? 'Resume' : status === 'failed' ? 'Retry' : 'Run Code'}
            </Btn>
            <Btn title="Pause" disabled={status !== 'running'} onClick={() => engine.current?.pause()}>
              <Pause fill="currentColor" />
            </Btn>
            <Btn title="Stop" disabled={!busy} onClick={() => engine.current?.stop()}>
              <Square fill="currentColor" />
            </Btn>
            <Btn
              title="Step through code"
              disabled={status === 'loading' || status === 'failed'}
              onClick={step}
            >
              <SkipForward />
            </Btn>
            {g.repaired && !project && (
              <Btn
                title="Repeat script until stopped"
                aria-pressed={repeat}
                disabled={busy || survey}
                onClick={() => {
                  setRepeat(!repeat)
                  log(
                    repeat
                      ? 'Routine disabled.'
                      : 'Routine enabled. Run to repeat this file until Stop.',
                    'info',
                  )
                }}
              >
                <Repeat2 />
              </Btn>
            )}
            <span className="spacer" />
            <Btn
              title="Cycle execution speed"
              className="speed"
              onClick={() => options('execution', speed === 4 ? 0.5 : speed * 2)}
            >
              <FastForward />
              {speed}× <ChevronDown />
            </Btn>
          </div>
          <div className="paneTabs">
            {canUndo && (
              <Btn className="undoRun" title="Rewind run" onClick={rewind}>
                <Undo2 size={16} />
                <span>Rewind</span>
              </Btn>
            )}
            {!!plot && <button onClick={() => setPanel('Python chart')}>Chart</button>}
            {['Terminal', 'Plan', 'Debugger'].map((s, i) => (
              <button
                key={s}
                onClick={() => {
                  setTab(s)
                  fold(false)
                }}
                className={s === tab ? 'selected' : ''}
              >
                {[<Terminal />, <NotebookPen />, <Bug />][i]}
                {s}
              </button>
            ))}
            <span className="spacer" />
            {tab === 'Terminal' && (
              <Btn title="Clear terminal" onClick={() => logChange([])}>
                <Trash2 />
              </Btn>
            )}
            <Btn title="Toggle lower panel" onClick={() => fold(!shrink)}>
              <ChevronDown style={{ transform: shrink ? 'rotate(180deg)' : '' }} />
            </Btn>
          </div>
          {prompt !== null && (
            <form
              className="stdin"
              onSubmit={(e) => {
                e.preventDefault()
                const s = String(new FormData(e.currentTarget).get('value'))
                setPrompt(null)
                log(prompt + ' ' + s)
                engine.current?.answer(s)
              }}
            >
              <label>
                {prompt}
                <input autoFocus autoComplete="off" name="value" maxLength={1000} />
              </label>
              <button>Enter</button>
            </form>
          )}
          {!shrink && (
            <div className="pane">
              {tab === 'Terminal' ? (
                <div className="console" ref={output}>
                  {logs.map(([s, t], i) => (
                    <div key={i} className={t}>
                      <span>{t === 'ok' ? '✓' : t === 'error' ? '!' : '›'}</span>
                      {s}
                    </div>
                  ))}
                  {recovery && <div className="retryPrompt">{recovery}</div>}
                  {savedProject && (
                    <button
                      className="projectPrize"
                      onClick={() => download(savedProject, g.portfolio[savedProject])}
                    >
                      <Download size={15} />
                      Export {savedProject}
                    </button>
                  )}
                  <div className="prompt">
                    ❯ <i />
                  </div>
                </div>
              ) : tab === 'Plan' ? (
                <textarea
                  value={g.plan}
                  onChange={(e) => {
                    g.plan = e.target.value
                    redraw()
                    schedule()
                  }}
                  placeholder={
                    'Break your mission into small steps.\n1. Where is Pip?\n2. What should happen next?'
                  }
                />
              ) : (
                <div className="debug">
                  <p>
                    Line {debug?.line || '—'} · {pilot} ({frame?.x ?? g.x}, {frame?.y ?? g.y}) ·{' '}
                    {frame ? 'history' : describe(g)} · Tick {frame?.tick ?? g.tick}
                  </p>
                  <p>Stack · {debug?.stack.slice().reverse().join(' → ') || 'Press Step to begin'}</p>
                  {Object.entries(debug?.values || {}).map(([k, v]) => (
                    <code key={k}>
                      {k} = {v}
                    </code>
                  ))}
                  {history.current.length > 1 && status !== 'running' && (
                    <label>
                      History
                      <input
                        type="range"
                        min={0}
                        max={history.current.length - 1}
                        value={past < 0 ? history.current.length - 1 : past}
                        onChange={(e) => setPast(+e.target.value)}
                      />
                      <button onClick={() => setPast(-1)}>Live</button>
                    </label>
                  )}
                </div>
              )}
            </div>
          )}
          <footer>
            <span className={status}>
              <i />
              Python {status === 'ready' ? 'ready' : status}
            </span>
            <span className="spacer" />
            Ln {pos.lineNumber}, Col {pos.column} <span>Spaces: {prefs.tabSize}</span>
            <span>UTF-8</span>
          </footer>
        </aside>
      </main>
      {banner && (
        <div role="status" className="kitFlash" style={{ position: 'fixed', zIndex: 1000 }}>
          {banner}
        </div>
      )}
      {panel && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPanel(null)
          }}
        >
          <div className="modal" tabIndex={-1} role="dialog" aria-modal="true" aria-label={panel}>
            <div className="title">
              <h2>{panel}</h2>
              <Btn title="Close" onClick={() => setPanel(null)}>
                <X />
              </Btn>
            </div>
            <div className="body" key={panel}>
              {dialog()}
              {note && <p className="warn">{note}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
const mount = createRoot(document.getElementById('root')!)
async function startGame() {
  if (desktop) {
    await restoreDesktop()
    firstSlot = Number(localStorage.pipSlot) || 1
  }
  const g = await load(firstSlot)
  mount.render(<App start={g || fresh()} />)
}
void startGame().catch(() =>
  mount.render(
    desktop ? (
      <div style={{ color: 'white', padding: 48 }}>
        Could not open this slot. Your existing files are protected. Check Game data in the View menu and
        follow the recovery instructions.
      </div>
    ) : (
      <App start={fresh()} />
    ),
  ),
)
if (!desktop && import.meta.env.PROD && 'serviceWorker' in navigator)
  void navigator.serviceWorker.register('/sw.js')
