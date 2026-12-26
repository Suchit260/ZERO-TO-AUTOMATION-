// Standalone tasks run without the robot API. Their files export as ordinary Python.
import { assignments } from './operations'
import { workshops } from './workshops'
export type Project = {
  template?: string
  name: string
  fn: string
  brief: string
  signature: string
  note: string
  cases: [unknown[], unknown][]
}
export const projects: Project[] = [
  {
    name: 'battery.py',
    fn: 'trips',
    signature: 'trips(energy, cost)',
    brief:
      'A delivery bike uses a fixed amount of energy per trip. Return the number of complete trips possible. A non-positive cost should return 0.',
    note: 'Think of each trip as one move by Pip. Floor division // keeps only whole trips.',
    cases: [
      [[10, 3], 3],
      [[0, 3], 0],
      [[32, 4], 8],
      [[9, 0], 0],
      [[13, -2], 0],
    ],
  },
  {
    name: 'budget.py',
    fn: 'balance',
    signature: 'balance(start, expenses)',
    brief:
      'Write an expense tracker. Return the amount left after subtracting each expense. Negative expenses are refunds.',
    note: 'Treat the budget like a resource stock. Loop over each amount and update the balance.',
    cases: [
      [[100, [40, 10]], 50],
      [[20, []], 20],
      [[30, [40, -5]], -5],
      [[6, [2, 3, 4]], -3],
    ],
  },
  {
    name: 'restock.py',
    fn: 'restock',
    signature: 'restock(stock, targets)',
    brief:
      'Return a dictionary of items below their target quantities and how many more to order. Missing items have zero stock.',
    note: 'This is the same decision a factory makes to order ingredients. Try dictionary.get(key, 0).',
    cases: [
      [[{ paper: 1 }, { paper: 3 }], { paper: 2 }],
      [[{ wood: 8 }, { stone: 2, wood: 4 }], { stone: 2 }],
      [
        [
          { pens: 1, clips: 2 },
          { clips: 2, pens: 2 },
        ],
        { pens: 1 },
      ],
      [[{}, {}], {}],
    ],
  },
  {
    name: 'dispatch.py',
    fn: 'schedule',
    signature: 'schedule(jobs)',
    brief:
      'Each job is a list containing its name, priority and duration. Return the names in descending priority order. For equal priorities run shorter jobs first. Keep input order for exact ties.',
    note: 'Use sorted with a key function that returns a tuple. Negating one number reverses that part of the ordering.',
    cases: [
      [
        [
          [
            ['wash', 2, 8],
            ['pack', 3, 2],
            ['mill', 2, 3],
          ],
        ],
        ['pack', 'mill', 'wash'],
      ],
      [
        [
          [
            ['b', 1, 1],
            ['a', 1, 1],
            ['c', 0, 3],
          ],
        ],
        ['b', 'a', 'c'],
      ],
      [
        [
          [
            ['east', 0, 1],
            ['west', 4, 1],
          ],
        ],
        ['west', 'east'],
      ],
      [[[]], []],
    ],
  },
  {
    name: 'routes.py',
    fn: 'distance',
    signature: 'distance(rows)',
    brief:
      'Find the fewest steps from S to G on a rectangular map of strings. Move up, down, left or right. A # blocks the way. Return -1 if G cannot be reached.',
    note: 'Use a deque of (x, y, steps) tuples. Mark a tile seen when you add it to the queue. The first visit to G gives its shortest distance.',
    cases: [
      [[['S#G', '...']], 4],
      [[['G..S']], 3],
      [[['S.#', '##G']], -1],
      [[['.S.', '##.', 'G..']], 5],
      [[['S.', 'G.']], 1],
    ],
  },
  ...assignments,
  ...workshops,
]
export function starter(p: Project) {
  if (p.template) return p.template
  return (
    '# ' +
    p.brief +
    '\n# Define ' +
    p.signature +
    ' below.\n# Example: ' +
    p.fn +
    '(' +
    p.cases[0][0].map((v) => JSON.stringify(v)).join(', ') +
    ') should return ' +
    (typeof p.cases[0][1] === 'boolean'
      ? p.cases[0][1]
        ? 'True'
        : 'False'
      : JSON.stringify(p.cases[0][1])) +
    '\n\n'
  )
}
