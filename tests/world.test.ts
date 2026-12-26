import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, sensors, act, at, buy, capacity } from '../src/sim.ts'
import { evaluate, advance } from '../src/campaign.ts'
test('one accepted action advances one tick and awards once', () => {
  const g = fresh()
  assert.equal(evaluate(g), false)
  act(g, 'move', 'east')
  assert.ok(evaluate(g))
  assert.equal(evaluate(g), false)
  assert.equal(g.xp, 50)
  assert.equal(g.tick, 1)
  advance(g)
  act(g, 'collect')
  assert.ok(evaluate(g))
  assert.equal(g.total.wood, 4)
  assert.equal(g.bag.wood, 4)
  assert.equal(at(g).kind, 'grass')
  for (let i = 0; i < 5; i++) act(g, 'wait')
  assert.equal(at(g).kind, 'wood')
})
test('invalid calls cost nothing and protected values use copies', () => {
  const g = fresh()
  for (const [name, arg] of [
    ['mine', ''],
    ['move', 'hasOwnProperty'],
    ['build', 'mill'],
    ['move', 'up'],
  ]) {
    assert.throws(() => act(g, name, arg))
  }
  assert.deepEqual(g, fresh())
  const bag = sensors.get_inventory(g, '') as { stone: number }
  bag.stone = 999
  assert.equal(g.bag.stone, 0)
  act(g, 'move', 'north')
  act(g, 'move', 'north')
  assert.throws(() => act(g, 'move', 'north'))
  assert.equal(g.tick, 2)
  assert.equal(sensors.is_blocked(g, 'north'), true)
})
test('battery and drill alter simulation, overspending is atomic', () => {
  const g = fresh()
  assert.throws(() => buy(g, 'battery'))
  act(g, 'move', 'east')
  act(g, 'collect')
  act(g, 'move', 'south')
  act(g, 'mine')
  buy(g, 'battery')
  assert.equal(capacity(g), 150)
  assert.equal(g.energy, 150)
  assert.throws(() => buy(g, 'battery'))
  act(g, 'mine')
  act(g, 'mine')
  buy(g, 'drill')
  act(g, 'mine')
  assert.equal(g.bag.stone, 8)
  g.energy = 0
  assert.throws(() => act(g, 'move', 'west'))
  act(g, 'charge')
  assert.equal(g.energy, 150)
})
test('wet seeds need three ticks. Dry seeds wait for water', () => {
  const g = fresh()
  act(g, 'plant', 'wheat')
  for (let i = 0; i < 10; i++) act(g, 'wait')
  assert.throws(() => act(g, 'harvest'))
  act(g, 'water')
  act(g, 'wait')
  assert.equal(sensors.is_ready(g, ''), false)
  act(g, 'wait')
  act(g, 'harvest')
  assert.equal(g.bag.wheat, 2)
  assert.equal(sensors.is_empty(g, ''), true)
})
test('expansion is reproducible, keeps tile coordinates and stocks, and powers machines', () => {
  const expand = (seed: number) => {
    const g = fresh(seed)
    g.bag = { wood: 10, stone: 10, wheat: 6, plate: 2, bread: 1, ore: 10 }
    g.repaired = true
    buy(g, 'land')
    buy(g, 'auto')
    act(g, 'build', 'furnace')
    for (let i = 0; i < 5; i++) act(g, 'wait')
    return g
  }
  const g = expand(100)
  assert.deepEqual(g, expand(100))
  assert.notDeepEqual(g.tiles, expand(101).tiles)
  assert.equal(at(g, 2, 3).kind, 'wheat')
  assert.equal(g.total.plate, 1)
  assert.equal(g.bag.ore, 8)
  assert.equal(g.counts.automated, 1)
})
test('fully supplied factory can run without a resource input loop', () => {
  const g = fresh()
  g.mods = ['auto', 'rig', 'farm', 'spray', 'drill', 'land']
  g.built = ['mill', 'furnace']
  for (let i = 0; i < 60; i++) act(g, 'wait')
  assert.equal(g.total.bread, 10)
  assert.equal(g.total.plate, 10)
  assert.equal(g.counts.automated, 10)
})
test('production controls isolate lines, reset streaks, and return copies of bounded history', () => {
  const g = fresh()
  g.mods = ['auto', 'rig', 'farm', 'spray', 'drill', 'land']
  g.built = ['mill', 'furnace']
  act(g, 'pause_line', 'mill')
  for (let i = 0; i < 17; i++) act(g, 'wait')
  assert.deepEqual([g.bag.plate, g.bag.wheat, g.bag.bread, g.plant.streak], [3, 6, 0, 0])
  act(g, 'start_line', 'mill')
  for (let i = 0; i < 90; i++) act(g, 'wait')
  const copy = sensors.get_production(g, '') as typeof g.plant
  copy.history[0].grain = 999
  assert.equal(g.plant.history[0].grain, 2)
  assert.equal(g.plant.history.length, 12)
  assert.equal(g.plant.streak, 15)
  assert.throws(() => act(g, 'pause_line', 'other'))
  assert.throws(() => act(g, 'ship'))
})
