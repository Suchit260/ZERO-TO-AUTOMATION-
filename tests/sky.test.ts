import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, sensors } from '../src/sim.ts'
import {
  flights,
  freshSky,
  stepSky,
  skyAction,
  validateSky,
  readSky,
  linked,
  hangar,
} from '../src/sky.ts'

test('Skyworks gates, machine placement and atomic validation', () => {
  const g = fresh()
  assert.throws(() => act(g, 'install', '["lathe",1,0]'))
  assert.throws(() => sensors.get_sky(g, ''))
  g.counts.ship = 1
  g.mission = 33
  g.energy = 0
  act(g, 'install', '["lathe",1,0]')
  for (const a of ['["winder",1,0]', '["bogus",4,0]', '["solar",4,2]'])
    assert.throws(() => act(g, 'install', a))
  for (const a of ['["lathe",51]', '["winder",1]', '["lathe",-1]'])
    assert.throws(() => act(g, 'order', a))
  assert.equal(g.tick, 1)
  act(g, 'order', '["lathe",1]')
  act(g, 'install', '["lathe",0,1]')
  assert.equal(g.sky.pads.lathe, 11)
  assert.equal(g.sky.queue.lathe, 1)
  act(g, 'order', '["lathe",0]')
  assert.equal(g.sky.queue.lathe, 0)
  assert.throws(() => act(g, 'boot_center'))
})

test('Four-tick power budget respects inputs, supplier priority, links and solar', () => {
  const s = freshSky(),
    stock = { plate: 4 }
  s.pads = { winder: 0, assembler: 1, lathe: 2, solar: -1 }
  s.queue = { winder: 2, lathe: 2, assembler: 4 }
  stepSky(s, stock, 2, 3)
  assert.equal(stock.plate, 4)
  assert.equal(s.rotor, 2)
  stepSky(s, stock, 2, 4)
  assert.deepEqual([s.motor, s.rotor, s.coil, stock.plate], [0, 3, 2, 2])
  s.pads.solar = 3
  stepSky(s, stock, 2, 8)
  assert.deepEqual([s.motor, s.rotor, s.coil, stock.plate, s.double], [2, 2, 2, 0, 1])
  s.pads.lathe = 11
  assert.equal(linked(s), false)
  s.queue.winder = 1
  stepSky(s, stock, 2, 12)
  assert.deepEqual([s.motor, s.queue.winder, s.queue.assembler], [3, 1, 1])
  const copy = readSky(s, 12)
  copy.queue.winder = 0
  assert.equal(s.queue.winder, 1)
})
test('Weighted searches minimize energy, BFS minimizes moves', () => {
  assert.deepEqual([flights.BFS.cost, flights.BFS.path.length - 1], [30, 10])
  assert.equal(flights.Dijkstra.cost, 14)
  assert.equal(flights['A*'].cost, 14)
  assert.ok(flights['A*'].trace.length < flights.Dijkstra.trace.length)
})
test('Reject blocked, wrapped and unfinished flights before charging cargo', () => {
  const s = freshSky()
  s.motor = 1
  for (const path of [
    ['east', 'east', 'north'],
    ['west'],
    ['east'],
    [],
    ['toString'],
    Array(81).fill('east'),
  ]) {
    assert.throws(() => skyAction(s, 'launch', JSON.stringify(path)))
    assert.equal(s.motor, 1)
    assert.deepEqual(s.route, [])
  }
})
test('Restore both legs in progress, validate destinations, count the delivery once', () => {
  const s = freshSky()
  s.motor = 2
  const path = JSON.stringify(Array(10).fill('east'))
  skyAction(s, 'launch', path)
  assert.throws(() => skyAction(s, 'launch', path))
  for (let t = 1; t <= 20; t++) {
    const copy = JSON.parse(JSON.stringify(s))
    validateSky(copy)
    stepSky(copy, { plate: 0 }, 0, t)
    stepSky(s, { plate: 0 }, 0, t)
    assert.deepEqual(s, copy)
  }
  assert.deepEqual([s.pos, s.motor, s.delivered, s.best, s.returning], [hangar, 1, 1, 30, false])
  assert.throws(() => validateSky({ ...s, route: [45] }))
  assert.throws(() => validateSky({ ...s, pads: { ...s.pads, lathe: 1, solar: 1 } }))
})
