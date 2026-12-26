import type { Lesson } from './campaign'
import { cleared, names, worlds } from './frontier'
import { planets, destinations, products, type Space } from './space'

export const orbitAPI = {
  get_space:
    '()|Read ships, hull, engine, routes, next, bases, destinations, products, streak and autonomy. Index planets from 1 to 5.',
  fabricate:
    '("hull")|A hull costs two island plates. An engine costs one. A ship consumes one of each component and supports two routes.',
  settle:
    '(1)|Spend one island bread to start a colony. Requires a ship. Each colony produces twice its level every four ticks.',
  upgrade_base: '(1)|Spend one plate to raise production by two units per cycle.',
  transfer:
    '(1, 2, 1)|One-time shipment from planet 1 to 2 of one local unit. Only the two listed destinations are allowed.',
  trade:
    '(1, 2, 1)|Send this amount automatically every cycle. Zero cancels. Each city consumes its population in units of each incoming resource.',
  grow_city: '(1)|Grow a supplied city by one if local level permits. Increase inbound rates too.',
  get_field:
    '()|Read the field. Cell numbers are y * width + x. Includes pos, exit, walls, left, toggles, mode, stacks, amount, caps, target, turns and par.',
  rover:
    '("east")|Travel north, east, south or west. On ice, slide to the last free tile. Only stops collect samples.',
  pulse: '(1, 0)|Toggle this switch and its neighbors. Check mode for cross, wrap or diagonal.',
  lift: '(0, 1)|Move the top ring from one stack to another. Larger rings must stay underneath smaller rings.',
  pour: '(-1, 0)|Pour until full or empty. Use −1 as the source to fill a tank or the destination to drain one.',
  reset_field: '()|Restore the current field to its original state without losing code.',
}
function job(
  title: string,
  goal: string,
  test: (s: Space) => boolean,
  why: string,
  concept: string,
  plan: string,
  pseudo: string,
  partial: string,
): Lesson {
  return [title, goal, (g) => test(g.space), why, concept, plan, pseudo, partial]
}
export const shipyard: Lesson[] = [
  job(
    'Return to Orbit',
    'Fabricate a hull using two island plates.',
    (s) => s.hull + s.ships > 0,
    'A pressure hull will protect the crew. Let the automated furnace replenish plates.',
    'A guard checks a resource before spending it.',
    'Wait for two plates in inventory, then order the first component.',
    'WHILE plates < 2 → WAIT → FABRICATE hull',
    'while get_inventory()["plate"] < ____: wait()\nfabricate("____")',
  ),
  job(
    'Ion Drive',
    'Fabricate an engine with one plate.',
    (s) => s.engine + s.ships > 0,
    'The orbital drive provides thrust.',
    'A function can accept different component names.',
    'Check for remaining stock. Use the same fabrication command with a new argument.',
    'IF plate available → BUILD engine',
    'if get_inventory()["plate"]:\n    fabricate(____)',
  ),
  job(
    'Liftoff',
    'Combine a hull and engine into a ship.',
    (s) => s.ships > 0,
    'First assemble a transport for the new colonies.',
    'Boolean AND checks both dependencies.',
    'Check hull and engine using get_space(). Then fabricate the ship.',
    'IF hull AND engine → ASSEMBLE ship',
    's = get_space()\nif s["hull"] and ____:\n    fabricate("ship")',
  ),
  job(
    'New Roots',
    'Found a colony on Verdant (1).',
    (s) => !!s.bases[1].level,
    'Verdant supplies food. Each landing needs one bread.',
    'An index selects one planet from a list of colonies.',
    'Select the planet number from the map. Wait for bread if needed.',
    'WAIT for bread → SETTLE planet 1',
    'while not get_inventory()["bread"]: wait()\nsettle(____)',
  ),
  job(
    'Snow Line',
    'Settle Frost (2) to produce water.',
    (s) => !!s.bases[2].level,
    'Melt the surface ice to supply the other worlds.',
    'Lookup by name can remove fragile numeric constants.',
    'Use index on the worlds list to find Frost, then settle it.',
    'LOOK UP Frost → SETTLE result',
    'i = get_space()["worlds"].index(____)\nsettle(i)',
  ),
  job(
    'Relief Flight',
    'Send at least one food from Verdant to Frost.',
    (s) => s.bases[2].received[1] > 0,
    'Frost needs fresh food. Each colony produces every four ticks.',
    'A nested list represents stock by destination and goods type.',
    'Wait for stock[1] in bases[1], then use transfer to send one unit.',
    'WAIT for Verdant stock → TRANSFER to Frost',
    'while not get_space()["bases"][1]["stock"][1]: wait()\ntransfer(1, ____, 1)',
  ),
  job(
    'Daylight Station',
    'Establish a solar colony on Lux (3).',
    (s) => !!s.bases[3].level,
    'Lux converts its long summer to energy.',
    'A reusable function can separate settlement from provisioning.',
    'Write a helper that waits for bread, then settles the supplied index.',
    'DEFINE colonize(i) → WAIT for supplies → SETTLE i',
    'def colonize(i):\n    while not get_inventory()["bread"]: wait()\n    settle(____)\ncolonize(3)',
  ),
  job(
    'Solar Amplifier',
    'Raise Lux output to four per cycle.',
    (s) => s.bases[3].level >= 2,
    'Each level adds two production units. Upgrading costs one island plate.',
    'A loop condition can use a live measurement.',
    'Check the level in bases[3] before spending a plate on upgrade_base.',
    'WHILE level below two → UPGRADE Lux',
    'while get_space()["bases"][3]["level"] < ____:\n    upgrade_base(3)',
  ),
  job(
    'Metal Moon',
    'Settle Atlas (4) and stockpile six alloy locally.',
    (s) => s.bases[4].stock[4] >= 6 || s.bases.some((b) => b.received[4] >= 6),
    'A lunar refinery feeds the outer frontier. Pause outgoing trade if needed.',
    'Polling lets code react to changing stock.',
    'Settle Atlas if needed. Wait until stock at index four reaches six.',
    'SETTLE Atlas → WHILE local alloy < 6 → WAIT',
    'if not get_space()["bases"][4]["level"]: settle(4)\nwhile get_space()["bases"][4]["stock"][____] < 6: wait()',
  ),
  job(
    'Breath of Delta',
    'Settle the last planet, Delta (5).',
    (s) => planets.every((i) => s.bases[i].level > 0),
    'Delta brings oxygen into the supply network.',
    'Enumerating a list provides each index with its value.',
    'Skip index zero. Settle any planet with no production.',
    'FOR each planet → IF level is zero → SETTLE',
    'for i,b in enumerate(get_space()["bases"]):\n    if i and not b["level"]: settle(____)',
  ),
  job(
    'Fleet Yard',
    'Expand the fleet to three ships.',
    (s) => s.ships >= 3,
    'New ships expand the route limit. Each needs three plates in total.',
    'A nested loop can repeat a whole recipe.',
    'Wait for three plates per transport. Process each component before final assembly.',
    'WHILE ships < 3 → WAIT for stock → BUILD hull, engine, ship',
    'while get_space()["ships"] < 3:\n    while get_inventory()["plate"] < 3: wait()\n    for part in ("hull", ____, "ship"): fabricate(part)',
  ),
  job(
    'Five Horizons',
    'Raise every colony to at least level two.',
    (s) => planets.every((i) => s.bases[i].level >= 2),
    'A stronger industrial base will fund expeditions on all five planets.',
    'Idempotent code skips completed work, making it safe to rerun.',
    'Loop over indices one through five. Upgrade only bases still below two.',
    'FOR each base → IF under target → WAIT for plate and UPGRADE',
    'for i in range(1, ____):\n    if get_space()["bases"][i]["level"] < 2:\n        while not get_inventory()["plate"]: wait()\n        upgrade_base(____)',
  ),
]
export const fieldTips = [
  [
    'Collect every crystal and return to the gold exit.',
    'A search state contains both the rover position and remaining samples.',
    'Read pos, left and exit. Convert a cell to (x, y) with remainder and integer division. Trace a path through walkable neighbors.',
    'QUEUE (pos, remaining, path) → VISIT unseen states → EXECUTE a completed route',
    'f = get_field()\nx, y = f["pos"] % f["width"], f["pos"] // f["width"]\nfor d in path: rover(____)',
  ],
  [
    'Recover every ice core, then stop on the gold exit. Only stops count.',
    'A sliding move becomes one edge between two stopping positions.',
    'Follow a direction until the next tile is a wall or boundary. Search over stops and remaining ice cores.',
    'FOR direction → SLIDE to last clear tile → ENQUEUE new stop and uncollected cores',
    'while can_advance(pos, direction):\n    pos = ____\n# Execute each chosen direction once\nrover(____)',
  ],
  [
    'Switch all lit panels off so the solar bank can reboot.',
    'A pulse is its own inverse. Any pair of identical pulses cancels.',
    'Click panels to preview the affected neighbors. For small grids, test subsets. For larger ones, treat each pulse as a binary column and eliminate one pivot at a time.',
    'FOR each switch → BUILD effect mask → XOR masks until they match lit cells → PULSE chosen switches',
    'f = get_field()\nfor i in chosen:\n    pulse(i % f["width"], i // ____)',
  ],
  [
    'Stack every cargo ring on the gold post. Small rings go on top.',
    'Recursion moves smaller groups out of the way before moving a large ring.',
    'Read stacks from bottom to top. Free the largest misplaced ring, move it to exit, and repeat. On split starts, search over legal stack states.',
    'FREE largest ring → MOVE to destination → PLACE smaller rings above it',
    'def move_group(n, a, b, spare):\n    if not n: return\n    move_group(n-1, a, spare, b)\n    lift(a, ____)\n    move_group(____, spare, b, a)',
  ],
  [
    'Measure the target volume in any one tank for the habitat.',
    'A tuple of volumes represents a state. Search only uncatalogued states to prevent cycles.',
    'Fill or empty one tank or pour between two. The transferred amount is the smaller of source volume and free capacity.',
    'QUEUE starting amounts → TRY every legal pour → STOP when target in amounts',
    'f = get_field()\namount = tuple(f["amount"])\nfor source, dest in plan:\n    pour(____, dest)',
  ],
]
export const fields: Lesson[] = names.flatMap((titles, k) =>
  titles.map((title, l): Lesson => {
    const [goal, concept, plan, pseudo, partial] = fieldTips[k]
    return [
      title,
      goal,
      (g) =>
        !!g.space.board &&
        g.space.board.kind === k &&
        g.space.board.level === l &&
        cleared(g.space.board),
      goal + ' Use reset_field() for another attempt.',
      concept,
      plan,
      pseudo,
      partial,
    ]
  }),
)
const has = (s: Space, i: number, j: number) => s.routes.some((r) => r.from === i && r.to === j)
export const network: Lesson[] = [
  ...planets.map((i) => {
    const j = destinations(i)[0]
    const titles = [
      'The Bread Run',
      'Cool the Collectors',
      'Power the Forge',
      'Pressure Vessels',
      'Close the Loop',
    ]
    const details = [
      [
        'Frost needs a regular food shipment. A manual delivery only runs once.',
        'One persistent rule can replace repeated manual calls.',
        'Use trade with source, destination and a positive amount.',
        'SET a recurring route → CHECK routes',
        'trade(1, ____, 1)',
      ],
      [
        'Lux needs coolant from Frost.',
        'A mapping can describe the source and destination.',
        'Read destinations[2] and choose the first listed destination.',
        'GET destinations → CHOOSE first entry → TRADE',
        'trade(2, get_space()["destinations"][2][____], 1)',
      ],
      [
        'Atlas needs reliable power to smelt metal.',
        'A tuple can hold the arguments to a function.',
        'Group the source, destination and rate. Unpack them using an asterisk.',
        'STORE route as tuple → UNPACK into trade',
        'route = (3, ____, 1)\ntrade(*route)',
      ],
      [
        'Delta requires alloy to reinforce its storage tanks.',
        'Consumers determine the required delivery rate.',
        'Read the population of the receiving colony and supply that many alloy.',
        'GET population of Delta → SET matching rate',
        'trade(4, 5, get_space()["bases"][5][____])',
      ],
      [
        'Verdant needs oxygen for its orbital greenhouse.',
        'Modulo arithmetic wraps a ring of planets back to its first node.',
        'Use source modulo five plus one to find the next planet.',
        'next = source MOD 5 + 1 → TRADE',
        'i = 5\ntrade(i, i % ____ + 1, 1)',
      ],
    ][i - 1]
    return job(
      titles[i - 1],
      'Automate ' + products[i] + ' from ' + worlds[i] + ' to ' + worlds[j] + '.',
      (s) => has(s, i, j),
      ...(details as [string, string, string, string, string]),
    )
  }),
  job(
    'Second Supplier',
    'Automate a second import to Frost from Delta.',
    (s) => has(s, 5, 2) && has(s, 1, 2),
    'Every colony needs both suppliers before it can grow.',
    'A reverse lookup finds all incoming edges.',
    'Select every planet that lists Frost as a destination. Set the two incoming rates.',
    'FOR each destination list containing 2 → TRADE to Frost',
    'for i,targets in enumerate(get_space()["destinations"]):\n    if 2 in targets: trade(____, 2, 1)',
  ),
  job(
    'Ten Lanes',
    'Build five ships to support ten routes.',
    (s) => s.ships >= 5,
    'Each ship manages two automatic links.',
    'Ceiling division counts how many carriers a fleet needs.',
    'Calculate missing ships and fabricate the parts in order.',
    'REPEAT missing ships → WAIT for plates → ASSEMBLE each ship',
    'for _ in range(5-get_space()["ships"]):\n    while get_inventory()["plate"] < 3: wait()\n    for part in (____, "engine", "ship"): fabricate(part)',
  ),
  job(
    'Connect the Worlds',
    'Activate all ten permitted routes.',
    (s) => s.routes.length === 10,
    'Two suppliers per city make a complete network.',
    'An adjacency list captures every destination for each source.',
    'Enumerate destinations. Set trade on both outgoing edges for each colony.',
    'FOR source and targets → FOR destination → TRADE',
    'for i,targets in enumerate(get_space()["destinations"]):\n    for j in targets: trade(____, j, 1)',
  ),
  job(
    'Supply Assurance',
    'Sustain every colony for three consecutive cycles.',
    (s) => s.streak >= 3,
    'Each incoming route must supply at least the destination population. Avoid reissuing orders while measuring.',
    'A streak counter detects sustained success.',
    'Match each route to its destination population. Wait for three full cycles without changing rates.',
    'CHECK all rates → WAIT 12 ticks → INSPECT streak',
    'for _ in range(____): wait()\nprint(get_space()["streak"])',
  ),
  job(
    'Capital City',
    'Grow Verdant to population two and keep it supplied.',
    (s) => s.bases[1].pop >= 2 && s.streak >= 1,
    'Higher population increases both import requirements.',
    'A controller updates its outputs when demand changes.',
    'Grow Verdant once. Increase both routes into planet one to two. Wait a cycle.',
    'GROW capital → UPDATE incoming routes → WAIT',
    'if get_space()["bases"][1]["pop"] < 2: grow_city(1)\nfor i in (4,5): trade(i, 1, ____)\nfor _ in range(4): wait()',
  ),
  job(
    'A New Generation',
    'Grow all five cities to population two.',
    (s) => planets.every((i) => s.bases[i].pop >= 2),
    'Scale each habitat within its production limit.',
    'A loop can apply an upgrade only where required.',
    'Make sure all colonies are fed. Raise remaining populations and adjust rates as needed.',
    'FOR each city → IF population < 2 → GROW',
    'for i in range(1, 6):\n    if get_space()["bases"][i]["pop"] < ____: grow_city(i)',
  ),
  job(
    'Civilization Online',
    'Keep all five cities at size two or larger for 12 fully supplied cycles.',
    (s) => s.autonomy >= 2 && s.streak >= 12,
    'Prove the network can sustain itself without manual shipments.',
    'A stable system balances production and demand over time.',
    'Match rates to the receiving populations. Each source must produce at least the sum of both demands. Then let 48 ticks pass without changing routes.',
    'FOR each route → MATCH demand → CHECK output → WAIT twelve cycles',
    's = get_space()\nfor r in s["routes"]:\n    j = r["to"]\n    trade(r["from"], j, s["bases"][j][____])\nfor _ in range(____): wait()',
  ),
]
