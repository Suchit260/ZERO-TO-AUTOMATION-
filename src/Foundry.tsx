import { Boxes, Factory, Truck, ArrowRightLeft, Cog } from 'lucide-react'
import { Pixel } from './Brand'
import { connected, names, id, xy, PRESS, HOPPER, DEPOT, WALLS, optimum, type Yard } from './yard'
import { paint } from './foundryArt'
import type { Game } from './sim'
import { yardAPI } from './yardLessons'
import './foundry.css'
export function FactoryHUD({ g, report }: { g: Game; report: () => void }) {
  const y = g.yard
  return (
    <div className="hud freight">
      <button onClick={report} title="Foundry report">
        <Factory /> Foundry
      </button>
      <button onClick={report} title="Island plates">
        <Pixel name="plate" />
        {g.bag.plate}
      </button>
      <button onClick={report} title="Gears ready">
        <Cog />
        {y.gears}
      </button>
      <button onClick={report} title="Delivered gears">
        <Truck />
        {y.delivered}
      </button>
    </div>
  )
}
export function FactoryStatus({ y, report }: { y: Yard; report: () => void }) {
  return (
    <button className="coords botStatus" onClick={report} title="Inspect couriers">
      {names.map((n) => (
        <span key={n} style={{ color: paint[n] }}>
          {n} {y.bots[n].blocked ? '!' : xy(y.bots[n].pos).join(',')}
          {y.bots[n].loaded ? ' ⚙' : ''}
        </span>
      ))}
    </button>
  )
}
export function YardTile({ y, x, z }: { y: Yard; x: number; z: number }) {
  const i = id(x, z)
  const name = WALLS.includes(i)
    ? 'Steel wall'
    : i === PRESS
      ? 'Gear press'
      : i === DEPOT
        ? 'Delivery depot'
        : i === HOPPER
          ? 'Feed hopper'
          : 'Floor'
  return (
    <>
      <h3>
        {name} · ({x}, {z})
      </h3>
      <p>
        {i === PRESS
          ? 'Plates turn into gears here. Park a courier to collect one.'
          : i === DEPOT
            ? 'A loaded courier drops off its gear here. Move it off the pad for the next arrival.'
            : WALLS.includes(i)
              ? 'This tile blocks couriers and belts.'
              : i === HOPPER
                ? 'Start here with an outgoing belt. Once connected, call feed() once per plate.'
                : 'Couriers can cross this tile and any belt placed on it.'}
      </p>
      {y.belts[i] && (
        <p>
          Conveyor facing {y.belts[i]} {y.cargo.includes(i) ? '· Carrying a plate' : ''}
        </p>
      )}
      {names.map(
        (n) =>
          y.bots[n].pos === i && (
            <p key={n}>
              {n} · {y.bots[n].loaded ? 'Loaded' : 'Empty'} · {y.bots[n].route.length} steps left
            </p>
          ),
      )}
      {!WALLS.includes(i) && i !== PRESS && i !== DEPOT && (
        <p>
          Set a direction with{' '}
          <code>
            belt({x}, {z}, "…")
          </code>
          . Use "clear" to remove this section.
        </p>
      )}
    </>
  )
}
export function Report({ g }: { g: Game }) {
  const y = g.yard
  return (
    <>
      <h3>Foundry · tick {g.tick}</h3>
      <p>Hopper (0, 1) → press (4, 1) → depot (8, 5)</p>
      <div className="lineState">
        <ArrowRightLeft />
        <b className={connected(y) ? 'ok' : 'warn'}>
          {connected(y) ? 'Connected' : 'Belt incomplete'}
        </b>{' '}
        <small>
          {y.waiting} queued · {y.cargo.length} moving
        </small>
      </div>
      <div className="lineState">
        <Boxes />
        <b>{g.bag.plate} plates</b>
        <small>
          {y.gears} ready · {y.delivered} delivered
        </small>
      </div>
      <p>
        One feed() spends one island plate. The press turns it into a gear on arrival. Use reclaim() if a
        belt gets stuck.
      </p>
      {names.map((n) => {
        const b = y.bots[n]
        return (
          <section key={n}>
            <strong style={{ color: paint[n] }}>
              {n.toUpperCase()} · ({xy(b.pos).join(', ')})
            </strong>
            <p>
              {b.loaded ? 'Carrying a gear' : 'Empty'} · {b.delivered} delivered · {b.route.length} steps
              left
            </p>
            {b.blocked && (
              <p>
                Another courier is in the way. Move it or send a different route. An empty list cancels
                the current route.
              </p>
            )}
            {b.route.length > 0 && (
              <code>
                {b.route.slice(0, 12).join(' → ')}
                {b.route.length > 12 ? ' …' : ''}
              </code>
            )}
          </section>
        )
      })}
      <p>
        Parallel ticks · {y.parallel} · Blocked steps · {y.conflicts}
      </p>
      <h3>Loaded moves per delivery</h3>
      {(
        [
          ['Shortest', optimum],
          ['Personal best', y.best],
          ['Last trip', y.previous],
          ['Prior trip', y.log.at(-2)?.steps ?? 0],
        ] as const
      ).map(([label, n]) => (
        <div className="pathBar" key={label}>
          {label}
          <div>
            <i
              style={{
                width: (n / Math.max(y.previous, y.log.at(-2)?.steps ?? 0, optimum)) * 100 + '%',
              }}
            />
          </div>
          <b>{n || '—'}</b>
        </div>
      ))}
      <p>
        Every step costs one move. Breadth-first search checks all tiles at each distance before trying
        the next distance. The first route it finds takes {optimum} moves
        {y.previous > optimum ? ' and saves ' + (y.previous - optimum) + ' over the last trip' : ''}.
      </p>
      {y.log
        .slice()
        .reverse()
        .map((r) => (
          <div key={r.tick} className="lineState">
            <small>Tick {r.tick}</small>
            <b>{r.bot}</b>
            <small>{r.steps} moves</small>
          </div>
        ))}
      <details>
        <summary>Foundry commands</summary>
        {Object.entries(yardAPI).map(([key, v]) => (
          <section key={key}>
            <code>{key + v.split('|')[0]}</code>
            <p>{v.split('|')[1]}</p>
          </section>
        ))}
      </details>
    </>
  )
}
