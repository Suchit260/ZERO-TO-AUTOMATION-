import type { Lesson } from './campaign'
import { ideal } from './sky'

export const skyAPI = {
  open_flights:
    '()|Get a private SQLite snapshot of the last 12 flights. Query flights(tick, moves, energy) using db.execute(sql). Close db when finished.',
  get_sky:
    '()|Read pads, queue, power, next cycle, coil, rotor, motor, position, route, log, best, costs, base and goal. Index costs[y][x].',
  install:
    '("winder", 2, 0)|Place or relocate one winder, lathe, assembler or solar panel on an empty pad. Columns 0–10, rows 0–1.',
  order:
    '("winder", 2)|Set remaining batches to 0–50. Zero stops production. Every fourth action, winder and lathe draw power before assembler.',
  launch:
    '(["east"] * 10)|Send a motor to (10, 4) from (0, 4). Use up to 80 north, south, east or west steps. Every action advances Kite one step, including launch.',
  boot_center: '()|Bring the data center online after three deliveries.',
}
export const skyLessons: Lesson[] = [
  [
    'Above the Clouds',
    'Install a winder and a lathe on the top two rows.',
    (g) => g.sky.pads.lathe >= 0 && g.sky.pads.winder >= 0,
    'Each piece of equipment has a unique name. Click a pad to read its coordinates. Leave a gap for a shared assembler.',
    'A dictionary maps each machine name to its location.',
    'Choose two empty pads two columns apart. Store the column numbers by machine name and loop over the pairs.',
    'FOR each machine and column → INSTALL on row zero',
    'layout = {"winder": 2, "lathe": ____}\nfor kind, x in layout.items():\n    install(____, x, 0)',
  ],
  [
    'Coils and Rotors',
    'Wind two coils and turn one rotor from island plates.',
    (g) => g.sky.wound >= 2 && g.sky.turned >= 1,
    'Your foundry gears already supply rotors. This time, produce one locally with the lathe.',
    'Queues let you request work now and check the result later. Each machine runs every fourth tick if supplied.',
    'Check for two plates. Order one batch on each machine and wait until both queues empty.',
    'QUEUE one batch per machine → WHILE any jobs remain → WAIT',
    'for kind in ("winder", "lathe"):\n    order(kind, ____)\nwhile any(get_sky()["queue"].values()):\n    ____',
  ],
  [
    'First Spin',
    'Build an assembler and produce your first motor.',
    (g) => g.sky.made > 0,
    'One motor needs one coil and one rotor. Place the assembler in the gap between the other machines.',
    'In a dependency graph, a finished product depends on components. Make sure every input is available.',
    'Install the assembler, set its order to one and advance until a motor appears.',
    'INSTALL → ORDER → WAIT for output',
    'install("assembler", ____, 0)\norder("assembler", 1)\nwhile not get_sky()["motor"]:\n    ____',
  ],
  [
    'Solar Surge',
    'Install solar power and make two motors in one cycle.',
    (g) => g.sky.double > 0 && g.sky.pads.solar >= 0,
    'A shared edge links two machines. The assembler must touch both suppliers. Move a machine by installing it again.',
    'Throughput is limited by the smallest of available inputs, power, queue size and machine capacity.',
    'Install solar on a free pad. Check linked in get_sky(). Stock two coils and rotors before setting the assembler queue to two. Refill and retry if needed.',
    'ADD solar → VERIFY links → RESTOCK → ORDER two together → WAIT one cycle',
    'install("solar", 6, 1)\nprint(get_sky()["linked"])\norder("winder", ____)\nfor _ in range(4): wait()\norder("assembler", ____)\nfor _ in range(4): wait()',
  ],
  [
    'Air Mail',
    'Send a motor across the storm belt to (10, 4).',
    (g) => g.sky.delivered > 0,
    'Kite starts at (0, 4). The orange storm tiles are expensive but safe. Mountains block flight.',
    'A list of moves describes a path. The entire path is checked before a motor leaves stock.',
    'Choose a direction and repeat it for the difference between the two x coordinates. Wait for the automatic return.',
    'LAUNCH path → WHILE route remains → WAIT',
    'launch(["east"] * ____)\nwhile get_sky()["route"]:\n    ____',
  ],
  [
    'The Price of Speed',
    'Deliver a motor using only ' + ideal + ' energy. Compare routes in Flight lab.',
    (g) => g.sky.best > 0 && g.sky.best <= ideal,
    'The fewest moves can cost the most energy. Check the clear lanes two rows away.',
    'Dijkstra’s algorithm removes the cheapest entry from a priority queue. A* adds a lower bound on the remaining cost.',
    'Read costs[y][x]. Skip zeros. Use heapq to expand cheap paths first or trace a low-cost path in Flight lab. Wait for Kite before launching.',
    'PUSH (0, base, []) → POP cheapest → IF goal launch → ELSE PUSH cheaper neighbors',
    'from heapq import heappush, heappop\ns = get_sky()\nfrontier = [(0, tuple(s["base"]), [])]\nbest = {tuple(s["base"]): 0}\nwhile frontier:\n    energy, (x,y), path = heappop(frontier)\n    if [x,y] == s["goal"]:\n        launch(path)\n        break\n    # Check four neighbors and push improvements\n    ____\nwhile get_sky()["route"]: wait()',
  ],
  [
    'Reliable Freight',
    'Reach three deliveries with two minimum-energy trips in the last twelve.',
    (g) => g.sky.delivered >= 3 && g.sky.log.filter((r) => r.cost === ideal).length >= 2,
    'Inspect the flight log in Skyworks. Reuse the efficient route. Extra attempts are allowed.',
    'A function lets you reuse a route and check the drone is idle before each call.',
    'Prepare any missing motors with the assembler. Wait for the empty return, launch and advance until Kite gets back.',
    'COUNT efficient trips → REUSE best path until targets are met',
    'def deliver(path):\n    while get_sky()["route"]: wait()\n    launch(path)\n    while get_sky()["route"]: wait()\ndeliver(____)',
  ],
  [
    'Power the Network',
    'Bring the data center online with your delivered motors.',
    (g) => g.sky.booted,
    'The receiver now has enough motors to cool its servers.',
    'A precondition must hold before an operation can succeed. A sensor lets your code verify it first.',
    'Check delivered in the factory snapshot. Call the startup command when at least three have arrived.',
    'IF delivered ≥ 3 → BOOT center',
    'if get_sky()["delivered"] >= ____:\n    boot_center()',
  ],
]
