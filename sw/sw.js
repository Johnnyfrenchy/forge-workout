/* FORGE service worker (généré au build par vite.config.ts, qui injecte version et liste à pré-cacher).
 * - Pré-cache de tout le build (JS, CSS, polices, icônes) → l'app s'ouvre sans réseau.
 * - Navigation : réseau d'abord (3 s max), sinon index.html en cache.
 * - Autres fichiers du site : cache d'abord (noms hachés, immuables).
 * - Firebase et autres domaines : non interceptés (la synchro a sa propre file d'attente).
 */
const VERSION = '__VERSION__'
const CACHE = `forge-${VERSION}`
const PRECACHE = __PRECACHE__

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('forge-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

function timeout(ms) {
  return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))
}

async function navigate(req) {
  const cache = await caches.open(CACHE)
  try {
    const res = await Promise.race([fetch(req), timeout(3000)])
    if (res.ok) cache.put('/index.html', res.clone())
    return res
  } catch {
    return (await cache.match('/index.html', { ignoreVary: true })) || Response.error()
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE)
  const hit = await cache.match(req, { ignoreSearch: true, ignoreVary: true })
  if (hit) return hit
  const res = await fetch(req)
  if (res.ok && res.type === 'basic') cache.put(req, res.clone())
  return res
}

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname === '/sw.js') return
  if (req.mode === 'navigate') {
    event.respondWith(navigate(req))
    return
  }
  event.respondWith(cacheFirst(req))
})
