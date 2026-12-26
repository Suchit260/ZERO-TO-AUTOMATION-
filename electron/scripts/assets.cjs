const fs = require('node:fs'),
  path = require('node:path'),
  sharp = require('sharp')
const root = path.resolve(__dirname, '../..'),
  game = path.join(root, 'electron/game'),
  icons = path.join(root, 'build/icons')
fs.mkdirSync(icons, { recursive: true })
// Mirror only this build's assets. Never package a previous release's JS or a service worker.
fs.rmSync(game, { force: true, recursive: true })
fs.cpSync(path.join(root, 'dist'), game, {
  recursive: true,
  filter: (p) => path.basename(p) !== 'sw.js',
})
fs.copyFileSync(path.join(root, 'README.md'), path.join(game, 'manual.txt'))
const html = path.join(game, 'index.html')
fs.writeFileSync(
  html,
  fs
    .readFileSync(html, 'utf8')
    .replace(
      '<div id="root"></div>',
      `<div id="root"><div style="position:fixed;inset:0;display:grid;place-content:center;justify-items:center;background:radial-gradient(ellipse at center,#16354b,#0b111e 70%);color:white;font:700 26px monospace;letter-spacing:3px"><img src="/robot.png" width="140" height="140" alt="Pip"/><p>ZERO TO <span style="color:#ffae47">AUTOMATION</span></p><small style="font:14px monospace;color:#70efd2">Connecting to the island…</small></div></div>`,
    ),
)
// Build a multi-resolution icon directly from our vector artwork.
const u32 = (n) => {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
async function build() {
  const png = {}
  for (const size of [16, 24, 32, 48, 64, 128, 256, 512, 1024])
    png[size] = await sharp(path.join(icons, 'robot.svg')).resize(size).png().toBuffer()
  fs.writeFileSync(path.join(icons, 'robot.png'), png[1024])
  fs.writeFileSync(path.join(game, 'robot.png'), png[256])
  const sizes = [16, 24, 32, 48, 64, 128, 256],
    header = Buffer.alloc(6 + 16 * sizes.length)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(sizes.length, 4)
  let pos = header.length
  sizes.forEach((s, i) => {
    const at = i * 16 + 6
    header[at] = header[at + 1] = s % 256
    header.writeUInt16LE(1, at + 4)
    header.writeUInt16LE(32, at + 6)
    header.writeUInt32LE(png[s].length, at + 8)
    header.writeUInt32LE(pos, at + 12)
    pos += png[s].length
  })
  fs.writeFileSync(path.join(icons, 'robot.ico'), Buffer.concat([header, ...sizes.map((s) => png[s])]))
  const chunks = Buffer.concat(
    Object.entries({
      icp4: 16,
      icp5: 32,
      icp6: 64,
      ic07: 128,
      ic08: 256,
      ic09: 512,
      ic10: 1024,
    }).flatMap(([tag, s]) => [Buffer.from(tag), u32(png[s].length + 8), png[s]]),
  )
  fs.writeFileSync(
    path.join(icons, 'robot.icns'),
    Buffer.concat([Buffer.from('icns'), u32(chunks.length + 8), chunks]),
  )
}
build().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
