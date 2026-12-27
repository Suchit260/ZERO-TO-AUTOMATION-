// Let Playwright locate Electron itself. Passing executablePath for development
// skips its ready-event synchronization and races the initial window creation.
const { spawnSync } = require('node:child_process')
const path = require('node:path')
const suite = path.resolve(__dirname, '../tests/desktop.test.cjs')
const result = spawnSync(process.execPath, ['--test', suite], {
  stdio: 'inherit',
  env: { ...process.env, NODE_PATH: path.resolve(__dirname, '../node_modules') },
})
if (result.error) throw result.error
process.exitCode = result.status ?? 1
