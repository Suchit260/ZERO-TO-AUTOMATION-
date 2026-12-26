import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh } from '../src/sim.ts'
import { advance, evaluate, lessons } from '../src/campaign.ts'
import {
  validateSpace,
  prepareField,
  tickSpace,
  orbitalAction,
  newSpace,
  planets,
  destinations,
} from '../src/space.ts'
import { customMap, makeBoard, cleared, play, resetBoard } from '../src/frontier.ts'
import { fieldCommand, solution } from './expedition.ts'
import { modeGame, morePractice, saveKey } from '../src/modes.ts'
test('endless production reacts to a local disruption and preserves the campaign', () => {
  const g = modeGame('Endless automation', 42)
  assert.notEqual(saveKey(1, g), 1)
  for (const i of planets)
    for (const j of destinations(i)) orbitalAction(g.space, g.bag, 'trade', JSON.stringify([i, j, 1]))
  for (let i = 0; i < 16; i++) act(g, 'wait')
  assert.ok(evaluate(g))
  morePractice(g)
  assert.ok(g.space.disruption)
  for (const i of planets) {
    g.space.bases[i].pop = 2
    g.space.bases[i].level = 2
  }
  for (const route of g.space.routes) route.units = 2
  for (let i = 0; i < 16; i++) act(g, 'wait')
  assert.equal(g.space.streak, 0)
  g.space.bases[g.space.disruption].level++
  for (let i = 0; i < 16; i++) act(g, 'wait')
  assert.ok(evaluate(g))
})
test('all sixty fields solvable, resettable and recoverable across three seeds', () => {
  assert.equal(lessons.length, 150)
  assert.equal(new Set(lessons.map((l) => l[0])).size, 150)
  for (const seed of [17, 77, 52021]) {
    const g = fresh(seed)
    g.mission = 78
    prepareField(g.space, g.mission, seed)
    for (let i = 0; i < 60; i++) {
      const b = g.space.board!,
        cmd = fieldCommand[b.kind]
      assert.ok(!cleared(b) && b.par > 0)
      const path = solution(b)
      const old = structuredClone(b)
      play(b, cmd, path[0])
      validateSpace(JSON.parse(JSON.stringify(g.space)), g.mission, seed)
      resetBoard(b)
      assert.deepEqual(b, old)
      for (const args of path) act(g, cmd, JSON.stringify(args))
      assert.ok(evaluate(g), String(i))
      advance(g)
    }
    assert.equal(g.xp, 3000)
    assert.equal(g.mission, 138)
  }
})
test('no rejected field operations spend a tick, state or inventory', () => {
  const g = fresh()
  g.mission = 114
  g.space.board = makeBoard(3, 0, g.seed)
  const old = structuredClone(g)
  assert.throws(() => act(g, 'lift', '[1,0]'))
  assert.throws(() => act(g, 'pour', '[1,0]'))
  assert.deepEqual(g, old)
  assert.throws(() => customMap(['S##', '###', '#X.'], false))
  assert.equal(customMap(['S.*', '...', '..X'], false).par, 4)
})
test('trade validates capacity, conserves output and requires ongoing production', () => {
  const s = newSpace(),
    stock = { plate: 100, bread: 100 }
  const call = (cmd: string, ...args: unknown[]) => orbitalAction(s, stock, cmd, JSON.stringify(args))
  assert.throws(() => call('settle', 1))
  call('fabricate', 'hull')
  call('fabricate', 'engine')
  call('fabricate', 'ship')
  for (const i of planets) call('settle', i)
  call('trade', 1, 2, 1)
  call('trade', 1, 3, 1)
  assert.throws(() => call('trade', 2, 3, 1))
  assert.equal(s.routes.length, 2)
  tickSpace(s, 4)
  assert.equal(s.bases[1].stock[1], 0)
  assert.equal(s.bases[2].stock[1], 1)
  s.ships = 5
  for (const i of planets) for (const j of destinations(i)) call('trade', i, j, 1)
  for (let i = 1; i <= 12; i++) tickSpace(s, 4 * i)
  assert.equal(s.streak, 12)
  call('upgrade_base', 1)
  call('grow_city', 1)
  tickSpace(s, 56)
  assert.equal(s.streak, 0)
  call('trade', 1, 2, 0)
  assert.equal(s.routes.length, 9)
})
