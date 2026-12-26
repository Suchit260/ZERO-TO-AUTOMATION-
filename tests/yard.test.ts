import test from 'node:test'
import { searchFloor } from '../src/yard.ts'
import assert from 'node:assert/strict'
import { fresh, act, sensors } from '../src/sim.ts'
import {
  freshYard,
  connected,
  id,
  HOPPER,
  PRESS,
  DEPOT,
  stepYard,
  shortest,
  validateYard,
  yardCommand,
  readYard,
} from '../src/yard.ts'

function powered() {
  const game = fresh()
  game.counts.ship = 1
  game.bag.plate = 5
  const tiles = [
    [0, 1, 'east'],
    [1, 1, 'north'],
    [1, 0, 'east'],
    [2, 0, 'east'],
    [3, 0, 'east'],
    [4, 0, 'south'],
  ]
  for (const b of tiles) act(game, 'belt', JSON.stringify(b))
  return game
}
test('Pip cannot bypass the shipment gate or create plates by feeding an unconnected line', () => {
  const g = fresh()
  assert.throws(() => act(g, 'feed'))
  assert.throws(() => sensors.get_yard(g, ''))
  assert.throws(() => act(g, 'ship'))
  g.mission = 24
  g.bag.plate = 3
  g.bag.bread = 3
  act(g, 'ship')
  assert.equal(g.bag.plate, 0)
  assert.throws(() => act(g, 'ship'))
  assert.throws(() => act(g, 'feed'))
  assert.equal(g.tick, 1)
})
test('belts detect cycles, hold cargo, can be repaired and never duplicate a plate', () => {
  const g = powered()
  assert.ok(connected(g.yard))
  act(g, 'feed')
  act(g, 'feed')
  act(g, 'belt', JSON.stringify([2, 0, 'west']))
  assert.ok(!connected(g.yard))
  for (let i = 0; i < 8; i++) act(g, 'wait')
  assert.equal(g.yard.cargo.length, 2)
  assert.equal(g.yard.made, 0)
  assert.throws(() => act(g, 'feed'))
  act(g, 'belt', JSON.stringify([2, 0, 'east']))
  for (let i = 0; i < 10; i++) act(g, 'wait')
  assert.equal(g.yard.gears, 2)
  act(g, 'feed')
  act(g, 'reclaim')
  act(g, 'reclaim')
  assert.equal(g.bag.plate, 3)
  assert.equal(g.yard.cargo.length, 0)
})
test('the press/depot detour needs 10 steps and routes fail atomically at walls', () => {
  assert.equal(shortest(PRESS, DEPOT), 10)
  assert.equal(shortest(HOPPER, HOPPER), 0)
  assert.equal(shortest(PRESS, id(2, 1)), -1)
  const g = powered(),
    copy = structuredClone(g)
  assert.throws(() => act(g, 'dispatch', JSON.stringify(['moss', ['east']])))
  assert.throws(() => act(g, 'dispatch', JSON.stringify(['ash', ['west', 'north']])))
  assert.throws(() => act(g, 'belt', JSON.stringify([1, 1, 'east'])))
  assert.deepEqual(g, copy)
  const view = readYard(g.yard)
  view.robots.moss.position[0] = 99
  assert.equal(g.yard.bots.moss.pos, id(4, 3))
})
test('couriers cannot overlap or swap, queues resume when space is available', () => {
  const y = freshYard(),
    a = y.bots.moss,
    b = y.bots.ash
  a.route = ['north']
  b.route = ['east']
  stepYard(y, 1)
  assert.notEqual(a.pos, b.pos)
  assert.equal(y.conflicts, 1)
  assert.ok(b.blocked)
  a.route = ['west']
  stepYard(y, 2)
  assert.ok(b.blocked && a.blocked)
  assert.equal(y.conflicts, 3)
  a.route = ['north']
  stepYard(y, 3)
  assert.equal(y.parallel, 1)
  assert.equal(b.pos, id(4, 2))
  assert.equal(a.pos, PRESS)
  assert.ok(!b.blocked)
})
test('mid-route saves resume deterministically and bad routes are rejected', () => {
  const g = powered()
  act(g, 'feed')
  for (let i = 0; i < 6; i++) act(g, 'wait')
  yardCommand(
    g.yard,
    g.bag,
    'dispatch',
    JSON.stringify([
      'moss',
      [
        'north',
        'north',
        'south',
        'south',
        'south',
        'east',
        'south',
        'south',
        'east',
        'east',
        'east',
        'north',
      ],
    ]),
  )
  for (let i = 0; i < 5; i++) act(g, 'wait')
  assert.ok(g.yard.bots.moss.loaded)
  const saved = JSON.parse(JSON.stringify(g))
  validateYard(saved.yard)
  for (let i = 0; i < 12; i++) {
    act(g, 'wait')
    act(saved, 'wait')
  }
  assert.deepEqual(g, saved)
  assert.equal(g.yard.best, 10)
  assert.equal(g.yard.delivered, 1)
  saved.yard.bots.moss.route = ['east']
  assert.throws(() => validateYard(saved.yard))
})
test('route lab replays real search order with valid linked paths', () => {
  for (const method of ['BFS', 'DFS'] as const) {
    const { path, trace } = searchFloor(PRESS, DEPOT, method)
    assert.equal(path.length - 1, method === 'BFS' ? 10 : 18)
    assert.equal(new Set(trace.map((r) => r.cell)).size, trace.length)
    assert.equal(trace.at(-1)?.cell, DEPOT)
    for (let i = 1; i < path.length; i++) assert.equal(shortest(path[i - 1], path[i]), 1)
  }
})
