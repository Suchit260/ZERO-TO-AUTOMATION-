import { useState } from 'react'
import { searchFloor, PRESS, DEPOT, WIDTH, HEIGHT, WALLS, xy } from './yard'
const runs = { BFS: searchFloor(PRESS, DEPOT, 'BFS'), DFS: searchFloor(PRESS, DEPOT, 'DFS') }
export function SearchLab() {
  const [method, choose] = useState<'BFS' | 'DFS'>('BFS')
  const [cursor, seek] = useState(runs.BFS.trace.length)
  const { trace, path } = runs[method]
  const current = trace[cursor - 1]
  const seen = new Set(trace.slice(0, cursor).map((t) => t.cell))
  const last = cursor === trace.length
  return (
    <div className="lab">
      <p>
        Explore routes from the press to the depot. Each step checks one tile. The simulation clock stays
        still.
      </p>
      <div className="algos">
        {(['BFS', 'DFS'] as const).map((k) => (
          <button
            key={k}
            aria-pressed={k === method}
            onClick={() => {
              choose(k)
              seek(runs[k].trace.length)
            }}
          >
            <b>
              {k} · {k === 'BFS' ? 'Queue' : 'Stack'}
            </b>
            <span>
              {runs[k].trace.length} checks · {runs[k].path.length - 1} moves
            </span>
          </button>
        ))}
      </div>
      <div className="routeGrid" role="img" aria-label={method + ' checked ' + cursor + ' tiles'}>
        {Array.from({ length: WIDTH * HEIGHT }, (_, i) => {
          const step = last ? path.indexOf(i) : -1
          return (
            <div
              key={i}
              className={
                WALLS.includes(i)
                  ? 'wall'
                  : step !== -1
                    ? 'route'
                    : i === current.cell
                      ? 'checking'
                      : seen.has(i)
                        ? 'seen'
                        : current.frontier.includes(i)
                          ? 'pending'
                          : ''
              }
              title={'(' + xy(i).join(', ') + ')'}
            >
              {i === PRESS ? 'IN' : i === DEPOT ? 'OUT' : step > 0 ? step : ''}
            </div>
          )
        })}
      </div>
      <div className="legend">
        <span>Visited</span>
        <span>Waiting</span>
        <span>{last ? 'Route' : 'Current'}</span>
      </div>
      <label>
        Check {cursor} / {trace.length}
        <input
          aria-label="Search progress"
          type="range"
          min="1"
          max={trace.length}
          value={cursor}
          onChange={(e) => seek(+e.target.value)}
        />
      </label>
      <div className="algos">
        <button disabled={cursor === 1} onClick={() => seek(1)}>
          Restart
        </button>
        <button disabled={last} onClick={() => seek(cursor + 1)}>
          Step
        </button>
        <button disabled={last} onClick={() => seek(trace.length)}>
          Finish
        </button>
      </div>
      <p>
        {method === 'BFS'
          ? 'Breadth-first search takes the oldest waiting tile first. It explores in distance order, so the first route to the goal has the fewest moves on this grid.'
          : 'Depth-first search takes the newest tile first. It checks fewer tiles here but the first route it finds costs eight extra moves.'}
      </p>
      <p>
        The waiting list holds {current.frontier.length} tiles. Both searches remember visited
        coordinates in a set to avoid loops. They ignore moving couriers.
      </p>
      <code>{method === 'BFS' ? 'cell = queue.popleft()' : 'cell = stack.pop()'}</code>
    </div>
  )
}
