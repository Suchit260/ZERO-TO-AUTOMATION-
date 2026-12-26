import { useState, useMemo, type CSSProperties } from 'react'
import { Rocket, Orbit as OrbitIcon, BookOpen, RotateCcw } from 'lucide-react'
import { rng, worlds, accents, pulse, families, type Board } from './frontier'
import { destinations, planets, products, suppliers, type Space, outputRate, finale } from './space'
import type { Game } from './sim'
import { orbitAPI } from './spaceLessons'
import './orbit.css'

function Globe({
  index,
  seed,
  level,
  pop,
  lit,
}: {
  index: number
  seed: number
  level: number
  pop: number
  lit: boolean
}) {
  const patches = useMemo(() => {
    const rand = rng(seed + index * 810)
    return Array.from({ length: 24 }, (_, k) => (
      <rect
        key={k}
        x={Math.floor(rand() * 20)}
        y={Math.floor(rand() * 20)}
        width={1 + Math.floor(rand() * 7)}
        height={1 + Math.floor(rand() * 3)}
        fill={k % 3 ? '#172036' : 'white'}
        opacity={k % 3 ? 0.32 : 0.52}
      />
    ))
  }, [index, seed])
  return (
    <svg viewBox="0 0 20 20" shapeRendering="crispEdges" aria-hidden="true">
      <defs>
        <clipPath id={'planet' + index}>
          <path d="M6 0H14V1H16V3H18V5H19V7H20V13H19V15H18V17H16V19H14V20H6V19H4V17H2V15H1V13H0V7H1V5H2V3H4V1H6Z" />
        </clipPath>
      </defs>
      <g clipPath={'url(#planet' + index + ')'}>
        <rect width="20" height="20" fill={accents[index]} />
        {patches}
        <path d="M16 1V10H15V12H13V14H10V16H6V17H0V20H20V1Z" fill="#111832" opacity=".45" />
        <path d="M3 5H5V3H9V4H6V6H3Z" fill="white" opacity=".75" />
        {level > 0 && (
          <g className="colony">
            <path d="M3 12h2V9h3v3h2V7h3v5h2v-2h2v6H3z" fill="#162840" />
            <path d="M11 5h1v2h-1zM4 15h12v1H4z" fill="#82e8fa" />
            <path d="M11 4h1v1h-1z" fill={lit ? '#ffffe1' : '#ff9066'} />
            <g fill={lit ? '#ffec99' : '#7f9ba7'}>
              {Array.from({ length: Math.min(pop * 3, 12) }, (_, j) => {
                const [x, y] = [
                  [11, 9],
                  [6, 10],
                  [8, 13],
                  [12, 12],
                  [15, 11],
                  [5, 13],
                  [10, 11],
                  [7, 12],
                  [13, 14],
                  [4, 14],
                  [11, 8],
                  [16, 13],
                ][j]
                return <rect key={j} x={x} y={y} width="1" height="1" />
              })}
            </g>
            {level >= 2 && <path d="M3 8h1v4H3zM2 7h3v1H2zM15 7h1v4h-1zM14 6h3v1h-3z" fill="#275474" />}
          </g>
        )}
      </g>
    </svg>
  )
}
const locations = [
  [50, 50],
  [50, 16],
  [82, 40],
  [71, 80],
  [29, 80],
  [18, 40],
]
function System({ g, report, quiet }: { g: Game; report: () => void; quiet: boolean }) {
  const s = g.space
  return (
    <>
      <div className="spaceMap">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {planets.map((i) => (
            <path
              key={i}
              d={'M50,50 L' + locations[i].join(',')}
              stroke="#59657b"
              strokeWidth=".35"
              strokeDasharray="1,2"
            />
          ))}
          {s.routes.map((r) => {
            const d = 'M' + locations[r.from].join(',') + ' L' + locations[r.to].join(',')
            return (
              <g key={d}>
                <path d={d} stroke={accents[r.from]} strokeWidth=".48" opacity=".8" />
                {!quiet && (
                  <circle r="1" fill="white">
                    <animateMotion path={d} dur={4 / r.units + 's'} repeatCount="indefinite" />
                  </circle>
                )}
              </g>
            )
          })}
        </svg>
        {worlds.map((name, i) => {
          const b = s.bases[i]
          return (
            <button
              key={name}
              className={'planet' + (b.fed ? ' supplied' : '')}
              title={
                i && b.level
                  ? name +
                    ' · Level ' +
                    b.level +
                    ' · Population ' +
                    b.pop +
                    (b.fed ? ' · Supplied' : ' · Waiting for imports')
                  : name
              }
              onClick={report}
              style={{ left: locations[i][0] + '%', top: locations[i][1] + '%', color: accents[i] }}
            >
              <Globe index={i} seed={g.seed} level={b.level} pop={b.pop} lit={b.fed} />
              {b.level > 0 && (
                <span className="baseLevel" aria-hidden="true">
                  L{b.level}
                </span>
              )}
              {!quiet && !g.mode && g.mission === finale && (
                <i className="arrival" aria-hidden="true" style={{ animationDelay: i * 0.16 + 's' }} />
              )}
              <b>
                {i ? i + ' · ' : ''}
                {name}
              </b>
              <small>
                {!i
                  ? s.ships + ' ships'
                  : !b.level
                    ? 'Unsettled'
                    : products[i] + ' +' + outputRate(s, i) + ' · ' + (b.fed ? '✓ ' : '') + b.pop}
              </small>
            </button>
          )
        })}
      </div>
      <div className="orbStats">
        <span>{s.hull} hull</span>
        <span>{s.engine} engine</span>
        <span>
          {s.routes.length}/{s.ships * 2} routes
        </span>
        <span>
          {s.streak}/{g.mode === 'Endless automation' ? 4 : g.mode === 'Boss trials' ? 10 : 12} stable
        </span>
      </div>
    </>
  )
}
const guidance = [
  'rover("east") · Collect crystals, then dock on X.',
  'rover("east") · Slide to a wall. Only stops collect cores. Finish on X.',
  'pulse(x, y) · Turn off every light.',
  'lift(0, 1) · Move one top ring. Smaller above larger.',
  'pour(-1, 0) · Fill from −1 or drain to −1.',
]
export function Field({ b }: { b: Board }) {
  const [focus, setFocus] = useState(-1)
  const w = b.width,
    active = b.kind === 2 && focus >= 0 ? pulse(b, focus) : []
  const target =
    b.kind === 2
      ? b.mode + ' · ' + b.toggles.length + ' lit'
      : b.kind === 3
        ? 'Target post ' + b.exit
        : b.kind === 4
          ? 'Measure ' + b.target + ' L'
          : b.left.length + ' left'
  return (
    <>
      <div className="orbStats">
        <b>{target}</b>
        <span>
          {b.turns} moves · Target {b.par}
        </span>
      </div>
      {b.kind <= 2 ? (
        <div className="fieldCells" style={{ gridTemplateColumns: 'repeat(' + w + ', 1fr)' }}>
          {Array.from({ length: w * w }, (_, i) => {
            const what =
              b.kind === 2
                ? b.toggles.includes(i)
                  ? 'lit'
                  : 'dark'
                : b.walls.includes(i)
                  ? 'wall'
                  : b.pos === i
                    ? 'bot'
                    : b.left.includes(i)
                      ? 'sample'
                      : b.exit === i
                        ? 'exit'
                        : 'clear'
            const coord = (i % w) + ',' + Math.floor(i / w)
            return (
              <button
                key={i}
                onFocus={() => setFocus(i)}
                onMouseEnter={() => setFocus(i)}
                onClick={() => setFocus(i)}
                title={coord + ' · ' + what}
                className={
                  what +
                  (active.includes(i) ? ' affected' : '') +
                  (i === b.exit && b.kind !== 2 ? ' dock' : '')
                }
              >
                {i < w && <small className="col">{i}</small>}
                {i % w === 0 && <small className="rowNum">{Math.floor(i / w)}</small>}
                {what === 'bot' ? (
                  <span className="roverBody" />
                ) : what === 'sample' ? (
                  '◆'
                ) : what === 'exit' ? (
                  'X'
                ) : what === 'wall' ? (
                  ''
                ) : what === 'lit' ? (
                  '✦'
                ) : what === 'dark' ? (
                  '·'
                ) : (
                  ''
                )}
              </button>
            )
          })}
        </div>
      ) : (
        <div className="fieldPosts">
          {(b.kind === 3 ? b.stacks : b.caps).map((value, i) => (
            <div key={i} className={i === b.exit && b.kind === 3 ? 'dest' : ''}>
              <div className={b.kind === 3 ? 'post' : 'tank'}>
                {Array.isArray(value) ? (
                  value.map((r) => (
                    <b key={r} style={{ width: 25 + (70 * r) / b.target + '%' }}>
                      {r}
                    </b>
                  ))
                ) : (
                  <>
                    <i style={{ height: (b.amount[i] / value) * 100 + '%' }} />
                    <b>
                      {b.amount[i]} / {value} L
                    </b>
                  </>
                )}
              </div>
              <span>{i}</span>
            </div>
          ))}
        </div>
      )}
      <div className="orbInstructions">
        {guidance[b.kind]}
        {b.kind === 2 && (
          <div>
            {b.mode === 'diagonal'
              ? 'Diagonal neighbors'
              : b.mode === 'wrap'
                ? 'Orthogonal neighbors wrap around edges'
                : 'Orthogonal neighbors'}{' '}
            · Select a tile to preview
          </div>
        )}
      </div>
    </>
  )
}
export function Orbit({
  g,
  back,
  guide,
  quiet,
  restart,
  sector,
  chain,
  disabled,
  busy,
}: {
  g: Game
  back: () => void
  guide: () => void
  quiet: boolean
  restart: () => void
  sector?: () => void
  chain: boolean
  disabled: boolean
  busy: boolean
}) {
  const b = g.space.board
  return (
    <section className="orbit" style={{ '--accent': accents[b ? b.kind + 1 : 0] } as CSSProperties}>
      <div className="orbRow">
        <button onClick={back}>
          <Rocket size={17} />
          {b ? 'Sites' : 'Skyworks'}
        </button>
        <b>
          {b
            ? worlds[b.kind + 1] + ' · ' + (b.level + 1) + '/12'
            : g.bag.plate + ' plates · ' + g.bag.bread + ' bread'}
        </b>
        {sector && (
          <button
            className="sector"
            aria-pressed={chain}
            disabled={disabled && !chain}
            title="Run your script on each field until the first miss or the last field"
            onClick={sector}
          >
            {chain ? 'End series' : 'Run series'}
          </button>
        )}
        {b && (
          <button title="Reset field" onClick={restart} disabled={busy || g.done}>
            <RotateCcw size={16} />
          </button>
        )}
        <button onClick={guide}>
          <BookOpen size={17} />
          Manual
        </button>
      </div>
      {b ? (
        <Field b={b} key={b.kind + '-' + b.level + '-' + b.seed} />
      ) : (
        <System g={g} report={guide} quiet={quiet} />
      )}
    </section>
  )
}
export function SpaceManual({ s }: { s: Space }) {
  const b = s.board
  return (
    <>
      {b && (
        <>
          <h3>
            {families[b.kind]} · Target {b.par} moves
          </h3>
          <p>
            Earn a star by matching or beating the target. Run series tests your own program on
            successive fields on this planet. It stops at an unfinished field or an error. End series
            keeps the current run going. Stop interrupts it.
          </p>
          <p>
            {guidance[b.kind]} The top left cell is (0, 0). Read get_field() for the live state. Use
            reset_field() to retry.
          </p>
        </>
      )}
      <details open={!b}>
        <summary>
          <OrbitIcon size={15} /> Colony ledger
        </summary>
        <p>
          Every four ticks each colony makes twice its level in goods. Each resident needs one unit of
          both imports per cycle. A stable cycle covers every city with regular deliveries and enough
          production to sustain both outgoing routes.
        </p>
        {planets.map((i) => {
          const base = s.bases[i]
          return (
            <section key={i}>
              <strong>
                {i} · {worlds[i]} · {base.level ? 'Level ' + base.level : 'Unsettled'}
              </strong>
              <p>
                {base.stock[i]} {products[i]} in storage · Export to {destinations(i).join(' and ')} ·
                Population {base.pop}
              </p>
              {suppliers(i).map((k) => (
                <div key={k}>
                  {products[k]} from {k} · {s.routes.find((r) => r.from === k && r.to === i)?.units ?? 0}{' '}
                  / {base.pop} per cycle
                </div>
              ))}
            </section>
          )
        })}
      </details>
      {Object.entries(orbitAPI)
        .filter(
          ([k]) =>
            !b ||
            ['get_field', 'reset_field', ['rover', 'rover', 'pulse', 'lift', 'pour'][b.kind]].includes(
              k,
            ),
        )
        .map(([k, v]) => (
          <section key={k}>
            <code>{k + v.split('|')[0]}</code>
            <p>{v.split('|')[1]}</p>
          </section>
        ))}
    </>
  )
}
