import { desktop, type DesktopOptions, type UpdateInfo } from './desktop'
export function DesktopSettings({
  p,
  change,
  info,
  busy,
  postpone,
}: {
  p: DesktopOptions
  change: <K extends keyof DesktopOptions>(k: K, v: DesktopOptions[K]) => void
  info?: UpdateInfo
  busy: boolean
  postpone: () => void
}) {
  function choose<K extends keyof DesktopOptions>(
    key: K,
    label: string,
    values: (string | number)[],
    labels?: string[],
  ) {
    return (
      <label>
        {label}
        <select
          value={String(p[key])}
          onChange={(e) => change(key, values[e.target.selectedIndex] as DesktopOptions[K])}
        >
          {values.map((v, i) => (
            <option key={v} value={v}>
              {labels?.[i] ?? v}
            </option>
          ))}
        </select>
      </label>
    )
  }
  function toggle(
    key: 'particles' | 'muteMin' | 'numbering' | 'wrap' | 'assistance' | 'autoCheck',
    label: string,
  ) {
    return (
      <label>
        {label}
        <input type="checkbox" checked={p[key]} onChange={(e) => change(key, e.target.checked)} />
      </label>
    )
  }
  return (
    <>
      <details open>
        <summary>Graphics</summary>
        {choose(
          'display',
          'Display mode',
          ['Windowed', 'Fullscreen', 'Borderless'],
          ['Windowed', 'Fullscreen', 'Borderless fullscreen'],
        )}
        {choose('resolution', 'Window resolution', [
          '1024×768',
          '1280×720',
          '1366×768',
          '1440×900',
          '1600×900',
          '1920×1080',
          '2560×1440',
        ])}
        {choose('fps', 'World FPS limit', [24, 30, 45, 60])}
        {choose('quality', 'Animation quality', ['Full', 'Economy'])}
        {toggle('particles', 'Particle effects')}
        {choose(
          'uiScale',
          'Interface scale',
          [0.8, 0.9, 1, 1.1, 1.2, 1.25],
          ['80%', '90%', '100%', '110%', '120%', '125%'],
        )}
      </details>
      <details>
        <summary>Audio mixer</summary>
        {(['master', 'ambient'] as const).map((k) => (
          <label key={k}>
            {k === 'master' ? 'Master volume' : 'Ocean ambience'}
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={p[k]}
              onChange={(e) => change(k, +e.target.value)}
            />
          </label>
        ))}
        {toggle('muteMin', 'Mute when minimized')}
      </details>
      <details>
        <summary>Editor</summary>
        {choose('family', 'Font family', ['IBM Plex Mono', 'Consolas', 'Courier New', 'monospace'])}
        {choose(
          'theme',
          'Editor theme',
          ['pip', 'vs-dark', 'vs', 'hc-black'],
          ['Island', 'Dark', 'Light', 'High contrast'],
        )}
        {choose('tabSize', 'Tab size', [2, 4, 8])}
        {toggle('numbering', 'Line numbers')}
        {toggle('wrap', 'Word wrapping')}
      </details>
      <details>
        <summary>Gameplay</summary>
        {choose(
          'interval',
          'Autosave interval',
          [1, 5, 15, 30, 60],
          ['1 second', '5 seconds', '15 seconds', '30 seconds', '60 seconds'],
        )}
        {choose('execution', 'Execution speed', [0.5, 1, 2, 4], ['0.5×', '1×', '2×', '4×'])}
        {toggle('assistance', 'Tutorial markers')}
        {choose('hintPolicy', 'Hints', ['Progressive', 'Ask first', 'Hidden'])}
        {choose('sensitivity', 'Camera zoom step', [0.5, 1, 2], ['Fine', 'Normal', 'Fast'])}
      </details>
      {info && (
        <details>
          <summary>Desktop updates · v{info.version}</summary>
          <p>{info.message}</p>
          {info.notes && <p style={{ whiteSpace: 'pre-wrap' }}>{info.notes}</p>}
          {info.stage !== 'disabled' && toggle('autoCheck', 'Check at launch')}
          <button
            className="wide"
            disabled={info.stage !== 'idle'}
            onClick={() => desktop!.updates('check')}
          >
            Check for updates
          </button>
          {info.stage === 'available' && (
            <button className="wide" onClick={() => desktop!.updates('download')}>
              Download update
            </button>
          )}
          {info.stage === 'ready' && (
            <button className="wide" disabled={busy} onClick={() => desktop!.updates('restart')}>
              Save, restart and update
            </button>
          )}
          {['ready', 'available'].includes(info.stage) && (
            <button className="wide" onClick={postpone}>
              Later
            </button>
          )}
        </details>
      )}
      <h3>Robot and controls</h3>
    </>
  )
}
