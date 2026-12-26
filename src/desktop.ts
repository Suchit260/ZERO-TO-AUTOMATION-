export type UpdateInfo = { stage: string; message: string; notes: string; version: string }
type FileResult = { name: string; text: string } | null
declare global {
  interface Window {
    desktop?: {
      load(slot: number): Promise<{ json: string; recovered: boolean } | null>
      save(slot: number, raw: string, replace: boolean): Promise<void>
      settings(raw: string): Promise<void>
      init(): Promise<{ raw: string; update: UpdateInfo }>
      pick(kind: 'py' | 'json'): Promise<FileResult>
      export(name: string, raw: string, project: boolean): Promise<boolean>
      screen(): Promise<string>
      chart(data: string): Promise<void>
      updates(action: 'check' | 'download' | 'restart'): Promise<UpdateInfo>
      ready(): Promise<void>
      closeReady(ok: boolean): Promise<void>
      listen(handler: (command: string, data: any) => void): () => void
    }
  }
}
export const desktop = window.desktop
export const desktopDefaults = {
  display: 'Windowed',
  resolution: '1366×768',
  uiScale: 1,
  fps: 60,
  quality: 'Full',
  particles: true,
  master: 1,
  ambient: 0.1,
  muteMin: true,
  family: 'IBM Plex Mono',
  theme: 'pip',
  tabSize: 4,
  numbering: true,
  wrap: true,
  interval: 5,
  assistance: true,
  hintPolicy: 'Progressive',
  sensitivity: 1,
  autoCheck: false,
  execution: 1,
}
export type DesktopOptions = typeof desktopDefaults
export let updateInfo: UpdateInfo | undefined
export let recovered = false
export function markRecovery() {
  recovered = true
}
export async function restoreDesktop() {
  if (!desktop) return
  const info = await desktop.init()
  updateInfo = info.update
  try {
    const state = JSON.parse(info.raw)
    if (state.prefs && typeof state.prefs.callSign === 'string')
      localStorage.pipSettings = JSON.stringify(state.prefs)
    if ([1, 2, 3].includes(state.slot)) localStorage.pipSlot = String(state.slot)
  } catch {
    /* Keep the Chromium mirror if settings.json was interrupted. */
  }
}
export function ocean() {
  const ctx = new AudioContext()
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let v = 0
  for (let i = 0; i < data.length; i++) {
    v = 0.975 * v + 0.025 * (Math.random() * 2 - 1)
    data[i] = v * (0.6 + 0.4 * Math.sin((i / data.length) * 2 * Math.PI))
  }
  const source = ctx.createBufferSource(),
    gain = ctx.createGain()
  source.buffer = buffer
  source.loop = true
  gain.gain.value = 0
  source.connect(gain).connect(ctx.destination)
  source.start()
  return {
    level: (volume: number) => {
      gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.1)
      if (volume) void ctx.resume()
      else void ctx.suspend()
    },
    stop: () => {
      source.stop()
      void ctx.close()
    },
  }
}
