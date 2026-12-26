import { sprite } from './pixels'
const glyph: Record<string, string> = {
  Z: '11111/00001/00010/00100/01000/10000/11111',
  E: '11111/10000/10000/11110/10000/10000/11111',
  R: '11110/10001/10001/11110/10100/10010/10001',
  O: '01110/10001/10001/10001/10001/10001/01110',
  T: '11111/00100/00100/00100/00100/00100/00100',
  A: '01110/10001/10001/11111/10001/10001/10001',
  U: '10001/10001/10001/10001/10001/10001/01110',
  M: '10001/11011/10101/10101/10001/10001/10001',
  I: '111/010/010/010/010/010/111',
  N: '10001/11001/11001/10101/10011/10011/10001',
}
const images = Object.fromEntries(
  ['bot', 'wood', 'stone', 'ore', 'bread', 'plate', 'flag', 'energy', 'wheat'].map((k) => [
    k,
    sprite(k),
  ]),
)
export function Pixel({ name, size = 26 }: { name: string; size?: number }) {
  return <img className="pixel" width={size} height={size} src={images[name]} alt={name} />
}
export function Brand() {
  let x = 0
  const letters = [...'ZERO TO AUTOMATION'].map((ch, i) => {
    if (ch === ' ') {
      x += 2.5
      return null
    }
    const rows = glyph[ch].split('/')
    const path = rows
      .flatMap((row, j) =>
        [...row].map((v, k) => (v === '1' ? 'M' + (x + k) + ' ' + j + 'h1.38v1.16h-1.38Z' : '')),
      )
      .join('')
    x += rows[0].length + 1.6
    return <path key={i} d={path} fill={i >= 8 ? '#ff9b39' : '#f7f8f4'} />
  })
  return (
    <svg className="brand" viewBox={'0 0 ' + x + ' 7.2'} role="img" aria-label="Zero to Automation">
      {letters}
    </svg>
  )
}
