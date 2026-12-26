/* Oflayn rejim (ProStudent’dagi kabi): sayt bir marta ochilgach, darslar internetsiz ham ochiladi.
   Sahifa — avval internet, bo‘lmasa kesh. Vite xeshli fayllar (assets/*) va shriftlar — avval kesh. */
const VERSION = 'zis-math-v2'
self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(VERSION).then((c) => c.addAll(['./', 'index.html', 'favicon.svg'])).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k.startsWith('zis-math')).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
const put = (req, res) => {
  if (res && (res.ok || res.type === 'opaque')) { const c = res.clone(); caches.open(VERSION).then((x) => x.put(req, c)) }
  return res
}
self.addEventListener('fetch', (ev) => {
  const r = ev.request
  if (r.method !== 'GET') return
  const u = new URL(r.url)
  // Maktab serveri javoblari hech qachon keshlanmaydi: savollar, ballar va kirish holati doim yangi bo‘lishi shart
  if (u.origin !== self.location.origin || u.pathname.startsWith('/api/')) return
  if (r.mode === 'navigate') {
    ev.respondWith(fetch(r).then((res) => put(r, res)).catch(() => caches.match(r).then((m) => m || caches.match('index.html'))))
    return
  }
  ev.respondWith(caches.match(r).then((m) => m || fetch(r).then((res) => put(r, res))))
})
