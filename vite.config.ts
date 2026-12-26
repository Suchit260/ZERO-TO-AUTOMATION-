import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

mkdirSync('public/python', { recursive: true })
for (const name of [
  'pyodide.js',
  'pyodide.asm.js',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
]) {
  copyFileSync('node_modules/pyodide/' + name, 'public/python/' + name)
}
const packages = JSON.parse(readFileSync('public/python/pyodide-lock.json', 'utf8')).packages
const copied = new Set<string>()
function bundle(name: string) {
  if (copied.has(name)) return
  copied.add(name)
  const pkg = packages[name],
    wheel = 'vendor/' + pkg.file_name
  if (createHash('sha256').update(readFileSync(wheel)).digest('hex') !== pkg.sha256)
    throw Error(name + ' does not match the Pyodide lockfile.')
  copyFileSync(wheel, 'public/python/' + pkg.file_name)
  pkg.depends.forEach(bundle)
}
for (const name of ['sqlite3', 'numpy', 'pandas', 'matplotlib']) bundle(name)
const headers = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Resource-Policy': 'same-origin',
}
function sandbox(server: import('vite').ViteDevServer | import('vite').PreviewServer) {
  server.middlewares.use('/runtime.js', (_, res, next) => {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'self' 'unsafe-eval'; worker-src 'none'; connect-src 'self';",
    )
    next()
  })
}
export default defineConfig({
  plugins: [
    react(),
    { name: 'runtime-policy', configureServer: sandbox, configurePreviewServer: sandbox },
  ],
  server: { headers, host: '127.0.0.1' },
  preview: { headers, host: '127.0.0.1' },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/phaser/')) return 'phaser'
          if (id.includes('/monaco-editor/')) return 'editor'
        },
      },
    },
  },
})
