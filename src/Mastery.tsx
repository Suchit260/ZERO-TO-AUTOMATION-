import { useState } from 'react'
import type { Game } from './sim'
import { projects } from './projects'
const topics = [
  [0, 15, 'Field engineer', 'battery.py'],
  [15, 25, 'Automation engineer', 'budget.py'],
  [25, 33, 'Logistics planner', 'routes.py'],
  [33, 41, 'Factory architect', 'buffer.py'],
  [41, 46, 'Systems programmer', 'scheduler.py'],
  [46, 56, 'Data scientist', 'harvest_csv.py'],
  [56, 66, 'Model builder', 'forecast.py'],
  [66, 78, 'Shipwright', 'couriers.py'],
  [78, 138, 'Planetary explorer', 'clusters.py'],
  [138, 150, 'Civilization architect', 'autopilot.py'],
] as const
export const badges = (g: Game) => topics.filter(([_, end]) => g.best[end - 1] !== undefined)
export const engineerTitle = (g: Game) => badges(g).at(-1)?.[2] ?? 'Stranded engineer'
// One due date per skill, measured in completed missions so long breaks never cost progress.
const cards: [number, string, string, string[], number, string][] = [
  [
    1,
    'Function calls',
    'Which expression actually runs a function named collect?',
    ['collect', '"collect()"', 'collect()'],
    2,
    'A name refers to a function. Parentheses call it.',
  ],
  [
    3,
    'Coordinates',
    'Pip is at (2, 3). Where does moving north put Pip?',
    ['(2, 2)', '(3, 3)', '(2, 4)'],
    0,
    'North subtracts one from y.',
  ],
  [
    8,
    'Conditions',
    'Which condition waters only dry seeds?',
    ['seed or dry', 'seed and dry', 'not dry'],
    1,
    'Both conditions must be true at once.',
  ],
  [
    11,
    'Loops',
    'Two rows of three wet seedlings need checking. How many inspections do two nested loops make?',
    ['5', '6', '3'],
    1,
    'Each of the two outer iterations runs all three inner iterations.',
  ],
  [
    16,
    'Return values',
    'A function prints 7 and has no return statement. What value does its caller get?',
    ['7', '0', 'None'],
    2,
    'Printing is a side effect. Use return to send a value back.',
  ],
  [
    21,
    'Stock control',
    'Which condition keeps waiting until at least five plates are ready?',
    ['plates < 5', 'plates == 5', 'plates > 5'],
    0,
    'Keep waiting while stock is below the threshold. Read fresh stock inside the loop.',
  ],
  [
    27,
    'Queues',
    'A conveyor receives A, B, C and removes the oldest item. Which leaves first?',
    ['C', 'A', 'B'],
    1,
    'First in, first out preserves arrival order.',
  ],
  [
    31,
    'Search',
    'Every edge has equal cost. Which structure explores in order of distance?',
    ['Stack', 'Set', 'FIFO queue'],
    2,
    'Each new layer goes behind the current layer.',
  ],
  [
    39,
    'Weighted routes',
    'One path costs 1 + 5 + 1. Another costs four steps of 1. What should an energy planner prefer?',
    ['Four steps', 'Three steps', 'Either'],
    0,
    'Minimize total energy, even if the move count grows.',
  ],
  [
    42,
    'Objects',
    'Where should each bay initialize its private queue?',
    ['In a shared class list', 'In __init__ on self', 'In a global'],
    1,
    'Each constructor call must allocate separate storage.',
  ],
  [
    44,
    'SQL',
    'Which operation totals shipments for each bot?',
    ['ORDER BY bot', 'LIMIT 1', 'SUM(units) GROUP BY bot'],
    2,
    'Grouping separates the records before aggregation.',
  ],
  [
    46,
    'Generators',
    'What pauses a courier while preserving its local state?',
    ['yield', 'break', 'return'],
    0,
    'The caller can resume a generator after a yield.',
  ],
  [
    50,
    'Statistics',
    'Which measure resists a single extreme sensor spike?',
    ['Mean', 'Median', 'Maximum'],
    1,
    'A median depends on rank, limiting the effect of one extreme value.',
  ],
  [
    58,
    'Model evaluation',
    'Where should you measure generalization?',
    ['Training data', 'The first row', 'An unseen test set'],
    2,
    'Keep evaluation observations separate from model fitting.',
  ],
  [
    74,
    'Supply networks',
    'Three consumers each need four units per cycle. What production sustains them?',
    ['12', '7', '4'],
    0,
    'Demand adds across independent consumers.',
  ],
  [
    82,
    'State search',
    'A rover can revisit a square after collecting a crystal. What belongs in the visited key?',
    ['Only position', 'Position and remaining samples', 'Only move count'],
    1,
    'The same location with different cargo leads to different future choices.',
  ],
  [
    140,
    'Autonomy',
    'A shipment of 10 serves demand of 12. What happens to stored reserves each cycle?',
    ['They grow', 'They stay constant', 'They fall by two'],
    2,
    'Stock can hide an unsustainable flow until it runs out.',
  ],
]
export function due(g: Game) {
  const finished = Object.keys(g.best).length
  return cards
    .filter(([n]) => n <= finished && (g.review[n]?.next ?? 0) <= finished)
    .sort(
      ([a], [b]) =>
        (g.hints[b - 1] || 0) +
        (g.attempts[b - 1] || 0) -
        ((g.hints[a - 1] || 0) + (g.attempts[a - 1] || 0)),
    )
}
export function Mastery({
  g,
  save,
  practice,
}: {
  g: Game
  save: () => void
  practice: (p: (typeof projects)[number]) => void
}) {
  const n = Object.keys(g.best).length
  const [active, select] = useState(() => due(g)[0])
  const [answer, pick] = useState(-1)
  const issues = Object.entries(g.errors)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
  const current = topics.find(([start, end]) => g.mission >= start && g.mission < end) ?? topics.at(-1)!
  const course = projects.find((p) => p.name === current[3])!
  return (
    <>
      <h3>
        {engineerTitle(g)} · {g.xp} XP
      </h3>
      <p>
        {n} completed · {Object.keys(g.best).filter((k) => !g.hints[+k]).length} without hints ·{' '}
        {Object.keys(g.portfolio).length} projects
      </p>
      {active ? (
        <section>
          <strong>Recall · {active[1]}</strong>
          <p>{active[2]}</p>
          {active[3].map((s, i) => (
            <button
              key={s}
              className="wide"
              disabled={answer >= 0}
              onClick={() => {
                pick(i)
                const score = i === active[4] ? (g.review[active[0]]?.score || 0) + 1 : 0
                g.review[active[0]] = { score, next: n + Math.min(32, 2 ** score) }
                save()
              }}
            >
              {s}
            </button>
          ))}
          {answer >= 0 && (
            <>
              <p>
                {answer === active[4] ? 'Correct. ' : 'Review this one again after your next mission. '}
                {active[5]}
              </p>
              <button
                className="wide"
                onClick={() => {
                  select(due(g)[0])
                  pick(-1)
                }}
              >
                Continue review
              </button>
            </>
          )}
        </section>
      ) : (
        <p>Review complete for now. New questions unlock as you progress.</p>
      )}
      <button className="wide" onClick={() => practice(course)}>
        Practice · {course.name}
      </button>
      {issues.length > 0 && <p>Frequent errors · {issues.map(([k, v]) => k + ' × ' + v).join(' · ')}</p>}
      {topics.map(([start, end, name]) => {
        const done = Object.keys(g.best).filter((k) => +k >= start && +k < end).length
        return (
          <section key={name}>
            <strong>
              {done === end - start ? '✓ ' : ''}
              {name}
            </strong>
            <div className="pathBar" style={{ gridTemplateColumns: '1fr 70px' }}>
              <div>
                <i style={{ width: (done * 100) / (end - start) + '%' }} />
              </div>
              {done} / {end - start}
            </div>
          </section>
        )
      })}
    </>
  )
}
