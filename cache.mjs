import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const files = readdirSync('dist', { recursive: true, withFileTypes: true }).filter(
  (f) => f.isFile() && f.name !== 'sw.js',
)
const urls = files.map(
  (f) => '/' + (f.parentPath + '/' + f.name).replaceAll('\\', '/').split('dist/').at(-1),
)
const key =
  'pip-' +
  createHash('sha256')
    .update(
      urls
        .map((u) =>
          createHash('sha256')
            .update(readFileSync('dist' + u))
            .digest('hex'),
        )
        .join(),
    )
    .digest('hex')
    .slice(0, 16)
writeFileSync(
  'dist/sw.js',
  `
const key='${key}',urls=${JSON.stringify(urls)}
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(urls)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('pip-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||e.request.method!=='GET')return
 const path=u.pathname==='/'?'/index.html':u.pathname
 if(urls.includes(path))e.respondWith(caches.open(key).then(c=>c.match(path)).then(hit=>hit||fetch(e.request)))
})
`,
)
