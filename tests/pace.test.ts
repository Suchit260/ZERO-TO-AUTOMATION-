import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act } from '../src/sim'
import { canChain, fieldWin, medals, cycleInfo, retryWorld } from '../src/pace'
import { finale, fieldStart, tradeStart, prepareField, validateSpace } from '../src/space'
import { play } from '../src/frontier'
import { solution, fieldCommand } from './expedition'

test('rewind retains authored work and attempt history, never crosses an award or upgrade', () => {
  const base = fresh(),
    live = structuredClone(base)
  act(live, 'move', 'south')
  act(live, 'harvest')
  live.programs[0].code = 'print("mine")'
  live.attempts[0] = 2
  live.errors.ValueError = 1
  live.hints[0] = 1
  const back = retryWorld(base, live)
  assert.deepEqual(back.tiles, base.tiles)
  assert.equal(back.bag.wheat, 0)
  assert.equal(back.programs[0].code, 'print("mine")')
  assert.equal(back.attempts[0], 2)
  assert.equal(back.errors.ValueError, 1)
  assert.equal(back.hints[0], 1)
  live.xp = 50
  assert.equal(retryWorld(base, live), live)
  live.xp = 0
  live.mods.push('servo')
  assert.equal(retryWorld(base, live), live)
})

test('a full batch includes exactly the plots that ripened and the actual machine outputs', () => {
  const g = fresh()
  g.mods = ['auto', 'farm', 'rig']
  g.built = ['mill', 'furnace']
  g.tick = 5
  g.tiles[11] = { kind: 'seed', growth: 2, wet: true }
  g.tiles[12] = { kind: 'seed', growth: 0, wet: true }
  act(g, 'wait')
  assert.deepEqual(g.plant.history[0].plots, [11, 17])
  assert.equal(cycleInfo(g).text, '+4 wheat · +2 ore · +1 plate · +1 bread')
  assert.equal(g.bag.wheat, 2)
  assert.equal(g.bag.ore, 0)
  assert.equal(cycleInfo(g).next, 6)
  act(g, 'wait')
  assert.equal(cycleInfo(g).next, 5)
  assert.deepEqual(g.plant.history[0].plots, [11, 17])
})

test('series boundaries and replay records are tied to the original 60 fields', () => {
  const g = fresh()
  let targets = 0
  for (let i = fieldStart; i < tradeStart; i++) {
    g.mission = i
    prepareField(g.space, i, g.seed)
    const b = g.space.board!
    assert.equal(canChain(g), b.level !== 11)
    g.mission = finale
    assert.equal(canChain(g), false)
    assert.equal(fieldWin(g), false)
    for (const args of solution(b)) play(b, fieldCommand[b.kind], args)
    assert.equal(fieldWin(g), true)
    assert.equal(fieldWin(g), false)
    assert.equal(g.records['field-' + i], b.turns)
    if (b.turns <= b.par) targets++
    validateSpace(g.space, finale, g.seed)
  }
  assert.equal(medals(g), targets)
  assert.equal(g.xp, 0)
  g.space.board!.level = 12
  assert.throws(() => validateSpace(g.space, finale, g.seed))
})
