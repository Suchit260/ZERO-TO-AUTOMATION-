import { useState } from 'react'
import {
  Check,
  LockKeyhole,
  Droplets,
  BatteryCharging,
  FastForward,
  Pickaxe,
  RadioTower,
  Factory,
  Sprout,
  Drill,
  Activity,
} from 'lucide-react'
import { type Game, type Mod, upgrades, requires, price, prerequisite, canPay, type Item } from './sim'
import { Pixel } from './Brand'
import './research.css'

const layout = {
  servo: [0, 0, FastForward],
  land: [0, 1, RadioTower],
  battery: [0, 2, BatteryCharging],
  spray: [1, 0, Droplets],
  auto: [1, 1, Factory],
  drill: [1, 2, Pickaxe],
  farm: [2, 0, Sprout],
  rig: [2, 2, Drill],
} as const

export function Research({ g, busy, install }: { g: Game; busy: boolean; install: (id: Mod) => void }) {
  const owned = (id: Mod) => g.mods.includes(id)
  const hint: Mod =
    g.mission === 14
      ? 'land'
      : g.mission === 18
        ? 'auto'
        : g.mission === 21
          ? owned('spray')
            ? 'farm'
            : 'spray'
          : g.mission === 22
            ? owned('drill')
              ? 'rig'
              : 'drill'
            : 'servo'
  const [choice, select] = useState<Mod>(hint)
  const u = upgrades.find((v) => v.id === choice)!
  const blocked = prerequisite(g, choice)
  return (
    <>
      <div className="research-caption">
        <b>Research tree</b>
        <small>
          {g.mods.length} / {upgrades.length} installed
        </small>
      </div>
      <div className="research">
        <svg viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">
          {upgrades.flatMap(({ id }) =>
            requires[id].map((prev) => {
              const [x, y] = layout[prev],
                [a, b] = layout[id]
              return (
                <path
                  key={prev + id}
                  d={`M${x * 100 + 50} ${y * 100 + 50} H${x * 100 + 100} V${100 * b + 50} H${100 * a + 50}`}
                  stroke={owned(prev) ? '#62dfb0' : '#46546a'}
                  strokeWidth={2}
                  fill="none"
                  strokeDasharray={owned(prev) ? 'none' : '5 3'}
                />
              )
            }),
          )}
        </svg>
        {upgrades.map(({ id, name, cost }) => {
          const [x, y, Icon] = layout[id]
          const status = owned(id)
            ? 'installed'
            : prerequisite(g, id)
              ? 'blocked'
              : canPay(g, cost)
                ? 'available'
                : 'saving'
          return (
            <button
              className={status}
              key={id}
              onClick={() => select(id)}
              aria-label={name}
              aria-pressed={choice === id}
              style={{ gridColumn: x + 1, gridRow: y + 1 }}
            >
              <Icon />
              {name}
              {status === 'installed' ? <Check /> : status === 'blocked' ? <LockKeyhole /> : null}
            </button>
          )
        })}
        <div className="relay" style={{ gridColumn: 3, gridRow: 2 }}>
          <Activity />
          {g.repaired ? 'Relay online' : 'Relay offline'}
        </div>
      </div>
      <div className="researchInfo">
        <h3>{u.name}</h3>
        <p>{u.desc}</p>
        <div className="materials">
          {Object.entries(u.cost).map(([item, n]) => (
            <span key={item} className={g.bag[item as Item] < n && !owned(choice) ? 'warn' : 'ok'}>
              <Pixel name={item} />
              {g.bag[item as Item]} / {n} {item}
            </span>
          ))}
        </div>
        {blocked && <p className="dependency">{blocked}</p>}
        <button
          className="primary wide"
          disabled={busy || owned(choice) || !canPay(g, u.cost) || !!blocked}
          onClick={() => install(choice)}
        >
          {owned(choice) ? 'Installed ✓' : busy ? 'Stop code to install' : 'Install · ' + price(u.cost)}
        </button>
      </div>
    </>
  )
}

export function Batches({ g }: { g: Game }) {
  const { history, streak } = g.plant
  return (
    <div className="batches">
      <h3>Production · {6 - (g.tick % 6)} ticks to next batch</h3>
      <p>Full supply streak · {streak} cycles</p>
      {(['mill', 'furnace'] as const).map((k) => {
        const input = k === 'mill' ? 'wheat' : 'ore',
          output = k === 'mill' ? 'bread' : 'plate'
        return (
          <div className="lineState" key={k}>
            <Pixel name={output} /> <b>{k}</b>
            <span>
              {!g.built.includes(k)
                ? 'Unbuilt'
                : !g.plant[k]
                  ? 'Paused'
                  : g.bag[input] >= 2
                    ? 'Ready'
                    : (g.mods.includes(k === 'mill' ? 'farm' : 'rig') ? 'Awaiting ' : 'Needs ') + input}
            </span>
            <small>
              {history.reduce((sum, r) => sum + r[output], 0)} / {history.length} batches
            </small>
          </div>
        )
      })}
      <div className="chart" aria-label="Recent automatic production">
        {(['grain', 'ore', 'bread', 'plate'] as const).map((key) => (
          <div key={key}>
            <b>{key}</b>
            {history.map((r) => (
              <span
                className={r[key] ? 'produced' : ''}
                title={'Tick ' + r.tick + ' · ' + key + ' +' + r[key]}
                key={r.tick}
              >
                {r[key] || '·'}
              </span>
            ))}
          </div>
        ))}
      </div>
      <small>Automatic output per cycle · newest on right</small>
      <p>
        Use <code>pause_line("mill")</code> to save wheat. Use <code>start_line("mill")</code> to resume
        baking. The furnace accepts the same controls.
      </p>
    </div>
  )
}
