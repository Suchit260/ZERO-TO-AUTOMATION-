import { useState } from 'react'
import { families } from './frontier'
import { bosses, modeGame, modeHelp, modes } from './modes'
import type { Game } from './sim'
export function Modes({
  g,
  choose,
  resume,
  saved,
  wins,
}: {
  g: Game
  choose: (game: Game) => void
  resume: (id: number) => void
  saved: number[]
  wins: number[]
}) {
  const [kind, setKind] = useState(0),
    [level, setLevel] = useState(0),
    [ice, setIce] = useState(false)
  const [layout, edit] = useState(localStorage.pipDesign || 'S..*\n.##.\n.*..\n...X'),
    [error, show] = useState('')
  function start(m: string, stage = level) {
    const seed =
      m === 'Quick play' ? Math.floor(Date.now() / 86400000) : Math.floor(Math.random() * 999999)
    try {
      const next =
        m === 'Quick play' ? modeGame(m, seed, 0, 1) : modeGame(m, seed, kind, stage, layout, ice)
      if (m === 'Creative') localStorage.pipDesign = layout
      choose(next)
    } catch (e) {
      show((e as Error).message)
    }
  }
  return (
    <>
      <p>
        Your campaign and each mode have separate autosaves. Starting a fresh challenge replaces only
        that mode’s previous attempt.
      </p>
      {modes.map((m, i) =>
        i === 0 ? (
          <button disabled={!g.mode} className="wide primary" key={m} onClick={() => resume(0)}>
            Return to campaign
          </button>
        ) : (
          <details key={m}>
            <summary>
              {m}
              {m === g.mode ? ' · active' : ''}
            </summary>
            <p>{modeHelp[i]}</p>
            {saved.includes(i) && m !== g.mode && (
              <button className="wide" onClick={() => resume(i)}>
                Resume {m}
              </button>
            )}
            {(i === 3 || i === 4) && (
              <>
                <label>
                  Field
                  <select value={kind} onChange={(e) => setKind(+e.target.value)}>
                    {families.map((f, j) => (
                      <option value={j} key={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Level {level + 1}
                  <input
                    type="range"
                    min={0}
                    max={11}
                    value={level}
                    onChange={(e) => setLevel(+e.target.value)}
                  />
                </label>
              </>
            )}
            {m === 'Creative' && (
              <>
                <p>
                  Draw a square from 3 to 8 tiles wide. Use S for the start, X for the exit, * for
                  crystals, # for walls and . for open ground.
                </p>
                <textarea
                  aria-label="Field design"
                  value={layout}
                  onChange={(e) => edit(e.target.value)}
                  rows={8}
                  style={{
                    font: '18px var(--mono)',
                    letterSpacing: 6,
                    background: '#101722',
                    color: '#91efce',
                    padding: 10,
                    width: '100%',
                  }}
                />
                <label>
                  Sliding drive
                  <input type="checkbox" checked={ice} onChange={(e) => setIce(e.target.checked)} />
                </label>
                {error && <p role="alert">{error}</p>}
              </>
            )}
            {m === 'Boss trials' ? (
              <>
                <h3>
                  {wins.length} / {bosses.length} trials cleared
                </h3>
                {bosses.map(([title, goal], j) => (
                  <section key={title}>
                    <p>
                      {wins.includes(j) ? '★ Cleared · ' : ''}
                      {goal}
                    </p>
                    <button className="wide" onClick={() => start(m, j)}>
                      {j + 1} · {title}
                    </button>
                  </section>
                ))}
              </>
            ) : (
              <button className="wide" onClick={() => start(m)}>
                Start {m}
              </button>
            )}
          </details>
        ),
      )}
    </>
  )
}
