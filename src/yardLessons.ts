import type { Lesson } from './campaign'
import { connected, optimum } from './yard'

export const yardLessons: Lesson[] = [
  [
    'The Missing Link',
    'Connect the hopper at (0, 1) to the press at (4, 1).',
    (g) => connected(g.yard),
    'Point the first belt out of the hopper. Steer around the striped column at (2, 1). The press needs no belt.',
    'A tuple groups a location with a direction. A list keeps those instructions in order.',
    'Choose a detour above or below the obstacle. Include the hopper and each turning tile. Call belt on each tile. Click a floor square to inspect it.',
    'FOR each (x, y, direction) in the route → PLACE a belt',
    'route = [(0, 1, "east"), (1, 1, "____")]\nfor x, y, direction in route:\n    belt(x, y, ____)',
  ],
  [
    'Into the Press',
    'Press two plates into gears.',
    (g) => g.yard.made >= 2,
    'Each feed() puts an island plate onto the conveyor. The press automatically produces one gear per plate.',
    'A queue lets the first item in leave first. Wait while the belt carries the plates.',
    'Check the plate stock. Feed two plates, waiting for your furnace as needed. Advance time until both reach the press.',
    'REPEAT twice → WAIT for stock → FEED → ALLOW time for transit',
    'for _ in range(2):\n    while get_inventory()["plate"] < 1:\n        ____()\n    feed()',
  ],
  [
    'Clock In',
    'Send a courier to pick up a gear.',
    (g) => g.yard.delivered > 0 || Object.values(g.yard.bots).some((b) => b.loaded),
    'Moss starts at (4, 3) and Ash at (3, 2). A courier at the press automatically takes a gear.',
    'A dictionary can contain other dictionaries. Read one courier with get_yard()["robots"]["moss"].',
    'Read a position. Make a list of moves to (4, 1). Dispatch a courier, then wait for it to arrive.',
    'LOOK UP a courier → BUILD a route → DISPATCH → WAIT',
    'bot = get_yard()["robots"]["moss"]\nprint(bot["position"])\ndispatch("moss", ["____"] * 2)',
  ],
  [
    'Freight Run',
    'Deliver a gear to the depot at (8, 5).',
    (g) => g.yard.delivered > 0,
    'A loaded courier drops its gear at the green depot. Cross the long wall through the opening at the bottom.',
    'Concatenating lists joins several legs of a route. Multiply a one-item list to repeat it.',
    'Go south to the gap beside the wall. The tile at (4, 5) is blocked. Cross at row 6, then go north. Keep advancing time.',
    'BUILD each leg → JOIN legs → DISPATCH loaded courier → WAIT',
    'first = ["south"] * 3\nturn = ["____"]\n# Add the remaining legs before dispatching.',
  ],
  [
    'Double Shift',
    'Move Moss and Ash on the same tick.',
    (g) => g.yard.parallel > 0,
    'Couriers work during every action. Give the first a route long enough to keep moving when the next starts.',
    'Use a dictionary to match names with routes. The items() method lets a loop read each pair.',
    'Inspect both positions. Choose separate destinations. Give the first courier at least two steps and send the second before the first finishes.',
    'FOR each worker and route → DISPATCH without waiting between orders',
    'jobs = {"moss": [____], "ash": [____]}\nfor name, path in jobs.items():\n    dispatch(name, ____)',
  ],
  [
    'Two Signatures',
    'Have each courier deliver a gear.',
    (g) => g.yard.bots.ash.delivered > 0 && g.yard.bots.moss.delivered > 0,
    'The depot has room for one robot. Move the last courier away before another arrives.',
    'Use a set to track unique workers. Unlike a list, a set stores each value just once.',
    'Read the delivery counts. Send the missing courier to the press and then to the depot. Clear a blocked path by redirecting the other courier.',
    'FIND courier with no deliveries → LOAD → CLEAR depot → DELIVER',
    'bots = get_yard()["robots"]\nmissing = {n for n in bots if bots[n]["delivered"] == __}\nprint(missing)',
  ],
  [
    'Shortest Path',
    'Carry one gear in ' + optimum + ' moves or fewer.',
    (g) => g.yard.best > 0 && g.yard.best <= optimum,
    'Only steps while loaded count. Compare your route with the shortest possible path in the Foundry report.',
    'Breadth-first search tries all locations one move away before those two moves away. This finds shortest paths on equal-cost grids.',
    'Start a queue at the press. Explore four neighbors, skipping walls and visited tiles. Store each tile’s previous tile to reconstruct the route. Or trace your own path.',
    'QUEUE start → POP oldest → ADD unseen neighbors → STOP at depot → TRACE back',
    'from collections import deque\nyard = get_yard()\nstart = tuple(yard["press"])\nqueue = deque([start])\nseen = {____}',
  ],
  [
    'Rush Order',
    'Deliver two more gears within 16 ticks of each other.',
    (g) =>
      g.yard.log.some(
        (r, i, rows) => i > 0 && rows[i - 1].tick > g.snapshot && r.tick - rows[i - 1].tick <= 16,
      ),
    'Only deliveries after accepting this order count. Keep trying freely. The clock advances only with actions.',
    'Scheduling overlapping jobs lets a second worker start while the first is still delivering.',
    'Prepare two gears. Stage a courier near the press. Dispatch the first and have the second follow. Include a final move off the depot for the leader.',
    'STOCK press → ASSIGN leader plus exit → ASSIGN follower → MEASURE gap',
    'def run_shift(leader, follower):\n    dispatch("moss", leader)\n    dispatch("ash", ____)',
  ],
]
export const yardAPI = {
  get_yard:
    '()|Read width, height, walls, hopper, press, depot, belts, cargo, waiting, gears, robots, best, optimal and delivered. Coordinates are [x, y].',
  belt: '(0, 1, "east")|Set a tile’s outgoing conveyor. Begin on the hopper. Use north, south, east, west or clear. Couriers can cross belts.',
  feed: '()|Send one plate from island stock through a connected line. Allow one tick per belt.',
  reclaim:
    '()|Recover all unprocessed plates from the hopper and belts. Use if rerouting stranded cargo.',
  dispatch:
    '("moss", ["north"])|Replace the route of moss or ash with up to 100 directions. [] cancels. Both couriers move every action, starting immediately. They pick up and unload automatically.',
}
