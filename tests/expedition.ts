import { makeBoard, pulse, solveBoard, type Board } from '../src/frontier'
export function lights(b: Board) {
  const n = b.width * b.width
  const rows = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) =>
      Number(j === n ? b.toggles.includes(i) : pulse(b, j).includes(i)),
    ),
  )
  let rank = 0
  const pivot: number[] = []
  for (let col = 0; col < n; col++) {
    const index = rows.findIndex((r, i) => i >= rank && r[col] === 1)
    if (index < 0) continue
    ;[rows[index], rows[rank]] = [rows[rank], rows[index]]
    for (let i = 0; i < n; i++)
      if (i !== rank && rows[i][col]) rows[i] = rows[i].map((v, j) => v ^ rows[rank][j])
    pivot.push(col)
    rank++
  }
  return pivot.filter((_, i) => rows[i][n]).map((i) => [i % b.width, Math.floor(i / b.width)])
}
export const solution = (b: Board) => (b.kind === 2 ? lights(b) : solveBoard(b))
export const fieldCommand = ['rover', 'rover', 'pulse', 'lift', 'pour']
export function fieldProgram(kind: number, level: number, seed: number) {
  const b = makeBoard(kind, level, seed)
  const actions = solution(b)
  return (
    'route = ' + JSON.stringify(actions) + '\nfor args in route:\n    ' + fieldCommand[kind] + '(*args)'
  )
}
export const opening = [
  'fabricate("hull")',
  'fabricate("engine")',
  'fabricate("ship")',
  'settle(1)',
  'settle(2)',
  'while get_space()["bases"][1]["stock"][1]<1: wait()\ntransfer(1,2,1)',
  'settle(3)',
  'upgrade_base(3)',
  'settle(4)\nwhile get_space()["bases"][4]["stock"][4]<6: wait()',
  'settle(5)',
  'for _ in range(2):\n    while get_inventory()["plate"]<3: wait()\n    for part in ["hull","engine","ship"]: fabricate(part)',
  'for i in [1,2,4,5]:\n    while not get_inventory()["plate"]: wait()\n    upgrade_base(i)',
]
export const closing = [
  ...[1, 2, 3, 4, 5].map((i) => 'trade(' + i + ',' + ((i % 5) + 1) + ',1)'),
  'trade(5,2,1)',
  opening[10],
  'for i in range(1,5): trade(i,(i+1)%5+1,1)',
  'for _ in range(12): wait()',
  'grow_city(1)\ntrade(4,1,2)\ntrade(5,1,2)\nfor _ in range(4): wait()',
  'for i in range(2,6): grow_city(i)',
  'for i,targets in enumerate(get_space()["destinations"]):\n    for j in targets: trade(i,j,2)\nfor _ in range(48): wait()',
]
