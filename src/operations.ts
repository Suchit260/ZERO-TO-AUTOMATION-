import type { Project } from './projects'
import type { Lesson } from './campaign'
import { science } from './science'
export const centerStart = 41
export type Assignment = Project & {
  title: string
  mode: 'buffer' | 'inheritance' | 'sql' | 'schedule' | 'workers' | 'plot' | 'science'
  goal: string
  concept: string
  plan: string
  pseudo: string
  blanks: string
  template: string
  target: string
  example: string
}
export const assignments: Assignment[] = [
  {
    name: 'buffer.py',
    fn: 'Buffer',
    signature: 'Buffer(capacity)',
    mode: 'buffer',
    title: 'The Loading Bay',
    goal: 'Build a bounded cargo queue in buffer.py.',
    brief:
      'Define a Buffer class. push(item) stores a label and returns True, or False when full. pop() removes the oldest label and returns it, or None when empty. Each bay owns its storage.',
    note: 'Try two separate bays. Loading one should never change what the other contains.',
    concept: 'A constructor initializes each object. Methods protect the rules for changing its state.',
    plan: 'Save capacity and an empty queue on self in __init__. Check space before each append. Remove from the front only when there is cargo.',
    pseudo:
      'PUSH if space → store and accept, otherwise reject. POP if nonempty → remove first, otherwise None.',
    blanks:
      'def push(self, item):\n    if len(self.items) >= ____:\n        return False\n    self.items.append(____)\n    return True',
    template:
      'class Buffer:\n    def __init__(self, capacity):\n        pass\n\n    def push(self, item):\n        pass\n\n    def pop(self):\n        pass\n',
    target: 'Use collections.deque for constant-time removal from the front.',
    example:
      'bay = Buffer(1)\nbay.push("coil")   # True\nbay.push("gear")   # False\nbay.pop()          # "coil"',
    cases: [
      [
        [1, [[0, 'coil'], [0, 'gear'], [1], [0], [0]]],
        [true, false, null, 'coil', null],
      ],
      [
        [2, [[0, 'a'], [1, 'c'], [0, 'b'], [1], [0], [0, 'd'], [0], [0]]],
        [true, true, true, 'c', 'a', true, 'b', 'd'],
      ],
      [
        [0, [[0, 'a'], [1, 'b'], [0]]],
        [false, false, null],
      ],
      [
        [3, [[1, ''], [1, 'r'], [0, 'u'], [1], [0], [1], [1]]],
        [true, true, true, '', 'u', 'r', null],
      ],
    ],
  },
  {
    name: 'fleet.py',
    fn: 'Freighter',
    signature: 'Freighter(energy)',
    mode: 'inheritance',
    title: 'Heavy Lift',
    goal: 'Extend Drone with a cargo model in fleet.py.',
    brief:
      'Drone.fly(steps) spends one energy per step. Define a Freighter subclass that spends twice as much. Both return True on success. Return False and preserve energy when a trip is too costly.',
    note: 'Keep the supplied Drone class. The flight controller calls fly on both types.',
    concept: 'Polymorphism lets one caller use the same method on different types of drone.',
    plan: 'Inherit the constructor. Override fly, converting steps to the energy cost before calling the parent method.',
    pseudo: 'FREIGHTER inherits DRONE → FLY using base method with doubled steps',
    blanks: 'class Freighter(____):\n    def fly(self, steps):\n        return super().fly(____)',
    template:
      'class Drone:\n    def __init__(self, energy):\n        self.energy = energy\n\n    def fly(self, steps):\n        if steps > self.energy:\n            return False\n        self.energy -= steps\n        return True\n\n\nclass Freighter(Drone):\n    pass\n',
    example: 'kite = Freighter(7)\nkite.fly(4)   # False\nkite.fly(3)   # True\nkite.energy   # 1',
    target: 'Keep the battery check in one method shared by both drone types.',
    cases: [
      [
        [7, [4, 3]],
        [
          [
            [true, 3],
            [true, 0],
          ],
          [
            [false, 7],
            [true, 1],
          ],
        ],
      ],
      [
        [0, [0, 1]],
        [
          [
            [true, 0],
            [false, 0],
          ],
          [
            [true, 0],
            [false, 0],
          ],
        ],
      ],
      [
        [10, [5, 4, 1]],
        [
          [
            [true, 5],
            [true, 1],
            [true, 0],
          ],
          [
            [true, 0],
            [false, 0],
            [false, 0],
          ],
        ],
      ],
    ],
  },
  {
    name: 'ledger.py',
    fn: 'totals',
    signature: 'totals(db)',
    mode: 'sql',
    title: 'Freight Ledger',
    goal: 'Summarize courier deliveries in ledger.py using SQL.',
    brief:
      'The SQLite connection db has a deliveries(bot TEXT, units INTEGER) table. Return a list of (bot, total units) rows sorted by total descending, then name ascending. An empty table returns [].',
    note: 'Each row describes one shipment. A courier may appear several times.',
    concept: 'GROUP BY partitions the rows. SUM combines the units for each courier.',
    plan: 'Use db.execute with a SELECT query. Give SUM(units) an alias, group by bot and order by two columns. Fetch all the results.',
    pseudo:
      'SELECT bot and total FROM deliveries → GROUP BY courier → ORDER BY total descending, name ascending',
    blanks:
      'return db.execute("""\n    SELECT bot, SUM(____) AS total\n    FROM deliveries GROUP BY ____\n    ORDER BY total ____, bot ASC\n""").fetchall()',
    template:
      'def totals(db):\n    # deliveries(bot TEXT, units INTEGER)\n    query = """\n        SELECT * FROM deliveries\n    """\n    return db.execute(query).fetchall()\n',
    example: '[("Ash", 1), ("Moss", 3), ("Ash", 4)]\n→ [("Ash", 5), ("Moss", 3)]',
    target: 'Return the report in a single query without sorting in Python.',
    cases: [
      [
        [
          [
            ['Ash', 1],
            ['Moss', 3],
            ['Ash', 4],
          ],
        ],
        [
          ['Ash', 5],
          ['Moss', 3],
        ],
      ],
      [[[]], []],
      [
        [
          [
            ['Kite', 7],
            ['Ash', 7],
            ['Moss', 2],
            ['Moss', 6],
          ],
        ],
        [
          ['Moss', 8],
          ['Ash', 7],
          ['Kite', 7],
        ],
      ],
      [
        [
          [
            ["O'Neil", 0],
            ['Ash', 0],
          ],
        ],
        [
          ['Ash', 0],
          ["O'Neil", 0],
        ],
      ],
    ],
  },
  {
    name: 'scheduler.py',
    fn: 'schedule',
    signature: 'schedule(jobs)',
    mode: 'schedule',
    title: 'Short Jobs First',
    goal: 'Schedule one shared press in scheduler.py.',
    brief:
      'Each job is [name, arrival time, duration]. Start at time 0. Run the shortest available job to completion. Break ties by original list position. Skip idle gaps. Return the job names in execution order.',
    note: 'An urgent job that arrives later cannot interrupt a busy press.',
    concept:
      'A scheduler chooses among ready jobs. A priority queue can keep the shortest job at the front.',
    plan: 'Track the clock and original positions. If nothing is ready, jump to the next arrival. Select by duration then index, remove the job and advance the clock.',
    pseudo:
      'WHILE jobs remain → advance to next work if idle → choose shortest ready job → add duration',
    blanks:
      'pending = list(enumerate(jobs))\nclock = 0\nwhile pending:\n    clock = max(clock, min(j[1] for i,j in pending))\n    ready = [(j[2], i, j) for i,j in pending if ____]\n    duration, i, job = min(ready)\n    pending.remove((i, job))\n    # record the name and advance the clock',
    template:
      'def schedule(jobs):\n    # Each job is [name, arrival, duration]\n    result = []\n    return result\n',
    example: '[["A", 0, 4], ["B", 1, 3], ["C", 2, 1]]\n→ ["A", "C", "B"]',
    target: 'Use heapq to keep scheduling time within O(n log n).',
    cases: [
      [
        [
          [
            ['A', 0, 4],
            ['B', 1, 3],
            ['C', 2, 1],
          ],
        ],
        ['A', 'C', 'B'],
      ],
      [[[]], []],
      [
        [
          [
            ['gear', 5, 2],
            ['plate', 5, 2],
            ['coil', 12, 1],
          ],
        ],
        ['gear', 'plate', 'coil'],
      ],
      [
        [
          [
            ['X', 9, 1],
            ['Y', 0, 5],
            ['Z', 0, 2],
            ['W', 1, 2],
          ],
        ],
        ['Z', 'W', 'Y', 'X'],
      ],
      [
        [
          [
            ['X', 1, 2],
            ['Y', 0, 2],
            ['Z', 0, 2],
          ],
        ],
        ['Y', 'X', 'Z'],
      ],
    ],
  },
  {
    name: 'couriers.py',
    fn: 'courier',
    signature: 'courier(shared)',
    mode: 'workers',
    title: 'Change of Shift',
    goal: 'Share one queue between two workers in couriers.py.',
    brief:
      'Write a generator that takes one label from the left of a shared deque, yields that label, then checks again on its next turn. Stop when empty. Moss and Ash alternate, and new labels can arrive between turns.',
    note: 'Both workers see the same deque. Avoid copying it or reserving more than one label.',
    concept: 'A generator suspends at yield. Another worker can use the queue before the next resume.',
    plan: 'While the deque contains work, remove the oldest label and immediately yield it. Let the loop condition check for changes after each turn.',
    pseudo: 'WHILE shared has cargo → CLAIM leftmost label → YIELD label to controller',
    blanks: 'def courier(shared):\n    while ____:\n        item = shared.____()\n        yield ____',
    template: 'def courier(shared):\n    # shared is a collections.deque\n    pass\n',
    example: 'queue  [A, B, C]   + D after turn 1\nMoss    A     C\nAsh        B     D',
    target: 'Use constant extra memory per worker even when the queue is long.',
    cases: [
      [
        [['A', 'B', 'C'], ['D']],
        ['A', 'B', 'C', 'D'],
      ],
      [
        [['ore'], ['rotor', 'coil']],
        ['ore', 'rotor', 'coil'],
      ],
      [[[], []], []],
      [
        [['x', 'x', 'y', 'z', 'w'], []],
        ['x', 'x', 'y', 'z', 'w'],
      ],
    ],
  },
  ...science,
]
export function chapter(task: Assignment) {
  const i = assignments.indexOf(task)
  const start = i < 5 ? 0 : i < 15 ? 5 : 15
  const group = assignments.slice(start, start + (start === 0 ? 5 : 10))
  return {
    name: start === 0 ? 'Data center' : start === 5 ? 'Science lab' : 'AI lab',
    group,
    index: i - start + 1,
  }
}
export const operations: Lesson[] = assignments.map((a) => [
  a.title,
  a.goal,
  (g) => !!g.portfolio[a.name],
  a.note,
  a.concept,
  a.plan,
  a.pseudo,
  a.blanks,
])
