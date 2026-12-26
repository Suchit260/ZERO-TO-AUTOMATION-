import type { Project } from './projects'
export const workshops: Project[] = [
  {
    name: 'chain.py',
    fn: 'follow',
    signature: 'follow(links, start)',
    brief:
      'A maintenance robot follows a linked list of pipe junctions. Each dictionary key points to its successor. Return the visited names in order, stopping before a repeated node or an unknown name.',
    note: 'A link stores the next location. A set provides fast membership checks. The traversal needs at most one visit per node.',
    cases: [
      [
        [{ A: 'B', B: 'C', C: 'B' }, 'A'],
        ['A', 'B', 'C'],
      ],
      [[{}, 'A'], []],
      [[{ X: 'X' }, 'X'], ['X']],
      [[{ A: 'B', B: 'C' }, 'B'], ['B']],
    ],
  },
  {
    name: 'lookup.py',
    fn: 'first_fit',
    signature: 'first_fit(sorted_sizes, cargo)',
    brief:
      'The warehouse catalogs bins from smallest to largest. Return the first index with capacity at least cargo, or −1 if none fits. Aim for logarithmic time.',
    note: 'Binary search halves the remaining interval. When the middle bin fits, keep looking to its left. The bisect module provides this operation too.',
    cases: [
      [[[2, 4, 4, 9], 4], 1],
      [[[], 1], -1],
      [[[4], 5], -1],
      [[[3, 7], 2], 0],
      [[[2, 4, 12], 7], 2],
    ],
  },
  {
    name: 'assembly.py',
    fn: 'depth',
    signature: 'depth(tree)',
    brief:
      'A subassembly is a list of smaller subassemblies. An empty list is a raw part with depth 0. Return the largest number of assembly steps from any raw part to the root.',
    note: 'A tree breaks into smaller trees. Handle the leaf first. Recursive calls use stack space proportional to tree depth.',
    cases: [
      [[[]], 0],
      [[[[], []]], 1],
      [[[[[]], [], [[]]]], 2],
      [[[[[[]]]]], 3],
    ],
  },
  {
    name: 'packs.py',
    fn: 'packs',
    signature: 'packs(sizes, target)',
    brief:
      'Choose the fewest whole battery packs that supply exactly target energy. Sizes are positive integers with unlimited stock. Return −1 if the target cannot be reached.',
    note: 'Greedy choices can get stuck. Try dynamic programming. For each amount, reuse the best results for smaller amounts. A table of target + 1 entries uses linear space.',
    cases: [
      [[[1, 3, 4], 6], 2],
      [[[2, 5], 3], -1],
      [[[7], 0], 0],
      [[[5, 8, 12], 16], 2],
      [[[3, 7], 13], 3],
    ],
  },
  {
    name: 'manifest.py',
    fn: 'manifest',
    signature: 'manifest(text)',
    brief:
      'An incoming log has one JSON value per line. Sum the positive integer units from object records. Ignore invalid JSON, missing keys, booleans and other values.',
    note: 'Import json and use a StringIO stream from io to read lines as a file. Catch json.JSONDecodeError. In Python, type(value) is int excludes booleans.',
    cases: [
      [['{"units":3}\nbad line\n{"units":4}'], 7],
      [[''], 0],
      [['[]\n5\n{"units":true}\n{}'], 0],
      [['{"units":-1}\n{"units":"3"}\n{"units":8}'], 8],
    ],
  },
  {
    name: 'allocator.py',
    fn: 'allocate',
    signature: 'allocate(blocks, requests)',
    brief:
      'Simulate memory allocation for a robot operating system. For each request, subtract its size from the first block large enough. Return the chosen indexes, using −1 for requests that cannot fit. Skip failed requests.',
    note: 'A process owns memory for its code and data. First-fit allocation can leave small unusable fragments. Use enumerate and stop at the first match.',
    cases: [
      [
        [
          [6, 4],
          [3, 4, 3],
        ],
        [0, 1, 0],
      ],
      [[[], [2]], [-1]],
      [
        [
          [1, 1],
          [2, 1],
        ],
        [-1, 0],
      ],
      [[[5, 7], []], []],
    ],
  },
  {
    name: 'interlock.py',
    fn: 'deadlock',
    signature: 'deadlock(waits)',
    brief:
      'Each worker can wait on at most one other worker. A dictionary maps blocked workers to the workers they need. Return True when any circular wait exists, including self-waits.',
    note: 'Threads may share resources inside a process. Distinguish a node on the current path from a previously completed path. Only the first signals deadlock.',
    cases: [
      [[{ A: 'B', B: 'C', C: 'A' }], true],
      [[{ A: 'C', B: 'C', C: 'D' }], false],
      [[{}], false],
      [[{ X: 'Z', A: 'A' }], true],
    ],
  },
  {
    name: 'mutex.py',
    fn: 'safe',
    signature: 'safe(events)',
    brief:
      'Two robot threads share a machine. Each event is [worker, action]. A worker must acquire an idle machine before using or releasing it. Return True only for valid traces that end unlocked. Actions are acquire, use and release.',
    note: 'Track one owner. An exclusive lock prevents conflicting writes. Release must come from the current owner. This exercise models synchronization in a deterministic event trace.',
    cases: [
      [
        [
          [
            ['A', 'acquire'],
            ['A', 'use'],
            ['A', 'release'],
          ],
        ],
        true,
      ],
      [
        [
          [
            ['A', 'acquire'],
            ['B', 'use'],
            ['A', 'release'],
          ],
        ],
        false,
      ],
      [
        [
          [
            ['A', 'acquire'],
            ['A', 'acquire'],
          ],
        ],
        false,
      ],
      [[[['A', 'acquire']]], false],
      [[[]], true],
    ],
  },
]
