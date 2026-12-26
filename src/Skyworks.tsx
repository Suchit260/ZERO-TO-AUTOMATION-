import { useState } from 'react'
import { CloudSun, Cable, Cog, Cpu, Zap } from 'lucide-react'
import { Pixel } from './Brand'
import {
  flights,
  machines,
  costs,
  coords,
  destination,
  hangar,
  linked,
  type Sky,
  type Method,
} from './sky'
import { skyAPI } from './skyLessons'
import type { Game } from './sim'

export function SkyHUD({ g, report }: { g: Game; report: () => void }) {
  return (
    <div className="hud freight">
      <button onClick={report} title="Skyworks report">
        <CloudSun /> Skyworks
      </button>
      <button onClick={report} title="Plates">
        <Pixel name="plate" />
        {g.bag.plate}
      </button>
      <button onClick={report} title="Coils">
        <Cable />
        {g.sky.coil}
      </button>
      <button onClick={report} title="Rotors">
        <Cog />
        {g.sky.rotor}
      </button>
      <button onClick={report} title="Motors">
        <Cpu />
        {g.sky.motor}
      </button>
    </div>
  )
}
export function SkyStatus({ g, report }: { g: Game; report: () => void }) {
  const s = g.sky
  return (
    <button className="coords botStatus" title="Production and flights" onClick={report}>
      <span>
        <Zap size={13} />
        {s.pads.solar < 0 ? 2 : 4}
      </span>
      <span>
        {s.route.length
          ? (s.returning ? 'Back ' : 'Kite ') + s.route.length
          : 'Cycle ' + (4 - (g.tick % 4))}
      </span>
      <span>✓ {s.delivered}</span>
    </button>
  )
}
const recipe = {
  winder: 'WIND · 1 plate → 2 coils',
  lathe: 'TURN · 1 plate → 1 rotor',
  assembler: 'MAKE · 1 coil + 1 rotor → 1 motor',
  solar: 'SUN · 2 extra power per cycle',
}
export function SkyTile({ s, x, y }: { s: Sky; x: number; y: number }) {
  const i = y * 11 + x,
    k = machines.find((k) => s.pads[k] === i)
  return (
    <>
      <h3>
        {k ??
          (y < 2
            ? 'Open pad'
            : i === hangar
              ? 'Hangar'
              : i === destination
                ? 'Data center'
                : costs[y][x]
                  ? 'Air lane'
                  : 'Mountain')}{' '}
        · ({x}, {y})
      </h3>
      <p>
        {k
          ? recipe[k]
          : y < 2
            ? 'Install or move a machine here.'
            : costs[y][x]
              ? 'Entry costs ' + costs[y][x] + ' energy.'
              : 'Route around this tile.'}
      </p>
      {y < 2 && (
        <code>
          install("{k ?? machines.find((k) => s.pads[k] < 0) ?? 'assembler'}", {x}, {y})
        </code>
      )}
    </>
  )
}
export function SkyReport({ g }: { g: Game }) {
  const s = g.sky
  return (
    <>
      <h3>Assembly line · {s.pads.solar < 0 ? 2 : 4} power</h3>
      <p>
        Next cycle in {4 - (g.tick % 4)} ticks. Each batch uses one power. Machines run in the order
        below. A missing input pauses that queue. Each gear delivered at the foundry adds one rotor.
      </p>
      {machines.map((k) => (
        <section key={k}>
          <strong>
            {k} · {s.pads[k] < 0 ? 'uninstalled' : coords(s.pads[k]).join(', ')}
          </strong>
          <p>
            {recipe[k]}
            {k !== 'solar' && ' · ' + s.queue[k] + ' queued'}
            {s.last.includes(k) && ' · ran last cycle'}
          </p>
        </section>
      ))}
      <p>
        {linked(s)
          ? 'Linked · up to two motors per cycle.'
          : 'Place the assembler beside both suppliers to double its capacity. Diagonals do not count.'}
      </p>
      <h3>Kite · {s.route.length ? (s.returning ? 'returning' : 'in flight') : 'ready'}</h3>
      <p>
        Fly from BASE (0, 4) to DATA (10, 4). Blue tiles cost 1 energy, storms cost 5 and mountains block
        flight. The return takes 10 free steps.
      </p>
      <p>
        {s.delivered} delivered · {s.charge} energy on latest flight · Best {s.best || '—'}
      </p>
      {[...s.log].reverse().map((e) => (
        <div key={e.tick}>
          Tick {e.tick} · {e.moves} moves · {e.cost} energy
        </div>
      ))}
      <details>
        <summary>Python commands</summary>
        {Object.entries(skyAPI).map(([cmd, v]) => (
          <section key={cmd}>
            <code>{cmd + v.split('|')[0]}</code>
            <p>{v.split('|')[1]}</p>
          </section>
        ))}
      </details>
    </>
  )
}

export function FlightLab() {
  const [method, choose] = useState<Method>('Dijkstra')
  const [step, setStep] = useState(Infinity)
  const { trace, path, cost } = flights[method],
    n = Math.min(step, trace.length),
    current = trace[n - 1],
    done = n === trace.length
  const seen = new Set(trace.slice(0, n).map((e) => e.cell))
  return (
    <div className="lab">
      <div className="algos">
        {(Object.keys(flights) as Method[]).map((k) => (
          <button
            key={k}
            aria-pressed={method === k}
            onClick={() => {
              choose(k)
              setStep(Infinity)
            }}
          >
            {k}
            <span>{flights[k].cost} energy</span>
          </button>
        ))}
      </div>
      <p>
        {method === 'BFS'
          ? 'A queue visits cells in order of move count, ignoring storm costs.'
          : method === 'Dijkstra'
            ? 'Visit the cell with the smallest energy bill so far. Update neighbors when a cheaper route appears.'
            : 'Add the remaining horizontal and vertical distance to the energy used. Each step costs at least one, so this estimate never overshoots.'}
      </p>
      <div className="routeGrid" style={{ gridTemplateColumns: 'repeat(11, 1fr)' }}>
        {costs
          .flat()
          .slice(22)
          .map((v, j) => {
            const i = j + 22
            return (
              <div
                key={i}
                title={coords(i).join(', ')}
                className={
                  !v
                    ? 'wall'
                    : done && path.includes(i)
                      ? 'route'
                      : i === current.cell
                        ? 'checking'
                        : seen.has(i)
                          ? 'seen'
                          : current.frontier.includes(i)
                            ? 'pending'
                            : ''
                }
              >
                {i === hangar ? 'B' : i === destination ? 'D' : v || ''}
              </div>
            )
          })}
      </div>
      <div className="legend">
        <span>Checked</span>
        <span>Frontier</span>
        <span>{done ? 'Route' : 'Current'}</span>
      </div>
      <p>
        {n} checks ·{' '}
        {done
          ? path.length - 1 + ' moves · ' + cost + ' energy'
          : '(' +
            coords(current.cell).join(', ') +
            ') · ' +
            current.score +
            (method === 'BFS' ? ' moves' : ' energy') +
            ' from base'}
      </p>
      <div className="algos">
        <button onClick={() => setStep(1)}>Restart</button>
        <input
          aria-label="Search step"
          type="range"
          min={1}
          max={trace.length}
          value={n}
          onChange={(e) => setStep(+e.target.value)}
        />
        <button disabled={done} onClick={() => setStep(n + 1)}>
          Step
        </button>
        <button onClick={() => setStep(Infinity)}>Finish</button>
      </div>
      <p>B is the base. D is the data center. Numbers are energy costs. Striped tiles block flight.</p>
    </div>
  )
}
