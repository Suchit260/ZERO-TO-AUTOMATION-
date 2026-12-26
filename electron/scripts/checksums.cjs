const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto')
const dir = path.resolve(__dirname, '../../release'),
  platform = process.argv[2]
const formats = { win: ['.exe'], linux: ['.deb', '.AppImage'], mac: ['.dmg'] }[platform]
const files = fs
  .readdirSync(dir)
  .filter((name) => formats.includes(path.extname(name)))
  .sort()
if (
  !formats.every((ext) => files.some((name) => name.endsWith(ext))) ||
  (platform === 'win' && !['Setup', 'Portable'].every((part) => files.some((n) => n.includes(part))))
)
  throw Error('Missing installers')
async function main() {
  const lines = []
  for (const file of files) {
    const hash = crypto.createHash('sha256')
    for await (const chunk of fs.createReadStream(path.join(dir, file))) hash.update(chunk)
    lines.push(hash.digest('hex') + '  ' + file)
  }
  fs.writeFileSync(path.join(dir, 'SHA256-' + platform + '.txt'), lines.join('\n') + '\n')
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
